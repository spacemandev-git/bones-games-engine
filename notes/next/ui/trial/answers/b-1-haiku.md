```fields
quest_open: bool = false
quest_chosen: Option<u64> = .None
```

```blood
fn Game.screens(mut g: Game) {
    if g.pressed("j") { g.quest_open = !g.quest_open }
    g.ui.spot("tracked", .TopRight, ui.Area { dir: .Column, gap: 4.0, pad: 8.0 })
    if g.run.tracked < g.run.quests.len() {
        let t = g.run.quests[g.run.tracked].clone()
        g.ui.heading(t.name)
        for s in t.steps {
            if !s.done { g.ui.small(s.text) }
        }
    }
    g.ui.close()
    if !g.quest_open { return }
    if g.ui.window("Quests", ui.Window {}) { g.quest_open = false }
    g.ui.open("panes", ui.Area { dir: .Row, gap: 14.0 })
    g.ui.open("quest_list", ui.Area { dir: .Column, gap: 6.0, w: .Percent(40.0), scroll: true })
    for i in 0..g.run.quests.len() {
        let q = g.run.quests[i].clone()
        if g.ui.option(q.name, "${q.reward}", q.icon, g.quest_chosen == .Some(i)) { g.quest_chosen = .Some(i) }
    }
    g.ui.close()
    g.ui.open("quest_detail", ui.Area { dir: .Column, gap: 8.0, pad: 14.0, look: .Card, w: .Grow(1.0), scroll: true })
    if g.quest_chosen is .Some(i) && i < g.run.quests.len() {
        let q = g.run.quests[i].clone()
        g.ui.heading(q.name)
        g.ui.text(q.about)
        for j in 0..q.steps.len() {
            let s = q.steps[j].clone()
            g.ui.open("step$j", ui.Area { dir: .Row, gap: 6.0 })
            if s.done { g.ui.icon(.Check, 16.0, g.ui.theme.toned(.Good)) } else { g.ui.icon(.Flag, 16.0, g.ui.theme.accent) }
            g.ui.text(s.text)
            g.ui.close()
        }
        g.ui.open("reward", ui.Area { dir: .Row, gap: 6.0 })
        g.ui.icon(.Coin, 18.0, g.ui.theme.accent)
        g.ui.text("${q.reward}")
        g.ui.close()
        g.ui.open("actions", ui.Area { dir: .Row, gap: 8.0 })
        if g.ui.button_as("Track", ui.Button { tone: .Accent, off: g.run.tracked == i }) { g.track(i) }
        if g.ui.button_as("Give up", ui.Button { tone: .Quiet }) { g.give_up(i) }
        g.ui.close()
    } else { g.ui.small("Choose a quest") }
    g.ui.close()
    g.ui.close()
    g.ui.window_end()
}
```
