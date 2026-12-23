# realm: one shared world for many players (working design)

For games whose world runs on a server of its own and is shared by hundreds or thousands of players. `net.Room` (up to 16
members, rollback or a playing host) stays as it is, with its wire format; nothing here may change its results or speed.
This file is the agreement between those who build the parts. Change a signature here first, in a commit of its own, and tell the others.
It becomes README.md when the parts stand.

## Aims, each measured with real connections by `tools/swarm`
| | Aim |
|---|---|
| players in one world, one server process, 20 ticks a second | 1,000; report how far it goes beyond |
| tick, 99 % | under 25 ms of the 50 on a 24-core Linux machine |
| to each player, spread out / 500 in one square | under 15 / 30 KB/s |
| a player's action seen by a neighbour, 99 %, on one machine | under 150 ms |
| the server is killed | nobody loses more than 5 s of walking about; no trade is half done, ever |
| strangers: floods, forged, cut-off and replayed packets, 10,000 half-open connections | the world goes on; memory stays bounded |
| several processes share a world | a player walks across a border without a jump; 3,000 players on 4 |

Report what is measured, also when an aim is missed. Never state a number that was simulated as if it had been connected.

## Parts and owners
| Part | Files | Owner |
|---|---|---|
| WebSocket and UDP sockets, server and client, in Blood | `engine/ws/`; then the relay and `rhi.Net` move to it | ws |
| sessions: handshake, encryption, messages | `engine/net/session.blood`, `seal.blood` + tests | link |
| gate: sockets for thousands, the server loop, the visitor's side | `engine/realm/gate.blood`, `serve.blood`, `visit.blood`, `package.blood` | gate |
| interest and snapshots at scale | `engine/net/replicate.blood`, `crowd_tests.blood`, new `engine/net/grid.blood` | crowd |
| accounts and saving | `engine/realm/store.blood`, `accounts.blood` | store |
| several processes | `engine/realm/zones.blood`, `tools/realm-zones.sh` | zones |
| load: bots, hostile clients, measurements | `tools/swarm/` | swarm |
| a world to walk in | `games/market` | market |

`engine/net` stays pure: no sockets, files or clocks in it but `wire.blood`. Time comes in as milliseconds, chance as seeds.
`engine/realm` may use `std.sys`/`std.os` in the server's files only; `visit.blood` must also build for browsers (`rhi.Net`).
The server binary opens no window and needs no graphics card or GPU library.

## Agreement
```blood
// net/session.blood: one connection, both ends, no sockets.
pub struct ServerKey { .. }                       // Ed25519 or X25519 public key of the server, 52 letters as text: pinned by the client
pub enum SessionState { Greeting, Open, Closed(str) }
pub struct Session { pub state, pub rtt, pub mail: Vec<Mail>, .. }
pub fn Session.dial(server: ServerKey, game: str, version: u32, hello: [u8], entropy: [u8; 32], now: u64) -> Session
pub fn Session.receive(mut s: Session, now: u64, packet: [u8]) -> bool
pub fn Session.tell(mut s: Session, call: u16, data: [u8], reliable: bool) -> bool   // false: too much is waiting
pub fn Session.flush(mut s: Session, now: u64, mut out: Vec<Vec<u8>>)
pub fn Session.close(mut s: Session, why: str)
// The server's first answer keeps no state and is no larger than the question (cookie), so forged senders cost nothing.
pub struct Porter { .. }                          // the server's door: secret key, cookies, versions
pub fn Porter.answer(mut p: Porter, now: u64, from: u64, packet: [u8]) -> Answer    // .Reply(bytes) | .Welcome(Session, hello) | .Drop

// realm/serve.blood
pub trait World {
    /// Someone wants in. `hello` is what the game's client sent (a login, a name). Give their id, or say why not.
    fn admit(mut w: Self, hello: [u8]) -> Result<u32, str>;
    fn enter(mut w: Self, mut s: net.Server, uid: u32);
    fn leave(mut w: Self, mut s: net.Server, uid: u32);
    fn mail(mut w: Self, mut s: net.Server, uid: u32, m: net.Mail);
    /// One step. Inputs from `s.input(uid)`, results with `s.put`, what each sees with `s.look`, words with `s.tell(uid, call, data, reliable)`.
    fn tick(mut w: Self, mut s: net.Server, tick: u32);
}
pub struct RealmDesc { game, version, port, tick_rate = 20, players = 2000, server: net.ServerDesc, per_address, data = "realm-data", .. }
pub fn serve<W: World>(d: RealmDesc, mut w: W)     // until told to stop (SIGTERM: closes the door, saves, says goodbye)

// realm/visit.blood: the player's side; native and browser
let v = realm.Visit.open("ws://127.0.0.1:47900", key, "market", 1, hello)   // udp://… natively; wss:// in browsers
v.pump(now); v.client.drive(mut me, id, input); v.client.sample(id); v.tell(call, data, reliable); v.mail; v.flush(now); v.state()
```
`net.Server` gets `tell` and an outbox that `serve` empties; `Server.pull` and `push` for `Room` remain.
Exact Blood syntax (linear values, `needs`, `fails`) is the owners' to settle; keep names and meaning.

