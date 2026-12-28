# Screens in Blood: calls that draw
Every frame your function calls the parts one after the other on `g.ui`; what opens has to be closed. A call that can be pressed answers `true` when it was.
```blood
fn Game.screens(mut g: Game) {
    if g.pressed("i") { g.bag_open = !g.bag_open }
    g.ui.spot("purse", .TopLeft, ui.Area { dir: .Row, gap: 8.0 })          // a place of the display over the game
    g.ui.icon(.Coin, 24.0, g.ui.theme.accent)
    g.ui.say("${g.run.coins}", 24.0)
    g.ui.close()
    if !g.bag_open { return }
    if g.ui.window("Bag", ui.Window {}) { g.bag_open = false }              // a window with its close button; ends with window_end
    g.ui.open("panes", ui.Area { dir: .Row, gap: 14.0 })
    g.ui.open("items", ui.Area { columns: 6, gap: 8.0 })                    // a grid
    for i in 0..g.run.items.len() {
        let t = g.run.items[i].clone()
        if g.ui.cell("item$i", ui.Cell { icon: t.icon, count: t.count, chosen: g.chosen == .Some(i) }) { g.chosen = .Some(i) }
        if g.ui.tip_box() {                                                   // beside the part just before, while the pointer rests on it
            g.ui.small(t.about)
            g.ui.close()
        }
    }
    g.ui.close()
    g.ui.open("chosen", ui.Area { look: .Card, pad: 14.0, gap: 8.0, w: .Px(240.0) })
    if g.chosen is .Some(i) && i < g.run.items.len() {
        g.ui.heading(g.run.items[i].name)
        if g.ui.button_as("Use", ui.Button { tone: .Accent, off: g.run.items[i].count < 1 }) { g.use_item(i) }
    } else { g.ui.small("Choose a thing") }
    g.ui.close()
    g.ui.close()
    let _ = g.ui.slider("How many", mut g.many, 1.0, 9.0, 1.0)               // changes the f32 it is given
    g.ui.window_end()
}
```
Names in the first place (`"items"`, `"item$i"`) have to differ among parts of one box.
**Boxes**: `open(name, ui.Area)`, `row(gap)`, `column(gap)`, `spot(name, anchor, ui.Area)`, all ended by `close()`. `ui.Area { dir: .Row | .Column, gap, pad: f32, columns: u32, w, h: .Px(240.0) | .Grow(1.0) | .Percent(50.0), align: .Some(.Start | .Center | .End), look: .Panel | .Card, scroll: bool }`.
Anchors: `.TopLeft .Top .TopRight .Left .Center .Right .BottomLeft .Bottom .BottomRight`.
**Parts**: `text(t)`, `small(t)`, `heading(t)`, `title(t)`, `say(t, size)` (numbers and words over the game), `icon(icon, size, color)`, `meter(name, value, ui.Meter { of: 100.0, icon, tone })` (a bar), `gauge(name, part_of_1, icon, tone, text, size)` (a ring),
`button(t) -> bool`, `button_as(t, ui.Button { tone, icon, off: bool, w }) -> bool`, `cell(name, ui.Cell { icon, color, count: u32, chosen, size }) -> bool`, `option(t, right, icon, chosen) -> bool` (a line to choose), `toggle(t, mut bool) -> bool`, `slider(t, mut f32, from, to, step) -> bool`,
`tabs(["All", "Food"], mut index_u64) -> bool`, `rule()`, `space(f32)`, `spring()` (pushes the rest to the end). `ui.clock(seconds_f32)` gives "1:05". An answer that you do not need: `let _ = …`.
**Tones** (`ui.Tone`): `.Normal .Accent .Danger .Good .Warn .Quiet`. **Colours**: `g.ui.theme.text`, `.accent`, `.dim`; `g.ui.theme.toned(.Danger)`. **Icons** (`ui.Icon`): `.None .Heart .Star .Coin .Shield .Sword .Bolt .Potion .Key .Map .Flag .Home .Clock .Target .Trophy .Lock .Flame .Gem .Bag .User .Check .Close .Plus .Minus .Gear .Skull .Leaf .Info`.
