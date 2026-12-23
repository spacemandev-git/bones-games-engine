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
| sessions: handshake, encryption, messages | `engine/net/session.blood`, `porter.blood`, `seal.blood` + tests, `games/session_cost` | link |
| gate: sockets for thousands, the server loop, the visitor's side | `engine/realm/gate.blood`, `serve.blood`, `visit.blood`, `package.blood` | gate |
| interest and snapshots at scale | `engine/net/replicate.blood`, `crowd_tests.blood`, new `engine/net/grid.blood` | crowd |
| accounts and saving | `engine/realm/store.blood`, `accounts.blood`, `names.blood`, `pass.blood`, `limits.blood` | store |
| several processes | `engine/realm/zones.blood`, `tools/realm-zones.sh` | zones |
| load: bots, hostile clients, measurements | `tools/swarm/` | swarm |
| a world to walk in | `games/market` | market |

`engine/net` stays pure: no sockets, files or clocks in it but `wire.blood`. Time comes in as milliseconds, chance as seeds.
`engine/realm` may use `std.sys`/`std.os` in the server's files only; `visit.blood` must also build for browsers (`rhi.Net`).
The server binary opens no window and needs no graphics card or GPU library.

## Agreement
```blood
// net/session.blood: one connection, both ends, no sockets.
pub struct ServerKey { .. }                       // X25519 public key of the server, 52 letters as text: pinned by the client. .of(secret), .text(), .parse(text)
pub enum SessionState { Greeting, Open, Closed(str) }
pub struct Session { pub id: u32, pub state, pub rtt, pub mail: Vec<Mail>, .. }        // Mail.from is 0: whoever is on the other end
pub fn Session.dial(server: ServerKey, game: str, version: u32, hello: [u8], entropy: [u8; 32], now: u64) -> Session   // hello: up to 1,024 bytes
pub fn Session.receive(mut s: Session, now: u64, packet: [u8]) -> bool
pub fn Session.tell(mut s: Session, call: u16, data: [u8], reliable: bool) -> bool   // false: too much is waiting
pub fn Session.flush(mut s: Session, now: u64, mut out: Vec<Vec<u8>>)
pub fn Session.close(mut s: Session, why: str)    // the reason travels: flush goes on until s.gone()
pub fn Session.gone(s: Session) -> bool           // closed, and said so: the server may forget it
pub fn Session.silence(s: Session) -> u64         // milliseconds since anything was heard
pub fn Session.newest(s: Session) -> bool         // the packet just received is the newest so far
pub fn Session.probe(mut s: Session, now: u64, to: u64, mut out: Vec<Vec<u8>>)    // one small packet that asks the address `to` whether it is them
pub fn Session.proven(mut s: Session, from: u64) -> Option<bool>    // this packet says back what `probe` asked: true from there, false from elsewhere
pub fn Session.moved(mut s: Session, to: u64 = 0) // packets now go to another address: start gently there
pub fn session_id(packet: [u8]) -> u32            // which session a packet is for; 0: none yet, ask the Porter
// The server's first answer keeps no state and is no larger than the question (cookie), so forged senders cost nothing.
pub struct PorterDesc { game, version, half_open = 4096, per_second = 1000, per_address = 50, limits: Limits }
pub struct Porter { .. }                          // the server's door: secret key, cookies, versions
pub fn Porter.new(d: PorterDesc, secret: [u8; 32], entropy: [u8; 32]) -> Porter
pub fn Porter.answer(mut p: Porter, now: u64, from: u64, packet: [u8]) -> Answer    // .Reply(bytes) | .Welcome { session, hello } | .Drop

// realm/serve.blood
pub trait World {
    fn open(mut w: Self, mut store: realm.Store) {}      // once, before the first visitor
    /// Someone wants in, and is who they say: `serve` has checked the login. Answer at once: their id (as a rule `who.uid`), or why not.
    fn admit(mut w: Self, mut store: realm.Store, who: realm.Login) -> Result<u32, str>;
    fn enter(mut w: Self, mut s: net.Server, mut store: realm.Store, uid: u32);
    fn leave(mut w: Self, mut s: net.Server, mut store: realm.Store, uid: u32);
    fn mail(mut w: Self, mut s: net.Server, mut store: realm.Store, uid: u32, m: net.Mail);
    /// One step. Inputs from `s.input(uid)`, results with `s.put`, what each sees with `s.look`, words with `s.tell(uid, call, data, reliable)`,
    /// what must survive with `store.set`. Everything one tick changes in the store is saved together.
    fn tick(mut w: Self, mut s: net.Server, mut store: realm.Store, tick: u32);
}
pub struct RealmDesc { game, version, port, tick_rate = 20, players = 2000, server: net.ServerDesc, per_address, data = "realm-data", .. }
pub fn serve<W: World>(d: RealmDesc, mut w: W) -> u8     // until told to stop (SIGTERM: closes the door, saves, says goodbye); the exit status

// realm/visit.blood: the player's side; native and browser
let v = realm.Visit.open("ws://127.0.0.1:24700", key, "market", 1, hello)   // udp://… natively; wss:// in browsers
v.pump(now); v.client.drive(mut me, id, input); v.client.sample(id); v.tell(call, data, reliable); v.mail; v.flush(now); v.state()
```
How it stands in `mmo` now (`games/realm_demo` is the smallest world, `games/realm_visitor` walks in it):
- Blood's traits are pure, so a `World` reaches no files, clocks or threads: it hands out data, and `serve` or the program after `serve` does the rest.
- Only the `entry` of a package may `provide { std.sys.Host }`, and whoever uses `rhi` links the graphics library: a server is a package of its own, `provide { std.sys.Host, std.os.Libc, std.tasks.PoolTasks } { realm.serve(desc, mut world) }`.
- `serve` reads `--port --lan --players --per-address --data --stats --json`, or `REALM_PORT` and so on. `--players` and `--per-address` go up to 60,000.
- `--stats FILE` appends every second `tick players late sent received | µs of each tick | µs summed: receive and open, World.tick, snapshots, seal and send`. Late: begun more than 5 ms after its time.
- The same id admitted twice: the new one wins; the world sees `leave`, then `enter`; the old one is told so.
- One session packet is one UDP packet, or one binary WebSocket message. Calls from 65000 are ours: 65530 snapshot, 65531 inputs (`Client.report`), and
  65529, the gate's word to a visitor, reliable: byte 0 how (0 in, 1 no, 2 not now, 3 the server stops, 4 came in elsewhere), then for 0 the id (u32), ticks a second (u8) and ticks from one snapshot to the next (u8), else words. The hello goes with the handshake.
