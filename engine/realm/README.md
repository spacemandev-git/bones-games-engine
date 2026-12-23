# realm: one shared world for many players

For games whose world runs on a server of its own and is shared by hundreds or thousands. The server decides everything, players send
inputs and wishes. Native games come over UDP, browsers and strict networks over WebSocket, on one port number; every connection is encrypted
between the game and the server. For up to 16 players without a server, take `net.Room` ([net](../net/README.md)).

```sh
tools/blood build realm_demo.server.main -o build/plaza-server && build/plaza-server       # prints its key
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
- **There are no accounts in this version yet:** `who.uid` is 0, and what the game's client sent along lies unread in `who.extra`. Whoever sends a name is not thereby its owner, so keep nothing of value under it.
- **Talking to many.** `s.tell(uid, call, data, true)` arrives once and in order; without `true` it may get lost. Tell those near, never everybody: a thousand who talk to
  a thousand are a million words. Whoever's line fills up with reliable words is taken for too slow and has to leave. What must not be missed goes by `tell`, not by `put`: a number that changes twice between two snapshots is seen once.
- **Shape.** `net.Shape` says how large numbers get, which are `rare` and which must be seen `soon`. It saves bytes, and shows actions with the next snapshot: [net](../net/README.md).
- **Traits are pure.** A `World` reaches no files, clocks or sockets. Hand work for them to the program around it.
- **Rules in a package of their own** (so that the client has them too) cannot implement `World` there without depending on `realm`, and Blood implements a trait only beside the trait
  or the type. Wrap them in the server's package: `pub struct Town { rules: town_rules.Town }`, and implement `World` for that.
- `Realm.open` and `Realm.turn(mut world, mut store)` are `serve` without its loop, for tests and for games that host.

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
Others are shown two snapshots and two ticks late, by what the server says about its snapshots; a `net.ClientDesc` as the last argument changes that. `v.leave(now)` says goodbye.
The key belongs in your game: with it, nobody else can pose as your server.

## Running it
| Flag | Environment | |
|---|---|---|
| `--port 24700` | `REALM_PORT` | UDP and TCP |
| `--lan` | `REALM_LAN=1` | listen on every network; without it only this machine gets in |
| `--players 2000` | `REALM_PLAYERS` | in the world at once, up to 60,000 |
| `--per-address 32` | `REALM_PER_ADDRESS` | visitors from one address; raise it for a school or an event |
| `--snapshot-every 1` | `REALM_SNAPSHOT_EVERY` | ticks from one snapshot to the next. 2 saves bytes and work, and others are seen up to a tick later |
| `--data realm-data` | `REALM_DATA` | folder of the key and the world, readable by its owner only |
| `--origins https://play.example.org` | `REALM_ORIGINS` | web pages that may connect, with commas between them. Keeps other people's pages away, not programs |
| `--proxy X-Forwarded-For`, `--proxy-from 127.0.0.1` | `REALM_PROXY`, `REALM_PROXY_FROM` | believe this header about who is calling, from this address only |
| `--stats FILE`, `--json` | `REALM_STATS`, `REALM_JSON=1` | numbers for machines, see below |

The first start makes `realm-data/server.key` and prints its public part. **Keep a copy of that file:** with another key no game that is already out there gets in.
Every 10 s the server writes a line about itself, on `SIGUSR1` one as JSON. `--stats` appends each second: `tick players late sent received | µs of each tick | µs summed: receive and open, World.tick, snapshots, seal and send`;
late are ticks that began more than 5 ms after their time. `SIGTERM` closes the door, lets everybody leave the world, saves, says goodbye and ends with 0.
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
A container (written down, **not tried**). The binary needs a glibc at least as new as that of the machine it was built on, and nothing of graphics. Use the host's network: behind Docker's own, visitors may all seem to come from one address.
```dockerfile
FROM debian:stable-slim
COPY build/plaza-server /usr/local/bin/plaza-server
RUN useradd --system plaza && install -d -o plaza -m 0700 /data
USER plaza
VOLUME /data
STOPSIGNAL SIGTERM
ENTRYPOINT ["/usr/local/bin/plaza-server", "--lan", "--data", "/data"]
# docker run --network host --stop-timeout 60 --ulimit nofile=65536 -v plaza:/data plaza
```
- **For browsers on `https://` pages** put a TLS proxy before it (the server speaks `ws://` only): `play.example.org { reverse_proxy 127.0.0.1:24700 }` in Caddy, and `--proxy X-Forwarded-For`.
  Leave UDP open past the proxy for native games.
- **On Linux with a firewall** raise `net.netfilter.nf_conntrack_max`: a flood of connections fills that table before the server sees any of it, and then the whole machine loses packets ([ws](../ws/README.md)).
- **A new version of the game:** raise `RealmDesc.version`. Older games are told that they are another version, and ask again now and then.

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

