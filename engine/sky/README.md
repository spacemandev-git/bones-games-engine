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
f.begin_late(mut c)      // s.draw_late(mut c), then your draws, then c.end()
f.finish(mut c)
```

- **Sun:** `Heavens.at(When)` from date and place, `Heavens.angles(height, bearing)`, `Heavens.towards(dir)`, or `Heavens.of(weather, bearing)`.
- **Weather:** `CLEAR FAIR OVERCAST STORM GOLDEN_HOUR NIGHT MIST SEA_OF_CLOUDS`. All plain fields: `Weather { haze: 3.0, ..sky.Weather.FAIR }`. `wind`, `gust` and `rain` are there for other systems.
- **Looks:** weather, sun, wet ground, exposure and grading under one name: `let l = sky.Look.named("rainy_dusk")`, then `l.view(time, eye)` for `prepare` and `l.dress(mut frame, env)` for `begin`. `look_names()`: fair, golden_hour, blue_hour, overcast, rain, rainy_dusk, storm, night, mist, winter, desert, noir. `a.mix(b, t)` turns one into another. Your own is text, and `l.text()` prints it back:

  ```
  look harbour
  of rainy_dusk
  sun height 4 bearing 280
  picture contrast 1.1 temperature -0.2
  ```
- **Clouds:** `CloudLayer { cover, form, base, height, density, wind, seed }`, `form` 0 stratus .. 1 tower; two layers and `Cirrus`. The same time and seed give everyone the same clouds.
- **By hand:** `s.placed = [sky.PlacedCloud { pos, size, shape: .Anvil }]`, `s.boxes = [sky.FogBox { centre, size, density }]`, `s.storm_centre`; `s.flash` is this frame's lightning, for thunder.
- **Quality:** `SkyDesc.steps`, `air_w/h/d`, `shadow_size`. Set `glare: 0` when a bloom pass does that work, `adapt: 0` when auto-exposure does.

## The hook in gfx

`Frame.use_sky(SkyViews)` puts an environment cube, the air volume, the cloud shadow map and `BonesSky` into group 0 (`bones_env`, bindings 9, 10, 11). With them, `bones_sky`, `bones_reflection`, `bones_fog` and `bones_light` in the prelude read the sky; without them they work as before. Shaders of their own call `bones_cloud_shadow(world)` for sunlight and `bones_fog(color, world)` for air.

## Numbers

Apple GPU, 1920x1080, native. Other programs shared the GPU, so: lower quartile of 90 frames, best / median of 6 runs, in ms.

| Slot | Flight | Fair | Storm | Mist | Orbit |
|---|---|---|---|---|---|
| 20 air tables | 0.11 / 0.11 | 0.10 / 0.15 | 0.10 / 0.13 | 0.11 / 0.14 | 0.13 / 0.20 |
| 21 clouds | 3.29 / 3.54 | 1.57 / 2.51 | 1.88 / 2.92 | 0.58 / 0.70 | 0.95 / 1.22 |
| 22 cloud shadow | 0.24 / 0.26 | 0.08 / 0.23 | 0.10 / 0.15 | 0.01 / 0.05 | 0.41 / 0.60 |
| 23 air and fog | 0.62 / 0.85 | 0.64 / 1.01 | 0.95 / 1.66 | 1.10 / 2.12 | 1.25 / 1.66 |
| 24 environment cube | 0.11 / 0.35 | 0.24 / 0.71 | 0.21 / 0.39 | 0.09 / 0.24 | 0.18 / 0.23 |

`Sky.draw` is part of the opaque pass, about 0.8 ms full screen. CPU: `prepare` 50 to 160 us. Not measured in a browser.

## Limits

- 8 placed clouds, 8 fog boxes, the first 64 lights, and those only within 250 m.
- Lightning lights clouds and ground; no bolt is drawn. Rain is only a number.
- A complete change of weather in under about 5 seconds shows blocky cloud edges while it runs.
- Shafts use the gfx shadow cascades: beyond `shadow_distance` terrain does not shade the air, only clouds do.
- Air on geometry stops growing at `air_far` (50 km) and dims all colours alike.
- See-through objects of the late pass draw over clouds that stand in front of them.
- Above 20 km cloud cover goes over to large-scale fields, so single clouds change on the way up. Cloud shadows stop leaning at a sun 4 degrees high.
- Moonlight and stars are brighter than in nature. 62 stars are real, the rest and the Milky Way are made up in the right place.

## Papers

Bruneton and Neyret 2008 (transmittance table); Hillaire 2020 (multiple scattering and sky-view tables); Wronski 2014 and Hillaire 2015 (froxel fog); Schneider and Vos 2015 (clouds from layered noise); Wrenninge, Kulla and Lundqvist 2013 (multiple scattering octaves); Henyey and Greenstein 1941 (phase); Fliegel and Van Flandern 1968 (calendar); Astronomical Almanac, low-precision sun and moon.

## Demo

`games/sky_demo` tours 13 views. `SKY_STOP` = flight fair golden dusk overcast storm mist night above beside anvil high orbit holds one. `SKY_SUN`, `SKY_BEARING`, `SKY_HEIGHT`, `SKY_YAW`, `SKY_PITCH`, `SKY_HOUR` (universal time), `SKY_RATE` (times real time) and `SKY_TIME` (seconds) override it. `SKY_LOOK` shows a look by name, or by its text. WASD, Q, E and a held mouse button fly; Enter returns.
