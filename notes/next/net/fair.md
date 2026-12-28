# Fair hits, and values only some may know

Brief and marks: [net-0.9.md](../net-0.9.md), parts A and B.

## A. The measure
`engine/net/fair_tests.blood`: a server of 20 ticks a second, three who shoot while they walk, twelve who dodge 14 to 50 m away (sideways and back, in curves, jumping as they run, stop and go; 6 m/s, 0.8 m wide, 1.8 m high).
Frames of 13 to 20 ms, `SimNet` with 2 % loss and 10 ms of unevenness each way. The rim, 1 cm to either side of the edge (numbers travel in centimetres), is counted apart. Shots go evenly over a stretch 2.2 times as wide as the target, so most are near its edge: harder than people are. The screen is judged by a rule of the
test's own over what `Client.sample` gives; then the server judges the same input. Ten crowds, 8,200 shots a row.

| | before: on target, counted | before: beside, counted all the same | now: on target | now: beside |
|---|---|---|---|---|
| 50 ms there and back | 26.7 % | 14.5 % | 99.46 % | 0.36 % |
| 100 ms | 24.7 % | 13.8 % | 99.33 % | 0.32 % |
| 200 ms | 22.7 % | 13.6 % | 99.48 % | 0.25 % |
| 100 ms, a snapshot in every second tick | 22.7 % | 14.2 % | **98.98 %** | 0.62 % |
| 80 ms, 40 ms uneven | | | 99.63 % | 0.32 % |

About 225 shots a row lie on the rim and are in neither column; 190 of them come out alike. Left out are also 1 to 4 a row that went with another aim, because the queue of inputs was full. Shells of 40 m/s: 116 on target all count, 900 beside never.
Before, it was no better without any delay on the line: others are shown four ticks late, and in 200 ms somebody runs 1.2 m.

### Why this form
The server keeps where the things of some kinds were, once a tick, and each input says which moment its player's screen showed, in 64ths of a tick (Bernier, 2001). It counts the moment of the **last picture drawn**, not the clock at the time of the input: people answer to what they saw, and one picture of difference made it 92.8 %.
Turned down:
- **Working the moment out on the server** from the delay of the line: unevenness and lost packets make it wrong by a tick and more.
- **The client says whom it hit:** then it decides.
- **Keeping for each member exactly what they were sent:** right to the last bit, but memory by members times things.
- **Setting the whole world back** and playing the shot in it: every rule of a game would have to stand it, and it costs a world for each shot.

A liar gets the moments between what they were sent last and the cap, never one twice as old after a newer one: what an honest slow line has.

### Cost
1,000 players, 3,000 things, 200 of the players in one square, one thread for the shots, on a machine under a load of 85 to 100: 200 shots 354 to 380 us, 1.9 MB to look back, 30 to 50 us a tick to remember. Without a `hull`: the same bytes and, counted in instructions, 0.0 % more.

## B. What only some may know
**The rule:** what a viewer is sent hangs on nothing but what they may know now and what they were told before. So a hidden number is compared with what they were told last. Marks of when it changed, which are cheaper, were turned down: a number that changed and changed back while they were not to know would show.
What else would have told, and what is done about it: the order of memory and of births (sorted by id), the number under which a stream begins (counts viewers only), ticks in which nothing changed (there are none any more), a thing that comes back to its old place (it is always a new one), priorities and what waits (hidden changes do not count), the count of things for `most` (after the hiding).

**The proof** is `engine/net/veil_tests.blood`: twin worlds that differ only in what one viewer may not know have to send them the same packets, tick by tick.
- Thrown together by chance: 480 worlds of 60 ticks in each run, 48,000 once by hand before the last work on speed and 24,000 after it. None gave anything away.
- Around one thing every order of nine events: four in a row in each run, six (531,441 orders) once by hand, before the last work on speed and after it.
- Eight mistakes built in on purpose, 40 worlds each: found in 40, 40, 31, 26, 40, 40, 5 and 15 of them.
- That those who may know do get it is a test of its own, and it was needed: twins that both forget to send a number agree. It found that a rare hidden number was noted as told before it was written.

Blood's package `verify` was not used: the walk of all orders is 50 lines here and runs through the real server.

| 1,000 players in one square, 3,000 things, instructions of a whole tick, one thread | |
|---|---|
| before | 662 M |
| now, nothing hidden | 681 M (+2.8 %), the same bytes |
| now, two of eight numbers hidden | 705 M (+3.6 % on that, +6.5 % on before), 887 bytes instead of 888 |

Instructions, because times on this machine scattered by a factor of five that night. The same bytes on 1, 4 and 8 threads.
**Not reached:** worlds that hide nothing were to cost nothing at all; 2.8 % is left.
