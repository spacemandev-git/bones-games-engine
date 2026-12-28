# survey

Many seeds of one maker of 3D worlds beside each other, and in words what is wrong and what is dull. `bones world many` is this from the command line; a game needs none of it.

```
bones world many "river village with an inn" --seeds 24     a sheet, and the list, worst first
bones world many games/lakeside/assets/lake.scene           a scene with other seeds; recipe files and .pieces too
bones world many isle_demo                                  a game's own maker, see below
bones world many "large crypt" --seed 7 --at 28.6,0,25.2    one seed in large, looking at the spot that a finding names
```

A seed is made, walked by `nav` and by a body in `phys`, drawn without a graphics card (plan, view at the start, at the goal, the best view on the way) and asked every rule. Same answer on every machine.

**A maker of your own** gives a `survey.World` for a seed. Put this into a file of your game and `survey` into its `package.blood`; `bones world many MY_GAME` finds it:

```blood
pub fn survey_of(n: u64) -> survey.World needs { std.tasks.Tasks } {
    let m = my_maker(n) catch { Bad { why } => return survey.World.refused(why) }
    let w = survey.World { recipe: m.text(), closed: true }         // closed: under a roof, nobody may see out
    w.model(m.model, math.Mat4.IDENTITY, .Built)                    // what one sees: model, mesh, box, ribbon, tree
    w.solid(m.walls, math.Vec3.ZERO, math.Quat.IDENTITY)            // what one bumps into: solid, block, hull; box and ground are both
    w.stops = [survey.Place { name: "the gate", pos: m.start }, survey.Place { name: "the throne", pos: m.goal }]
    for r in m.rooms { w.rooms.push(survey.Room { name: r.kind.clone(), pos: r.floor, size: r.size, links: r.doors.clone() }) }
    w
}
```

Only what you fill in is asked about: `places`, `rooms`, `doors`, `stairs`, `houses`, `trees`, `pieces`, `lines` (rivers, roads, bridges, lakes), `notes` (what the maker itself has to say), `whole` (all of the land is there to be played in), `sea`. For the engine's own makers `surveyed` does it: `town_in`, `dungeon_in`, `water_in`, `plants_in` put one into your world, as `games/isle_demo/survey.blood` shows.

**Rules** are a list in `find.blood`: a name, what to change, and a function that says where it fires. `find_tests.blood` wants for each a world in which it must fire and one in which it must not.

**How alike** two seeds are is a number from 0 to 100: what is built and what is not from above (40 %), the plan in words such as "one bridge, streets that branch" (35 %), and what one sees from the start, the goal and on the way (25 %). From 88 on they are twins. One of these alone deceives: villages with the same plan look different from above.

**What it does not see:** whether it is beautiful, fair or fun; foes, light and story; and a way that opens only by a switch. A closed door counts as one that gives way.
