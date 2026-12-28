# 0.9, part 10: playing together, fairer and safer

Wanted by the user on 28 December 2026: "3. Fair hits despite delay: the server judges a shot by what the shooter saw on screen. 4. Information only some players receive: today everyone nearby gets the same data about a thing, so a cheat could read hidden values. 5. WebTransport for browsers: one lost packet delays everything behind it. This is a large job, so I'd first measure how much it hurts on a poor connection. 6. Recording a server session to replay a fault later."

## What is there (seen by the coordinator)
- `net.Server`/`net.Client` (snapshots by nearness, inputs, prediction of one's own figure) and `realm` (the program around it: UDP for native games, WebSocket for browsers, sessions of our own encryption, accounts, a store). Others are shown two snapshots and two ticks late, on top of the way over the line.
- **Hits:** a game of ours outside the repository keeps a trail of the last 64 ticks of every place, lets an input carry how late its player's screen is (6 bits), and moves each shell through the others as they were that long ago. It works, and every other game would have to write it again. The engine knows both numbers already: the client what it shows, the server what the client confirmed.
- **Hidden values:** `Place.layer` and `Place.group` decide whether a *thing* is seen; whoever sees it gets *all* its fields (`engine/net/replicate.blood`: `put`, and `Viewer.write` over one `Stage` for all). Health, ammunition, the card in a hand, a disguise, a trap: all readable by a changed client.
- **Recording:** none for a realm. `World` has pure calls (`admit`, `enter`, `leave`, `mail`, `tick`), so what goes in is known completely.
- **Browsers:** WebSocket only for a realm. `engine/rtc` already holds a WebRTC line of our own (ICE, DTLS, SCTP), used from player to player.

## A. Fair hits (`v09/net-fair`)
- `net.Server` remembers the last places of what the game names (kind or thing), up to a cap in ticks; a game asks "where was it when this player pulled the trigger" and gets places between two ticks as the screen showed them, turned bodies and heights included, or a ready answer for a ray, a ball and a moving shell. The input that a player sends says by itself which moment was on their screen: nobody writes bits by hand.
- **Not to be abused:** the server believes no moment that the client cannot have seen (older than the cap, newer than what was sent to it, jumping back and forth). A cap of about 200 to 250 ms by default, sayable. Somebody with a bad line gets no more than that; the page says what the one who is hit then feels ("shot behind the wall"), and how a game softens it.
- Marks: at 50, 100 and 200 ms there and back with 2 % loss, with others running sideways and turning, a shot that was on target on the shooter's screen counts in at least 99 of 100, one that was beside it in at most 1 of 100 (today: measured first, by the same test). A client that lies about its moment gains nothing beyond the cap. 1,000 players with 200 shots a tick: under 1 ms a tick more, under 5 MB. Who does not use it pays nothing.
- An existing game needs at most 5 lines more. `games/start_world` or a small arena shows it, with a test.

## B. What only some may know (`v09/net-fair`, after A)
- A field says who gets it: everybody, only its owner, its group, or those whom the game names (a spy sees it, a healer sees health). A thing as a whole can be hidden from some, by a rule of the game (invisible, behind a wall, in the fog): for them it is not there.
- **The proof is in the bytes:** two worlds that differ only in what somebody may not know send that person **the same bytes, packet for packet, at the same time**: neither the value nor that it changed, nor the length, nor the order gives it away. A test over thousands of random worlds, and a client that prints everything it can read.
- What comes into view later comes complete; what goes out of view stays behind as nothing. No old value may lie in a difference.
- Marks: 1,000 players in one square with two hidden fields: at most 10 % more time for snapshots, no more bytes than today, and same bytes on 1, 4 and 8 threads. Worlds that hide nothing keep today's bytes and speed. Zones pass the rule across a border, or say plainly that they do not.
- Rooms with rollback cannot hide anything, for every machine plays the whole game: the page says so where the choice is made.

## C. The line for browsers (`v09/net-line`): measured first, then the user decides
1. **How much does it hurt?** Real browsers and the real realm server, 20 ticks a second, over a line that loses 0, 1, 2 and 5 % (one by one, and in bursts), 50, 100 and 200 ms there and back, uneven by 0 and 20 ms: how old is what the player sees of others (half, 99 %, worst), how often does somebody stand still or jump, how long until one's own input counts; beside it the same by UDP as the native game has it. A network of one's own in a namespace (`unshare -rn`, `tc netem`) needs no root; if the machine does not allow it, a small proxy that does it is not enough for TCP, for it hides the resending: then say so.
2. **What is cheap on WebSocket?** No waiting in the system's buffers, never more than one snapshot under way, leave out the old one, two connections in turn, the system's choice of flow control. Measure each.
3. **What would do it properly?** Compare in work, risk, bytes, processor for 1,000 players and which browsers (looked up, with dates and links): WebTransport (needs QUIC, TLS 1.3 and HTTP/3: Blood ships `pkg/quic` over ngtcp2 and OpenSSL, and `pkg/http/h3`; and a certificate and a name, or short-lived hashes where a browser takes them) **and** a WebRTC data channel to the server with what `engine/rtc` already has (no certificate, all browsers). A trial of the cheaper one if it takes under a day.
4. One page with a table, a picture and one recommendation. **Nothing large is built before the user has chosen.**

## D. Recording a session (`v09/net-record`)
- `realm.serve` with `--record FOLDER` (off unless asked for) writes what went into the world: who came and went, words, every input, by tick, and the store as it was at the start; at each tick a check number over what the world shows, and from time to time a whole state if the game can give one, so that a replay of the last minutes need not begin days ago. A ring keeps the last N minutes or megabytes. Writing holds up no tick.
- `tools/bones replay-server FOLDER` (or a better name) runs the same world without sockets, faster than it was, to a tick; prints or shows what was there; and **names the first tick, thing and field that differ** when it does not come out the same. A test can be made from a recording with one command.
- What Blood brings: zstd in `std.compress` for the file, `std.tape` and the package `verify` for shrinking (a recording cut down to the shortest one that still shows the fault would be worth much), the package `metrics` if an owner wants the server's numbers in the usual form for monitoring (small, on its own, only if time is left).
- It works only when `tick` is deterministic: `bones check` or the replay itself says at once what is not (a clock, chance of its own).
- **Private things:** no passwords, keys, addresses or tokens in the file, ever; names and chat only by a word of the owner; file readable by its owner only; how long it is kept is said. The page tells the owner that a recording is data about people.
- Marks: 1,000 players for an hour under 500 MB (measured on real inputs), under 3 % of a tick, replay at least 10 times as fast; a planted fault (one number of chance that is not the world's) is named in tick, thing and field; killed in the middle, the file is good up to the last second.

## Rules
- Ideas from papers and public talks (Bernier 2001 and others) with their source; no code of others.
- Old games keep their calls, their bytes on the line and their speed as long as they use none of it. If the line's version must rise, say so first.
- Everything over loopback or a network of one's own; nothing is reachable from outside. Never name a real address.
- The page of `shared-worlds.md` gets what a maker needs, short; each feature is tried by a small model as a newcomer.
