# Zones: a world larger than one process

The files are `zones.blood`, `land.blood`, `journey.blood`, `links.blood` and `keeper.blood`. For everything else see [README.md](README.md).

**Experimental, and its link ports must never be reachable from the internet.** Read the [six warnings](README.md#zones-a-world-larger-than-one-process) first.

The world is divided into rectangles, each run by a process of its own, on one machine or several; players walk from one into the next. Beside them there may be zones that lie `apart`, such as dungeons, reached by `z.travel`.
`tools/realm-zones.sh` starts four zones of the example [`zones_demo`](../../games/zones_demo/plain.blood) on this machine and writes the map they share, `zones.map`:
```
key realm.key                 # 32 random bytes, readable by its owner only; the same file for every zone, and for nobody else
desk 1                        # the zone where everybody logs in
zone 1 west -200 -200   0 200 play=udp://127.0.0.1:24700 link=127.0.0.1:24800
zone 2 east    0 -200 200 200 play=udp://127.0.0.1:24701 link=127.0.0.1:24801
```
`play` is where players connect. `link` is where the other zones do, in numbers; a zone also has to call *from* the address in its `link`, all others are turned away. For pages of `https://` add `web=wss://...`. All zones need the same map; after a change, start them all again.

The server is a `Land`, much like a `World`, and `main` one call; run it with `--map zones.map --zone west --data FOLDER`:
```blood
realm.serve_zone(realm.RealmDesc { game: "plain", server: net.ServerDesc { fields: 3 } }, realm.ZonesDesc { sight: 90.0 }, Plain {})
```
- `login` and `born` are asked at the desk. `pack` gives everything about a player that must survive, `settle` puts them into the world from that, `unsettle` forgets them. A record may have 256 KB.
- `stop` puts a player back who cannot go on, because the next zone is down.
- In `tick`, take `z.inputs_due(s, uid)` inputs for each player: one, or two while somebody catches up what they missed at a border, because the server came too late for a tick, or because their inputs did.
- `z.send_away(uid, seconds)` ends a player's sessions in all zones, and keeps them out for so long, at least four minutes.
- What neighbours show stands in `s` like your own things. Look at it, do not change it: to hit somebody, `z.send(id, call, data)`, which arrives as a `deed` in the zone that decides about them.

The player's side is a `Journey` in place of a `Visit`: `pump`, `steps`, `drive`, `tell`, `flush`, and `j.tour.sample(id)` for others. It connects to the zones around by itself.

**What a game must not do across a border.** Trade: ask `z.both_here(a, b)` first, and save both with `z.save_both`. Keep a trade or a ride open while one of them leaves: `pack` ends it. Expect a deed to arrive for certain: if the other zone dies just then, it is lost.

**Hits and secrets at a border.** A shot meets those of the other zone too, where the shooter saw them; send the wound with `zones.send`. They stand upright there: height, `Place.turn` and `Place.group` do not cross. Of the hidden numbers those for keys hold on both sides; those for the owner reach people about themselves, but not the owner of a thing; those for a group are told to nobody beyond the border. A thing with a `Place.key` is not shown across at all. **`Server.hide` does not cross: the other zone has to say it for its own viewers.**

**When a zone dies** its players stand still until it runs again, and are then where they were up to two seconds before; the others play on, and the border to it is closed. Nobody is lost or doubled, also when it dies in the middle of a crossing.
**When a server's machine stalls** for a moment, other players freeze and then jump ahead by the distance they walked meanwhile. Your own figure stays where you moved it, unless the stall lasts about a second or more.
**All zones of a world must run the same build.** What they say to each other has a version (3 at present), and the roads between zones of different versions stay closed. To update, stop all, then start all.
**Keep the `--stats` file on the same disk as the data.** The thread that saves the world writes it too: a stats file that never answers also holds up saving and a clean shutdown.
**Saving does not hold up the tick, so a slow disk does not make a zone stand still. But whoever crosses a border waits until the save is on the disk, and others may not see them meanwhile.** On a busy disk that can take seconds. Give a world server a disk of its own.
**Copies: stop all zones, then copy all.** A zone that starts on an older copy than the others is not let back in, and the log says which one it is; otherwise people who crossed a border since would be there twice, or not at all.

**Measured** with `tools/test/zones.sh`: five real processes on a shared 20-core ARM machine (Linux, load average 40 to 85 from other work), 96 walkers over loopback, who cross borders all the time and go through doors to a zone apart.

| | |
|---|---|
| 40 s of walking | 448 borders crossed. One's own figure never jumped, others moved at most 0.85 m in a tick (0.3 is a step), nobody vanished |
| between the last tick in one zone and the first in the next | half of them 50 ms, 95 % 57, worst 98; a tick is 50 |
| 10 minutes in which one zone after the other is killed (`kill -9`) and starts again 2 s later, 194 times | 4,304 borders crossed. At the end all 96 players in exactly one zone, all 9,600 coins there, and of 9,676 stays in a zone no two of one player at the same time |
| the same, for a player whose zone is killed | at most 10 s without an answer, and put back by up to 6 m, one second of walking (three such runs) |
| 15 s of walking, 24 walkers, while one zone after the other is stopped for 0.4 s, every 1.3 s | one's own figure never put back, others up to 4 m in a tick: what they walked meanwhile (four runs) |
| tests without processes | every order, loss and repetition of the words of a crossing, with either side dying at any moment, for few players and few moves |

Not tried: zones on several machines, real delay between them, more than 96 players crossing at a time, a day of running. The encryption and the proofs between zones have had no review from outside.

## How it works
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
Whom no neighbour shows any more, and who has not come here, stands where they were for ten more ticks, and for as long as a neighbour says nothing: they may be on their way to it.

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
A client that is still connected where its player is gone is told every second where to go (that zone may have died before it could greet them), and dropped after ten. A **ticket** (uid, epoch, zone, time, keyed BLAKE3 with the realm's key) opens a session without a login, once, within two minutes; each zone remembers those that were used for as long as they would be good. A zone that begins again has forgotten them and refuses every ticket from before, but for those back to itself, which are made for that moment: a copy of one could be used once more then.
Logging in is the same thing: the desk checks the password and gives a ticket for the zone of the last known place; a zone where they are `Gone` gives a ticket onwards, always
to a higher epoch, so the chase ends. The zone one plays in also gives a ticket back to itself, renewed every 30 s: after a crash the client goes straight there, not by all the zones it has crossed since it logged in. All zones have the same `ServerKey`, so a client pins one.

`zones.send_away(uid, seconds)` ends a player's sessions in all zones and keeps them out, for at least as long as a ticket of theirs could be good; a zone that is down hears of it when its road opens. For longer, `Land.login` says no.

**One input a tick.** A zone takes one input of each player per tick, however many they send, and two in some ticks while they catch up what they missed (`Zones.inputs_due`). There are two accounts (`Missed`):
- what the servers cost them, 20 ticks at most: the ticks between two zones, which `Give` tells, and those that a zone left out because its process got no time (`Zones.lag`). Counted in thousandths of a tick; whoever takes a whole input for a part of a tick owes the rest. A zone that stood still while word of somebody lay there takes off what their old zone played them on meanwhile: `Give` has the tick it was said in;
- ticks for which their input came late, 6 at most, anywhere and also right after a border, because players can bring this about themselves by holding inputs back.

What is not used within three seconds of the last such tick is void. What is left at a border goes along with `Give`.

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
makes tickets and proves zones. Only the addresses that the map gives for zones with a higher number are listened to (`ws.ServerDesc.allow`): anybody else is hung up on
before anything is read. At most 64 connections that have proven nothing are kept, for at most two seconds; when one more comes the oldest goes. **The link port still belongs behind a firewall**: a flood of new
connections costs time there as anywhere.
A road carries the largest record (256 KB) in one piece; a larger one is refused before anything is written, the player stays, and the log says so. Each says once a second that it is there; after 3 s of silence the road is closed. It opens again by itself.

**How sure this is.** `keeper_tests.blood` walks through *every* moment that can follow from any order, loss, repetition and delay of words, any writes not yet on disk, and either
side dying anywhere: one player and two zones with two deaths, or with three moves; three zones; two players who trade and cross. In each moment: one place per player, all coins there, nobody playing twice, and the counts of two zones
differ by exactly those who are on the way, so no road stays closed for nothing; and from each, when the trouble ends, everybody arrives. Of twelve deliberate mistakes in the protocol it found eleven; the twelfth did no harm (tried before the counts were added).
`zones_tests.blood` plays the whole with simulated sessions, `links_tests.blood` the roads over real sockets, among them somebody who has the sessions' key and carries letters between two zones. `tools/test/zones.sh` runs five real processes, kills them with -9, and audits the books; what it measured stands above. Zones write down the ticks they had to leave out (`lost`), so that `walkers leaps` can tell the machine's leaps from ours.

**What it leans on.** Nothing changes for a game with one process. A row per player, `zone/UID`; what a game keeps elsewhere in the store does not travel, only what `pack` gives.
- `store`: is saved at once while somebody stands at a border and waits for it (one or two ticks), else once a second, as in a world of one zone: with 1,000 records changing in each tick, saving every tick writes 8.2 MB/s, once a second 0.2.
- `crowd`: `Client.follow(mut next, old)`, `Server.used(uid)`, `Server.adopt(uid, used)`, `Server.behind(uid)`. They stand in `zones.blood` now and reach into fields; if those change, `zones_tests.blood` fails.
- `net`: `Session.binding()`, a hash over the handshake. `links.blood` makes it from the first keys, which it takes the moment the session opens.
- `accounts`: a zone refuses to start with them. The store of accounts would be the desk's, and names, bans and roles would have to reach the other zones.