- A visitor's program: `v.pump(now)`, then `for _ in 0..v.steps() { v.client.drive(mut me, v.uid, input) }`, `v.flush(now)`. `v.uid` is who we are, `v.words()` the state for the player.

### A packet arrives at the server
```blood
let id = net.session_id(packet)
if sessions has id {
    if s.receive(now, packet) && from != route(id) && s.newest() { claim(id) = from }    // s.probe(now, claim(id), out) every 200 ms, sent there
    if s.proven(from) == .Some(true) { set route(id) = from; s.moved(from) }             // a broken WebSocket has no route: then at once
}
else { match porter.answer(now, from, packet) { .Reply(b) => send(from, b), .Welcome { session, hello } => admit, or session.close(why), .Drop => {} } }
```
### Coming back
There is no ticket to hand out and none to steal: a session *is* its number and its keys, and not the address or socket it came through.
Every packet carries the number, and only who holds the keys can seal one. So a player whose address changed, or whose WebSocket broke and was
dialled again, just goes on sending the same `Session` through the new way. The gate finds it by `session_id`, sees that the packet is real and the
newest, asks there for a number to be said back, and once that came, answers there from now on. Nothing that was told reliably is lost or comes twice.
- A session stays for `Limits.patience` (20 s) of silence. While the other end is silent it sends about one small packet a second, not the world.
- `moved` starts the speed anew and sends at most three times what came from the new address until somebody there has said back a number that
  only went to that address: neither a copied packet nor a player who forges a sender can point the server's stream at a stranger.
- `visit.blood` keeps the `Session` when a socket breaks and dials the socket again; it must not call `Session.dial` for that.
- A program that was closed, or a browser page loaded anew, has lost the keys: it dials again, and `World.admit` gives the same person the same
  uid (and closes the older session). Keys are never written to disk.

`net.Server` gets `tell` and an outbox that `serve` empties; `Server.pull` and `push` for `Room` remain.
Exact Blood syntax (linear values, `needs`, `fails`) is the owners' to settle; keep names and meaning.

