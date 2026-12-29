# net: rollback, replication, rooms, sessions

Two ways to play together, over the same rooms and links, and encrypted sessions with a dedicated server ([below](#sessions-one-player-one-dedicated-server-encrypted)):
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
`RoomDesc.extras` names the grafts (mods) a round is played with; whoever has others is turned away and told which. `Online.lend` hands them over to players who agree: `room.offer` has the question for them, `Online.answer` takes their yes (`docs/GRAFTS.md`). Refusals at the door are heard for 1.5 s: an admission by the host wins over them, and two that differ hand over nothing.
`o.room.events` tells what happened (`.Started(seed)`, `.Joined`, `.Hosting`, `.Desync { with, at }`...). `set_ready`, `start`, `chat`, `kick`, `tell` (your own remote calls, read from `room.mail`), `report()`.
Replication (`RoomDesc { authoritative: true }`): server `pull`, `input(uid)`, `put(id, kind, owner, x, z, fields)`, `look`, `push`; client `pull`, `drive` (own entity: predict and reconcile through `Mover`), `sample` (others: interpolated), `push`.
`Rollback`, `Link`, `Server` and `Client` know no sockets; `SimNet` acts out latency, jitter, loss, reordering and repeats for tests.

**Thousands in one world.** One `Server` without a room; `realm.serve` does all this for you, with sockets and logins.
```blood
let s = net.Server.new(net.ServerDesc { radius: 80.0, budget: 1000, shape: net.Shape.of([net.Field {}, net.Field {}, net.Field { least: 0, most: 359 }, net.Field { rare: true }]) })
let _ = s.hear(uid, report)                     // each tick: what each client's `report` said
s.tick += 1                                     // then simulate with `input(uid)`, `put` what changed, `look` for everybody
for uid in here { s.ask(uid) }                  // who gets a snapshot in this tick
s.prepare()
let stage = s.stage
par.chunks(mut s.viewers, 8) { _, mut some => net.write_all(stage, mut some) }   // the same bytes on any number of threads
for uid in here { for p in s.take(uid) { .. } } // send each packet by itself, unreliably
for w in std.mem.take(mut s.outbox) { .. }      // what `tell` has for them
```
`publish` does the middle part on one thread. `forget(uid)` when somebody leaves; `remove(id)` takes their things away.
- **What goes first:** what is near, in view (`look_from`) and has waited longest; everything gets its turn. Far things come every `far_every` ticks. `kind(k, Kind { weight, reach })` makes a kind matter more or be seen from less far; `most` caps how many one player sees.
- **Always seen:** their own things, and with `Place.group` those of their group. `Place.layer` keeps floors or instances apart; `ServerDesc.height` limits what is seen above and below.
- **Lost packets** need no waiting: each thing is the difference from a state the client surely has. A `budget` above `packet` (1150 bytes) makes several packets, and each can be read when the others are lost. Your own thing is in the first, so when that is lost `client.own`, the tick of the news about yourself, stays behind `client.tick`.
- **`Shape`** says how many bits a number needs and which are `rare` (name, clothes): those travel only when they change.
- **Clients** call `Client.show(mut seen)` once a frame for everything in view; it allocates nothing once `seen` has grown.

**Shots by what the shooter saw** (`recall.blood`). Others stand on a screen where they were some ticks ago, so a shot that was on target there finds them gone on the server. Say which kinds can be hit, and the server remembers them for `ServerDesc.recall` ticks:
```blood
s.hull(PLAYER, net.Hull { radius: 0.4, height: 1.8 })   // before the first member comes. `wide` and `deep` make a box; `hull_of(id, ..)` for one who crouches
if s.shot(uid, from, to) is .Some(h) { .. }             // at once: h.id, h.up (over 1.5: the head), h.side (a shield in front), h.part, h.gone
let late = s.late(uid)                                  // when a shell is fired; keep it
if s.fly(uid, late, was, now, 0.1) is .Some(h) { .. }   // each tick of its flight
for h in s.ball(uid, late, at, 3.0) { .. }              // all within a radius: a blow, a blast
```
`from` is where the shooter stands after their step in this tick: their own figure is shown now, only others late. Their own things are never hit. Move what flies first, then take the inputs, so a new shell sets out in the next tick; the shooter's game draws it at once, from the picture of the trigger (`Client.drawn`).
- With `Client.drive` and `report` (or `realm.Visit`) a game has nothing to do for it. An input carries its moment in about 3 bytes a report, and only if the server has a `hull`.
- A client is believed no further than it can be: nothing newer than it was sent, never back in time, and `recall` ticks at most (`net.fair(rate)` sets it for 250 ms there and back; 12 ticks at 20 a second). Whoever lies gains only what a slow line has honestly.
- The price: somebody can be hit who has just stepped behind a wall. A smaller `recall` softens it, and those on slow lines must then aim ahead.
- Walls are yours: end `to` where they stop the shot. Things that move and stop shots want a `hull` too. `Place.turn` turns boxes. A shot also meets what is hidden from the shooter.

**Walking with clicks** where the server decides (`path.blood`): `net.Path` on the server, `net.MyPath` in the player's game, and one function of yours that finds the way, the same on both sides. One's own figure sets out with the click, and what the server corrects fades. `tools/bones new NAME --kind world --walk click` is a town with it. `client.settled()` says that every input has been answered.

**What only some may know** (`veil.blood`).
```blood
shape: net.Shape.of([net.Field {}, net.Field {}, net.Field { to: .Owner }, net.Field { to: .Group }, net.Field { to: .Key(3) }])
s.keys(uid, 1 << 3)                                     // a healer sees health
s.put_at(id, TRAP, owner, net.Place { x, z, key: 3 }, fields)   // there only for the owner, the group and who holds the key
s.hide(uid, id, true)                                   // not in sight of this one: a wall, fog
```
Who may not know reads 0, or the nearest the field can be, and gets the packets they would get if it were 0: same bytes, same time. Neither that it changed, nor the length, the order, a number or what has to wait gives it away. Who may know from now on gets the value as it is, never the old one.
`veil_tests.blood` looks for leaks: two worlds that differ only in what a player may not know, thrown together by chance, must send that player the same packets. Eight mistakes built in on purpose are each found.
- **Ids are open.** Give hidden things ids that tell nothing, no count of all things.
- **Yours to keep quiet:** what you `tell`, a number that follows from a hidden one, and how long your tick takes. A shot at a hidden thing hits it.
- A key taken away takes the thing from the screen; what a player has seen they know.
- **Rooms:** with rollback every machine has the whole state, so nothing can be hidden. With `authoritative` the host knows all.

**Viewers.** Any number can watch a match through a relay; the host sends each packet once. They are not in the room and cannot slow it down.
```blood
let _ = o.present(round << 32 | tick, state)            // host: up to 1080 bytes; `Rollback.state_at` gives states that will not change any more
log(o.show.key.code())                                  // what viewers need: 26 letters that do not lead back to the room code
let tv = net.Watch.open("ws://…", net.WatchKey.parse(code)?)
for state in tv.pump(now) { .. }                        // viewer: only what the room signed, never older than what it had
```

## Try it
```
tools/net-two.sh start_coop "120 20 5 1"        # two instances, 120 ms round trip, 20 jitter, 5 % loss, 1 % repeats
tools/net-two.sh start_coop "120 20 5" headless BONES_AUTO=1 BONES_TICKS=1800   # prints a hash from each side
tools/net-web.mjs start_coop 900 "120 20 5 1"   # native and browser through the relay, fails unless hashes agree
BONES_NET=lan-host build/start_coop             # then on the other machine: BONES_NET=lan-join BONES_ROOM=code
node tools/net-direct.mjs start_coop 900 --cut  # two browsers on a direct line, and the relay dies in the middle
node tools/net-invite.mjs 70                    # two browsers and an invitation whose answer takes 70 s
tools/test/net.sh                               # sockets against a hostile server, under address and undefined-behaviour sanitizers
node tools/net-share.mjs 16                     # a full room by one link: late, hidden, gone
node tools/net-late.mjs late --late 130          # the relay comes after the players: how long until they meet. BROWSER=firefox takes that browser
node tools/test/relay.mjs                       # the relay against floods, slow readers, too many connections from one address; viewers
node tools/relay-load.mjs 1024 16 60            # what 1,024 viewers cost the relay and its players (Linux)
```
Settings (environment, or URL in browsers) are listed at `Online`. `BONES_NET` unset means offline; `host` and `join` stay on this machine; only `lan-*` or `BONES_RELAY=ws://…` leave it. The relay (`tools/blood build relay.main -o build/relay`) also listens on this machine only, unless started with `--lan`.
Find nondeterminism first: `RollbackDesc { sync_test: 7 }` rolls back every tick and names the first tick and byte that differ.

## Straight from player to player
| | A server | Reaches | Each player learns |
|---|---|---|---|
| `lan-host`, `lan-join` | none | the same home network, native games | the others' address there |
| `BONES_RELAY` | the relay carries everything | everybody | nothing about the others |
| one link to a page that a relay gives out (`tools/bones share`) | the same, on one port with the game | everybody | with `direct`, the others' internet address |
| the relay and `RoomDesc { direct: true }` (or `BONES_DIRECT=1`) | the relay introduces them, and carries what finds no direct way | everybody | the others' internet address |
| an invitation | none, or one that answers a question of 20 bytes | most pairs of networks | the same |

Direct lines are WebRTC data channels, between browsers, native games, or one of each. They save the way over the relay, a lost packet holds up no later one, and a match goes on when the relay is gone. Each line is tried for 15 s, and again after 4 s, 8 s, up to a minute; until it stands, and when it falls silent for 0.6 s, packets take the relay. `Wire.lines_open` says how many stand.
**What finds no such line, or does not look for one, gets a line to the relay:** when a game sends more than a few packets a second over the relay, its machine opens a data channel to the relay itself beside the WebSocket. The relay learns nothing new, the others neither. After 0.6 s of silence packets take both ways, after a second the WebSocket alone, and a new line is tried later. `Wire.beside_relay` says whether it stands. It needs a relay of 0.9 that can be reached by UDP; every other goes on as before.

### One link for everybody
```sh
tools/bones share my_game                          # http://localhost:47800/#CODE
```
puts the game, its files and its rooms on one port. Lead people there as you like: with a tunnel, a proxy or a forwarded port. It has to bring HTTPS and let WebSockets pass, no more. `https://YOUR-ADDRESS/#CODE` then brings everybody into the same room, up to `RoomDesc.members`; nobody installs or pastes anything.
- Whoever opens it first is the host. A second one who comes at the same moment joins them; a host who only lost the line comes back as a guest when somebody else has taken over. Closing the page says goodbye, so the next host takes over at once; a machine that vanishes is missed after 20 s.
- Whoever lost the line for so long that the others went on without them knocks again by themselves (`.Dropped`). When nobody has answered for 8 to 16 s, the host has gone too, and the match goes on where they left it, with them as the host (`.Hosting`); so it is in every room, also by invitation. On a first visit to a room with a host one waits.
- The page finds the relay by `<meta name="bones-relay" content=".">`, which `relay --serve` writes into it, and so can any other server that passes `/` with a WebSocket on to a relay: `content` is an address, or a path on the same server. `--at ADDRESS` tells the page where friends come in, for "Copy the link".
- A tunnel passes no UDP, so the relay cannot tell players how the internet sees them: for direct lines name a STUN server. Without one, or where no direct line is found, everything goes through the tunnel, and that works too.
- The host's page may be hidden: it goes on 20 times a second. A phone that puts its browser to sleep stops hosting.

| 16 players of `start_party` (`node tools/net-share.mjs`, M4, all on one machine) | direct lines | all over the relay |
|---|---|---|
| the host sends | 400 kbit/s, 310 packets/s | 400 kbit/s, 300 packets/s |
| the host's frame on its main thread | 3 ms | 3 ms |
| until all are in | 5.5 s | 5.2 s |
| a new host after the old one closed the page | 0.05 s | 0.05 s |

**Invitations** go through any chat. The guest's page answers with a second text, because both ends need to know something of the other.
```blood
let o = net.Online.enter(desc, "hand-host", "")         // host
let n = o.invite()                                      // one for each guest, up to 15 at a time
o.link(n)                                               // "" for about two seconds; then a link to this page (natively only the letter): show a button that copies it
o.reply(pasted)                                         // what came back. False: it answers something else
let o = net.Online.accept(desc, app.env("BONES_INVITE") ?? pasted)   // guest: None when that is no invitation
o.letter(0)                                             // to send back
```
`games/start_coop/invite.blood` has the pages. An invitation serves once and waits as long as both games stay open; a line that breaks needs a new one. With three players and more, the guests talk through the host, and when the host leaves the room is over.

**Finding the way (STUN).** Behind a router a game must first ask somebody outside what its address looks like. The relay answers that on its own port, by UDP, unless it runs behind a proxy. Without a relay name a server in `RoomDesc.stun`, such as `"stun:stun.example.org:3478"`; it learns the address of whoever asks. Without any, direct lines stay inside one network.
Some pairs of networks let no direct line through, whatever one does: routers that give each connection another address (many mobile networks and companies), or firewalls that hold back UDP. With a relay nobody notices; an invitation then fails.

## Numbers
M4, while other builds kept the load near 36, so times are upper bounds. [`net_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/net_demo) of v0.4.0 prints them again with `BONES_COST=1`.

| 120 ms, 20 jitter, 5 % loss, 1 % repeats | 2 players | 4 players |
|---|---|---|
| sent by each, UDP headers included | 4.9 KB/s | 15 KB/s |
| ticks replayed per tick, deepest | 0.9, 10 | 2.1, 10 |

| rollback of 8 ticks, every tick | arena (257 B) | 16 KB state | 64 KB | 256 KB |
|---|---|---|---|---|
| CPU ms | 0.003 | 0.06 | 0.42 | 4.7 |

Replication, `net_bench`: 50,000 things on 1,700 x 1,700 m, everybody walking, radius 80 m, 1,000 bytes at most, all snapshots of one tick. Simulated without sockets on a 20-core ARM Linux machine whose load was 57 to 68, so times are upper bounds; medians of 25 ticks.

| players | 8 threads, best tenth | bytes each | server memory each |
|---|---|---|---|
| 1,000 spread out | 6.1, 4.2 ms | 244 | 28 KB |
| 1,000, half of them in one 40 m square | 8.2, 6.0 ms | 561 | 52 KB |
| 1,000 in the square | 10, 8.8 ms | 888 | 78 KB |
| 2,000 spread out; in the square | 15, 9.1; 29, 22 ms | 245; 898 | 28; 89 KB |
| 4,000 spread out; in the square | 18, 13; 47, 38 ms | 250; 910 | 28; 106 KB |

Shots by the shooter's screen, 1,000 players, 200 shots a tick: 0.38 ms on one thread, 1.9 MB. At 50 to 200 ms and 2 % loss 99.3 % and more of those count that were on target on the screen, and under 0.4 % of those beside; 99.0 and 0.6 % with a snapshot in every second tick only. Two of eight numbers hidden: 4 % more work a tick, no more bytes ([how it was measured](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/notes/next/net/fair.md)).

On one thread the first two take 21 to 24 and 27 to 31 ms. A client reads a snapshot in 14 to 25 us with 220 in view and in 42 to 103 us with 420.
500 in one square with 1,000 bytes, 80 ms and 1 % loss: what a client has of its neighbours is 0.6 ticks old on average, 10 at most. Somebody who comes into a crowd sees the nearest first and the last a few snapshots later.
[`net_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/net_demo) of v0.4.0 at 1920x1080: 1.1 ms GPU for the whole frame, shadows included, on an M4 Max at full clock (measured as in `engine/gfx/README.md`).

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

**Recording.** What a world took and showed can be written down tick by tick and played again: `Intake`, `Server.sums` and `odd`, `Server.keep` and `restore`, all in `tape.blood`. [realm](../realm/README.md#a-recording-to-find-a-fault) does it with two flags; a server without `realm` can use the
parts. A program that does not record holds nothing of it.

## Sessions: one player, one dedicated server, encrypted
A `Session` is one connection between a player and a server that thousands share. A `Porter` is the server's door. Neither knows sockets or clocks; `engine/realm` brings those.
```blood
let door = net.Porter.new(net.PorterDesc { game: "market", version: 1 }, secret, entropy)   // secret: 32 random bytes the server keeps for ever
door.server_key().text()                                    // 52 letters that every copy of the game carries
let s = net.Session.dial(net.ServerKey.parse(letters)?, "market", 1, login, entropy, now)   // entropy: 32 new random bytes for every call
s.receive(now, packet)                                      // each packet that came
for m in std.mem.take(mut s.mail) { .. }                    // m.call, m.data, m.reliable
s.tell(call, data, true)                                    // reliable: once, in order. false: with the next flush or never
s.flush(now, mut out)                                       // once per frame or tick: send all of `out`, each up to 1200 bytes
if s.state is .Closed(why) { .. }                           // a sentence for the player; `s.number` says it in a number, for a text of your own
```
How a server sorts packets to its sessions, and how a player comes back after a break or from another address, stands in [engine/realm/INSIDE.md](../realm/INSIDE.md).
Getting in takes three questions and answers: a cookie, the keys, then `login` inside the first sealed packet. Long messages are split, lost parts of
reliable ones are sent again, and the speed follows what the line carries (a 200 KB/s line with two downloads was 96 % used, 3 % of its packets lost).

**What it is built to do.** The handshake is NK of the Noise framework, revision 34: X25519, ChaCha20-Poly1305, SHA-256. It gives the published test vectors byte for byte.
- Only the holder of the server's secret can answer a client that carries the server's public key. The hello (a login, a name) leaves the client only after that.
- Nobody on the way can read or change what is inside a packet, or have an old one count again. Names, logins, chat, inputs, the game's name and version are all inside.
- A question from a forged address costs the server one hash (0.15 us), keeps nothing, and gets no more bytes back than it had. One address may begin 50 handshakes a second.
- Neither a copied packet nor a player who writes with a stranger's address can point the server's stream at that stranger: a new address first has to say back a number that was sent there. Until then at most three times the bytes that came from it go there, or a small question now and then.

**What it does not do.**
- **Nobody outside this project has examined it. The cryptography library below it, Blood's `std.crypto`, calls itself early and unaudited, and so are these sessions.** Do not trust them with more than a game.
- **The server's secret.** Whoever has it (`server.key` in a realm's folder) can pose as the server to every client that carries its public key, until the game ships another. What was recorded before cannot be read with it, but for the game's name and version. Who reads the memory of a running program can read its sessions; copies of keys may stay there after use.
- **Somebody on the way** sees who talks to whom, when and how much, and the number of each session. They can hold packets back and so end any connection, invent a refusal ("the server's key is another"), and keep a player from changing their address. Whoever sees a player's packets and is faster than they are can also lead what the server sends astray for a moment, still sealed.
- **Who the player is.** The server knows only that packets come from whoever said the hello. The login is the game's to check, and to make worthless elsewhere: a signature should cover the server's key.
- **Renewing keys.** After ten minutes or a million packets the next key is due, but it is taken only once the other end has confirmed something sealed with the present one. Towards somebody who confirms nothing a key stays in use until the session ends. No key ever seals two packets with the same number.
- **Floods.** More packets than the line or the processor takes keep everybody out, as with any server; many real addresses at once can use up the handshakes per second. Behind one address (a school, a phone network) all share its 50 a second.
- A session does not outlive its program: a page loaded anew dials again.

| Measured, one thread of an Ultra 9 285K under a load of 54 | |
|---|---|
| 1,100 bytes: tell, pack and seal; open and read | 0.6 us; 0.6 us |
| 100 bytes | 0.17 us; 0.16 us |
| one connection, 40 bytes a tick each way; with 1,500 bytes down | 1.8 KB; 3.2 KB (a new `Link`: 20.9 KB) |
| a handshake, on the server | 59 us |
| 10,000 handshakes that nobody finished | 1.1 MB in all |
| a tick for 2,000 players: take 4,000 packets; make 4,000 with 1,500 bytes to each player | 0.7 ms; 1.9 ms |

Pretended players, without sockets: `tools/blood build session_cost.main -o build/session_cost && build/session_cost`. `tools/same.sh session` checks that browsers make the same bytes.

| What a stranger can make grow | Limit | Change with |
|---|---|---|
| unfinished handshakes, 15 s each; handshakes begun per second | 4,096 (then the oldest goes); 1,000 | `PorterDesc.half_open`, `per_second` |
| the login | 1 KB | |
| a reliable message to the server, an unreliable one | 64 KB, 64 KB | `Limits.message` |
| what arrived and nobody read, parts of messages included | 256 KB, then the sender must wait | `Limits.memory` |
| what waits for somebody who does not take it | 2 MB, then `tell` says no | `Limits.waiting` |
| silence | 20 s; after 2.5 s only a question a second goes out | `Limits.patience` |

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
   For direct lines it has to answer UDP itself, which no such proxy passes on: start it with `--lan` and let only UDP through the firewall to that port. Without that it says nothing about addresses, and players need another STUN server (`RoomDesc.stun`).
   The same port then takes direct lines of players to the relay. It knows its own public address; behind a router or in a container say it with `--address`, exactly as for a [realm](../realm/README.md#direct-lines-for-browsers). `--address none` turns them off.
3. `--proxy` names the header with the caller's address. The relay takes the last address in it, and only from connections that come from `--proxy-from` (this machine). Without `--proxy` such headers are ignored, and everyone behind a proxy counts as one address.
4. Reckon with viewers x show: 1,024 viewers of 30 KB/s need 31 MB/s, a 250 Mbit/s line.

| Limit | Default | Change with |
|---|---|---|
| connections in all; viewers get at most 7/8 | 4,096 | `--clients` up to 16384 |
| players, viewers in one room | 16, 1,024 | `--viewers` |
| connections from one address (IPv6: one /64 network) | 32 | `--per-address`; raise it for a school or an event |
| a player sends, a viewer, all viewers of a room | 1 MB/s, 4 KB/s, 64 KB/s, each message counted 100 bytes larger | |
| direct lines to the relay | one for each player, another after 2 s at the earliest | |
| to get into a room, to be silent | 5 s, 30 s (viewers are pinged) | |

Memory: an idle connection under 1 KB. A player who does not read: up to 256 KB of packets in the relay and 256 KB in the system; packets over that are dropped and `net` repairs them.
A viewer: up to 10 KB and 64 KB. The show is kept once per room, up to 128 KB; a viewer further behind skips to what is new, and one who gives no sign of life for 30 s is dropped.
Whoever is turned away is told why: the log of the game, the WebSocket's close reason, or HTTP 429 say it.

## What it does not do
- **Rooms are for people who trust each other.** The code is the only key, and everyone in the room has the same. With a changed program any of them can speak as any other, the host included: end the room for others, take over as host (also from the machine that decides in an authoritative room), or end another player's stay. `kick` keeps out their token and their address for the life of the room, whoever is host: without a relay that is their machine, through a relay only their connection, so there a new connection with a new token gets in; `room.locked = true` lets nobody new in at all, under the next host too. They keep the key: to be rid of them, open a room with a new code. Do not post codes in public, and do not build matchmaking between strangers on rooms.
- **Secrecy in rooms.** Packets of a `Room` are signed with a key made from the room code (Argon2id, BLAKE3, 8-byte tags), not encrypted. The signature stops people without the code from forging or altering packets; sequence numbers, and visits that count once, stop them from playing back old ones. Anyone with the code can join.
- **The room code** has 80 bits when the game makes it: recorded traffic does not lead to it. A code you choose yourself (`BONES_ROOM`) is as weak as you make it; under 13 letters the log warns.
- **The rejoin token** never leaves the machine. A hello carries an Ed25519 public key made from token and room, and a signature that is good for that room and member number.
- **What only TLS gives:** nobody on the way can read names, chat and inputs, see the 8-byte room tag that opens the room on the relay (with it a stranger can listen and take places, though not play), or stand in for the relay. The relay itself, and whoever runs it, sees all of that with TLS too. Native games have no TLS yet.
- **Cheating.** In rollback every machine knows the whole state, a player can wait up to `max_prediction` ticks to see what others do before answering, and one who tells each of the others different inputs splits the match; `Desync` then names somebody who may be honest.
- **Floods.** Memory has limits (8 newcomers at a time, 32 MB of unread mail, 6 inputs per packet; the relay's are above), so somebody without the code cannot fill it. For each member at most 20 MB of reliable `tell` wait (40 MB with the room's own messages); beyond that `tell` returns false. The host drops who confirms nothing for a minute. Reliable mail that a game does not read waits with its sender after 4,096 messages or 32 MB from one member, so none is lost while no more than 128 MB lie unread in all (`room.mail_lost`). Many addresses together can still take all places of a relay, and one address with the code all 16 of its room.
- **Large shows.** One packet of the show holds 1080 bytes and is not repeated when lost; larger states must be split by the game. The relay does not send what a viewer missed.
- What goes through a relay that cannot be reached by UDP goes by TCP, where a loss shows up as delay for all that follows. Viewers always come that way. Native clients speak `ws://` only, so `wss://` works only from browsers. On Windows two players on one PC were tried, by UDP and through the relay, but not two computers.
- Not tried: two physical machines on a LAN, and `net-two.sh` with windows (the test machine had no display; headless is what ran).
- Several games started at once may sit still for 30 to 40 s before the match begins: macOS holds one of them up while it compiles shaders, and the others wait in the lobby.
- A player who is connected and sends no inputs, or never agrees that somebody else is gone, holds a match up for `RoomDesc.patience` (20 s), then it goes on without them. Back in, they get 10 s, then 5 s, and after that they only watch until the next match. Counted is also a match that runs below a quarter of its speed; above that a slow player slows everybody, for as long as they like. A host who stops the match is not dropped by the others, and somebody with a new token starts afresh.
- Whoever says nothing for `timeout` (3 s) counts as gone. In a room or a match, until somebody has talked for five seconds it is 20 s, for a phone that makes its first pictures says nothing; if the match waited for them all that time and they are still silent, that counts as the first of the three times above. Late arrivals watch until they talk without a break, so they hold up nobody.
- When the host vanishes, the match pauses for as long and goes on under the next member. In authoritative rooms the new host must rebuild the world itself. A network cut in two can become two matches.
- A hidden browser tab stops ticking, is dropped, and rejoins from a snapshot when shown (tested in simulation, not with a real tab).

Built on published ideas: the Noise protocol framework (Perrin, revision 34), RFC 7748 (X25519), RFC 8439 (ChaCha20-Poly1305), RFC 5869 (HKDF), stateless cookies (RFC 9147, WireGuard's paper), loss recovery by packet numbers (RFC 9002), rollback with input prediction (T. Cannon's GGPO article, 2012), Time Warp (Jefferson, 1985), client prediction and lag compensation (Bernier, 2001), RFC 9106 (Argon2), the BLAKE3 paper, additive-increase congestion control (Chiu and Jain, 1989).
