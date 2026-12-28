# Changing armour and equipment: design

28 December 2026, for 0.9. A proposal: nothing of it is built. The numbers come from two throwaway programs that are not in the repository.

**In one paragraph.** A game keeps a list of its things in a text file, one line each. `hero.equip(mut k, "steel helmet")` puts one on, whatever it is made of. A person who was woven from words is woven again in the background, and the finished one takes the place of the old in one tick. A piece from a file or a sculpture is a skinned model of its own on the same skeleton. A thing in a hand is a model of its own at the grip. The exchange itself already works: no joint moves by even 0.1 mm. What does not work yet is the time: today's weaving stops the picture for 12 to 410 ms.

![Bare, cuirass, helmet, everything; each beside a twin who never changes](trial-swap.jpg)

Three looks (facet, real, painted). In each picture the right person was changed at tick 60, running and in the middle of a blow; the left one never changes. Pose, blow and shadow stay in step.

## The calls

```text
// assets/gear.txt: a thing, its slot if the words do not tell it, what it is, what it excludes
steel helmet   = helmet color=steel plume=red
wizard robe    = robe color=blue                          // takes chest and legs: the table knows
great sword    = blade length=1.3 hands=2                 // takes both hands
horned mask    slot=head = file horned.glb hides=hair,ears
lucky charm    slot=charm = nothing                       // a slot of the game's own, nothing to see
```
```blood
let off = g.hero.equip(mut g.k, "steel helmet")   // what had to come off for it, to go back into the bag
g.hero.unequip(mut g.k, "head")                   // gives back what was there
g.hero.worn()                                     // "head=steel helmet; feet=long boots"
g.hero.wear(mut g.k, line)                        // the whole outfit from such a line; the same line twice does nothing
```

- **The name is enough**; the slot comes from the list or the table. You proposed `equip("head", "steel helmet")`. I would leave the slot out, because a slot that contradicts the thing is one more way to be wrong. `equip_in(mut k, "off hand", "dagger")` is there for things that fit two slots.
- **Words work without a list**: `equip(mut k, "helmet color=gold")`.
- **The same four on `Actor`**, for others than the hero. In a scene file: `npc who=guard wears="steel helmet; long boots"`.
- **Excluding things**: the new thing wins, and what it excludes comes off, is returned and is named in the log: `great sword needs both hands: round shield came off`. Refusing instead would make every game write that rule itself.
- **Slips** go to the log as `mistake:` with what is possible: `no thing "steel helmt" in gear.txt; near it: steel helmet, steel gloves`. The person keeps what they wear.

With the bag, the slots of the figure are a second grid of the same screen:

```blood
if g.screens.moved("wear") is .Some(m) {
    let off = g.hero.equip(mut g.k, g.bag.items[m.0].name)
    g.bag.swap(m.0, off)                          // written by `ui add my_game wardrobe`
}
```

## Slots

| Slot | Words that go there without being told |
|---|---|
| head | helmet, hat, headwear, hood |
| face | glasses, masks from files |
| neck | scarf, cowl, shawl, necklace |
| chest | shirt, tunic, vest, coat, robe (+ legs), jerkin, cuirass |
| shoulders | pauldrons |
| arms | bracers, wraps, plates of the arms |
| hands | gloves, gauntlets |
| waist | belt, sash |
| legs | trousers, skirt, panels, plates of the legs |
| feet | boots, shoes |
| back | cloak, cape, pack, quiver |
| main hand | blade, axe, hammer, pole, bow (+ off hand), tools |
| off hand | shield, buckler, torch, lantern |

A person's own clothes lie underneath and return when a slot is empty. Cuirass and jerkin go over the shirt; a coat or robe replaces it. The table is one constant that the guide prints, so the two cannot drift apart. The words are to be checked against `words.blood` once `v09/bodies` is joined.

## Which way for whom

| | (a) weave anew, then exchange | (b) a skinned model of its own | At the grip |
|---|---|---|---|
| For | people of `cast`, pieces from words | pieces from files and sculptures; characters brought in | everything in a hand |
| Fit | hair, shirt and trousers are cut for the piece | only hiding whole parts: hair, ears, feet, zones | none needed |
| Appears | after the weaving | at once, if loaded | at once: a change of weapon in a fight never waits |
| Memory | one model for each *different* person now worn | one for each piece and body shape | one for each piece |

Why not (b) for everything? It pokes through more. Worst depth in mm (idle, walk, run, turn, punch, kick):

| | woven as one | piece laid over unchanged clothes |
|---|---|---|
| boots over trousers, real | 0 | 38 |
| boots over trousers, facet | 0–8 | 17–27 |
| cuirass over shirt, real | 31–35 | 48–53 |
| cuirass over shirt, facet | 28 | 20 |
| all others | the same | the same |

## What was measured

One Linux machine that others used at the same time, so single values wander. "Today" means `Kit.actor` called in the running game.

| Bare → everything on | facet | real | painted |
|---|---|---|---|
| weaving, all steps | 8.8 → 20.6 ms | 15.6 → 30.1 ms | 103 → 185 ms |
| longest single step | 4.6 → 8.5 ms | 2.2 → 5.1 ms | 14 → 21 ms |
| upload of the near model alone | 0.9 → 1.4 ms | 3.1 → 5.4 ms | 1.8 → 4.5 ms |
| **longest picture today, native** | 12–18 ms | 27–40 ms | 164–282 ms |
| longest picture today, WebGPU | 27–56 ms | 33–75 ms | 95–282 ms |
| longest picture today, WebGL2 | 18–90 ms | 21–51 ms | 185–412 ms |
| near model there, native | 20–48 ms | 79–131 ms | in that picture |
| near model there, browser | 49–305 ms | 99–603 ms, once 1,707 | in that picture |
| jump of the joints | 0.0 mm | 0.0 mm | 0.0 mm |