```blood
// ws: RFC 6455 for servers with thousands of connections and for native clients. Knows nothing of games. Details: engine/ws/README.md.
pub struct ServerDesc { port, lan, tcp, udp, connections, per_address, max_message, max_datagram, max_waiting, text, proxy, proxy_from, page, origins, .. }
pub enum Event { Opened(u64), Message { id, data }, Text { id, text }, Closed { id, code, why }, Datagram { from, data } }    // ids are never used again
pub fn Server.open(move d: ServerDesc) -> Server fails { std.sys.IoError };  .stop();  .port() -> u16
pub fn Server.wait(ms, mut events: Vec<Event>) fails { std.sys.IoError }      // empties `events` first, returns as soon as something happened
pub fn Server.send(id, data) -> bool;  .send_text(id, text) -> bool           // queues; false: not open, or `max_waiting` would be passed
pub fn Server.cork();  .flush();  .waiting(id) -> u64;  .is_open(id);  .address_of(id) -> u64;  .close(id, code, why)
pub fn Server.udp_send(to: u64, data) -> bool      // the UDP socket of the same port number; `to` and `from` are ip << 16 | port, as in `net`
pub fn Client.dial(url) -> Client;  .poll(now, mut messages: Vec<Vec<u8>>);  .send(data) -> bool;  .state() -> State;  .close(code, why);  .stop()
pub enum State { Connecting, Open, Closing, Closed { code, why } }
// needs { std.sys.Net, std.sys.Poll, std.sys.Clock, std.sys.Random, std.sys.Dns, std.tasks.Tasks, std.os.Libc }; Dep { name: "ws", caps: [.Net, .Clock, .Random, .Scheduler], allow_ffi: true }
```

```blood
// realm/store.blood (stands; README.md shows the loop around it)
pub fn save(d: StoreDesc, desk: Desk)                      // the saving thread; `serve` forks it
pub fn Store.start(d, desk) -> Store fails { Trouble };  .get(key) -> Option<[u8]>;  .set(key, bytes);  .remove(key);  .each(prefix, f)
pub fn Store.pump(mut s, desk, now)                        // `serve`: after every tick
pub fn Store.stop(mut s, d, desk) fails { Trouble }        // `serve`: at the end

// realm/accounts.blood: who comes in. Pure: time comes in with `at`, chance from the threads. `Realm.logins` runs it.
// gate.blood: Login { uid, name, guest, fresh, role, extra }: extra is the game's own hello
pub fn Accounts.at(mut a, now, wall);  .ask(mut a, mut store, desk, conn, address, mark, hello)  // a session was welcomed. Never waits
fn Accounts.answers(mut a, mut store, desk) -> Vec<(conn, .In { who, ticket } | .No(why) | .Later(why))>
pub fn log_out(mut store, uid) -> bool;  ban, ban_address, give_role, new_password, account_called
pub fn check_passwords(d: AccountsDesc, desk: LoginDesk);  pub fn check_keys(desk: LoginDesk)      // threads

// realm/pass.blood, visit.blood: the player's side
pub enum Pass { Guest { name }, Password { name, password, fresh }, Change { name, password, wish }, Key { seed, name }, Ticket { ticket } }
pub fn Visit.open_as(url, key, game, version, move pass: Pass, extra: [u8]) -> Visit    // then `v.name`, and `v.ticket` to keep for next time
```
**How a login and a tick stay apart.** A password costs about 15 ms of Argon2id, so its answer cannot be there when the session is welcomed. The
gate keeps such a visitor without a place in the world. After every tick `Realm.logins` (`Gate.ask`) hands new hellos to `Accounts.ask`, which answers
guests and tickets at once and gives passwords and signatures to threads through two bounded queues, and takes the answers that are there. Who is let in gets
`Guest.login` and goes through `Gate.admit` like everybody with the next tick. So a World never waits and never sees a password, a world without accounts
notices nothing (`who.uid` is 0), and taking over from an older connection stays as it was. `World.wishes` (may be left out) is asked in the same place:
`.Away`, `.Ban`, `.Role`. Then comes `store.pump`: an account, and what the tick changed, are one transaction.

**What is signed.** `Session.caller` is the passing key of whoever called: the same at both ends, never the same twice. A key login signs it together with the
server's key, so a server that a player visits can use the signature neither elsewhere nor later.

**`GATE_IN`** carries after the id and the rate, for realms with accounts: the length of a new ticket (u8, may be 0), the ticket, the name.
**`GATE_OUT`** is the one word a player's side says to the gate (`Visit.log_out`): the account's tickets end, and everybody in the world with it is sent away.

**Records:** `account/UID` (JSON, format of `Account`), `name/KEY` and `key/PUBLIC` hold a uid, `ban/ADDRESS`, `accounts/next`, `accounts/number`, `accounts/guests`. The
world may read them and must not write them. A field called `secret` is never shown by `realm-data`.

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
- Load runs share the kernel's table of connections (`cat /proc/sys/net/netfilter/nf_conntrack_count`, 262,144 at most, TCP and UDP together, kept up to
  two minutes after the end). Full, it drops packets of every program here, and connections fail that have nothing wrong. Look before and after a run,
  use few sockets for many players where that will do, and close them.
