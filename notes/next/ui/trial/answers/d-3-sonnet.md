```fields
forge_open: bool
tab: u64
amount: u32 = 1
```

```blood
enum Msg { ToggleForge, Tab(u64), Amount(f32), Make(u64) }

fn shows(tab: u64, group: str) -> bool {
    if tab == 1 { group == "Weapons" } else if tab == 2 { group == "Tools" } else { true }
}

fn draw(g: Game, mut v: ui.View<Msg>) {
    if !g.forge_open { return }
    v.window("Forge", ui.Window {}, .ToggleForge) { mut v =>
        v.row("top", ui.Area { gap: 8.0, align: .Some(.Center) }) { mut v =>
            v.tabs(["All", "Weapons", "Tools"], g.tab) { k => .Tab(k) }
            v.spacer()
            v.icon(.Coin, 20.0)
            v.number("${g.run.coins}")
        }

        let any = false
        for r in g.run.recipes {
            if shows(g.tab, r.group) { any = true }
        }

        if any {
            v.col("list", ui.Area { scroll: true }) { mut v =>
                v.grid("recipes", 2, 8.0) { mut v =>
                    for i in 0..g.run.recipes.len() {
                        if shows(g.tab, g.run.recipes[i].group) {
                            recipe_card(g, i, mut v)
                        }
                    }
                }
            }
        } else {
            v.small("Nothing to make here")
        }

        v.row("amount", ui.Area { gap: 8.0, align: .Some(.Center) }) { mut v =>
            v.slider("Amount", g.amount.to_f32(), 1.0, 10.0) { x => .Amount(x) }
            v.number("${g.amount}")
        }
        v.meter("fire", g.run.fire, ui.Meter { of: 1.0, icon: .Flame, tone: .Warn })
    }
}

fn recipe_card(g: Game, i: u64, mut v: ui.View<Msg>) {
    let r = g.run.recipes[i].clone()
    v.card("recipe$i", ui.Area { gap: 6.0 }) { mut v =>
        v.row("head", ui.Area { gap: 6.0, align: .Some(.Center) }) { mut v =>
            v.icon(r.icon, 28.0)
            v.tip { mut v => v.small(r.about) }
            v.text(r.name)
        }
        for j in 0..r.needs.len() {
            let n = r.needs[j].clone()
            if n.have < n.count {
                // a red bar under the line marks what is short
                v.text("${n.name} ${n.have} / ${n.count}")
                v.meter("short$j", n.have.to_f32(), ui.Meter { of: n.count.to_f32(), tone: .Danger })
            } else {
                v.small("${n.name} ${n.have} / ${n.count}")
            }
        }
        v.spacer()
        v.button_as("Make", ui.Button { tone: .Accent, off: !r.can }, .Make(i))
    }
}

fn on(mut g: Game, msg: Msg) {
    match msg {
        .ToggleForge => g.forge_open = !g.forge_open
        .Tab(k) => g.tab = k
        .Amount(x) => g.amount = (x + 0.5).to_u32()
        .Make(i) => g.make(i, g.amount)
    }
}

fn key(k: str) -> Option<Msg> {
    if k == "f" || k == "F" { .Some(.ToggleForge) } else { .None }
}
```
