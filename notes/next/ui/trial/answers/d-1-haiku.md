```fields
quests_open: bool = false
quest_chosen: Option<u64> = .None
```

```blood
enum Msg { ToggleQuests, PickQuest(u64), Track(u64), GiveUp(u64) }

fn draw(g: Game, mut v: ui.View<Msg>) {
    if g.run.tracked < g.run.quests.len() {
        let q = g.run.quests[g.run.tracked].clone()
        v.spot("tracked", .Right, ui.Area { dir: .Col, gap: 4.0, pad: 8.0, look: .Panel, w: .Percent(35.0) }) { mut v =>
            v.heading(q.name)
            for s in 0..q.steps.len() {
                if !q.steps[s].done {
                    v.small(q.steps[s].text)
                }
            }
        }
    }
    if !g.quests_open { return }
    v.window("Quests", ui.Window {}, .ToggleQuests) { mut v =>
        v.row("panes", ui.Area { gap: 14.0 }) { mut v =>
            v.col("list", ui.Area { gap: 6.0, w: .Percent(40.0), scroll: true }) { mut v =>
                for i in 0..g.run.quests.len() {
                    let q = g.run.quests[i].clone()
                    v.option(q.name, "", q.icon, g.quest_chosen == .Some(i), .PickQuest(i))
                }
            }
            v.card("detail", ui.Area { gap: 8.0, w: .Grow(1.0), scroll: true }) { mut v =>
                if g.quest_chosen is .Some(i) && i < g.run.quests.len() {
                    let q = g.run.quests[i].clone()
                    v.heading(q.name)
                    v.text(q.about)
                    for s in 0..q.steps.len() {
                        let st = q.steps[s].clone()
                        v.row("step$s", ui.Area { gap: 6.0 }) { mut v =>
                            if st.done {
                                v.icon(.Check, 16.0)
                            } else {
                                v.icon(.Flag, 16.0)
                            }
                            v.small(st.text)
                        }
                    }
                    v.row("reward", ui.Area { gap: 6.0 }) { mut v =>
                        v.icon(.Coin, 16.0)
                        v.number("${q.reward}")
                    }
                    v.button_as("Track", ui.Button { tone: .Accent, off: g.run.tracked == i }, .Track(i))
                    v.button_as("Give up", ui.Button { tone: .Quiet }, .GiveUp(i))
                } else {
                    v.small("Choose a quest")
                }
            }
        }
    }
}

fn on(mut g: Game, msg: Msg) {
    match msg {
        .ToggleQuests => g.quests_open = !g.quests_open
        .PickQuest(i) => g.quest_chosen = .Some(i)
        .Track(i) => g.track(i)
        .GiveUp(i) => g.give_up(i)
    }
}

fn key(k: str) -> Option<Msg> { if k == "j" || k == "J" { .Some(.ToggleQuests) } else { .None } }
```
