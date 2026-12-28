```fields
```

```blood
enum Msg { Nothing }                                                    // the display has no keys and no buttons

fn draw(g: Game, mut v: ui.View<Msg>) {
    if g.run.paused { return }

    v.spot("lap", .TopLeft, ui.Area { gap: 2.0, pad: 8.0, look: .Panel }) { mut v =>
        v.text("Lap ${g.run.lap} / ${g.run.laps}")
        let now = ui.clock(g.run.time)
        v.number(now)
        if g.run.best > 0.0 {
            let best = ui.clock(g.run.best)
            v.small("Best $best")
        }
    }

    v.spot("place", .TopRight, ui.Area { pad: 8.0, look: .Panel }) { mut v =>
        v.heading("#${g.run.place}")
    }

    v.spot("drive", .BottomRight, ui.Area { gap: 6.0, pad: 6.0, w: .Px(128.0), look: .Panel }) { mut v =>
        v.row("speed", ui.Area { gap: 6.0, align: .Some(.Center) }) { mut v =>
            let whole = g.run.speed.to_u32()
            v.gauge("ring", g.run.speed, ui.Meter { of: g.run.top_speed, tone: .Accent }, "$whole", 80.0)
            v.col("gear", ui.Area { align: .Some(.Center) }) { mut v =>
                v.small("Gear")
                v.number("${g.run.gear}")
            }
        }
        let tone: ui.Tone = if g.run.fuel < 25.0 { .Danger } else { .Good }
        v.meter("fuel", g.run.fuel, ui.Meter { of: 100.0, tone: tone })
    }

    // two to a line, so that it stays clear of the speed on a phone
    v.spot("powers", .Bottom, ui.Area { pad: 4.0 }) { mut v =>
        v.grid("rings", 2, 6.0) { mut v =>
            for i in 0..g.run.powers.len() {
                v.col("power$i", ui.Area { gap: 2.0, align: .Some(.Center) }) { mut v =>
                    let tone: ui.Tone = if g.run.powers[i].ready >= 1.0 { .Good } else { .Quiet }
                    v.gauge("ready", g.run.powers[i].ready, ui.Meter { of: 1.0, icon: g.run.powers[i].icon, tone: tone }, "", 44.0)
                    v.small(g.run.powers[i].name)
                }
            }
        }
    }

    if g.run.fuel < 15.0 {
        v.spot("warning", .Center, ui.Area { pad: 12.0, look: .Card }) { mut v =>
            v.heading("Low fuel!")
        }
    }
}

fn on(mut g: Game, msg: Msg) {
    match msg {
        .Nothing => {}
    }
}

fn key(k: str) -> Option<Msg> { .None }
```