No errors of the graphics card in either browser path. A usual picture takes 1–3 ms native (once 7.6) and 1–7 ms in the browser.

**What a piece changes in the rest of the person:** a cape nothing; a helmet hair and ears; a cuirass the shirt; pauldrons the shirt (both also 3 % of a facet face); boots the trousers. Hands never. So most of each weaving (face, hair, untouched clothes) is done again for nothing.

## How the time comes down

1. **The old model stays until the new one is complete.** Then model, rig and pose change in one tick, at the same place in the walk and in the blow. A second change while the first is weaving replaces it.
2. **Finished parts are kept.** Each surface already knows its recipe line. Only lines whose neighbours changed are woven again.
3. **Finer steps**: closing a facet level, painted start and hair, and the upload, part by part.

By arithmetic, not by trial: at 2 ms in each picture, everything on would take about 12 pictures (0.2 s) for facet and 20 (0.33 s) for real with step 3 alone. Real therefore needs step 2 for the 0.3 s, and painted (about 100 pictures) cannot do without it. I build step 2 first for a helmet on a painted person; if that fails, painted misses the mark and I say so then.

## Memory

- Each *different* person now worn: 1.3 MB facet, 3.6 MB real (+ 2.7 MB of textures, once), 3.5 MB painted.
- 20 people, all dressed differently: about 26, 72 and 70 MB. All alike: one of them.
- 24 pieces as models of their own: about 3 MB facet, 5 MB real. An estimate from the sizes of six pieces.
- **Today `k.casts` keeps every outfit for ever**: six slots with four pieces are 4,096 combinations. Outfits nobody wears must be let go, apart from the last few.

## Saving and sending

- **Save**: `worn()` is one line of text, a field of the game's own save. `wear(line)` after loading. A thing that is no longer in the list is named and left out.
- **Rooms**: the line belongs in the game state, since rounds are rewound and played again. There is no kit there, so the rules are plain functions on the list: `gear.equip(mut p.worn, "steel helmet")`. Drawing calls `wear(p.worn)` each picture, which does nothing while the line is the same.
- **Only names travel**, never recipes or paths. A client asks, the server checks that the thing is in the list and in that player's bag.

## Against the marks

| Mark | Where it stands |
|---|---|
| 1. at most 25 lines | about 12 lines of Blood by my count, plus 24 lines in `gear.txt`. Not compiled. **Do lines of the list count?** |
| 2. 2 ms, 0.3 s, no jump | no jump: shown. 0.3 s: met natively, not always in the browser. 2 ms: missed by all today |
| 3. memory by pieces | not today; needs the letting go. With (a) it grows with different people now worn |
| 4. at most 5 mm | **not met by woven armour today**, with or without a swap (cuirass 28–35 mm, plates on plates up to 48). I propose: no worse than woven as one, and the tests of `cast` stay green |
| 5. costs nothing unused | not measured. Planned as a file of its own that `held` keeps only for games that name it |
| 6. WebGPU and WebGL2 | both ran |
| 7. faces, hair, looks | three looks seen in pictures; hair goes under the helmet in all three |
| 8. slips are named | designed only |

## What must wait, and what I need

- **`v09/bodies` joined**, then leave to work in `engine/figure`: keeping parts, finer steps, `plates only=arms|legs` (one word covers both slots today). The facet numbers are to be measured again: its bodies change.
- **`engine/gfx`**: filling a model part by part, and leaving out parts of one drawn person. Small additions; who owns it now?
- **`Fighter`** has its own way to hold a weapon. I would let `equip` for the hands go through it when there is one. Whoever owns `fight.blood` should agree.
- **From you**: the answers below, a place for the example, the line in AGENTS.md.

Order: (1) list, table, rules, saving, tests, all without figure; (2) hands and own models; (3) exchange with the old model staying; (4) kept parts and finer steps; (5) bag, npc, guide, example, trial with a small model. After (3) it is right but not smooth.

## Doubts

- **Kept parts are the risk.** A shirt depends on the slope of the shoulders, the slope on the armour, and 3 % of a facet face too. A forgotten neighbour gives a gap. The test must compare the kept way with weaving all anew, for every piece and look.
- Cloak, skirt and plume have joints of their own, which start at rest after a change. A cloak may twitch once when a helmet goes on; their state should be carried over by name.
- A game that is rewound holds old model numbers. `Batch.mark` can tell; not tried.
- (b) for characters without our joint names needs weights carried over from the body. I would leave that out of 0.9 and say so by name.
- Not tried: drawing (b), a thing in the hand during a change, a cloak that swings through one, `npc`, rooms, saving. "Slash" was not in the poke test.

## To decide

1. Name alone instead of slot and words?
2. Something excluded comes off, instead of a refusal?
3. Mark 4 as "no worse than woven as one"?
4. Do lines of `gear.txt` count towards the 25?
5. If painted people cannot keep the 2 ms: ship them with a named limit, or hold the feature back for them?