- Until a neighbour's part exists, work against a small stand-in in your tests with the agreed names.

## Zones: several processes share one world
**The map** is one small text file that every process reads: rectangles that do not overlap, zones `apart` (dungeons, reached only by `travel`), and the
one zone that is the `desk` (accounts and logins). `play` is where players connect, `link` where the other zones do; `web=wss://...` is a second address for pages of `https://`. Each zone is one process with a folder and a store of its own; none can stop another.
```
key   realm.key                                  # 32 random bytes in a file that only its owner may read
desk  1
zone  1 north  -512 -512    0    0   play=udp://127.0.0.1:24700  link=127.0.0.1:24800
zone  5 cave   apart                 play=udp://127.0.0.1:24704  link=127.0.0.1:24804
```
**Seeing over the border.** Every tick a zone gives each neighbour what stands within `radius + margin + hold` of the neighbour's rectangle: a `net.Server` per
neighbour, read there by a `net.Client`. With people goes the number of their newest input that counts, so what any zone shows of a player is true at every
moment, and it does not matter when their client changes over. These *mirrored* things are read-only; the neighbour `put`s them beside its own. Ids are the same everywhere:
people are 1 to 2^24-1, what a zone makes itself is `zone << 24 | n`. When the link breaks, its mirrored things go.

**Handing over.** A player is a row in a store, `uid -> (epoch, place, record)`, with place `Here`, `Given(to)` or `Gone(to)`. The epoch grows by one at each move.
Each step is *one* write in *one* store (the row, and the count below), so no transaction ever spans two processes.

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

**Copies of different age.** All this holds as long as no store goes back in time. A zone that starts on an older copy of its store than its neighbours have would double those who left it since, and lose those who came. So each zone counts, for each other
zone, whom it gave there, of whom it knows that they arrived, and whom it took from there; a count is part of the same write as the player's row. These counts are the first thing two zones tell each other.
"Taken there" can never be more than "given here", nor "known to have arrived" more than "taken there", whoever crashed when: if it is, one store is older, the road stays closed, and both logs say which. Two copies between which nobody crossed fit together, as they should.
What it cannot see: a copy of *all* zones from one moment while they ran, in which somebody was just on the way, and a zone with no road to the one that is too old. So the rule stays: copy with all zones stopped.

