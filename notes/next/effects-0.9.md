# Special effects in 0.9: really well done

28 December 2026. Wanted by the user, as the last thing for this release: "a better sfx system. I want to make sure that the special effects are really well done."
Meant: what one sees (fire, blasts, magic, smoke, water, hits). Its sound and the feel of it belong to it, a new sound system does not.

## What is there
`engine/vfx`: effects as text, simulated on the graphics card, 30 presets, 43 in `library/effects`, tools that describe, refine, review, compare and rebuild from a film. That base is good and stays.

## What the coordinator saw (16 effects at 480x270, a beginning, not the verdict)
| Good | Weak |
| --- | --- |
| `explosion`, `smoke_column`, `lightning`, `portal`, `summoning_circle` | `fire`, `wall_torch_fire`: straight tongues side by side like a gas burner, a huge even glow, a hard patch of light on the ground |
| | `water_splash`: white needles, no water. `frost_burst`: lumps like cotton. `ground_slam`: dust like popcorn |
| | `hit_impact`: a ring and strokes, no force. `blast_small`, `frost_burst`: the first picture is a white blob without shape |
| | `shield_bubble`: soft dots that belong to nothing |
| | shadows of smoke are dotted |

**The three gaps**
1. **Without WebGPU there are no particles at all.** A game in such a browser has no fire, no smoke, no sparks, only their lamps.
2. **One look for all.** Every effect is half real. Beside low-poly people, in a cartoon, in ink or in pixels it is a foreign body.
3. **An effect is not yet a hit.** What makes a blow felt (a short stop, a push of the camera, a flash on what was hit, debris of its own stuff, the sound at the same moment) a game has to put together by itself.

## When is it "really well done"?
- One knows what it is from a single picture without a caption, and from its outline alone; at the size it has in play, not only near by.
- It has a beginning, a height and an end: anticipation, a hard first moment WITH a shape, a tail that thins out, nothing that pops in or out. Judged in motion (at least twelve pictures a second or a film), never from one picture.
- Values first: a bright core, a middle, a dark; colour that changes with heat or age. Not everything white.
- It belongs to the place: lit by its light, throws light and shadow, meets the ground, moves with the wind, bits of what was hit.
- It belongs to the style of the game: the same word gives a low-poly, a painted, a cartoon and a real fire.
- It leaves the play readable: a player still sees hero, foe and goal.
- It costs little: a scene with a dozen effects keeps 60 pictures a second on a Mac mini M4 and a phone, and nothing hangs at the first one.

## Work
| Branch | What |
| --- | --- |
| `v09/fx-critic` | judges: all of what is there, in motion, in a game, in the styles, beside others; the list. Changes nothing |
| `v09/fx-web` | effects in browsers without WebGPU. The files that simulate and draw |
| `v09/fx-make` | after the first verdict: the looks, presets and library, styles, the whole hit in one call. Presets, words, library |

Critic and maker are never the same agent. Pictures and films of other games and engines are for looking only: never committed, never built in. Own code and formulas, no image files. Same seed and time, same picture. `start_third` has little room: bytes with every step; who plays no effect pays nothing.
An existing game keeps running; its effects may look better. A word that keeps the 0.8 look only if the critic finds that somebody would miss it.
