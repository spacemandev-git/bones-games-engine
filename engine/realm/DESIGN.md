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
