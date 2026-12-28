```fields
```

```blood
fn Game.screens(mut g: Game) {
    if g.run.paused { return }

    g.ui.spot("hud_lap", .TopLeft, ui.Area { dir: .Column, gap: 2.0, pad: 8.0 })
    g.ui.text("Lap ${g.run.lap} / ${g.run.laps}")
    g.ui.heading(ui.clock(g.run.time))
    if g.run.best > 0.0 {
        let best = ui.clock(g.run.best)
        g.ui.small("Best $best")
    }
    g.ui.close()

    g.ui.spot("hud_place", .TopRight, ui.Area { pad: 8.0 })
    g.ui.title("#${g.run.place}")
    g.ui.close()

    let part = if g.run.top_speed > 0.0 { g.run.speed / g.run.top_speed } else { 0.0 }
    let kmh = g.run.speed.to_u32()
    g.ui.spot("hud_speed", .BottomRight, ui.Area { dir: .Column, gap: 8.0, pad: 8.0 })
    g.ui.row(10.0)
    g.ui.gauge("speed", part, .Bolt, .Accent, "$kmh", 96.0)
    g.ui.heading("Gear ${g.run.gear}")
    g.ui.close()
    g.ui.meter("fuel", g.run.fuel, ui.Meter { of: 100.0, icon: .Flame, tone: if g.run.fuel < 25.0 { .Danger } else { .Good } })
    g.ui.close()

    g.ui.spot("hud_powers", .Bottom, ui.Area { dir: .Row, gap: 12.0, pad: 8.0, scroll: true })
    for i in 0..g.run.powers.len() {
        let p = g.run.powers[i].clone()
        g.ui.open("power$i", ui.Area { dir: .Column, gap: 4.0, align: .Some(.Center) })
        g.ui.gauge("ring", p.ready, p.icon, .Accent, "", 56.0)
        g.ui.small(p.name)
        g.ui.close()
    }
    g.ui.close()

    if g.run.fuel < 15.0 {
        g.ui.spot("hud_warn", .Center, ui.Area {})
        g.ui.say("Low fuel!", 32.0)
        g.ui.close()
    }
}
```