`--snapshot-every 2` saves traffic, not much work: it is not the way to more players. Saving is measured below: a power cut costs about a second, and 1,200 kills at random moments halved no trade.

## Limits against strangers
| What they can make grow | Default | Beyond it |
|---|---|---|
| people in the world | `players` 2,000 | told that it is full; their game asks again by itself |
| visitors from one address, UDP and WebSocket together | `per_address` 32 | not let in, counted as `crowded` |
| handshakes | 1,000 a second in all; an address first has to say back a number | no memory is kept for whoever does not, and the answer is no larger than the question |
| newcomers let in | 64 a tick | they wait |
| packets of one visitor for one tick | 64, and 64 KB | dropped |
| packets that name somebody's session from elsewhere | 8 a tick, a share of their own | dropped; the player loses nothing |
| what is sent to an address that has not answered | three times what came from it | waits |
| words to the world | `words` 20 a second, `word_bytes` 16 KB, twice that at once | they wait; with 512 waiting the visitor is sent away |
| one word; words not read yet | `limits`: 64 KB; 256 KB | the session ends; it comes again later |
| words that wait for a visitor whose line is slow | `limits.waiting` 512 KB | sent away, counted as `slow` |
| silence | 2 s, 20 s | no more snapshots, out of the world |
| a WebSocket that belongs to nobody | 10 s | hung up on |

Tests: `gate_tests.blood`, `rude_tests.blood`, `visit_tests.blood`, `engine/net/rude_tests.blood`; [swarm](../../tools/swarm/README.md) sends 13 kinds of hostile clients beside honest players over real sockets.
The sockets have limits of their own: [ws](../ws/README.md#limits). What the encryption protects and what not: [net](../net/README.md).

## What it does not do
- **It has not met the internet.** Everything was measured over loopback on one machine, with delay and loss acted out by the players. No finished game with real people has run on it.
- The encryption follows a published pattern, but nobody outside has reviewed this code.
- No accounts and passwords yet, and no payment, moderation or matchmaking.
- One world is one process, and what it does in `tick` runs on one thread; receiving, snapshots and sealing use all cores. Several processes for one world are being built: [DESIGN.md](DESIGN.md).
- It does not catch up: ticks that a slow world misses are left out and counted.
- The world is not in charge of cheating in your rules: check every wish in `mail` and `tick`.
- No IPv6 and no `wss://` in the server; native games speak `ws://` and UDP only. The packets are encrypted anyway.
- `Visit` lives in the same package as the server, so a client's `package.blood` has to grant what a server needs. The web build does not contain the server's code. On macOS a server links the graphics frameworks.
- Tried on Linux; on macOS and Windows not measured.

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
- `store.round` is the save that changes made now will be part of; `store.is_safe(round)` says when it is on the disk. Ask before you
  promise something that cannot be taken back.
- `store.state` is `.Fine`, `.Late { ms }` or `.Failing { why }`. A full or slow disk stops nobody: the world goes on in memory, one entry
  per changed key waits however long it takes, and saving goes on by itself when there is room. A server should let nobody new in meanwhile.
- `Store.in_memory()` is a store without a disk, for tests.

The folder belongs to one server at a time; a second one is refused. It is readable by its owner only. Damage in the middle of the data is
refused with a message and nothing is changed; what a crash cut off at the end is dropped with a line in the log, and a copy is kept.
Underneath is Blood's `kv`: a log with checksums, sorted tables, and compaction, all on the saving thread.

### The tool: `tools/realm-data`
`tools/blood build realm_data.main -o build/realm-data`, then `build/realm-data` says what it can do. `list`, `show`, `backup` and `check`
also work while the server runs, without holding it up: they read a copy. To restore, put the copy in the place of the folder `world`.
**A copy does not hold `server.key`, which lies beside `world`: keep one of it yourself, as safe as the passwords.** With a new key no game
that carries the old one can connect. Worlds of several zones: stop all of them before you copy, and restore all from the same time, or
players who crossed a border in between are there twice or not at all.
`export` writes a text file with a checksum that later versions read, whatever becomes of the folder's format: make one before you change
to another version of Bones or Blood. `trial` kills a trading server over and over on your disk and audits what it leaves behind.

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
loses what was not synced, a full disk, a disk that never answers. `trial`: 1,200 kills (`kill -9`) at random moments, 1 to 50 ms after the start, with tables
rewritten all the time, and 60 copies made while the server traded: no trade halved, nothing missing that had been reported safe.

### What saving does not do
- All records are in memory. A world larger than that needs several processes.
- One folder, one machine: no replication. Send copies elsewhere, for a broken disk takes the last ones with it.
- Bytes are bytes: `realm-data show` prints JSON and text as they are, everything else as base64. Records that people should read are best kept as JSON.
- A log cut off exactly between two saves looks whole. A crash cannot do that, a person who deletes bytes can.
- Not tried with a real power cut, on network disks, or on Windows and macOS.
