# net: rollback, replication, rooms

Two ways to play together, over the same rooms and links:
- **Rollback** (2 to 8 players, plus watchers): everyone simulates, guesses the others' inputs, and replays when a guess was wrong. Only inputs travel. The game must be deterministic.
- **Replication**: the host simulates and sends each client the things near it, as differences. For many entities or many watchers.

```blood
impl net.Game for Arena {                       // the three things a rollback game supplies
    fn save(g: Arena, mut to: net.Saver) { .. }     // everything `tick` reads or changes
    fn load(mut g: Arena, mut from: net.Loader) { .. }
    fn tick(mut g: Arena, inputs: [net.Input]) { .. }
}
let o = net.Online.open(net.RoomDesc { game: "bumpers", version: 1, rollback: net.RollbackDesc { players: 4 } })
let dt = o.begin()                              // each frame: receive
let _ = o.room.step(mut arena, dt, input)       // run ticks, rolling back as needed
o.end()                                         // send
```
`o.room.events` tells what happened (`.Started(seed)`, `.Joined`, `.Hosting`, `.Desync { with, at }`...). `set_ready`, `start`, `chat`, `kick`, `tell` (your own remote calls, read from `room.mail`), `report()`.
Replication (`RoomDesc { authoritative: true }`): server `pull`, `input(uid)`, `put(id, kind, owner, x, z, fields)`, `look`, `push`; client `pull`, `drive` (own entity: predict and reconcile through `Mover`), `sample` (others: interpolated), `push`.
`Rollback`, `Link`, `Server` and `Client` know no sockets; `SimNet` acts out latency, jitter, loss, reordering and repeats for tests.

## Try it
```
tools/net-two.sh net_demo "120 20 5 1"          # two instances, 120 ms round trip, 20 jitter, 5 % loss, 1 % repeats
tools/net-two.sh net_demo "120 20 5" headless BONES_AUTO=1 BONES_TICKS=1800   # prints a hash from each side
tools/net-web.mjs net_demo 900 "120 20 5 1"     # native and browser through the relay, fails unless hashes agree
BONES_NET=lan-host build/net_demo               # then on the other machine: BONES_NET=lan-join BONES_ROOM=code
tools/test/net.sh                               # sockets against a hostile server, under address and undefined-behaviour sanitizers
node tools/test/relay.mjs                       # the relay against floods, slow readers and too many connections
```
Settings (environment, or URL in browsers) are listed at `Online`. `BONES_NET` unset means offline; `host` and `join` stay on this machine; only `lan-*` or `BONES_RELAY=ws://…` leave it. The relay (`tools/blood build relay.main -o build/relay`) also listens on this machine only, unless started with `--lan`.
Find nondeterminism first: `RollbackDesc { sync_test: 7 }` rolls back every tick and names the first tick and byte that differ.

## Numbers
M4, while other builds kept the load near 36, so times are upper bounds. `BONES_COST=1 build/net_demo` prints them again.

| 120 ms, 20 jitter, 5 % loss, 1 % repeats | 2 players | 4 players |
|---|---|---|
| sent by each, UDP headers included | 4.9 KB/s | 15 KB/s |
| ticks replayed per tick, deepest | 0.9, 10 | 2.1, 10 |

| rollback of 8 ticks, every tick | arena (257 B) | 16 KB state | 64 KB | 256 KB |
|---|---|---|---|---|
| CPU ms | 0.003 | 0.06 | 0.42 | 4.7 |

Replication: 2000 things, half moving, 220 in view: 660 bytes and 0.17 ms per snapshot per viewer.
1024 viewers in one crowd (4096 things, half of them moving, about 185 near each, on a busy Linux machine, one thread): 16 ms a tick for all snapshots, 850 bytes each. One `Server` holds that many; a room and the relay hold 16.
`net_demo` at 1920x1080: GPU opaque 1.2 ms, late 1.4, post 2.0 (best of 8 runs; shadow passes have no timer slot).
Real processes: two native, native and browser, and three natives with a late joiner whose host was killed all ended on equal hashes.

## What it does not do
- **Secrecy.** Packets are signed with a key made from the room code (Argon2id, BLAKE3, 8-byte tags), not encrypted: the relay and the network can read names, chat, inputs and the token a player rejoins with. The signature stops people without the code from forging or altering packets; sequence numbers, and visits that count once, stop them from playing back old ones. Anyone with the code can join, and can pose as others in the room. A code has 30 bits, so someone who recorded traffic can guess it with enough computers.
- **Cheating.** In rollback every machine knows the whole state.
- **Floods.** Memory has limits (8 newcomers at a time, 32 MB of unread mail, 6 inputs per packet; relay: 512 clients, 16 per room, 1 MB/s each), so one sender cannot fill it. Nothing limits an address: one machine can take all places of a relay.
- No NAT traversal or WebRTC: across the internet you need a relay, and TCP makes loss there show up as delay. Native clients speak `ws://` only, so `wss://` works only from browsers. No Windows sockets yet.
- Not tried: two physical machines on a LAN, and `net-two.sh` with windows (the test machine had no display; headless is what ran).
- Several games started at once may sit still for 30 to 40 s before the match begins: macOS holds one of them up while it compiles shaders, and the others wait in the lobby.
- When the host vanishes, the match pauses for `timeout` (3 s) and goes on under the next member. In authoritative rooms the new host must rebuild the world itself. A network cut in two can become two matches.
- A hidden browser tab stops ticking, is dropped, and rejoins from a snapshot when shown (tested in simulation, not with a real tab).

Built on published ideas: rollback with input prediction (T. Cannon's GGPO article, 2012), Time Warp (Jefferson, 1985), client prediction and lag compensation (Bernier, 2001), RFC 9106 (Argon2), the BLAKE3 paper, additive-increase congestion control (Chiu and Jain, 1989).
