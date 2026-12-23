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

**Viewers.** Any number can watch a match through a relay; the host sends each packet once. They are not in the room and cannot slow it down.
```blood
let _ = o.present(round << 32 | tick, state)            // host: up to 1080 bytes; `Rollback.state_at` gives states that will not change any more
log(o.show.key.code())                                  // what viewers need: 26 letters that do not lead back to the room code
let tv = net.Watch.open("ws://…", net.WatchKey.parse(code)?)
for state in tv.pump(now) { .. }                        // viewer: only what the room signed, never older than what it had
```

## Try it
```
tools/net-two.sh net_demo "120 20 5 1"          # two instances, 120 ms round trip, 20 jitter, 5 % loss, 1 % repeats
tools/net-two.sh net_demo "120 20 5" headless BONES_AUTO=1 BONES_TICKS=1800   # prints a hash from each side
tools/net-web.mjs net_demo 900 "120 20 5 1"     # native and browser through the relay, fails unless hashes agree
BONES_NET=lan-host build/net_demo               # then on the other machine: BONES_NET=lan-join BONES_ROOM=code
tools/test/net.sh                               # sockets against a hostile server, under address and undefined-behaviour sanitizers
node tools/test/relay.mjs                       # the relay against floods, slow readers, too many connections from one address; viewers
node tools/relay-load.mjs 1024 16 60            # what 1,024 viewers cost the relay and its players (Linux)
BONES_WATCH=code BONES_RELAY=ws://… build/net_demo   # watch a match; its host logs the watch code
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
1024 viewers in one crowd (4096 things, half of them moving, about 185 near each, on a busy Linux machine, one thread): 16 ms a tick for all snapshots, 850 bytes each. One `Server` holds that many; a room holds 16 players, and the relay adds 1,024 viewers to each (below).
`net_demo` at 1920x1080: 1.1 ms GPU for the whole frame, shadows included, on an M4 Max at full clock (measured as in `engine/gfx/README.md`).

| relay, 60 s, 16 players (each 900 packets/s) | no viewers | 1,024 viewers and 16 who never read |
|---|---|---|
| CPU, of one core | 11 % | 29 % |
| memory | 3.0 MB | 3.5 MB |
| out to players, to viewers | 1.5 MB/s | 1.5, 31 MB/s |
| players' delay, median, 99 % | 0.22, 4.9 ms | 0.24, 5.3 ms |
| viewers' delay, median, 99 % | | 5.8, 28 ms |

Both relays ran at once on a 20-core ARM Linux machine whose load was 44, over loopback; the 99 % is mostly that load. No viewer missed a packet; the 16 were dropped after 30 s. 4,096 connections (4,064 viewers, 10 s): 52 %, 4.5 MB, 123 MB/s, players' delay as without viewers.
Viewers get the show in rounds of 20 ms, 32 sockets at a time, and players' packets go in between.

Real processes: two native, native and browser, and three natives with a late joiner whose host was killed all ended on equal hashes.

## Run a relay for real
1. Build it with `tools/blood build relay.main -o build/relay` and run it as a service. It keeps no files and needs no rights:
   ```
   [Service]
   ExecStart=/opt/bones/relay 47790 --proxy X-Forwarded-For
   DynamicUser=yes
   LimitNOFILE=8192
   MemoryMax=2G
   Restart=always
   ```
   `LimitNOFILE` must be above `--clients`; many systems allow 1024 files otherwise. Out of files, the relay says so and serves those it has.
2. Leave out `--lan`, so that only this machine reaches it, and put a TLS proxy before it. Browsers refuse `ws://` on `https://` pages.
   Caddy: `relay.example.com { reverse_proxy 127.0.0.1:47790 }`. nginx: `proxy_pass http://127.0.0.1:47790; proxy_http_version 1.1; proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection upgrade; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`
   and `worker_connections` of twice the clients. Games then use `BONES_RELAY=wss://relay.example.com`. Native games speak `ws://` only: for them, also forward plain port 80.
3. `--proxy` names the header with the caller's address. The relay takes the last address in it, and only from connections that come from `--proxy-from` (this machine). Without `--proxy` such headers are ignored, and everyone behind a proxy counts as one address.
4. Reckon with viewers x show: 1,024 viewers of 30 KB/s need 31 MB/s, a 250 Mbit/s line.

