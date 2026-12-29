# realm: one shared world for many players

For games whose world runs on a server of its own and is shared by hundreds or thousands. The server decides everything, players send
inputs and wishes. Native games come over UDP, browsers and strict networks over WebSocket, on one port number; every connection is encrypted
between the game and the server. For up to 16 players without a server, take `net.Room` ([net](../net/README.md)).

```sh
tools/bones new my_world --kind world && tools/bones run my_world --window                # a small game to begin from, with its server
tools/blood build plaza_server.main -o build/plaza-server && build/plaza-server       # prints its key
REALM_KEY=… tools/blood run realm_visitor.main                                              # a window into it; start several
```

## A world
[games/realm_demo](../../games/realm_demo/world.blood) is a whole one in under 80 lines: people walk, talk to those nearby, and come back to where they
were. A server is a package of its own that opens no window. Its `package.blood` is best copied from there.

```blood
namespace town.server
pub fn main() -> u8 {
    provide { std.sys.Host, std.os.Libc, std.tasks.PoolTasks } {
        let town = Town {}
        // Bit 4 of an input is a press, here a dash: see below.
        realm.serve(realm.RealmDesc { game: "town", server: net.ServerDesc { fields: 2, radius: 60.0, presses: 16 } }, mut town)
    }
}
impl realm.World for Town {
    fn open(mut t: Town, mut store: realm.Store) { .. }                         // may be left out: once, before the first visitor
    fn admit(mut t: Town, mut store: realm.Store, who: realm.Login) -> Result<u32, str> { .. }      // their id, or why not
    fn enter(mut t: Town, mut s: net.Server, mut store: realm.Store, uid: u32) { .. }
    fn leave(mut t: Town, mut s: net.Server, mut store: realm.Store, uid: u32) { .. s.remove(uid) }
    fn mail(mut t: Town, mut s: net.Server, mut store: realm.Store, uid: u32, m: net.Mail) { .. }   // words and wishes: believe nothing
    fn tick(mut t: Town, mut s: net.Server, mut store: realm.Store, tick: u32) {                    // 20 times a second
        for p in mut t.people {
            net.Mover.step(mut p.at, s.input(p.uid) ?? 0)
            s.put(p.uid, 1, p.uid, p.at.x, p.at.z, [net.quant(p.at.x, 0.01), net.quant(p.at.z, 0.01)])   // what others see of them
            s.look(p.uid, p.at.x, p.at.z)                                                                // from where they look
        }
    }
}
```
- **Name your presses.** `net.ServerDesc.presses` holds the bits of an input that mean a press: jump, hit, dash. When a connection stutters and too many
  inputs wait, some are left out, and only the bits named here move on to the next one. It is 0 unless you set it, and then a press can get lost. The server says so in its log when that may have happened.
- **Ids.** `admit` gives the id under which the world knows somebody. As a rule return `who.uid` unchanged. Another number is allowed, for a guest or a
  second character: not 0, and one person's alone. Whoever comes in under an id that is in the world takes its place: `leave`, then `enter`, and the older connection is told so and ended.
- **Who they are.** With `RealmDesc.accounts` (below) `who` has been checked. Without it `who.uid` is 0, and what the game's client sent along lies unread in
  `who.extra`: whoever sends a name is not thereby its owner, so keep nothing of value under it.
- **Limits of your own.** `who.place` is one number for everybody who calls from the same address, until the server starts again; it does not tell the address. Guests come
  back as somebody new, so count a guest's chat by `place`, not by `uid`.
- **Talking to many.** `s.tell(uid, call, data, true)` arrives once and in order; without `true` it may get lost. Tell those near, never everybody: a thousand who talk to
  a thousand are a million words. Whoever's line fills up with reliable words is taken for too slow and has to leave. What must not be missed goes by `tell`, not by `put`: a number that changes twice between two snapshots is seen once.
- **Shape.** `net.Shape` says how large numbers get, which are `rare` and which must be seen `soon`. It saves bytes, and shows actions with the next snapshot: [net](../net/README.md).
- **Hits and secrets.** `s.hull(kind, ..)` and `s.shot` judge a shot by what the shooter's screen showed; `net.Field { to: .Owner }`, `net.Place.key` and `s.hide` keep from a player what they may not know: [net](../net/README.md).
- **Traits are pure.** A `World` reaches no files, clocks or sockets. Hand work for them to the program around it.
- **Rules in a package of their own** (so that the client has them too) cannot implement `World` there without depending on `realm`, and Blood implements a trait only beside the trait
  or the type. Wrap them in the server's package: `pub struct Town { rules: town_rules.Town }`, and implement `World` for that.
- `Realm.open` and `Realm.turn(mut world, mut store)` are `serve` without its loop, for tests and for games that host; `Realm.accounts` and `Realm.logins` belong to it when there are accounts.

