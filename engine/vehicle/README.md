# vehicle

Cars, trucks, motorcycles, drift karts, boats, aeroplanes, helicopters, drones, hovercraft and tanks. No physics engine needed: a vehicle reads a
`Body` (plain data) and a cast function, and returns a force and torque. Fixed 60 Hz ticks with substeps inside; same input, same bits.

```blood
let car = vehicle.Car.new(vehicle.rally_car())          // a CarDesc is data: copy one and change numbers; `problem()` says what is wrong
let body = car.desc.body(v3(0.0, 0.0, 0.0), 0.0)        // on the ground, heading 0 is -Z
let gas = vehicle.Drive { throttle: 1.0, steer: 0.3 }   // also brake (reverses at rest), hand, clutch, up, down
car.step(mut body, gas, vehicle.TICK) { from, dir, max => ground.ray(from, dir, max) }   // alone, with the small integrator here
let w = car.tick(body, gas, vehicle.TICK) { from, dir, max => world.cast(from, dir, max) }   // or: w.force, w.torque for your rigid body
```

| Type | Controls | Presets |
| --- | --- | --- |
| `Car` | `Drive` | `city_car sports_car rally_car truck off_road bus motorcycle`, all in `garage()` |
| `Kart` | `KartInput` (hold `hop` while steering to drift; let go for the boost), `slipstream` | `kart_desc` |
| `Boat` | `Helm`; water is `\|x, z, t\| -> height`; wind | `speedboat trawler sailboat` |
| `Plane` | `Stick`; `guide` flies a bank and climb, `fly` holds heading, altitude, speed | `trainer_plane jet_plane` |
| `Copter` | `Sticks`; `goto` flies to a point | `helicopter drone` |
| `Hover`, `Tank` | `Drive`, `Levers` | `HoverDesc {}`, `tank_desc` |

- **For sound, particles, drawing:** `car.rpm .gear .throttle .impact .abs_on`; each `Wheel` has `slip side scrub load ground contact spin` and `matrix`. If
  a wheel stands on something that moves, push it with `-w.drive`, `-w.lateral`, `-w.load` at `w.contact`. `Marks` and `MarksView` keep and draw skid marks.
- **Marks that lie on the ground**: `Tread.new(mut frame.decals, ink, 400, 4)` and `tread.add(mut frame.decals, slot, wheel, width, body, surfaces)` after
  every tick leave tyre marks as decals (`library/decals/tyre_track.mat`): dark skids on a road, ruts on soft ground. They follow bumps, take rain and
  shadow, and the oldest fade. `Marks` stays the cheaper one, a strip of its own drawn over the ground.
- **Bots:** `Path.smooth(corners, half_width, spacing, closed)`, `.racing_line(margin, rounds)`, `.plan(top, lateral, accel, brake)`, then `Driver.drive`.
- **Looks:** `car_model(desc, paint)`, `wheel_model` and friends build a `geo.Model` from the numbers that drive it; `Kit` helps to build others.
- **Tuning:** `desc.measure(geo.ASPHALT).text()`, or `REPORT=1 build/vehicle_demo`. Units are SI; read the `///` on each field.

## Numbers
Measured on asphalt; tests hold them inside bands of published figures for such vehicles.

| | 0-100 km/h | top km/h | 100-0 m | lateral g | turning circle m |
| --- | --- | --- | --- | --- | --- |
| city car | 10.2 s | 200 | 41.1 | 0.85 | 10.0 |
| sports car | 3.7 s | 312 | 31.0 | 1.05 | 10.3 |
| rally car | 4.5 s | 199 | 39.8 | 0.86 | 9.3 |
| truck, 18 t | 0-50 11.6 s | 89 | 55.1 (from 87) | 0.61 | 16.7 |
| off-road | 7.8 s | 197 | 45.0 | 0.74 | 11.6 |
| bus, 13 t | 0-50 10.7 s | 99 | 52.7 (from 97) | 0.67 | 20.1 |
| motorcycle | 3.7 s | 254 | 41.6 | 1.03 at 45 degrees of lean | 8.1 |

Speedboat 81 km/h planing; keelboat 5.8 knots across an 8 m/s wind and 5.0 at 45 degrees to it; trainer off the ground in 290 m, 223 km/h; tank 64 km/h.

CPU per tick (M4, one core, over `geo.Heights`): car 5-9 us, kart 2, tank 19, hovercraft 3, boat 4-9, aeroplane 6-7, helicopter or drone under 1.
The demo at 1920x1080 on an M4, quickest frames while two dozen other programs shared the machine: opaque pass 3.7 ms (woods, terrain, six cars),
late pass (lake, marks, dust, dial) between 0.1 and 2.8 ms, post 0.1 ms; the engine does not time shadows. CPU per frame: simulation of six cars with
their collisions 0.17 ms, preparing the drawing 1.1 ms.

## Limits
One ray under each wheel: a tyre does not feel a kerb's face, and wheels have no mass of their own beside spin. Ground velocity under a wheel is
taken as zero. Suspension is a spring and damper, not linkages. Hulls touch the ground by corner points; vehicle against vehicle is left to the physics
engine (the demo has a small stand-in). No clutch wear, tyre heat, fuel or damage. Boats make no waves. Planes have no ground effect, helicopters
no autorotation. The kart is tuned for fun, not for truth. No sound: the outputs above are meant for the audio package.

## Papers
Pacejka, *Tyre and Vehicle Dynamics* (Magic Formula, combined slip, contact-point relaxation). Bernard & Clover 1995 (tyre slip at low speed). Prandtl's lifting
line; Khan & Nahon 2015 (wings after the stall). Glauert (rotors in forward flight), Cheeseman & Bennett 1955 (rotors near the ground). Coulter 1992 (pure
pursuit). Fritsch & Carlson 1980 (monotone curves, body shapes). Catmull & Rom 1974 (roads).
