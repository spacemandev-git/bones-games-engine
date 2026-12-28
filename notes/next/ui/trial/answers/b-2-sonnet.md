```fields
```

```blood
fn Game.screens(mut g: Game) {
    if g.run.paused { return }

    g.ui.spot("lap", .TopLeft, ui.Area { dir: .Column, gap: 4.0 })
    g.ui.say("Lap ${g.run.lap} / ${g.run.laps}", 22.0)
    g.ui.say(ui.clock(g.run.time), 28.0)
    if g.run.best > 0.0 { g.ui.say("Best ${ui.clock(g.run.best)}", 16.0) }
    g.ui.close()

    g.ui.spot("place", .TopRight, ui.Area {})
    g.ui.say("#${g.run.place}", 48.0)
    g.ui.close()

    if g.run.fuel < 15.0 {
        g.ui.spot("warning", .Center, ui.Area {})
        g.ui.say("Low fuel!", 32.0)
        g.ui.close()
    }

    // one box for the whole bottom edge, so that the speed and the powers never overlap on a phone
    g.ui.spot("bottom", .Bottom, ui.Area { dir: .Column, gap: 10.0, w: .Percent(100.0) })
    g.ui.row(0.0)
    g.ui.spring()
    g.speed_panel()
    g.ui.close()
    g.ui.row(0.0)
    g.ui.spring()
    g.power_rings()
    g.ui.spring()
    g.ui.close()
    g.ui.close()
}

fn Game.speed_panel(mut g: Game) {
    let part = if g.run.top_speed > 0.0 && g.run.speed < g.run.top_speed { g.run.speed / g.run.top_speed } else if g.run.top_speed > 0.0 { 1.0 } else { 0.0 }
    let tone = if g.run.fuel < 25.0 { ui.Tone.Danger } else { ui.Tone.Good }

    g.ui.open("speed", ui.Area { dir: .Column, gap: 6.0, w: .Px(150.0), align: .Some(.End) })
    g.ui.row(8.0)
    g.ui.gauge("kmh", part, .None, .Accent, "${g.run.speed.to_u32()}", 96.0)
    g.ui.say("${g.run.gear}", 32.0)
    g.ui.close()
    g.ui.meter("fuel", g.run.fuel, ui.Meter { of: 100.0, icon: .Flame, tone: tone })
    g.ui.close()
}

fn Game.power_rings(mut g: Game) {
    g.ui.open("powers", ui.Area { dir: .Row, gap: 12.0 })
    for i in 0..g.run.powers.len() {
        let p = g.run.powers[i].clone()
        let tone = if p.ready >= 1.0 { ui.Tone.Good } else { ui.Tone.Quiet }
        g.ui.open("power$i", ui.Area { dir: .Column, gap: 4.0, align: .Some(.Center) })
        g.ui.gauge("ring", p.ready, p.icon, tone, "", 52.0)
        g.ui.small(p.name)
        g.ui.close()
    }
    g.ui.close()
}
```
