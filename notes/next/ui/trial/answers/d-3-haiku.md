```fields
forge_open: bool = false
forge_tab: u64 = 0
amount: f32 = 1.0
```

```blood
enum Msg { ToggleForge, Tab(u64), Make(u64), Amount(f32) }

fn snap(x: f32) -> u32 {
    let mut n: u32 = 1
    for k in 0..9 {
        if x >= n.to_f32() + 0.5 { n += 1 }
    }
    n
}

fn wanted(g: Game, i: u64) -> bool {
    if g.forge_tab == 0 { return true }
    if g.forge_tab == 1 { return g.run.recipes[i].group == "Weapons" }
    g.run.recipes[i].group == "Tools"
}

fn any_shown(g: Game) -> bool {
    for i in 0..g.run.recipes.len() {
        if wanted(g, i) { return true }
    }
    false
}

fn draw(g: Game, mut v: ui.View<Msg>) {
    if !g.forge_open { return }
    v.window("Forge", ui.Window {}, .ToggleForge) { mut v =>
        v.row("top", ui.Area { gap: 8.0 }) { mut v =>
            v.tabs(["All", "Weapons", "Tools"], g.forge_tab) { k => .Tab(k) }
            v.spacer()
            v.icon(.Coin, 24.0)
            v.number("${g.run.coins}")
        }
        if any_shown(g) {
            v.col("list", ui.Area { gap: 8.0, scroll: true, h: .Grow(1.0) }) { mut v =>
                v.grid("recipes", 2, 8.0) { mut v =>
                    for i in 0..g.run.recipes.len() {
                        if wanted(g, i) {
                            let r = g.run.recipes[i].clone()
                            v.card("r$i", ui.Area { gap: 6.0 }) { mut v =>
                                v.row("head", ui.Area { gap: 8.0 }) { mut v =>
                                    v.icon(r.icon, 24.0)
                                    v.tip { mut v => v.small(r.about) }
                                    v.heading(r.name)
                                }
                                for j in 0..r.needs.len() {
                                    let nd = r.needs[j].clone()
                                    let lacking = nd.have < nd.count
                                    v.button_as("${nd.name} ${nd.have} / ${nd.count}", ui.Button { tone: if lacking { .Danger } else { .Quiet }, off: true }, .Make(i))
                                }
                                v.button_as("Make", ui.Button { tone: .Accent, off: !r.can }, .Make(i))
                            }
                        }
                    }
                }
            }
        } else {
            v.small("Nothing to make here")
        }
        v.slider("Amount", g.amount, 1.0, 10.0) { x => .Amount(x) }
        v.meter("heat", g.run.fire, ui.Meter { of: 1.0, icon: .Flame, tone: .Warn })
    }
}

fn on(mut g: Game, msg: Msg) {
    match msg {
        .ToggleForge => g.forge_open = !g.forge_open
        .Tab(k) => g.forge_tab = k
        .Make(i) => g.make(i, snap(g.amount))
        .Amount(x) => g.amount = snap(x).to_f32()
    }
}

fn key(k: str) -> Option<Msg> { if k == "f" { .Some(.ToggleForge) } else { .None } }
```
