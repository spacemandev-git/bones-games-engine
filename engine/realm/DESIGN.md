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
| accounts and saving | `engine/realm/store.blood`, `accounts.blood`, `names.blood`, `pass.blood`, `limits.blood`, `kept.blood` | store |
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
pub fn Session.moved(mut s: Session)              // packets now go to another address: start gently there
pub fn session_id(packet: [u8]) -> u32            // which session a packet is for; 0: none yet, ask the Porter
// The server's first answer keeps no state and is no larger than the question (cookie), so forged senders cost nothing.
pub struct PorterDesc { game, version, half_open = 4096, per_second = 1000, limits: Limits }
pub struct Porter { .. }                          // the server's door: secret key, cookies, versions
pub fn Porter.new(d: PorterDesc, secret: [u8; 32], entropy: [u8; 32]) -> Porter
pub fn Porter.answer(mut p: Porter, now: u64, from: u64, packet: [u8]) -> Answer    // .Reply(bytes) | .Welcome { session, hello } | .Drop

// realm/serve.blood
pub trait World {
    /// Someone wants in. `hello` is what the game's client sent (a login, a name). Give their id (not 0), or say why not, in words for them.
    fn admit(mut w: Self, hello: [u8]) -> Result<u32, str>;
    fn enter(mut w: Self, mut s: net.Server, uid: u32);
    fn leave(mut w: Self, mut s: net.Server, uid: u32);
    fn mail(mut w: Self, mut s: net.Server, uid: u32, m: net.Mail);
    /// One step. Inputs from `s.input(uid)`, results with `s.put`, what each sees with `s.look`, words with `s.tell(uid, call, data, reliable)`.
    fn tick(mut w: Self, mut s: net.Server, tick: u32);
    // The rest may be left out; it is asked of realms with `RealmDesc.accounts` or `RealmDesc.keep`.
    fn login(mut w: Self, who: Login) -> Result<u32, str> { .Ok(who.uid) }   // instead of `admit`: they have shown who they are
    fn begin(mut w: Self, mut store: Store) {}                               // once, before the first tick: read what was kept
    fn keep(mut w: Self, mut store: Store) {}                                // after every tick: what is set here is saved together or not at all
    fn wishes(mut w: Self) -> Vec<Wish> { [] }                               // after every tick: .Away, .Ban, .Role
}
pub struct RealmDesc { game, version, port, tick_rate = 20, players = 2000, server: net.ServerDesc, per_address, data = "realm-data", .. }
pub fn serve<W: World>(d: RealmDesc, mut w: W) -> u8     // until told to stop (SIGTERM: closes the door, saves, says goodbye); the exit status

// realm/visit.blood: the player's side; native and browser
let v = realm.Visit.open("ws://127.0.0.1:47900", key, "market", 1, hello)   // udp://… natively; wss:// in browsers
v.pump(now); v.client.drive(mut me, id, input); v.client.sample(id); v.tell(call, data, reliable); v.mail; v.flush(now); v.state()
```
How it stands in `mmo` now (`games/realm_demo` is the smallest world, `games/realm_visitor` walks in it):
- Blood's traits are pure, so a `World` reaches no files, clocks or threads: it changes the `Store` that `keep` is given, and `serve` does the rest.
- Only the `entry` of a package may `provide { std.sys.Host }`, and whoever uses `rhi` links the graphics library: a server is a package of its own, `provide { std.sys.Host, std.os.Libc, std.tasks.PoolTasks } { realm.serve(desc, mut world) }`.
- `serve` reads `--port --lan --players --per-address --data --stats --json`, or `REALM_PORT` and so on. `--players` and `--per-address` go up to 60,000.
- `--stats FILE` appends every second `tick players late sent received | µs of each tick | µs summed: receive and open, World.tick, snapshots, seal and send`. Late: begun more than 5 ms after its time.
- The same id admitted twice: the new one wins; the world sees `leave`, then `enter`; the old one is told so.
- One session packet is one UDP packet, or one binary WebSocket message. Calls from 65000 are ours: 65530 snapshot, 65531 inputs (`Client.report`), and
  65529, the gate's word to a visitor, reliable: byte 0 how (0 in, 1 no, 2 not now, 3 the server stops, 4 came in elsewhere), then for 0 the id (u32) and ticks a second (u8), else words. The hello goes with the handshake.
- A visitor's program: `v.pump(now)`, then `for _ in 0..v.steps() { v.client.drive(mut me, v.uid, input) }`, `v.flush(now)`. `v.uid` is who we are, `v.words()` the state for the player.

### A packet arrives at the server
```blood
let id = net.session_id(packet)
if sessions has id { if s.receive(now, packet) && from != route(id) && s.newest() { set route(id) = from; s.moved() } }
else { match porter.answer(now, from, packet) { .Reply(b) => send(from, b), .Welcome { session, hello } => admit, or session.close(why), .Drop => {} } }
```
### Coming back
There is no ticket to hand out and none to steal: a session *is* its number and its keys, and not the address or socket it came through.
Every packet carries the number, and only who holds the keys can seal one. So a player whose address changed, or whose WebSocket broke and was
dialled again, just goes on sending the same `Session` through the new way. The gate finds it by `session_id`, sees that the packet is real and the
newest, and answers there from now on. Nothing that was told reliably is lost or comes twice.
- A session stays for `Limits.patience` (20 s) of silence. While the other end is silent it sends about one small packet a second, not the world.
- `moved` starts the speed anew and sends at most three times what came from the new address until that address has confirmed something sent
  there: nobody can point a server's stream at a stranger with a copied packet.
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
// needs { std.sys.Net, std.sys.Poll, std.sys.Clock, std.sys.Random, std.sys.Dns, std.os.Libc }; Dep { name: "ws", caps: [.Net, .Clock, .Random], allow_ffi: true }
```