| Limit | Default | Change with |
|---|---|---|
| connections in all; viewers get at most 7/8 | 4,096 | `--clients` up to 16384 |
| players, viewers in one room | 16, 1,024 | `--viewers` |
| connections from one address (IPv6: one /64 network) | 32 | `--per-address`; raise it for a school or an event |
| a player sends, a viewer, all viewers of a room | 1 MB/s, 4 KB/s, 64 KB/s, each message counted 100 bytes larger | |
| to get into a room, to be silent | 5 s, 30 s (viewers are pinged) | |

Memory: an idle connection under 1 KB. A player who does not read: up to 256 KB of packets in the relay and 256 KB in the system; packets over that are dropped and `net` repairs them.
A viewer: up to 10 KB and 64 KB. The show is kept once per room, up to 128 KB; a viewer further behind skips to what is new, and one who gives no sign of life for 30 s is dropped.
Whoever is turned away is told why: the log of the game, the WebSocket's close reason, or HTTP 429 say it.

## What it does not do
- **Rooms are for people who trust each other.** The code is the only key, and everyone in the room has the same. With a changed program any of them can speak as any other, the host included: end the room for others, take over as host (also from the machine that decides in an authoritative room), or end another player's stay. `kick` keeps out their token and their address for the life of the room, whoever is host: without a relay that is their machine, through a relay only their connection, so there a new connection with a new token gets in; `room.locked = true` lets nobody new in at all. They keep the key: to be rid of them, open a room with a new code. Do not post codes in public, and do not build matchmaking between strangers on rooms.
- **Secrecy in rooms.** Packets of a `Room` are signed with a key made from the room code (Argon2id, BLAKE3, 8-byte tags), not encrypted. The signature stops people without the code from forging or altering packets; sequence numbers, and visits that count once, stop them from playing back old ones. Anyone with the code can join.
- **The room code** has 80 bits when the game makes it: recorded traffic does not lead to it. A code you choose yourself (`BONES_ROOM`) is as weak as you make it; under 13 letters the log warns.
- **The rejoin token** never leaves the machine. A hello carries an Ed25519 public key made from token and room, and a signature that is good for that room and member number.
- **What only TLS gives:** nobody on the way can read names, chat and inputs, see the 8-byte room tag that opens the room on the relay (with it a stranger can listen and take places, though not play), or stand in for the relay. The relay itself, and whoever runs it, sees all of that with TLS too. Native games have no TLS yet.
- **Cheating.** In rollback every machine knows the whole state, a player can wait up to `max_prediction` ticks to see what others do before answering, and one who tells each of the others different inputs splits the match; `Desync` then names somebody who may be honest.
- **Floods.** Memory has limits (8 newcomers at a time, 32 MB of unread mail, 6 inputs per packet; the relay's are above), so somebody without the code cannot fill it. For each member at most 20 MB of reliable `tell` wait (40 MB with the room's own messages); beyond that `tell` returns false. The host drops who confirms nothing for a minute. Reliable mail that a game does not read waits with its sender after 4,096 messages or 32 MB from one member, so none is lost while no more than 128 MB lie unread in all (`room.mail_lost`). Many addresses together can still take all places of a relay, and one address with the code all 16 of its room.
- **Large shows.** One packet of the show holds 1080 bytes and is not repeated when lost; larger states must be split by the game. The relay does not send what a viewer missed.
- No NAT traversal or WebRTC: across the internet you need a relay, and TCP makes loss there show up as delay. Native clients speak `ws://` only, so `wss://` works only from browsers. Sockets on Windows compile and are untried there.
- Not tried: two physical machines on a LAN, and `net-two.sh` with windows (the test machine had no display; headless is what ran).
- Several games started at once may sit still for 30 to 40 s before the match begins: macOS holds one of them up while it compiles shaders, and the others wait in the lobby.
- A player who is connected and sends no inputs, or never agrees that somebody else is gone, holds a match up for `RoomDesc.patience` (20 s), then it goes on without them. Back in, they get 10 s, then 5 s, and after that they only watch until the next match. Counted is also a match that runs below a quarter of its speed; above that a slow player slows everybody, for as long as they like. A host who stops the match is not dropped by the others, and somebody with a new token starts afresh.
- When the host vanishes, the match pauses for `timeout` (3 s) and goes on under the next member. In authoritative rooms the new host must rebuild the world itself. A network cut in two can become two matches.
- A hidden browser tab stops ticking, is dropped, and rejoins from a snapshot when shown (tested in simulation, not with a real tab).

Built on published ideas: rollback with input prediction (T. Cannon's GGPO article, 2012), Time Warp (Jefferson, 1985), client prediction and lag compensation (Bernier, 2001), RFC 9106 (Argon2), the BLAKE3 paper, additive-increase congestion control (Chiu and Jain, 1989).