**The connection.** Weighed: a *front process* that keeps the connection, against a client that *opens the next session early*. The front needs no change in clients and hides the zones,
but every byte passes one more process and is sealed twice, its death throws everybody out, and it has to learn of each handover at the right moment: a third party in
the table above. **Chosen: the early session.** It costs each zone an address the client can reach, and gives a rule with no gap: *A hands nobody over whose client does not already
stand in B* (`Ready` says so). A client that cannot reach B stays in A, whole. The switch itself is a choice between two open sessions: the client sends its inputs to all it has open, and
believes the zone that says `Yours` with the highest epoch. Views of others change over within half a second, because two zones show them a moment apart.
A client that is still connected where its player is gone is told every second where to go (that zone may have died before it could greet them), and dropped after ten. A **ticket** (uid, epoch, zone, time, keyed BLAKE3 with the realm's key) opens a session without a login, once, within two minutes; each zone remembers those that were used for as long as they would be good (not over a restart).
Logging in is the same thing: the desk checks the password and gives a ticket for the zone of the last known place; a zone where they are `Gone` gives a ticket onwards, always
to a higher epoch, so the chase ends. The zone one plays in also gives a ticket back to itself, renewed every 30 s: after a crash the client goes straight there, not by all the zones it has crossed since it logged in. All zones have the same `ServerKey`, so a client pins one.

`zones.send_away(uid, seconds)` ends a player's sessions in all zones and keeps them out, for at least as long as a ticket of theirs could be good; a zone that is down hears of it when its road opens. For longer, `Land.login` says no.

**One input a tick.** A zone takes one input of each player per tick, however many they send. After a border it takes two in some ticks, exactly as often as they missed one: `Give` says for how many ticks nobody moved them, and to those
come the ticks in the three seconds after for which their input was still on its way, because two zones tick at different moments; 20 at most.

**Standing on the line.** Hands over only `hold` (3 m) *outside* the old rectangle and inside another, so going back takes 6 m and a new decision. Seats are asked for within `early` (30 m) and given back 10 m
further off. Where the neighbour is down, full or not ready, the player is stopped at `hold`: a closed road.
A zone holds up to 256 seats for the people of each other zone. When they are all taken, only those who stand at the border itself ask, and take the seat held longest by somebody who does not (after 2 s; after 10 s from anybody). So a crowd near a border closes it for nobody.

**Across a border, in this version.** Works: seeing, talking (`say` to neighbours), and *one-way* deeds such as a hit: `zones.send(id, call, data)` reaches the zone that decides about `id`, once or, if it
dies just then, not at all. A game must not: change a mirrored thing; pay here for something done there; trade (`zones.both_here(a, b)` says whether it may; "step closer" if not); keep a trade or a ride open
while a player leaves (`pack` must close it: what a record does not hold is gone).

**`travel(uid, zone, x, z)`** is the same handover without a border. A new account is a player born at the desk who travels. A dungeon is a zone `apart`; that one for each party is started on demand is not in this version.

**Between processes.** One `net.Session` for each pair, always called by the zone with the higher number, again every second while it is down. Then both prove who they are, before anything else is read:
```
called -> caller   its question, 32 random bytes
caller -> called   its number, H(caller, called, map, session, that question), its own question
called -> caller   H(called, caller, map, session, the caller's question)
```
H is BLAKE3 with a key made from the realm's; `session` is a hash over the first two keys of this session, which only its two ends have. So a letter fits one session, one direction and one pair, and whoever stands between two zones or
calls both can carry letters as they like. A road that stands is given up only when a new caller has proven to be that zone; a stranger's call changes nothing. Whoever has `realm.key` *is* the realm: it opens sessions,
makes tickets and proves zones. Only the addresses that the map gives for zones with a higher number are listened to: anybody else is closed as soon as they
are connected, before the encrypted handshake. At most 64 connections that have proven nothing are kept, for at most two seconds; when one more comes the oldest goes. **The link port still belongs behind a firewall**: a flood of new
connections costs time there as anywhere.
A road carries the largest record (256 KB) in one piece; a larger one is refused before anything is written, the player stays, and the log says so. Each says once a second that it is there; after 3 s of silence the road is closed. It opens again by itself.

**How sure this is.** `keeper_tests.blood` walks through *every* moment that can follow from any order, loss, repetition and delay of words, any writes not yet on disk, and either
side dying anywhere: one player and two zones with two deaths, or with three moves; three zones; two players who trade and cross. In each moment: one place per player, all coins there, nobody playing twice, and the counts of two zones
differ by exactly those who are on the way, so no road stays closed for nothing; and from each, when the trouble ends, everybody arrives. Of twelve deliberate mistakes in the protocol it found eleven; the twelfth did no harm (tried before the counts were added).
`zones_tests.blood` plays the whole with simulated sessions, `links_tests.blood` the roads over real sockets, among them somebody who has the sessions' key and carries letters between two zones. `tools/test/zones.sh` runs five real processes, kills them with -9, and audits the books; what it measured is in [README.md](README.md).

**Needed from the others.** Nothing changes for a game with one process. A row per player, `zone/UID`; what a game keeps elsewhere in the store does not travel, only what `pack` gives.
- `store`: is saved at once while somebody stands at a border and waits for it (one or two ticks), else once a second, as in a world of one zone: with 1,000 records changing in each tick, saving every tick writes 8.2 MB/s, once a second 0.2.
- `crowd`: `Client.follow(mut next, old)`, `Server.used(uid)`, `Server.adopt(uid, used)`, `Server.behind(uid)`. They stand in `zones.blood` now and reach into fields; if those change, `zones_tests.blood` fails.
- `net`: `Session.binding()`, a hash over the handshake. `links.blood` makes it from the first keys, which it takes the moment the session opens.
- `ws`: `ServerDesc.allow: Vec<u64>`, addresses as `ws.address` gives them, empty for everybody, looked at in `Server.accept` right after `peer_addr` and before `make_room`. Then a stranger costs a link port no greeting and no place;
  now they are closed one step later, in `links.blood`.
- `accounts`: a zone refuses to start with them. The store of accounts would be the desk's, and names, bans and roles would have to reach the other zones.
- `tools/test.mjs`: a line for `tools/test/zones.sh walk 48 25` and `kill 48 45`, about a minute with the builds.

## Next, after 0.2
- `Visit` in a package of its own. Today `realm` depends on `rhi` for it, so a server links the graphics frameworks on macOS, and a client that uses
  nothing but `Visit` has to grant the server's whole list of capabilities. The zones' player side has to move with it.
