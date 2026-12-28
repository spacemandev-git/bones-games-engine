# Physics after 0.9: where it stands, and what is worth doing next

28 December 2026. The physics of 0.9 is the state 0717737b5, hash `9888975918775647997`. The marks it is judged by stand in [physics-0.9](physics-0.9.md). The quiet round of the evening goes before every other number here; its full table is `physics/FINAL-0.9.md` in the measuring repository.

## The quiet round, 0717737b5

Same machine and browsers, four runs each, median / 99th in ms.

| | Browser | Bones | Havok |
| --- | --- | --: | --: |
| rain, one thread | Chrome | 2.15 / 2.36 | 2.27 / 3.42 |
| rain, one thread | Firefox | 2.39 / 2.64 | 2.40 / 2.81 |
| hulls2000, one thread | Chrome | 3.39 / 6.04 | 5.94 / 6.21 |
| hulls2000, one thread | Firefox | 3.62 / 7.10 | 5.88 / 6.73 |

By the 99th both are level with Havok, not ahead: its 3.42 comes from a few slow ticks, in the morning it had 2.38.

| heap1000, four threads, 15 ms pause after each tick | Bones | Box3D 0.1.0 | Box3D unreleased | Jolt |
| --- | --: | --: | --: | --: |
| Chrome | 1.68 / 2.33 | 2.24 / 3.33 | 1.80 / 2.88 | 2.26 / 3.71 |
| Firefox | 1.67 / 2.61 | 1.98 / 2.97 | 1.83 / 3.19 | 2.30 / 3.70 |

The whole round of work: 24 % less time on one thread in pages, 16 to 20 % with threads, natively 13, 9 and 7 % on 1, 4 and 8 threads. By the median Bones is ahead of every released engine in 19 of 20 page scenes on one thread.

**Open:** ballsgentle; the slowest ticks on 8 threads in Chrome, where the mean did not move; beside the unreleased Box3D rays, walls, bodies on meshes and hills, and the drum with threads.

## The rounds by day

**Conditions.** Core Ultra 9 285K, Linux, Chrome 148 and Firefox 162 without a window, fast cores pinned, engines by turns, 7 to 14 runs each. The rounds were played by day: other people's builds took 20 to 50 % of the machine at times. So trust the ratios more than the milliseconds, and compare only within a table. "Start" is e52511680, the state before this round of work.

One thread, median ms a tick, in brackets the 99th where the last round took it. Best rival: Havok, for rays Box3D 0.1.0.

| Scene | Chrome: start | 0.9 | rival | Firefox: start | 0.9 | rival | State measured |
| --- | --: | --: | --: | --: | --: | --: | --- |
| rain | 3.62 | **2.41** (2.63) | 2.54 (2.96) | | | | 4f268116d |
| hulls2000 | 8.19 | **4.08** (7.33) | 6.83 (7.31) | | | | 4f268116d |
| rain | | 2.36 | 2.40 | 4.08 | **2.86** | 2.91 | 578dcaa25 |
| hulls2000 | | 4.27 | 6.6 | 8.66 | **4.73** | 7.1 | 578dcaa25 |
| heap1000 | 2.38 | **1.53** | 2.1 | 2.61 | **1.88** | 2.5 | 578dcaa25 |
| rays | 4.77 | **3.80** | 5.01 | 5.24 | **4.12** | 5.18 | 2a0eeaa16 |

The start was measured in earlier rounds than the rest. Rivals with one decimal are worked out from the ratio of that round.

Four threads, median ms, 4f268116d beside 972bb6c2f, the state just before helpers that wait awake shared short jobs:

| Scene | Chrome | change | Firefox | change |
| --- | --: | --: | --: | --: |
| bullets | 0.170 | -16 % | 0.20 | -8 % |
| carsgentle | 0.068 | -11 % | 0.12 | -12 % |
| dolls100 | 0.780 | -10 % | 0.82 | -9 % (-11 to 0) |
| heap1000 | 0.748 | -8 % | 0.76 | -4 % |
| ballsgentle | 0.077 | undecided | 0.12 | -9 % |
| washer | 6.33 | undecided | 6.68 | undecided (-3 to +6) |

Quality: of 278 judged numbers from 288 runs none differs between the start and dc6c97955, and every later state has the bits of that one. Same bits in 11 scenes, natively and in WebAssembly, on 1 and 4 threads, on x86 and (8 scenes) on arm64.