```blood
// realm/store.blood (stands; README.md shows the loop around it)
pub fn save(d: StoreDesc, desk: Desk)                      // the saving thread; `serve` forks it
pub fn Store.start(d, desk) -> Store fails { Trouble };  .get(key) -> Option<[u8]>;  .set(key, bytes);  .remove(key);  .each(prefix, f)
pub fn Store.pump(mut s, desk, now)                        // `serve`: after every tick
pub fn Store.stop(mut s, d, desk) fails { Trouble }        // `serve`: at the end

// realm/accounts.blood: who comes in. Pure: time comes in with `at`, chance from the threads. `serve` (kept.blood) runs it.
pub struct Login { uid: u32, name: str, guest: bool, fresh: bool, role: Role, extra: Vec<u8> }   // extra: the game's own hello
pub fn Accounts.at(mut a, now, wall);  .ask(mut a, mut store, desk, conn, address, mark, hello)  // a session was welcomed. Never waits
fn Accounts.answers(mut a, mut store, desk) -> Vec<(conn, .In { who, ticket } | .No(why) | .Later(why))>
pub fn check_passwords(d: AccountsDesc, desk: LoginDesk);  pub fn check_keys(desk: LoginDesk)      // threads

// realm/pass.blood, visit.blood: the player's side
pub enum Pass { Guest { name }, Password { name, password, fresh }, Change { name, password, wish }, Key { seed, name }, Ticket { ticket } }
pub fn Visit.open_as(url, key, game, version, move pass: Pass, extra: [u8]) -> Visit    // then `v.name`, and `v.ticket` to keep for next time
```
**How a login and a tick stay apart.** A password costs about 15 ms of Argon2id, so its answer cannot be there when the session is welcomed. The
gate keeps such a visitor (`Guest.asked`) without a place in the world. Every tick begins with `Gate.ask`: it hands new hellos to `Accounts.ask`,
which answers guests and tickets at once and gives passwords and signatures to threads through two bounded queues, and takes the answers that are there. Who
is let in gets a `Guest.login` and goes through `Gate.admit` like everybody, where `World.login` takes the place of `World.admit`. So a World never
waits and never sees a password, a world without accounts notices nothing, and taking over from an older connection stays as it was.

**One tick with a store:** answers and new hellos, mail and `tick`, `wishes`, `keep`, then `store.pump`. An account, what the world set for it and what was traded
in that tick are one transaction.

**What is signed.** `Session.caller` is the passing key of whoever called: the same at both ends, never the same twice. A key login signs it together with the
server's key, so a server that a player visits can use the signature neither elsewhere nor later.

**`GATE_IN`** carries after the id and the rate, for realms with accounts: the length of a new ticket (u8, may be 0), the ticket, the name.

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
- Until a neighbour's part exists, work against a small stand-in in your tests with the agreed names.
