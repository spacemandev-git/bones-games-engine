# realm: one shared world for many players

What the parts of a realm agree on is in [DESIGN.md](DESIGN.md).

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

## Accounts: `accounts.blood`
```blood
realm.serve(realm.RealmDesc { game: "market", accounts: .Some(realm.AccountsDesc {}) }, mut world)      // the server
let v = realm.Visit.open_as(url, key, "market", 1, .Password { name, password, fresh: true }, extra)    // the player: makes the account
```
`World.admit` then hears of people who have shown who they are: `who.uid` is the same person's for ever, `who.role` says what they may do, `who.extra` is what your
client sent beside the pass. `World.wishes()`, which may be left out, gives back what the world wants done about people: `.Away`, `.Ban`, `.Role`.
Read somebody's record in `enter`, not in `admit`: when they take over from themselves, `leave` comes between the two and may write it.

| `Pass` | |
|---|---|
| `.Guest { name }` | somebody new each time; nothing is kept. Shown as "Guest 12" or "Alice (guest 12)", which nobody with an account can be called |
| `.Password { name, password, fresh }` | `fresh` makes the account |
| `.Change { name, password, wish }` | comes in with another password from now on; everybody else who is logged in by ticket has to log in again |
| `.Key { seed, name }` | 32 random bytes that the game keeps instead of a password; Ed25519, signed for this server and this connection only |
| `.Ticket { ticket }` | `v.ticket` of the last login with a password: good for 30 days after each use, four for an account |

- `Visit` comes back by ticket on its own, so a password is sent once. A socket that breaks for less than 20 s needs neither: the session goes on.
- An account that comes in twice: the newer one takes over, also when the world is full.
- Names have 3 to 20 letters of one alphabet (Latin, Greek, Cyrillic, or Han, Kana and Hangul with 2), numbers, and single gaps. Names that look alike are one
  name: Alice, ALlCE, a1ice and Àlice. Invisible letters, combining signs and right to left marks are refused, and so are admin, moderator and the like.
- Passwords are kept as Argon2id (19 MiB, 2 rounds) in the usual text form, tickets as hashes. None of them, and no hello, is ever written to the log.
- While the server is stopped: `realm-data ban`, `unban`, `role` (this is how the first admin is made) and `password` for somebody who forgot theirs.
- Behind a proxy set `--proxy`, or everybody has the proxy's address, and with it one share of every limit below and one ban.

### What a stranger can cost
Every limit has a test that reaches it. "Address" is an IPv4 address or a /64 of IPv6; *n* is `--per-address` (32).

| What | Limit | What it costs at worst, and whom |
|---|---|---|
| passwords being worked out | 2 threads, 64 waiting, 32 of them for people from an address their account knows | 2 cores and 38 MB. Whoever has neither ticket nor known address competes with the flood and is told to come later; `Visit` tries again by itself |
| signatures being checked | 1 thread, 256 waiting | less than one core |
| tries of passwords from one address | *n*/2+10 at once, then *n*/2 a minute | half a percent of one of the threads. A full school behind one address waits |
| guesses at one name | 10 at once, then one a minute, however many addresses guess | 1,450 guesses a day. Meanwhile its owner cannot log in with the password from a place that is new to the account; ticket, key and known addresses still work |
| the same from an address the account knows | 10 at once, then 12 a minute | who shares the owner's address may guess faster |
| logins of any kind from one address | *n*+8 at once, then *n* in 30 s | |
| accounts from one address | *n*/8+3 at once, then one an hour | |
| accounts made in all | `new_an_hour` 1,000, `most` 200,000 | 0.7 KB of memory each, 17 MB a day. A thousand addresses can use up the hour's accounts for everybody, and all of them in eight days; guests still come in |
| finding out whether a name exists | not hidden: making an account says "taken" | a login does not tell, neither in words nor in time spent on the password |
| tables that count all this | 16,384 entries each, beyond that everybody shares one purse | about 0.7 MB each. The limits above fill none of them |
| places in the world | *n* of `--players` for each address | guests need nothing to come in, so 16 addresses fill a world of 500 for everybody who is not inside. With `guests: false` they need accounts for it, see above |
| messages before the login is answered | 256 KB, 512 of them | that memory for each connection, *n* connections an address |
| a hello | 1,024 bytes, read once | up to 8 µs of the world's thread |
| newcomers of any kind | the gate's: 1,000 handshakes a second, 64 a tick | see below: this is what a flood of logins really costs the ticks |

## The tool: `tools/realm-data`
`tools/blood build realm_data.main -o build/realm-data`, then `build/realm-data` says what it can do. `list`, `show`, `backup` and `check`
also work while the server runs, without holding it up: they read a copy. To restore, put the copy in the place of the folder `world`.
**A copy does not hold `server.key`, which lies beside `world`: keep one of it yourself, as safe as the passwords.** With a new key no game
that carries the old one can connect. Worlds of several zones: stop all of them before you copy, and restore all from the same time, or
players who crossed a border in between are there twice or not at all.
`export` writes a text file with a checksum that later versions read, whatever becomes of the folder's format: make one before you change
to another version of Bones or Blood. `trial` kills a trading server over and over on your disk and audits what it leaves behind.

