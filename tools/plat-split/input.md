# input: keys, mouse, fingers and pads

The part of [`app`](../app/README.md) that knows neither window nor graphics card: `Input`, `Event`, `Touch`, the keys and events by name, gamepads (`Pads`, `Feel`, `Look`, `Gyro`, `Shaker`, `Learn`),
`app.env`, `app.log`, `app.languages` and `app.load_now`. The README of `app` describes them.

**All names begin with `app.`** A game that depends on `app` has them. A package that reads input and draws nothing, as [`logic`](../logic/README.md) does, depends on `input` instead: a
change to the graphics then leaves it alone.

```blood
let i = app.Input.new()
i.apply(app.Event { kind: app.EV_KEY_DOWN, code: app.KEY_SPACE })
assert i.hit(app.KEY_SPACE)
```

In `package.blood`: `Dep { name: "input" }`.
