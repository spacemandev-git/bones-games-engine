# weather

An organ, a module that extends the engine ([what is that?](../../docs/ORGANS.md)): rain, storm, mist and snow that come and go by themselves, over half a minute, in any game on `engine/kit`. It comes with the engine.

```sh
tools/bones organ add weather my_game        # shows what it brings and changes nothing
tools/bones organ add weather my_game --yes  # adds it
```

![The village of the starter game in a storm, the lamps mirrored in the wet ground](storm.webp)

Without a word from you it begins with the sky your game has, and turns every few minutes. A block in the scene says otherwise; put it on any one entity:

```
entity air
  weather first=mist minutes=4 kinds="own,mist,rain" seed=7
```

`first` is how a round begins, `minutes` how long one kind stays (0: for good), `kinds` what may come: `own`, `cloudy`, `mist`, `rain`, `storm`, `snow`. The same seed gives the same weather, tick for tick.

| | |
| --- | --- |
| Tells | `weather.Report { kind, rain, snow, wind, fog, wet }`: read it with `organ.Ask<weather.Report>` |
| Hears | `weather.Wish { kind, seconds }`: another organ says it, or the game sends it with `g.organs.all.weather.wishes.send(…)` |
| For the game | `Weather.set(kind, seconds, now)`, at once or over the usual half minute |
| Settings | lightning flashes on or off, how loud rain and wind are |
| Saves | everything, so a loaded game goes on in the same rain |
| Touches | nothing outside the game |

Rain wets the ground within a minute; it dries in about two, faster in wind. Thunder follows its flash by the way sound has to go.

## Limits

- Snow falls but does not whiten the ground.
- Rain falls through roofs: the kit does not know what is indoors.
- Physics does not feel the wind. Read `Report.wind` and push what should fly.

Tests: `tools/blood test organs/weather`.