## A world larger than one process: `zones.blood`, `land.blood`, `journey.blood`
**Experimental. The link ports must never be reachable from the internet.**

The world is divided into rectangles, each run by a process of its own, on one machine or several; players walk from one into the next. Beside them there may be zones that lie `apart`, such as dungeons, reached by `z.travel`.
`tools/realm-zones.sh` starts four zones of the example [`zones_demo`](../../games/zones_demo/plain.blood) on this machine and writes the map they share, `zones.map`:
```
key realm.key                 # 32 random bytes, readable by its owner only; the same file for every zone, and for nobody else
desk 1                        # the zone where everybody logs in
zone 1 west -200 -200   0 200 play=udp://127.0.0.1:24700 link=127.0.0.1:24800
zone 2 east    0 -200 200 200 play=udp://127.0.0.1:24701 link=127.0.0.1:24801
```
`play` is where players connect. `link` is where the other zones do, in numbers; a zone also has to call *from* the address in its `link`, all others are turned away. Keep these ports behind a firewall. For pages of `https://` add `web=wss://...`. All zones need the same map; after a change, start them all again.

The server is a `Land`, much like a `World`, and `main` one call; run it with `--map zones.map --zone west --data FOLDER`:
```blood
realm.serve_zone(realm.RealmDesc { game: "plain", server: net.ServerDesc { fields: 3 } }, realm.ZonesDesc { sight: 90.0 }, Plain {})
```
- `login` and `born` are asked at the desk. `pack` gives everything about a player that must survive, `settle` puts them into the world from that, `unsettle` forgets them. A record may have 256 KB.
- `stop` puts a player back who cannot go on, because the next zone is down.
- In `tick`, take `z.inputs_due(s, uid)` inputs for each player: one, or two while somebody catches up what they missed at a border.
- `z.send_away(uid, seconds)` ends a player's sessions in all zones, and keeps them out for so long, at least four minutes. Whom to refuse for good is up to `login`.
- `accounts` do not work together with zones yet: a zone refuses to start with them. `login` gets what the client sent as its hello, and decides.
- What neighbours show stands in `s` like your own things. Look at it, do not change it: to hit somebody, `z.send(id, call, data)`, which arrives as a `deed` in the zone that decides about them.

The player's side is a `Journey` in place of a `Visit`: `pump`, `steps`, `drive`, `tell`, `flush`, and `j.tour.sample(id)` for others. It connects to the zones around by itself.

**What a game must not do across a border.** Trade: ask `z.both_here(a, b)` first, and save both with `z.save_both`. Keep a trade or a ride open while one of them leaves: `pack` ends it. Expect a deed to arrive for certain: if the other zone dies just then, it is lost.

**When a zone dies** its players stand still until it runs again, and are then where they were up to two seconds before; the others play on, and the border to it is closed. Nobody is lost or doubled, also when it dies in the middle of a crossing.
**Copies: stop all zones, then copy all.** A zone that starts on an older copy than the others is not let back in, and the log says which one it is; otherwise people who crossed a border since would be there twice, or not at all.

<!-- measured: to come -->

## Measured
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

### Accounts
`realm-data flood`: a server process with 300 players walking in view of each other, 20 ticks a second, over real sockets; then 800 addresses that call as fast as they
are answered. The machine had 35 to 85 runnable threads for its 20 cores from other work, which is most of the 99 % column.

| Seven runs, lowest to highest | nobody else | 1,040 to 1,075 strangers a second who say nothing sensible | 980 strangers a second who log in |
|---|---|---|---|
| half of the ticks take up to | 1.3 to 3.3 ms | 1.8 to 7.2 ms | 2.0 to 8.5 ms |
| 99 % of them | 6 to 15 ms | 14 to 47 ms | 11 to 57 ms |
| began more than 5 ms late, of some 215 | 0 to 8 | 3 to 27 | 0 to 44 |
| worst | 8 to 69 ms | 19 to 103 ms | 13 to 88 ms |
| of one core | 12 to 17 % | 26 to 34 % | 145 to 233 %, mostly the two threads for passwords |
| a player comes in with a ticket (half of them) | 95 to 98 ms | 97 to 133 ms, once 2.6 s | 92 to 113 ms |
| with a password, from an address their account knows | 146 to 289 ms | 146 to 356 ms | 0.3 to 0.6 s |

So no password is ever worked out in a tick. Logins take the world's thread 0.2 to 0.4 ms a tick, which is part of the times above; the rest of what a flood
costs is its handshakes and packets, whether it logs in or not. Some of the longest ticks were at its
beginning, 50 to 100 ms: up to 1,000 handshakes are answered in one go. Above 1,000 a second everybody's handshakes are left out alike, so a player
who comes in may have to ask again; `Visit` does.
At 15 ms each the two threads manage about 130 passwords a second; whoever finds them busy is told to come later. The server needed 63 MB.

## What it does not do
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
- Bans go by account and by address: who has another address and makes another account is back.
