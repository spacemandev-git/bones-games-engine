# surveyed

The engine's own makers in the form that [survey](../survey/README.md) looks at: dungeons, villages, castles and houses, land with its water and plants, cities, towns from pieces. `bones world many "flooded crypt"` uses it; a game that is made of these makers does too, for its own `survey_of`.

```blood
pub fn survey_of(n: u64) -> survey.World needs { std.tasks.Tasks } {
    let i = my_island(n)
    let w = survey.World { sea: 0.0, whole: true }
    w.ground(i.heights, 1)
    surveyed.water_in(mut w, i.map.water)                 // rivers and lakes
    surveyed.town_in(mut w, i.town, false)                // houses with rooms, stairs, doors, streets; true: their furniture is drawn, too
    surveyed.dungeon_in(mut w, i.crypt, i.crypt_at)       // rooms and what leads from one to another, doors, chests
    surveyed.plants_in(mut w, i.woods, 1.5)               // everything of 1.5 m and more
    w.stops = [survey.Place { name: "the beach", pos: i.start }, survey.Place { name: "the last room", pos: i.goal }]
    w
}
```

A whole one from a recipe and a seed: `dungeon_of`, `village_of` (on `valley(n)` or land of yours), `house_of`, `land_of`, `city_of`, `Kit.of(text)?.town(n)`. Doors stand open and give way. Each of these gives the walk a start and a goal; `town_in` and the others leave `stops` to you.
