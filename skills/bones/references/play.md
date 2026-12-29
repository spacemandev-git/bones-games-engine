# A game that plays well

Looks bring somebody to a game, the first half minute keeps them. A game can pass every check, be won by the tester and still be dull: a walk from goal to goal with a clock.

## Before it counts as done
Each of these is seen in the running game, not only in the rules:
1. **A goal** in one sentence on the picture, with the key, until it was done once.
2. **Ten seconds**: by then the player has done what the game is about, and something has happened by itself.
3. **Somebody against you**, seen and heard coming, who can be escaped and can win. A clock alone is no opponent; who stands still loses.
4. **A choice, again and again**: more for more risk. One more before going home, the short way past the danger, the strong blow that leaves you open. Is one answer always right? Change the numbers until both tempt.
5. **It rises**: every 20 to 30 seconds something is faster, more or new, and the end asks for what the beginning taught.
6. **Every press answers in the same tick**, seen and heard, also when it is refused: `k.hear_at("jump", feet)`, `k.hit("light", kit.Hit { pos })`. Who is hit stands still for as long as `hit` says (`hero.still`).
7. **An end that calls for another round**: one sentence says why it ended, a number and the best one so far (`logic.save`), Enter begins at once, and the next round is another (`logic.Rng.new(k.seed, "places")`).

A round takes one to three minutes; the first is mostly lost, the third or fourth won. `tools/bones go NAME` says under "How it plays" what a script can notice of this. Mend it, or say why this game is better without it: a puzzle needs no pursuer, a garden no clock.

## What is there for it
| You want | Call |
| --- | --- |
| somebody who comes after you | on foot and round walls `kit.Chaser.new(mut l, pos, 1.6, 0.3)`, each tick `c.step(mut l, feet, speed)`, before `l.step`; one that floats: move a point towards `feet`, as the shade of the empty game does |
| a warning before it is there | a sound of its own when it comes near, `k.intensity(0.0)` to `1.0` for the music, a light round it |
| a blow that is felt | `let still = k.hit("heavy", kit.Hit { pos, dir, of: "cloth" })`, then `hero.still = still`; twelve words from `light` to `heal` stand in `kit.HITS` |
| a trap, a platform that moves | in the scene `tags=foe` on an entity, `script lift to=6,0,0 period=5` moves it there and back; each tick `for p in l.tagged("foe") { if feet.distance(p) < 0.95 { … } }` with a blow in it, and a second in which it cannot strike again |
| lives, a number that jumps up, a bar over a foe | `k.hearts(now, 3)`, `k.number_at(at, 9.0, .Good)`, `k.bar_over(at, 0.4)` |
| a risk worth taking | what is carried counts by its square and is lost, or hunts, on the way; a chain that breaks when one is slow |
| a rise | one number that grows with the time or the wave and drives speed, count and gaps; new kinds one at a time, each shown alone first |
| a choice between rounds, luck that is fair, time that waits, rooms that remember, foes who see | `tools/bones guide mechanic` lists such rules, each with a tested example |

## What makes it dull
- **Tamed for the tester.** It walks straight on and cannot flee. Never take the danger away for it: let it ask for a calm world, `app.env("CALM") is .Some(_)`, as the empty game does.
- **A loss that nobody feels**: time or life that runs out silently on touch. Blow, sound, push, and a moment to get away.
- **A long way before anything happens**, or five things to read.
- **Danger out of nowhere.** What can catch you is in sight, or heard, two seconds before.
- **The same deed fifteen times.** The fifteenth must differ from the first.

Try it three ways before you hand it in, with `tools/bones play NAME` or `playtest --play`: careful, greedy, and standing still. Careful and greedy should both nearly work; standing still should not.
