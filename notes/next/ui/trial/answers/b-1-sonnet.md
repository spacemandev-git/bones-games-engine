```fields
quests_open: bool
chosen: Option<u64>
```
```blood
fn Game.screens(mut g: Game) {
    if g.pressed("j") { g.quests_open = !g.quests_open }
    g.tracker()
    if g.quests_open { g.quest_window() }
}

fn Game.tracker(mut g: Game) {
    if g.run.tracked >= g.run.quests.len() { return }
    let q = g.run.quests[g.run.tracked].clone()
    g.ui.spot("tracker", .Right, ui.Area { dir: .Column, gap: 6.0, pad: 10.0, w: .Px(180.0), look: .Panel })
    g.ui.heading(q.name)
    for s in q.steps {
        if !s.done { g.ui.small(s.text) }
    }
    g.ui.close()
}

fn Game.quest_window(mut g: Game) {
    if g.ui.window("Quests", ui.Window {}) { g.quests_open = false }
    g.ui.open("panes", ui.Area { dir: .Row, gap: 10.0 })

    g.ui.open("list", ui.Area { dir: .Column, gap: 6.0, w: .Grow(2.0), scroll: true })
    for i in 0..g.run.quests.len() {
        let q = g.run.quests[i].clone()
        if g.ui.option(q.name, "", q.icon, g.chosen == .Some(i)) { g.chosen = .Some(i) }
    }
    g.ui.close()

    g.ui.open("chosen", ui.Area { dir: .Column, gap: 8.0, pad: 10.0, w: .Grow(3.0), look: .Card, scroll: true })
    if g.chosen is .Some(i) && i < g.run.quests.len() {
        g.quest_details(i)
    } else {
        g.ui.small("Choose a quest")
    }
    g.ui.close()

    g.ui.close()
    g.ui.window_end()
}

fn Game.quest_details(mut g: Game, i: u64) {
    let q = g.run.quests[i].clone()
    g.ui.heading(q.name)
    g.ui.text(q.about)
    g.ui.rule()
    for s in q.steps {
        g.ui.row(6.0)
        if s.done {
            g.ui.icon(.Check, 18.0, g.ui.theme.toned(.Good))
        } else {
            g.ui.icon(.Flag, 18.0, g.ui.theme.accent)
        }
        g.ui.text(s.text)
        g.ui.close()
    }
    g.ui.rule()
    g.ui.row(6.0)
    g.ui.icon(.Coin, 20.0, g.ui.theme.accent)
    g.ui.text("${q.reward} coins")
    g.ui.close()
    if g.ui.button_as("Track", ui.Button { tone: .Accent, off: g.run.tracked == i }) { g.track(i) }
    if g.ui.button_as("Give up", ui.Button { tone: .Quiet }) {
        g.give_up(i)
        g.chosen = .None
    }
}
```
