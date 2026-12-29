# swarm: thousands of test players for a world server

Real players with real sockets and sessions, half over UDP and half over WebSocket, some of these with a direct line beside it (`direct=2`: every second) that may die in silence, against a real `realm.serve`, all in Blood. Each of them
walks, waves and talks, and checks what it is told against what the others know of themselves.

```sh
tools/test/realm.sh short                   # 300 players who come, go, break off and move to other sockets: 20 s, part of tools/test.sh
tools/test/realm.sh foes                    # 16 kinds of hostile clients in turn beside honest players: 4 min; KINDS="replay named" for some
tools/test/realm.sh long                    # 30 min (MINUTES=n), fails when the server's memory keeps growing; siege: the same under attack

tools/blood build swarm.main -o build/swarm
build/swarm --port 24700 --players 5000 --per-address 100 --stats /tmp/stats      # a bare world; prints its key
build/swarm bots key=KEY pid=PID stats=/tmp/stats players=1000 square=500          # build/swarm help: all settings
build/swarm bots key=KEY players=300 churn=6 weather="120 20 5 1"                  # 120 ms round trip, 20 jitter, 5 % lost, 1 % twice
build/swarm hostile key=KEY kind=replay
build/swarm visit url=udp://ADDRESS:PORT key=KEY game=my_world players=30 accounts=SECRET restart=60    # a server of your own, anywhere
```
**`visit`** sends up to 60 players a program into any world at any address, each with an account if you like. With `restart=60` they stand still while you start the server again, and it ends with 1 and names who is not back where they were. No `wss://` natively.

**What makes a run fail** (exit 1): a neighbour who should be seen and is not, is shown where they never were, too far away or long gone; a wave counted
twice, or lost although no tick was late; a word that is lost, doubled or out of order; a player who ends elsewhere than they believe; too few who get
in; a dead server; memory above `most_mb=` or growing. Who is missing, shown too long or late to come in goes by the clock: when more than a tenth of
the ticks were late, or the bots themselves had no time, the tool says that the machine is too busy to judge, and does not fail for those. Neighbours who jump back in time are counted in the report.

**macOS** has one address for the machine itself, 127.0.0.1, where Linux has 127.0.0.1 to 127.255.255.254: all players come from it, `foes` and `siege` are left
out, and the server's time and memory are not measured. Written for it, not yet run there.

**Limits it sets itself.** Linux remembers every connection for up to two minutes, and when that table is full it drops the packets of every program on
the machine (see [ws](../../engine/ws/README.md)). So no connection is opened while the table is a quarter full, whoever filled it; where it cannot be
read, each thread opens 5,000 at most. `bots` and `hostile` go to 127.0.0.1 only. Run floods alone: they disturb other network tests.
If strangers reach your own server, they can fill its table as well, before the server sees any of it: raise `net.netfilter.nf_conntrack_max`,
watch `nf_conntrack_count`, and limit new connections for each address in the firewall.

## Measured
On a shared machine with 24 cores under a load of 65 to 96, over loopback: **not clean numbers**. The times are mostly waiting for a core; bytes,
memory and errors do not suffer from that. Server on 8 fast cores, players on 4 slow ones, 8 s each. No player saw anything wrong in any row.

| players | tick ms: half, 99 % | server, of a core | MB | KB/s to each: half, 99 % | neighbour's wave seen after ms: half, 99 % |
|---|---|---|---|---|---|
| 100, spread out | 1.2, 12 | 3 % | 9 | 1.9, 2.4 | 96, 204 |
| 1,000, spread out | 15, 48 | 17 % | 26 | 2.0, 2.4 | 112, 280 |
| 2,000, spread out | 22, 65 | 33 % | 42 | 2.0, 2.5 | 140, 280 |
| 4,000, spread out | 44, 215 (100,000 UDP packets spilt) | 62 % | 69 | 1.7, 2.0 | 344, 1,600 |
| 250 in a square of 40 m | 6, 41 | 9 % | 20 | 6.7, 7.2 | 126, 180 |
| 500 in a square of 40 m | 20, 64 | 26 % | 44 | 10.5, 11.1 | 132, 272 |

- A neighbour's action within 150 ms (99 %) is **missed** with a snapshot in every second tick, the default: 200 ms even with 100 players. With
  `snapshot_every: 1` it was 148 ms for 100 players, at 2.3 KB/s; 500 in a square then take 16 to 18 KB/s each and about 1.6 times the server's work.
- Memory is level while players come and go: 24 to 25 MB over 30 minutes with 500 players of whom 12 % leave each second, 86 to 89 MB with the same
  under attack. It can rise once by some megabytes in the first ten minutes (from 18 to 24 MB, seen once). So `long` compares the last third of the
  time with the middle one, and a shorter run in which the step falls into its middle third fails without a leak: run the 30 minutes then.
- 4,000 players cost the bots themselves 88 % of one slow core.
- A server that stops for 0.15 to 0.5 s loses no press; when all inputs differ and it stops for 1.2 s, two presses of one button become one.

## What it does not show
- A real network: everything runs over loopback, and `weather=` is acted out in the player. What a TCP connection loses is not acted out at all.
- `kind=pointed` guards the rule that an address that never answers gets little; it passes with older servers too. That false confirmations do not
  help an attacker is proven by `engine/net/rude_tests.blood`, for they need a session's keys.
- `realm.Visit`: the players use `net.Session` directly. Visits are tested in `engine/realm/visit_tests.blood`. No finished game was tested either.
