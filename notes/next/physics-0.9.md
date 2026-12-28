# Physics in 0.9: the best of its class in a browser, and shown to be

28 December 2026. Wanted by the user: "I want to make sure that our physics engine is best of the class in any browser-based engine out there."

## What is known
- For 0.8 Bones was measured beside Box3D 0.1.0, Rapier and Jolt, natively and in node: branch `bench/physics` of the measuring repository, `physics/METHOD.md` and `README.md`. The same scenes for all, one referee who judges everybody's places, rows kept.
- 0.8 then kept contacts, put joints in lanes of four, let threads keep their share and solved on several threads in the browser. **After that nobody was measured again beside the others.** What is open stands in [physics-0.8](physics-0.8.md) and at the end of that README ("What to mend", 5; "Not measured").
- Never measured: a real browser's page; Havok, PhysX, ammo, cannon-es; Windows, a Mac; bodies that come and go all the time; characters, rays and sweeps in number; vehicles; snapshots; start and download.

## When may we say "best of its class"?
Settled before measuring; not to be moved afterwards. In a real page, in Chrome, Firefox and Safari, (a) with one thread, which is what most pages have, and (b) with as many threads as each engine can use:
1. **Speed**: in every scene the median and the 99th of 100 ticks are no more than 5 % behind the best other engine, and in most scenes ahead. No scene more than 1.2 times behind.
2. **Quality**: nothing falls, tunnels, stumbles, trembles or gets torn that another engine at the same cost holds. Bones is worst in no row.
3. **Same bits** on any number of threads and on every machine and browser, tested there.
4. **Weight**: download and time to the first tick no worse than the others'.
What is not reached is said with its number. "Level with X on Y" is a fine result; a claim that leaves out the lost rows is not.

## The others
As people use them in a browser, newest published version, their makers' own advice for settings: Rapier (`@dimforge/rapier3d-simd`, also the plain one), Jolt (`jolt-physics`, one thread and many), Havok (`@babylonjs/havok`), PhysX (`physx-js-webidl`), ammo, cannon-es, Bounce (`@perplexdotgg/bounce`), and Box3D built for the browser by us (release and newest state). Look for further ones that games really use. Licences are read first; nothing of theirs is committed.
**Fair to them:** same scenes, same sleep setting, about equal work, and also each at its own default. An engine that cannot do a scene gets "cannot", not a bad time. Bindings that cost time are counted, for a game pays them too, and named.

## Work
| Branch | What |
| --- | --- |
| `v09/phys-bench` | measures: the page, the engines, the scenes, quality, the table of lost rows. Changes nothing in the engine |
| `v09/phys` | the only one who changes `engine/phys`: mends lost rows, the worst first |

New scenes beside the old: rain (bodies come and go), a crowd of characters on stairs and moving ground, ten thousand rays and sweeps a tick, cars with ray wheels, hulls only, a wall shot to pieces, a small everyday game scene (60 bodies, one character), snapshot and rollback of 8 ticks.

- **Rows are kept**, failures too, with method changes and costs. The user will publish a report.
- **A change of bits is allowed** between versions; within one version all machines agree. `games/same` and the hash stay green.
- Checks for overflow and bounds stay on in what games ship. What they cost is measured once.
- `start_third` has little room to grow (`tools/test/size.mjs`); say bytes with every change.