## A player
```blood
let v = realm.Visit.open("udp://203.0.113.5:24700", key, "town", 1, hello)   // key: what the server printed; hello: up to 1,024 bytes of yours
// each frame:
v.pump(now)
for _ in 0..v.steps() { v.client.drive(mut me, v.uid, input) }               // one input for each tick; `me` moves at once and is corrected
for e in v.client.present() { if v.client.sample(e.0) is .Some(f) { draw(e.0, f) } }
for m in std.mem.take(mut v.mail) { heard(m) }
v.flush(now)
```
`v.state()` and `v.words()` say how it stands, in words for the player. When UDP is not answered it goes on over WebSocket by itself; when the address changes or the socket breaks the
session goes on and nobody in the world notices; when the server begins again it comes back. In browsers `udp://` means `ws://`, and pages of `https://` need `wss://`.
A browser gets a **direct line** beside its WebSocket by itself (see [below](#direct-lines-for-browsers)); `v.direct()` says whether it goes by UDP or such a line just now.
Others are shown two snapshots and two ticks late, by what the server says about its snapshots; a `net.ClientDesc` as the last argument changes that. `v.leave(now)` says goodbye.
The key belongs in your game: with it, nobody else can pose as your server.
- **A sign when the server is silent**: `if v.silent() > 1000 { … }`, for `ping` stands still meanwhile. **A bad line at home**: `v.weather(net.Weather.parse(app.env("BONES_LAG") ?? ""))` before the first `pump`, then `BONES_LAG="120 20 5 1"` (ms there and back, jitter, % lost, % twice), over every kind of line.
- `v.number` says beside the words why somebody is out, `NO_WRONG` and the others of `reasons.blood`, or a number of your world's own from 1000 on (`World.number`): for games in other languages.
- **A no that will pass** is named in `later`, and the player's game tries again by itself: `fn later(w: Town, why: str) -> bool { why == FULL }`. A world with ids of its own says in `known` who somebody is, so that whoever takes over from themselves gets in when it is full: `fn known(w: Town, store: realm.Store, who: realm.Login) -> u32 { id_of(store, who) }`.
- **The time of day** is `store.now`, seconds since 1970, never a clock: a recording has it and plays it again.

## Running it
| Flag | Environment | |
|---|---|---|
| `--port 24700` | `REALM_PORT` | UDP and TCP |
| `--lan` | `REALM_LAN=1` | listen on every network; without it only this machine gets in |
| `--players 2000` | `REALM_PLAYERS` | in the world at once, up to 60,000 |
| `--per-address 32` | `REALM_PER_ADDRESS` | visitors from one address; raise it for a school or an event |
| `--snapshot-every 1` | `REALM_SNAPSHOT_EVERY` | ticks from one snapshot to the next. 2 saves bytes and work, and others are seen up to a tick later |
| `--data realm-data` | `REALM_DATA` | folder of the key and the world, readable by its owner only |
| `--origins https://play.example.org` | `REALM_ORIGINS` | web pages that may connect, with commas between them. Keeps other people's pages away, not native games or programs: for those `World.admit` |
| `--proxy X-Forwarded-For`, `--proxy-from 172.16.0.0/12` | `REALM_PROXY`, `REALM_PROXY_FROM` | believe this header about who is calling, from these IPv4 addresses and ranges only, or from `any` when nobody but the proxy reaches the port |
| `--proxy-skip 1` | `REALM_PROXY_SKIP` | so many addresses at the end of the header are further proxies of yours |
| `--tcp-bind WHERE`, `--udp-bind WHERE` | `REALM_TCP_BIND`, `REALM_UDP_BIND` | an address or a name for each, for hosts that want UDP on one of its own |
| `--site-keys KEY` | `REALM_SITE_KEYS` | the public key of the site whose accounts come in, see [below](#accounts-of-a-site) |
| `--address WHERE` | `REALM_ADDRESS` | where browsers reach the UDP port: an address or a name (`:PORT` when it is another), `stun:NAME:PORT` to ask, `none` for WebSockets only. Without it: this machine's own public addresses |
| `--record FOLDER`, `--record-words` | `REALM_RECORD`, `REALM_RECORD_WORDS=1` | write down what goes into the world, to find a fault later: [below](#a-recording-to-find-a-fault). Off by default |
| `--tell http://127.0.0.1:4318` | `REALM_TELL` | tell a Collector of OpenTelemetry how the server does: [below](#numbers-from-the-server-for-a-collector). Off by default |
| `--stats FILE`, `--json` | `REALM_STATS`, `REALM_JSON=1` | numbers for machines, see below |

The first start makes `realm-data/server.key` and prints its public part. **Keep a copy of that file:** with another key no game that is already out there gets in.
Every 10 s the server writes a line about itself, on `SIGUSR1` one as JSON. `--stats` appends each second: `tick players late sent received | µs of each tick | µs summed: receive and open, World.tick, snapshots, seal and send | sums since the start`. Those are eleven: packets lost, of these wrongly thought so, silences waited out and messages left out, by UDP and then by WebSocket; UDP packets the system did not take, packets beyond what one may send, UDP packets the system took only when asked again. The saving thread writes the line, so a busy disk does not hold up the world. A last part has its reasons, `error number:times`;
late are ticks that began more than 5 ms after their time. `SIGTERM` closes the door, lets everybody leave the world, saves, says goodbye and ends with 0. **What works on several threads before `serve`** (`par`, `nav`) goes into `realm.prepare() { … }`, or such a thread takes the signal and the program ends unsaved; `serve` warns of it on Linux, and from 0.11 on it will not start then.
When it speaks of UDP packets that the system did not take, players see stutters: give the system larger buffers for sockets.
While the disk refuses, or is a minute behind, nobody new is let in; the others play on.

A service for systemd, `/etc/systemd/system/plaza.service`:
```ini
[Unit]
Description=Plaza, a shared world
Wants=network-online.target
After=network-online.target

[Service]
ExecStart=/usr/local/bin/plaza-server --lan --data %S/plaza
DynamicUser=yes
StateDirectory=plaza
StateDirectoryMode=0700
UMask=0077
Restart=on-failure
RestartSec=2
TimeoutStopSec=60
LimitNOFILE=65536
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
CapabilityBoundingSet=

[Install]
WantedBy=multi-user.target
```
**A container**: `tools/bones pack plaza --server` makes the server alone, without the renderer: one file of 3 to 4 MB that needs nothing of the machine, with `realm-data`, a Dockerfile and a README. A server that draws does not build so. Use the host's network: behind Docker's own, visitors may all seem to come from one address, and browsers need `--address` for a direct line.
```sh
tools/bones pack plaza --server && docker build -t plaza build/release/plaza-server
docker run --network host --stop-timeout 60 --ulimit nofile=65536 -v plaza:/data plaza
```
- **A word to everybody inside**: `build/realm-data say realm-data/world "Update in 5 minutes"`; the folder is the one with the file `about` in it, each zone has its own. Players see it for half a minute in `v.words()`, or alone in `v.notice`. All else about people wants the server stopped, some two seconds, and everybody comes back to their place.
- **For browsers on `https://` pages** put a TLS proxy before it (the server speaks `ws://` only): `play.example.org { reverse_proxy 127.0.0.1:24700 }` in Caddy, and `--proxy X-Forwarded-For`.
  Leave UDP open past the proxy, for native games and for the direct lines of browsers: start it with `--lan` and let only UDP through the firewall to that port.
- **On Linux with a firewall** raise `net.netfilter.nf_conntrack_max`: a flood of connections fills that table before the server sees any of it, and then the whole machine loses packets ([ws](../ws/README.md)).
- **A new version of the game:** raise `RealmDesc.version`. Older games are told that they are another version, and ask again now and then.

### Direct lines for browsers
A WebSocket hands over everything in order, so one lost packet holds up all that come after it. Once a browser is in the world, it also opens a WebRTC data channel to the server's **UDP port, the one native games use**, and its
session moves there. The WebSocket stays open: after a second without a word everything goes over it again, and a new line is tried after 5 s, later more rarely. Nobody leaves the world for that and no input counts twice.
Games change nothing. The first words of the server say what it found; `--json` counts `direct`, the lines that stand.

| Your server | What to do |
|---|---|
| has a public IPv4 address of its own (most rented machines) | `--lan`, and let UDP through the firewall |
| at home or in an office, behind a router | forward the UDP port to it, and `--address stun:stun.example.org:3478` (that server learns your address; it is asked once a minute, so a new address at night does no harm) or `--address my-name.example.org` (looked up once, at the start). When the router gives it another port outside: `NAME:PORT` |
| in a container with a network of its own, or in a cloud that maps addresses | publish the port for UDP as well (`-p 24700:24700 -p 24700:24700/udp`), and `--address` with the address of the machine outside |
| only behind a proxy or a tunnel that passes no UDP | nothing: browsers stay on the WebSocket. `--address none` saves them the attempt |
| you do not want it | `--address none` |

A wrong address does no harm: whoever does not get through within 12 s stays on the WebSocket, and asks again half a minute later, then more and more rarely. A server without a public address tells its private ones only to visitors
from private networks. IPv4 only. In code: `RealmDesc.address`, and `RealmDesc.stun` for whom to ask when neither the owner nor the machine knows an address.

### Numbers from the server, for a Collector
How long do ticks take in the evening, when did the disk get slow, how many were here last week? With `--tell` the server tells it to a [Collector](https://opentelemetry.io/docs/collector/) of OpenTelemetry, which keeps it or passes it on. Off unless you ask for it, and then costs next to nothing ([measured](#measured)).
```sh
build/plaza-server --lan --tell http://127.0.0.1:4318
```
| Name | What |
|---|---|
| `realm.tick`, `realm.late` | milliseconds of work for a tick, as a spread; ticks that began more than 5 ms late |
| `realm.players`, `realm.refused` | players in the world; visitors turned away, for whatever reason |
| `realm.sent`, `realm.received`, `realm.lost` | bytes, without the heads of IP, UDP and TCP; packets lost over UDP |
| `realm.save`, `realm.unsaved` | milliseconds from the handover of a save until it is on the disk, with all tries; tries that the disk refused |
| `realm.login`, `realm.login.check` | from the handshake into the world; the part of it until it was known who they are |
| `realm.journey`, `realm.roads` | with [zones](ZONES.md): how long until the other zone has somebody for sure; neighbours that can be reached |
| `realm.trouble` | an error, once when it begins, with its `kind`: `disk`, `disk_slow`, `unsaved` (at the end), `clock` (went back), `road` (closed), `network` |

A name that is missing was never above 0. One login, one save and one change of zone in 100 also comes as a trace.
- **Nothing about players**: no names, numbers of accounts or players, chat, addresses or paths, and no sentence of the log, for that can hold any of them. What does go along is the name and version of your game and a number for this run of the server.
- **Only near**: this machine or a network of your own (`10.…`, `172.16.…` to `172.31.…`, `192.168.…`, `100.64.…` to `100.127.…`), by address or name, in plain HTTP. Any other address is refused at the start. To send it further, let the Collector do that: it has TLS and passwords.
- **It never holds up the world.** A thread of its own carries the letters, one at a time, for at most 3 s each. When nobody takes them the log says so once, some wait, and what is too much is left out. The sums run on, so nothing is missing in them later. At its end the server waits up to half a second for the last letter.
- In code it is `RealmDesc.tell`. A replay tells nothing.

**A Collector that writes files.** One program, [`otelcol`](https://github.com/open-telemetry/opentelemetry-collector-releases/releases), beside the server and with a user of its own. Save this as `plaza.yaml` and start `otelcol --config plaza.yaml`:
```yaml
receivers:
  otlp: { protocols: { http: { endpoint: "127.0.0.1:4318" } } }
exporters:
  file:
    path: plaza.jsonl
    rotation: { max_megabytes: 100, max_days: 30, max_backups: 10 }
service:
  telemetry: { metrics: { level: none } }
  pipelines:
    metrics: { receivers: [otlp], exporters: [file] }
    logs: { receivers: [otlp], exporters: [file] }
    traces: { receivers: [otlp], exporters: [file] }
```
Each line of `plaza.jsonl` is one letter. It listens on this machine only, so open no port for it. In a container the server reaches it by its name, `--tell http://collector:4318`; the Collector then listens on `0.0.0.0:4318`, and that port is not published.

### A recording, to find a fault
"Yesterday evening everybody's gold was gone" cannot be found by trying. With `--record FOLDER` the server writes down what goes into the world, and the same program plays it again, without sockets and hundreds of times as fast:
```sh
build/plaza-server --lan --record film                                   # as always, and it records
build/plaza-server --replay film                                         # the last run again, held against the recording tick by tick
build/plaza-server --replay film --replay-to 81234 --replay-near         # only up to that tick, from the last whole state before it
build/plaza-server --replay film --replay-thing 17                       # what thing 17 looked like whenever it changed (a wrong number names those there are); --replay-json for programs
```
In the folder are the inputs of each tick, who came and went, their messages, the store as it was at the start, and for each tick a check of all that `put` showed, of what was saved and, with `--record-words`, of what was told to players. If the replay comes out otherwise, it stops
at the first tick that does, and says what: `tick 217: thing 3: number 0: 48113 in the recording, 71020 now` (exit status 3). Number 0 is the first of the `put`. When many things differ at once, only their numbers are named.
- **It only works for a world that always does the same with the same inputs.** The usual culprits are a clock (`std.perf.now_ns` too), chance that is not the world's own, and a world that begins otherwise each time. Draw a seed in `open` and keep it in the store. Play
  it twice: when `now` is another number the second time, it is a clock or chance; when it is the same, this program is not the one that recorded.
- **To begin in the middle** the world must be able to give all it knows: `fn save(w: Town) -> Vec<u8> { net.packed(w) }` and `fn load(mut w: Town, b: [u8]) -> bool { w = net.unpacked<Town>(b) ?? return false; true }`, for data that derives `bind.Pack`. The
  server asks every five minutes, and the replay notices when `save` leaves something out. Without it a recording is kept from the start, and ends when it is full.
- **How much is kept:** the last 60 minutes and 500 MB (`--record-minutes`, `--record-mb`), older runs for 7 days (`--record-days`); they are deleted when the server starts or a new part begins. When the disk is full or too slow, the recording ends and the world goes on. After a crash all but the last second or two is there.
- **It is data about people**: who was where and did what. The folder can be read by its owner only. Say in your privacy notice that you record, for how long and why, and do not leave it on without need. Addresses, passwords, keys, tickets and everything else that `realm` keeps about accounts are
  never in it. Names, messages and records of the store are left out too, unless you start it with `--record-words`: the world then gets zeros of the same length when it is played, and the replay says how many, for what comes after may differ for that reason alone.
  A game can say better what is harmless, and must cut out secrets of its own:
```blood
    fn record(t: Town, what: realm.Piece, mut data: Vec<u8>, words: bool) -> bool {
        match what {
            .Word { call } => words || call != SAY          // wishes always, chat only by the owner's word
            .Row { key } => words || key.starts_with("house/")
            _ => words                                      // the hello of who comes in, and what `save` gave
        }
    }
```
- **A test out of it:** put the one `.rec` file with the fault beside your tests, open it with `realm.Replay.open`, and `step` through it.
- Take inputs in `tick` and nowhere else, or they are not in the recording. Worlds of several [zones](ZONES.md) cannot be recorded yet, nor can what a program around the world puts into it from outside.

**What it costs:** 1,000 players who walk, wave and talk: 376 KB for 51 seconds, 26 MB an hour; 0.05 to 0.2 ms of a tick, no difference in the server's processor; played again in 0.12 s. If all of them turned with the mouse all the time, it would be 226 MB an hour (reckoned up from 300 players in 10 s). [start_world](../../games/start_world) with 40 players of its crowd: 60 KB in 26 s, 9 µs a tick.

## Measured
With [tools/swarm](../../tools/swarm/README.md): real encrypted connections over loopback, half UDP and half WebSocket, on a machine with 24 cores that other work kept busy
at the same time. Times are mostly waiting for a core; bytes and errors do not suffer from that. A snapshot in every tick, 20 ticks a second, 8 s each.

| | 1,000 players, spread out | 500 players in one square of 40 m |
|---|---|---|
| machine busy, load | 76 %, 43 | 92 %, 46 |
| tick, half and 99 % | 6.5, 45.6 ms | 19.6, 54.9 ms |
| server | 0.31 of a core, 41 MB | 0.53 of a core, 62 MB |
| to each player, half and 99 % | 2.4, 2.9 KB/s | 16.4, 18.6 KB/s |
| a neighbour's action is seen after, half and 99 % | 88, 140 ms | 102, 256 ms |
| shown something wrong, lost words or presses | none | none |

A thousand browsers on direct lines took 0.35 of a core, on their WebSockets 0.34, on UDP 0.24. What the line does for them, on a way of 100 ms there and back with 5 % of the packets lost: half of their inputs count
within 142 ms instead of 267, and nothing stands still ([all of it](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/notes/next/net/line.md)).

`--tell` with 500 players and a Collector on the same machine: 2 to 4 µs a tick in the middle, 24 µs in the worst of 1,060 ticks, in which a letter was written; the processor time of the server was the same with and without (3.7 s in 36 s). Without `--tell` it is one question a tick.

`--snapshot-every 2` saves traffic, not much work: it is not the way to more players. Saving is measured below: a power cut costs about a second, and 1,200 kills at random moments halved no trade.

## Limits against strangers
| What they can make grow | Default | Beyond it |
|---|---|---|
| people in the world | `players` 2,000 | told that it is full; their game asks again by itself |
| visitors from one address, UDP and WebSocket together | `per_address` 32 | told so, counted as `crowded` |
| packets that ask for a handshake | an address first has to say back a number | no memory is kept for whoever does not, and the answer is no larger than the question |
| handshakes | a sixteenth of each tick, 56 a tick at most, on all cores | they stand in a line of 4,096 (1.5 MB), whose address asked least lately first; every fourth place goes to whoever has waited longest |
| newcomers let in | 64 a tick | they ask again |
| packets of one visitor for one tick | 64, and 64 KB | dropped |
| packets that name somebody's session from elsewhere | 8 a tick, a share of their own | dropped; the player loses nothing |
| what is sent to an address that has not answered | three times what came from it | waits |
| words to the world | `words` 20 a second, `word_bytes` 16 KB, twice that at once | they wait; with 512 waiting the visitor is sent away |
| one word; words not read yet | `limits`: 64 KB; 256 KB | the session ends; it comes again later |
| words that wait for a visitor whose line is slow | `limits.waiting` 512 KB | sent away, counted as `slow` |
| silence | 2 s, 20 s | no more snapshots, out of the world |
| a WebSocket that belongs to nobody | 10 s | hung up on |
| direct lines | one for each visitor, and another after 2 s at the earliest; 16 begin in one step | the card is not answered, their game asks again later |
| what goes to an address that a line was asked for | nothing to one that only a card names; to one that writes, as many bytes as came, until it has shown that it knows the password | waits |
| what waits on one direct line | 256 KB, one message 4 KB, 128 KB of unfinished ones | dropped |
| a direct line in somebody else's name | none: a line carries only the session that asked for it | dropped, counted as `nonsense` |

Tests: `gate_tests.blood`, `rude_tests.blood`, `visit_tests.blood`, `engine/net/rude_tests.blood`; [swarm](../../tools/swarm/README.md) sends 16 kinds of hostile clients beside honest players over real sockets.
How it works inside: [INSIDE.md](INSIDE.md). The sockets have limits of their own: [ws](../ws/README.md#limits). What the encryption protects and what not: [net](../net/README.md).

## What it does not do
- **It has not met the internet.** Everything was measured over loopback on one machine, with delay and loss acted out by the players. No finished game with real people has run on it.
- The encryption follows a published pattern, but nobody outside has reviewed this code.
- No payment, matchmaking or tools for moderators beyond bans and roles. Nothing sends mail, so a forgotten password needs `realm-data password`.
- One world is one process, and what it does in `tick` runs on one thread; receiving, snapshots and sealing use all cores. Several processes can share one world, which is experimental: [ZONES.md](ZONES.md).
- A crowd on a bad line stutters. 1,000 players in one square, 29 % of the UDP packets lost on purpose, a busy machine: 3 % of the walking neighbours were shown where they
  had been more than two ticks before with the usual `budget` of 1000 and the nearest 500, and 25 % with a `budget` of 2400 and all 1,000. Without loss: 0.0 and 0.9 %.
- It does not catch up: ticks that a slow world misses are left out and counted. In a world of one process the inputs that players sent meanwhile are then dropped, so their own figures are put back
  by a step or more after a stall. Worlds of [several zones](ZONES.md) already catch up; one process does not.
- The world is not in charge of cheating in your rules: check every wish in `mail` and `tick`.
- **Direct lines for browsers** were tried with Chromium and Firefox in networks that a computer acted out, not yet with Safari, a real router or a phone. The code under them ([rtc](../rtc/README.md)) nobody has audited; the session's own encryption lies inside.
- No IPv6 and no `wss://` in the server; native games speak `ws://` and UDP only. The packets are encrypted anyway.
- `Visit` lives in the same package as the server, so a client's `package.blood` has to grant what a server needs. The web build does not contain the server's code. On macOS a server links the graphics frameworks.
- Measured on Linux. On macOS with 300 players for some seconds, server and players on one machine: news at least every 63 ms for 99 %, longest wait 252 ms. On Windows a server does not start yet: Blood has no signals there, and `serve` waits for them.

## Zones, a world larger than one process
The world is divided into rectangles, each run by a process of its own, on one machine or several, and players walk from one into the next. `tools/realm-zones.sh` starts four on this machine.
How to write one, what does not work across a border, and what was measured: [ZONES.md](ZONES.md).

Know this before you use them:
- **They are experimental.** Tried with five processes on one machine only.
- **The link ports must never be reachable from the internet.** Put them on a private network or behind a firewall. A zone also hangs up on every address that is not another zone's in the map, but that comes in addition, not instead.
- The clocks of all machines must agree to a second or two, or tickets from one zone to the next are refused.
- `accounts` do not work together with zones yet: a zone refuses to start with them. `login` gets what the client sent as its hello, and decides.
- `z.send_away` is forgotten when all zones start again. A lasting ban has to stand in a record of your game, and `login` has to refuse it.
- A ticket back to a zone is good once, for two minutes. If that zone starts again meanwhile, it has forgotten which were used: a copy of one could work once more in that time.

## Accounts: `accounts.blood`
```blood
realm.serve(realm.RealmDesc { game: "market", accounts: .Some(realm.AccountsDesc {}) }, mut world)      // the server
let v = realm.Visit.open_as(url, key, "market", 1, .Password { name, password, fresh: true }, extra)    // the player: makes the account
```
`World.admit` then hears of people who have shown who they are: `who.uid` is the same person's for ever, `who.role` says what they may do, `who.extra` is what your
client sent beside the pass. `World.wishes()`, which may be left out, gives back what the world wants done about people: `.Away`, `.Ban`, `.Role`.
When somebody takes over from themselves, `leave` for the older connection comes before `admit` for the new one; if `admit` says no, the older one is asked for again. A world without `accounts` and without `known` learns who it is only from `admit`: read their record in `enter`.

| `Pass` | |
|---|---|
| `.Guest { name }` | somebody new each time; nothing is kept. Shown as "Guest 12" or "Alice (guest 12)", which nobody with an account can be called |
| `.Password { name, password, fresh }` | `fresh` makes the account |
| `.Change { name, password, wish }` | comes in with another password from now on; everybody else who is logged in by ticket has to log in again |
| `.Key { seed, name }` | 32 random bytes that the game keeps instead of a password; Ed25519, signed for this server and this connection only |
| `.Signed { note }` | an account of your site: [below](#accounts-of-a-site) |
| `.Ticket { ticket }` | `v.ticket` of the last login with a password: good for 30 days after each use, at most 180 after that login; four for an account |

- `Visit` comes back by ticket on its own, so a password is sent once. A socket that breaks for less than 20 s needs neither: the session goes on.
- `v.log_out()` logs the account out everywhere: all its tickets end, also one that somebody copied, and whoever is in the world with it has to leave.
  Put it into the game's settings. On a stopped server `realm-data logout` does the same; a server's own code calls `realm.log_out(store, uid)`.
- An account that comes in twice: the newer one takes over, also when the world is full.
- Names have 3 to 20 letters of one alphabet (Latin, Greek, Cyrillic, or Han, Kana and Hangul with 2), numbers, and single gaps. Names that look alike are one
  name: Alice, ALlCE, a1ice and Àlice. Invisible letters, combining signs and right to left marks are refused, and so are admin, moderator and the like.
- Passwords are kept as Argon2id (19 MiB, 2 rounds) in the usual text form, tickets as hashes. None of them, and no hello, is ever written to the log.
- While the server is stopped: `realm-data ban`, `unban`, `logout`, `role` (this is how the first admin is made) and `password` for somebody who forgot theirs. Who is meant: the name as the game shows it (`"Alice (7)"`), `account:7`, or `site:u-4711` as your site calls them.
- Behind a proxy set `--proxy`, or everybody has the proxy's address, and with it one share of every limit below and one ban.

### Accounts of a site
Players who are logged in on your site come in with a note that the site signs for one call. The server knows only the site's public key (`AccountsDesc.site_keys`, `--site-keys`).
```blood
let v = realm.Visit.open_as(url, key, "market", 1, .Signed { note: "" }, extra)
if v.wanted() is .Some(k) { q = plat.Ask.start("https://example.org/note?caller=$k") }     // once before each call; `q` begins as plat.Ask.none()
if q.done() is .Some(a) { if a.status == 200 { let _ = v.answer(.Signed { note: a.text() }) } else { let _ = v.no_answer() } }
```
`Note` has the fields, the head of [note.blood](note.blood) how a site signs in Node and what is safe. Whoever has the site's private key can be anybody; another key needs a restart. A ban on the site counts from the next call on. A note makes nobody more than a player unless `AccountsDesc.site_role` says so.

### What a stranger can cost
Every limit has a test that reaches it. "Address" is an IPv4 address or a /64 of IPv6; *n* is `--per-address` (32).

| What | Limit | What it costs at worst, and whom |
|---|---|---|
| passwords being worked out | 2 threads, 64 waiting, 32 of them for people from an address their account knows, 4 from one address | 2 cores and 38 MB. Whoever finds no place is told to come later; `Visit` tries again by itself. From 8 addresses strangers fill their half. 16 fill all of it, when 8 of them have made accounts there: then known addresses do not help either. That lasts some 3 s; to keep it full takes about 490 addresses, by the next row. Tickets and keys need no place |
| signatures being checked | 1 thread, 256 waiting | less than one core |
| tries of passwords from one address | *n*/2+10 at once, then *n*/2 a minute | half a percent of one of the threads. A full school behind one address waits |
| guesses at one name | 10 at once, then one a minute, however many addresses guess | 1,450 guesses a day. Meanwhile its owner cannot log in with the password from a place that is new to the account; ticket, key and known addresses still work |
| the same from an address the account knows | 10 at once, then 12 a minute | who shares the owner's address may guess faster |
| logins of any kind from one address | *n*+8 at once, then *n* in 30 s | |
| accounts from one address | *n*/8+3 at once, then one an hour | |
| accounts made in all | `new_an_hour` 1,000, `most` 200,000 | 0.7 KB of memory each, 17 MB a day. A thousand addresses can use up the hour's accounts for everybody, and all of them in eight days; guests still come in |
| finding out whether a name exists | not hidden: making an account says "taken" | a login does not tell in words, nor in time while all hashes are of one strength. Raise `memory_kib` or `rounds` later, and a wrong password for an account that has not logged in since is answered faster than one for a name that nobody has |
| a copied ticket | 180 days, or until `log_out`, another password or a ban | the account, for that long |
| tables that count all this | 16,384 entries each, beyond that everybody shares one purse | about 0.7 MB each. The limits above fill none of them |
| places in the world | *n* of `--players` for each address | guests need nothing to come in, so 16 addresses fill a world of 500 for everybody who is not inside. With `guests: false` they need accounts for it, see above |
| messages before the login is answered | 256 KB, 512 of them | that memory for each connection, *n* connections an address |
| a hello | 1,024 bytes, read once | up to 8 µs of the world's thread |
| newcomers of any kind | the gate's: 56 handshakes a tick, see above | see below: this is what a flood of logins really costs the ticks |

## Saving: `store.blood`
The game keeps its records in a `Store`, in memory: a key ("hero/42") and bytes. A thread of its own saves them, about every second.

```blood
let d = realm.StoreDesc { folder: "realm-data" }
let line = realm.Line.new()
defer realm.Line.close(move line)
let desk = line.desk()
scope {
    let saver = fork { realm.save(d, desk) }
    defer desk.close(move saver)
    let store = realm.Store.start(d, desk)?                 // reads the world, or says why it cannot be used
    while playing {
        store.set("hero/$a", bytes_of(hero_a))              // a trade: both in the same tick
        store.set("hero/$b", bytes_of(hero_b))
        store.pump(desk, now_ms)                            // between ticks, never within one; does not wait
        for n in store.news { log(n) }
        store.news.clear()
    }
    store.stop(d, desk)?                                    // saves the rest, or says what could not be saved
}
```
- `get`, `has`, `set`, `remove`, `each(prefix) { key, bytes => … }`, `len`, `size`. The same bytes again cost nothing.
- **What changes within one tick is one transaction.** After a crash, a kill or a power cut all of it is there or none of it.
  `set` says false when a key is longer than 200 bytes or a value than 1 MB, and changes nothing. For a trade use `set_all`, which sets all
  of its records or none: else a bag that has grown too long keeps on the disk what the other side was given.
- `store.tell_safe(uid, SOLD, data)` tells somebody only when all that was set so far is on the disk: "sold", a prize.
- `store.round` is the save that changes made now will be part of; `store.is_safe(round)` says when it is on the disk. Ask before you
  promise something that cannot be taken back.
- `store.state` is `.Fine`, `.Late { ms }` or `.Failing { why }`. A full or slow disk stops nobody: the world goes on in memory, one entry
  per changed key waits however long it takes, and saving goes on by itself when there is room. A server should let nobody new in meanwhile.
- `Store.in_memory()` is a store without a disk, for tests; `realm.TestDisk` a disk that stands still until the test moves it on.
- **Is anything made or lost?** `realm.trial` plays your world with people who come, leave, come in twice and do what the test wishes, some of it doubled, late or garbled, while the server stops or dies at any tick. After each, your count of what people own must be what it was. It does not see what breaks no sum. `trial_tests.blood` has a whole world with it:
```blood
let r = realm.trial(realm.TrialDesc { seed }, { => Market {} }, { w, uid, dice => w.whim(uid, mut dice) }, { w, store => w.owned(store) })?
assert r.wrong.is_empty() else r.text()
```

The folder belongs to one server at a time; a second one is refused. It is readable by its owner only. Damage in the middle of the data is
refused with a message and nothing is changed; what a crash cut off at the end is dropped with a line in the log, and a copy is kept.
Underneath is Blood's `kv`: a log with checksums, sorted tables, and compaction, all on the saving thread.

### The tool: `tools/realm-data`
`tools/blood build realm_data.main -o build/realm-data`, then `build/realm-data` says what it can do. `list`, `show`, `backup` and `check`
also work while the server runs, without holding it up: they read a copy. To restore, put the copy in the place of the folder `world`.
Choose a fresh destination for `backup`. A backup to `copy` stops if either `copy` or `copy.part` already exists. It leaves both alone.
**A copy does not hold `server.key`, which lies beside `world`: keep one of it yourself, and guard it like the passwords.** With a new key no game
that carries the old one can connect. Worlds of several zones: stop all of them before you copy, and restore all from the same time, or
players who crossed a border in between are there twice or not at all.
`export` writes a text file with a checksum that later versions read, whatever becomes of the folder's format: make one before you change
to another version of Bones or Blood. The file gets its name when it is whole, so an export that failed can be repeated; one that was killed leaves a hidden
`.FILE.blood-tmp-…` beside it, with the passwords' hashes in it: delete that. `trial` kills a trading server over and over on your disk and audits what it leaves behind.

**Worlds from before 0.9.** The tables on the disk have changed with Blood 0.0.26, so a folder written by Bones 0.8 or older is refused, untouched. Bring it
over once, with the server stopped: in the old copy of Bones `build/realm-data export world world.txt`, in the new one `build/realm-data import world.txt world-new`,
then put `world-new` in the place of `world` and keep the old folder until the world runs. `server.key` lies beside it and stays as it is.

### Measured: saving
On a shared 20-core ARM machine (Linux, NVMe, other work running), characters of 600 bytes, with `realm-data measure` and `trial`:

| | 100,000 | 1,000,000 |
|---|---|---|
| all new at once: until safe on the disk | 0.13 to 0.32 s | 1.2 s |
| start: read, check, ready | 0.43 to 0.55 s, once 2.0 s | 5.2 s |
| memory / on the disk | 210 MB / 62 MB | 1.56 GB / 621 MB |
| copy made and read through | 0.17 to 0.25 s | 0.5 s |

With 1,000 characters changing in each of 20 ticks a second: `set` for all of them takes 0.5 ms, `pump` under 1 µs in half of the ticks, 0.5 ms in 99 %,
4.6 ms at worst. A change is safe 1 s after it was made (worst 1.9 s with a million characters); that is what a power cut costs.

Tests: the log cut at each of its bytes, one bit changed in each of its bytes, the power cut at 219 different moments of a simulated disk that
loses what was not synced, a full disk, a disk that never answers. `trial`: 2,400 kills (`kill -9`) at random moments, 1 to 50 ms after the start, with tables
rewritten all the time, and 100 copies made while the server traded: no trade halved, nothing missing that had been reported safe.

### Measured: accounts
`realm-data flood`: a server process with 300 players walking in view of each other, 20 ticks a second, over real sockets; then 800 addresses that call again as soon as they
are answered. On a machine with 24 cores whose load average was 73 to 82 from other work: the first column shows what that alone does to the ticks.

| Five runs of 5 to 6 s, lowest to highest | nobody else (two of the runs) | 580 to 765 strangers a second who say nothing sensible | 570 to 710 strangers a second who log in |
|---|---|---|---|
| half of the ticks take up to | 6.5 to 8.3 ms | 9.7 to 14 ms | 14 to 17 ms |
| 99 % of them | 30 to 37 ms | 28 to 55 ms | 41 to 58 ms |
| worst | 35 to 42 ms | 30 to 94 ms | 53 to 89 ms |
| began more than 5 ms late, of 100 to 126 | 2 to 7 | 0 to 7 | 3 to 11 |
| of one core | 10 to 11 % | 19 to 22 % | 107 to 156 %, mostly the two threads for passwords |
| somebody comes in with a ticket, each time from another address: half of them | 96 to 99 ms | 143 to 158 ms, the slowest 1.3 s | 148 to 159 ms, the slowest 1.3 s |
| somebody logs in with a password from one address every 1.5 s | 145 to 185 ms | 1.3 to 1.9 s | 1.4 to 2.5 s |

No password is ever worked out in a tick. What a flood costs is its handshakes and packets, whether it logs in or not, and handshakes have a sixteenth of each tick.
Whoever comes for the first time in half a minute is served before those who keep asking; who asks again and again, like the last row, waits among the strangers. Nobody failed to get in.
At 15 ms each the two threads manage about 130 passwords a second; whoever finds them busy is told to come later. The server needed 64 to 86 MB.

### What saving does not do
- All records are in memory. A world larger than that needs several processes.
- One folder, one machine: no replication. Send copies elsewhere, for a broken disk takes the last ones with it.
- Bytes are bytes: `realm-data show` prints JSON and text as they are, everything else as base64. Records that people should read are best kept as JSON.
- A log cut off exactly between two saves looks whole. A crash cannot do that, a person who deletes bytes can.
- Not tried with a real power cut, on network disks, or on Windows and macOS.
- Blood's cryptography is young and nobody has audited it.
- No e-mail, no second factor, no letters for a forgotten password: the people who run the server give a new one.
- Passwords are wiped where they were worked out, but not every copy that passed through the server's memory.
- An account made in the last second before a power cut is gone, like everything of that second.
- Accounts are not removed, neither by their owners nor when nobody has used them for years.
- Guests who closed their game come back as somebody new.
- Names in Arabic, Hebrew, Thai, the scripts of India and others are refused, for want of the rules that keep them safe. There is no list of rude words.
- A password is compared as it is typed: an é made of two signs is another one than é.
- Digits that stand for other letters than o, i and l make another name: 8ob is not Bob.
- Bans go by account and by address: who has another address and makes another account is back.
