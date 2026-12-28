```fields
forge_open: bool
forge_tab: u64
forge_amount: f32 = 1.0
```

```blood
fn Game.screens(mut g: Game) {
    if g.pressed("f") { g.forge_open = !g.forge_open }
    if !g.forge_open { return }
    if g.ui.window("Forge", ui.Window {}) { g.forge_open = false }

    g.ui.open("top", ui.Area { dir: .Row, gap: 8.0, align: .Some(.Center) })
    let _ = g.ui.tabs(["All", "Weapons", "Tools"], mut g.forge_tab)
    g.ui.spring()
    g.ui.icon(.Coin, 20.0, g.ui.theme.accent)
    g.ui.text("${g.run.coins}")
    g.ui.close()

    let shown = 0
    for i in 0..g.run.recipes.len() {
        if g.forge_shows(i) { shown += 1 }
    }
    if shown == 0 {
        g.ui.small("Nothing to make here")
    } else {
        g.ui.open("recipes", ui.Area { columns: 2, gap: 8.0, scroll: true })
        for i in 0..g.run.recipes.len() {
            if g.forge_shows(i) { g.forge_card(i) }
        }
        g.ui.close()
    }

    g.ui.rule()
    let _ = g.ui.slider("Amount", mut g.forge_amount, 1.0, 10.0, 1.0)
    g.ui.meter("Fire", g.run.fire, ui.Meter { of: 1.0, icon: .Flame, tone: .Warn })
    g.ui.window_end()
}

fn Game.forge_shows(g: Game, i: u64) -> bool {
    if g.forge_tab == 1 { g.run.recipes[i].group == "Weapons" } else if g.forge_tab == 2 { g.run.recipes[i].group == "Tools" } else { true }
}

fn Game.forge_card(mut g: Game, i: u64) {
    let r = g.run.recipes[i].clone()
    g.ui.open("recipe$i", ui.Area { dir: .Column, look: .Card, pad: 10.0, gap: 6.0 })

    g.ui.open("head", ui.Area { dir: .Row, gap: 6.0, align: .Some(.Center) })
    g.ui.icon(r.icon, 24.0, g.ui.theme.accent)
    if g.ui.tip_box() {
        g.ui.small(r.about)
        g.ui.close()
    }
    g.ui.text(r.name)
    g.ui.close()

    let plain = g.ui.theme.text
    for need in r.needs {
        if need.have < need.count {
            g.ui.theme.text = g.ui.theme.toned(.Danger)
        }
        g.ui.text("${need.name} ${need.have} / ${need.count}")
        g.ui.theme.text = plain
    }

    g.ui.spring()
    if g.ui.button_as("Make", ui.Button { tone: .Accent, off: !r.can }) {
        g.make(i, g.forge_amount.to_u32())
    }
    g.ui.close()
}
```