```blood
// ws: RFC 6455 for servers with thousands of connections and for native clients. Knows nothing of games.
pub struct ServerDesc { port, lan, connections, per_address, max_message, max_waiting, proxy, proxy_from, .. }
pub enum Event { Opened(u64), Message(u64, bytes), Closed(u64, why), Datagram { from, bytes } }     // ids are never used again
pub fn Server.open(d: ServerDesc) -> Server;  .wait(ms, mut events);  .send(id, bytes) -> bool;  .cork / .flush;  .waiting(id);  .close(id, code, why)
pub fn Server.udp_send(to, bytes)             // the UDP socket of the same port number
pub fn Client.dial(url) -> Client;  .poll(now, mut messages);  .send(bytes) -> bool;  .state();  .close(..)      // ws:// and wss://
```

## Rules
- **Everything is written in Blood.** No new C, C++, JavaScript or foreign library, neither in the engine nor in tools and tests. Needed and missing: write
  it in Blood, from the published standard. Other projects' designs may be studied (corking writes, back-pressure, one buffer for many
  sockets); their code is not copied. Blood's own packages (`pkg/http` with its WebSocket codec and client, `pkg/tls`, `pkg/quic`, `std.sys.Poll`) come first.
  Browser glue that only a browser can run (host.js) stays as it is. Existing C for WebSockets and UDP in `engine/rhi/native/net.c` is to be replaced.
- One UDP port and one TCP port of the same number: UDP packets for native games, WebSocket for browsers and strict networks.
- Encryption: X25519 exchange, HKDF, ChaCha20-Poly1305, counters as nonces, replay window, following Noise NK (rev. 34) as published. No cipher of
  our own. Direct `ws://` is therefore private between native game and server; for `https://` pages a TLS proxy is still needed. An `--insecure` switch does not exist.
- Work that grows with players × players is a bug. Work across players runs on `par.chunks` and gives the same bytes with any number of threads.
- Everything a stranger can make grow has a limit, a test that reaches it, and a line in the README's table.
- The server decides everything: clients send inputs and wishes, never results.
- Saving never holds up a tick.
- Each owner works on a branch `mmo-PART` and changes only the part's files. `gate` joins them in `mmo`; take `mmo` in often.
- Until a neighbour's part exists, work against a small stand-in in your tests with the agreed names.

## Zones: several processes share one world
**The map** is one small text file that every process reads: rectangles that do not overlap, zones `apart` (dungeons, reached only by `travel`), and the
one zone that is the `desk` (accounts and logins). Each zone is one process with a folder and a store of its own; none can stop another.
```
key   realm.key                                  # 32 random bytes in a file that only its owner may read
desk  north
zone  north  -512 -512    0    0   play=ws://127.0.0.1:47900  link=127.0.0.1:48900
zone  cave   apart                 play=ws://127.0.0.1:47904  link=127.0.0.1:48904
```
**Seeing over the border.** Every tick a zone gives each neighbour what stands within `radius + margin + hold` of the neighbour's rectangle: a `net.Server` per
neighbour, read there by a `net.Client`. These *mirrored* things are read-only; the neighbour `put`s them beside its own. Ids are the same everywhere:
people are 1 to 2^24-1, what a zone makes itself is `zone << 24 | n`. When the link breaks, its mirrored things go.

**Handing over.** A player is a row in a store, `uid -> (epoch, place, record)`, with place `Here`, `Given(to)` or `Gone(to)`. The epoch grows by one at each move.
Each step is *one* write of *one* row, so no transaction ever spans two processes.

