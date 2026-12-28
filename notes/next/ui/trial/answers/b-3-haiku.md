```fields
forge_open: bool = false
forge_tab: u64 = 0
forge_amount: f32 = 1.0
```

```blood
fn Game.forge_shows(g: Game, group: str) -> bool {
    if g.forge_tab == 0 { return true }
    if g.forge_tab == 1 { return group == "Weapons" }
    return group == "Tools"
}

fn Game.screens(mut g: Game) {
    if g.pressed("f") { g.forge_open = !g.forge_open }
    if !g.forge_open { return }
    if g.ui.window("Forge", ui.Window {}) { g.forge_open = false }
    g.ui.open("top", ui.Area { dir: .Row, gap: 8.0 })
    let _ = g.ui.tabs(["All", "Weapons", "Tools"], mut g.forge_tab)
    g.ui.spring()
    g.ui.icon(.Coin, 18.0, g.ui.theme.accent)
    g.ui.text("${g.run.coins}")
    g.ui.close()
    let shown = 0
    for i in 0..g.run.recipes.len() {
        if g.forge_shows(g.run.recipes[i].group) { shown += 1 }
    }
    g.ui.open("grid", ui.Area { columns: 2, gap: 8.0, w: .Grow(1.0) })
    for i in 0..g.run.recipes.len() {
        if g.forge_shows(g.run.recipes[i].group) {
            let r = g.run.recipes[i].clone()
            g.ui.open("card$i", ui.Area { look: .Card, pad: 10.0, gap: 6.0 })
            g.ui.row(8.0)
            let _ = g.ui.cell("icon$i", ui.Cell { icon: r.icon, size: 36.0 })
            if g.ui.tip_box() {
                g.ui.small(r.about)
                g.ui.close()
            }
            g.ui.heading(r.name)
            g.ui.close()
            for k in 0..r.needs.len() {
                let m = r.needs[k].clone()
                g.ui.row(6.0)
                if m.have < m.count { g.ui.icon(.Close, 14.0, g.ui.theme.toned(.Danger)) } else { g.ui.icon(.Check, 14.0, g.ui.theme.accent) }
                g.ui.text("${m.name} ${m.have} / ${m.count}")
                g.ui.close()
            }
            if g.ui.button_as("Make", ui.Button { tone: .Accent, off: !r.can }) { g.make(i, g.forge_amount.to_u32()) }
            g.ui.close()
        }
    }
    g.ui.close()
    if shown == 0 { g.ui.small("Nothing to make here") }
    let _ = g.ui.slider("Amount", mut g.forge_amount, 1.0, 10.0, 1.0)
    g.ui.meter("Fire", g.run.fire, ui.Meter { of: 1.0, icon: .Flame, tone: .Warn })
    g.ui.window_end()
}
```
