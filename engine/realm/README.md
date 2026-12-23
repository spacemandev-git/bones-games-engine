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

## The tool: `tools/realm-data`
`tools/blood build realm_data.main -o build/realm-data`, then `build/realm-data` says what it can do. `list`, `show`, `backup` and `check`
also work while the server runs, without holding it up: they read a copy. To restore, put the copy in the place of the folder `world`.
**A copy does not hold `server.key`, which lies beside `world`: keep one of it yourself, as safe as the passwords.** With a new key no game
that carries the old one can connect. Worlds of several zones: stop all of them before you copy, and restore all from the same time, or
players who crossed a border in between are there twice or not at all.
`export` writes a text file with a checksum that later versions read, whatever becomes of the folder's format: make one before you change
to another version of Bones or Blood. `trial` kills a trading server over and over on your disk and audits what it leaves behind.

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
loses what was not synced, a full disk, a disk that never answers. `trial`: 1,200 kills (`kill -9`) at random moments, 1 to 50 ms after the start, with tables
rewritten all the time, and 60 copies made while the server traded: no trade halved, nothing missing that had been reported safe.

## What it does not do
- All records are in memory. A world larger than that needs several processes.
- One folder, one machine: no replication. Send copies elsewhere, for a broken disk takes the last ones with it.
- Bytes are bytes: `realm-data show` prints JSON and text as they are, everything else as base64. Records that people should read are best kept as JSON.
- A log cut off exactly between two saves looks whole. A crash cannot do that, a person who deletes bytes can.
- Not tried with a real power cut, on network disks, or on Windows and macOS.
