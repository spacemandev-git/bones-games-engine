# sky

Air, sun, moon, stars, clouds, cloud shadows, fog and light shafts, from the ground to orbit. `Sky.prepare` returns the `gfx.Environment` that fits, so everything lit by gfx matches the sky.

```blood
let s = sky.Sky.new(mut f, sky.SkyDesc {})   // once, before the first Frame.begin

// Each frame
let w = sky.Weather.FAIR.mix(sky.Weather.STORM, t)
let h = sky.Heavens.at(sky.When { month: 9, day: 3, hour: 17.5, latitude: 47.0, longitude: 8.0 })
let env = s.prepare(app.w, app.h, sky.View { time, eye: cam.eye, heavens: h, weather: w })
f.begin(app.w, app.h, time, cam, env, lights)
// shadow passes
s.compute(f, mut c)
f.begin_opaque(mut c)    // your draws, then s.draw(mut c), then c.end()
f.begin_late(mut c)      // water, then s.draw_late(mut c), your draws, s.draw_rain(mut c), then c.end()
f.finish(mut c)
```

- **Sun:** `Heavens.at(When)` from date and place, `Heavens.angles(height, bearing)`, `Heavens.towards(dir)`, or `Heavens.of(weather, bearing)`.
- **Weather:** `CLEAR FAIR OVERCAST STORM SNOW GOLDEN_HOUR NIGHT MIST SEA_OF_CLOUDS`. All plain fields: `Weather { haze: 3.0, ..sky.Weather.FAIR }`. `wind` and `gust` are there for other systems too.
- **Rain and snow:** `rain` 0 .. 1 is how much falls, `snow` 0 .. 1 how much of it is snow; `draw_rain` draws it around the eye. `s.dry` holds boxes where none falls: rooms, porches.
- **Lightning:** `lightning` flashes a minute. Some reach the ground and `draw_late` draws their bolt; `s.flash` is this frame's, for thunder.
- **Looks:** weather, sun, wet ground, exposure and grading under one name: `let l = sky.Look.named("rainy_dusk")`, then `l.view(time, eye)` for `prepare` and `l.dress(mut frame, env)` for `begin`. `look_names()`: fair, golden_hour, blue_hour, overcast, rain, rainy_dusk, storm, night, mist, winter, desert, noir. `a.mix(b, t)` turns one into another. Your own is text, and `l.text()` prints it back:

  ```
  look harbour
  of rainy_dusk
  sun height 4 bearing 280
  picture contrast 1.1 temperature -0.2
  ```
- **Clouds:** `CloudLayer { cover, form, base, height, density, wind, seed }`, `form` 0 stratus .. 1 tower; two layers and `Cirrus`. The same time and seed give everyone the same clouds.
- **By hand:** `s.placed = [sky.PlacedCloud { pos, size, shape: .Anvil }]`, `s.boxes = [sky.FogBox { centre, size, density }]`, `s.storm_centre`.
- **Quality:** `s.grade(mut f, tier, scale)` every frame after `f.grade`: steps of the clouds, their size and the cells of the air, as shares of what `SkyDesc` asks for. By hand: `SkyDesc.steps`, `air_w/h/d`, `shadow_size`. Set `glare: 0` when a bloom pass does that work, `adapt: 0` when auto-exposure does.
- **What rests by itself:** clouds while the picture holds nothing but ground below them, or the weather has none; the clear sky until the sun, the weather or the eye's height is another; and three of four rounds of the reflections while nothing but slow clouds moves. A sun that moves in every frame keeps the last two awake.

## Several cameras
A `sky.Eye` holds what the sky remembers of one more camera: `s.trade(mut f, mut eye, true)`, then `prepare`, `compute`, `draw`, `draw_late` as ever, then `trade(…, false)`. The sun, the wind and the shapes of the clouds are shared. Its air has half the cells each way; in the first frames its clouds are coarse. `kit` does this for its views.

## The hook in gfx

`Frame.use_sky(SkyViews)` puts an environment cube, the air volume, the cloud shadow map and `BonesSky` into group 0 (`bones_env`, bindings 9, 10, 11). With them, `bones_sky`, `bones_reflection`, `bones_fog` and `bones_light` in the prelude read the sky; without them they work as before. Shaders of their own call `bones_cloud_shadow(world)` for sunlight and `bones_fog(color, world)` for air.

## Numbers

Apple M4 Max, 1920x1080, native, least of about 40 runs of 60 frames with other programs on the machine, in ms. A plain M4 needs three to four times as much.

| Slot | Flight | Fair | Overcast | Storm |
|---|---|---|---|---|
| 20 air tables | 0.04 | 0.04 | 0.04 | 0.04 |
| 21 clouds | 0.97 | 0.38 | 0.29 | 0.61 |
| 22 cloud shadow, every 4th frame | 0.09 | 0.03 | 0.04 | 0.04 |
| 23 air and fog | 0.15 | 0.15 | 0.18 | 0.17 |
| 19 environment cube, which gfx filters | 0.02 | 0.10 | 0.04 | 0.06 |

`Sky.draw` is part of the opaque pass, `draw_late` and `draw_rain` of the late one. CPU: `prepare` 50 to 160 us.

A plain M4 at 1920x1080 (`BONES_TIMES=1`, own time): clouds 0.5 in the starter, 2.5 over a meadow; air and fog 0.3 to 0.6. The reflections of a sky that eases on (gfx, slot 24) took 0.8 ms in every third frame and take 0.1 in each now. Fewer cloud steps (48 instead of 112) saved nothing there, nor did leaving out clouds behind trees more than 0.3 ms.

## Limits

- 8 placed clouds, 8 fog boxes, the first 64 lights, and those only within 250 m.
- Rain falls through roofs outside the `dry` boxes, wets nothing and makes no splashes.
- A complete change of weather in under about 5 seconds shows blocky cloud edges while it runs.
- Shafts use the gfx shadow cascades: beyond `shadow_distance` terrain does not shade the air, only clouds do.
- Air on geometry stops growing at `air_far` (50 km) and dims all colours alike.
- Above 20 km cloud cover goes over to large-scale fields, so single clouds change on the way up. Cloud shadows stop leaning at a sun 4 degrees high.
- Moonlight and stars are brighter than in nature. 62 stars are real, the rest and the Milky Way are made up in the right place.

## Papers

Bruneton and Neyret 2008 (transmittance table); Hillaire 2020 (multiple scattering and sky-view tables); Wronski 2014 and Hillaire 2015 (froxel fog); Schneider and Vos 2015 (clouds from layered noise); Wrenninge, Kulla and Lundqvist 2013 (multiple scattering octaves); Henyey and Greenstein 1941 (phase); Fliegel and Van Flandern 1968 (calendar); Astronomical Almanac, low-precision sun and moon.

## Demo

`games/sky_demo` tours 13 views. `SKY_STOP` = flight fair golden dusk overcast storm mist night above beside anvil high orbit holds one. `SKY_SUN`, `SKY_BEARING`, `SKY_HEIGHT`, `SKY_YAW`, `SKY_PITCH`, `SKY_HOUR` (universal time), `SKY_RATE` (times real time) and `SKY_TIME` (seconds) override it. `SKY_LOOK` shows a look by name, or by its text. WASD, Q, E and a held mouse button fly; Enter returns.
