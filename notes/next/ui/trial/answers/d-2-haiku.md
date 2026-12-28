```fields
```

```blood
enum Msg {}

fn whole(x: f32) -> u64 {
    let n = 0
    for k in 0..2001 {
        if k.to_f32() <= x { n = k }
    }
    n
}

fn draw(g: Game, mut v: ui.View<Msg>) {
    if g.run.paused { return }
    v.spot("lap", .TopLeft, ui.Area { gap: 2.0 }) { mut v =>
        v.heading("Lap ${g.run.lap} / ${g.run.laps}")
        v.number(ui.clock(g.run.time))
        if g.run.best > 0.0 { v.small("Best ${ui.clock(g.run.best)}") }
    }
    v.spot("place", .TopRight, ui.Area {}) { mut v =>
        v.heading("#${g.run.place}")
    }
    v.spot("dash", .BottomRight, ui.Area { gap: 6.0 }) { mut v =>
        v.row("speed", ui.Area { gap: 8.0 }) { mut v =>
            v.gauge("speed_ring", g.run.speed, ui.Meter { of: g.run.top_speed, icon: .Bolt, tone: .Accent }, "${whole(g.run.speed)}", 84.0)
            v.number("${g.run.gear}")
        }
        v.meter("fuel", g.run.fuel, ui.Meter { of: 100.0, icon: .Flame, tone: if g.run.fuel < 25.0 { .Danger } else { .Good } })
    }
    v.spot("powers", .Bottom, ui.Area { gap: 6.0, scroll: true }) { mut v =>
        for i in 0..g.run.powers.len() {
            let p = g.run.powers[i].clone()
            v.col("power$i", ui.Area { gap: 2.0 }) { mut v =>
                v.gauge("ring$i", p.ready, ui.Meter { of: 1.0, icon: p.icon, tone: .Accent }, "", 48.0)
                v.small(p.name)
            }
        }
    }
    if g.run.fuel < 15.0 {
        v.spot("warn", .Center, ui.Area {}) { mut v =>
            v.heading("Low fuel!")
        }
    }
}

fn on(mut g: Game, msg: Msg) {
}

fn key(k: str) -> Option<Msg> { .None }
```