| Step | Leaving zone A | Entering zone B | Who decides | Saved in |
|---|---|---|---|---|
| near the border | asks B for a seat, sends the client a ticket | holds a seat (in memory); the client opens a session, sees B's side; `Ready` | A | A: `Here`, n |
| `hold` past the border, seat ready | writes `Given(B)`, n+1, with the record; the player stands still | | nobody, 1 to 2 ticks | A: `Given` |
| that write is on disk | sends `Give`, again and again until answered | | nobody | A: `Given` |
| `Give` arrives | | writes `Here`, n+1; the player walks on | **B** | A and B; the row `Here` counts |
| that write is on disk | `Got` arrives: writes `Gone(B)`, drops the record | sends `Got` | B | B: `Here`, n+1 |

Until A writes `Given` it may change its mind at any time; afterwards never. `Give` is never refused, not even by a full zone, and a `Give` whose epoch is not newer than
B's row changes nothing but is answered. `Gone` rows stay (20 bytes): they are what makes late repeats harmless, and they point to where somebody went.

**When a process dies.** A before `Given` is on disk: the player is in A, as last saved. A after it: in A's store, sent when A is back. B before its write is on disk: A
still has the row and gives it again. B later: the player is in B's store like all others there. So whoever dies in the middle of a border waits for one of the two
processes to return, and is neither lost nor doubled; that wait is the price of needing no third party. Nothing in this rests on clocks or on guessing whether the other side is dead.

**The connection.** Weighed: a *front process* that keeps the connection, against a client that *opens the next session early*. The front needs no change in clients and hides the zones,
but every byte passes one more process and is sealed twice, its death throws everybody out, and it has to learn of each handover at the right moment: a third party in
the table above. **Chosen: the early session.** It costs each zone an address the client can reach, and gives a rule with no gap: *A hands nobody over whose client does not already
stand in B* (`Ready` says so). A client that cannot reach B stays in A, whole. The switch itself is a choice between two open sessions: the client sends its inputs to all it has open, and
believes the zone that says `Yours` with the highest epoch. A **ticket** (uid, epoch, zone, time, keyed BLAKE3 with the realm's key) opens a session without a login, for two minutes.
Logging in is the same thing: the desk checks the password and gives a ticket for the zone of the last known place; a zone where they are `Gone` gives a ticket onwards, always
to a higher epoch, so the chase ends. All zones have the same `ServerKey`, so a client pins one.

**Standing on the line.** Hands over only `hold` (3 m) *outside* the old rectangle and inside another, so going back takes 6 m and a new decision. Seats are asked for within `early` (30 m) and given back 10 m
further off. Where the neighbour is down, full or not ready, the player is stopped at `hold`: a closed road.

**Across a border, in this version.** Works: seeing, talking (`say` to neighbours), and *one-way* deeds such as a hit: `zones.send(id, call, data)` reaches the zone that decides about `id`, once or, if it
dies just then, not at all. A game must not: change a mirrored thing; pay here for something done there; trade (`zones.both_here(a, b)` says whether it may; "step closer" if not); keep a trade or a ride open
while a player leaves (`pack` must close it: what a record does not hold is gone).

**`travel(uid, zone, x, z)`** is the same handover without a border. A new account is a player born at the desk who travels. A dungeon is a zone `apart`; that one for each party is started on demand is not in this version.

**Between processes.** A `net.Session` for each pair, dialled by the zone later in the file, again every second while it is down; each side proves with a keyed hash over the other's fresh number that it has the realm's key, before anything else is read.
Silent for 3 s: the road is closed. It opens again by itself.

**Needed from the others.** Nothing in the rest changes for a game with one process.
- `store`: ordered writes of rows, several in one atomic write (a trade), a number for each write and "on disk up to number n" without waiting; all rows at the start. Player rows go through `Keeper.save`, which adds the epoch and refuses who is not `Here`.
- `gate`: the loop of `serve` as a value (`Realm.open(d)`, `step(mut w)` until it is false), because links run between ticks; `drop(uid, why)`; a hello up to 256 bytes given to `admit` unread; in `Visit` a list of sessions instead of one.
- `crowd`: `Client.follow(mut next, old)`: numbering of inputs, waiting inputs and corrections go on where `old` was; `Server.used(uid)` and `Server.adopt(uid, used)`: the same on the server's side.
