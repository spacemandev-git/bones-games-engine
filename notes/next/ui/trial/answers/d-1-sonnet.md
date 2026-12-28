```fields
log_open: bool = false
chosen: Option<u64> = .None
```

```blood
enum Msg { ToggleLog, Choose(u64), Track(u64), GiveUp(u64) }

fn draw(g: Game, mut v: ui.View<Msg>) {
    draw_tracker(g, mut v)
    if !g.log_open { return }
    v.window("Quests", ui.Window {}, .ToggleLog) { mut v =>
        v.row("panes", ui.Area { gap: 10.0 }) { mut v =>
            v.col("list", ui.Area { gap: 4.0, w: .Percent(40.0), scroll: true }) { mut v =>
                for i in 0..g.run.quests.len() {
                    let q = g.run.quests[i].clone()
                    v.col("quest$i", ui.Area {}) { mut v =>
                        v.option(q.name, "", q.icon, g.chosen == .Some(i), .Choose(i))
                    }
                }
            }
            v.card("detail", ui.Area { gap: 8.0, w: .Grow(1.0), scroll: true }) { mut v =>
                if g.chosen is .Some(i) && i < g.run.quests.len() {
                    draw_quest(g, i, mut v)
                } else {
                    v.small("Choose a quest")
                }
            }
        }
    }
}

fn draw_tracker(g: Game, mut v: ui.View<Msg>) {
    if g.run.tracked >= g.run.quests.len() { return }
    let q = g.run.quests[g.run.tracked].clone()
    v.spot("tracker", .Right, ui.Area { gap: 4.0, pad: 8.0, w: .Px(180.0), look: .Panel }) { mut v =>
        v.heading(q.name)
        for j in 0..q.steps.len() {
            if !q.steps[j].done {
                v.row("step$j", ui.Area { gap: 6.0 }) { mut v =>
                    v.icon(.Flag, 14.0)
                    v.small(q.steps[j].text)
                }
            }
        }
    }
}

fn draw_quest(g: Game, i: u64, mut v: ui.View<Msg>) {
    let q = g.run.quests[i].clone()
    v.heading(q.name)
    v.text(q.about)
    for j in 0..q.steps.len() {
        v.row("step$j", ui.Area { gap: 6.0 }) { mut v =>
            if q.steps[j].done {
                v.icon(.Check, 16.0)
            } else {
                v.icon(.Flag, 16.0)
            }
            v.text(q.steps[j].text)
        }
    }
    v.row("reward", ui.Area { gap: 6.0 }) { mut v =>
        v.icon(.Coin, 20.0)
        v.number("${q.reward}")
    }
    v.row("actions", ui.Area { gap: 8.0 }) { mut v =>
        v.button_as("Track", ui.Button { tone: .Accent, off: g.run.tracked == i }, .Track(i))
        v.button_as("Give up", ui.Button { tone: .Quiet }, .GiveUp(i))
    }
}

fn on(mut g: Game, msg: Msg) {
    match msg {
        .ToggleLog => g.log_open = !g.log_open
        .Choose(i) => g.chosen = .Some(i)
        .Track(i) => g.track(i)
        .GiveUp(i) => {
            g.give_up(i)
            g.chosen = .None
        }
    }
}

fn key(k: str) -> Option<Msg> {
    if k == "j" { .Some(.ToggleLog) } else { .None }
}
```