## Weak points, to be said openly

1. **In a calm game four threads bring far less than these tables say.** They were measured with one tick right after another. With a pause of 15 ms after each tick, as in a game, heap1000 takes 1.2 to 2.0 ms on four threads instead of 0.75, and 1.9 to 2.25 on one (only 4 runs). Each run is of one of two kinds, about 1.2 or about 1.95 ms. The clock swings between 2 and 5.4 GHz meanwhile, which fits; nobody matched single runs to it. The others slow down as well, and Bones stays ahead of them (quiet round, above).
2. **We are behind:**
   - ballsgentle on four threads in Chrome: 0.077 ms, Jolt with SIMD 0.053. Natively nearly level (0.039 to 0.037).
   - Beside the unreleased Box3D (804557e): rays 1.24 times in Chrome and 1.22 in Firefox; on four threads in Firefox the washer 6.7 to 5.5 ms and bullets 0.20 to 0.18; dolls100 level (0.82). mesh4000 is about level on one thread. These rival times come from another round than ours.
   - The slowest ticks of rain and hulls2000 are level with Havok's, no better.

## The washer on threads

- One thread, native, first round of work: 13.6 ms, Box3D unreleased 10.9. So **most of the gap is the work itself, not the threads**: tumbling hulls and boxes find new contacts all the time, and little can be kept. Early profiles had `touch_pair` at a third, then `gjk`, `Bvh.find` and the solver. Nobody has profiled it since the copies were taken out: begin there.
- Sharing short jobs earlier does nothing for it: its jobs are long.
- Where bodies travel: a thread that works on a contact is also the one that moves the body in 85 of 100 cases in the washer, 84 in bullets, 61 in heaps and hulls2000, 59 in rain. So there is little to win in the washer by placing work better.
- dolls100 gains only 1.7 times from four threads, natively too: it has about 180 short passes a tick, and each shared one loses about 1.4 µs. Fewer passes would help more than faster ones.
- **Tried and dropped:** bodies in the order of the tree, contacts within a colour by body, joints by 64 neighbours. The bits stay the same. On four cores that share a cache 0 to +4 %; on eight cores in two groups heap1000 -9 %, rain +3 %, washer 0 %; 550 bytes more. Beware when repeating it: natively on arm64 a round in which the threads spread over both groups showed -26 % and +32 % for the very same work. Pin to one group.

## Rays

- 12,000 rays and sweeps a tick. `Bvh.ray` is 40 to 45 % of it and `gjk`, for the sweeps, 15 to 18 % (arm64, before the last steps).
- A ray meets 5.4 nodes in the tree of what moves and 18.9 nodes and 3.8 triangles in the ground's mesh, at about 27 ns a node. **The cost of a node is what is left.**
- What won: looking among the things that move first where the ground is triangles (-28 % on arm64), and children sorted without branches (-2 %).
- Untried: stacks that are not filled with zeros for every ray (768 bytes), closed forms for a swept ball against a triangle or a box instead of `gjk`, one search instead of three calls for each ray, and rays in bundles, which would need a new call for games.
- Dropped: another order of the search (632aaf012): under 3 % in Chrome, nothing in Firefox.

## Other things for the next release

- **A flaw in `by_sat`, not mended:** for two hulls that touch, an edge direction can claim a gap of 0.5 to 6 mm: 21 of 22,093 cases in hulls2000. One line would cap it, but it changes the bits, so it needs the quality rows again.
- **Measure more scenes with pauses**, on one thread too: only heap1000 on four was compared. Few awake cores with a high clock may be worth more than many.
- **ballsgentle on four threads:** the work is so small (0.08 ms) that every wake counts. One thread for so few bodies was considered and left aside.
- **Tried for nothing**, so nobody does it again: larger limits for the linker's store merging; `gjk` begun from last tick's normal (0 %); `by_sat` before `gjk` for sunk pairs (0 %, and not provably the same); a shortcut in `by_sat` below 2.5 mm (at most 1 %, other bits); a short wait before a thread steals work (1.5 to 2 %); `report` by chunks (at most 2.7 %).
- **What did win in browsers:** in V8 every copy of a record is a call out of the compiled code, 2 to 5 ns even for 16 bytes. Copies were 8 % of rain and 11 % of hulls2000 and are 1.3 % now. `let x = list[i]` of a large record copies it; a path by index, a parameter or an output parameter does not. Test "a tick copies no list" watches over the lists only.
