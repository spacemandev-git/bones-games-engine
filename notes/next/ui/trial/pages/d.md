# Screens in Blood: views and messages
A view is a function that says what is there now. It changes nothing: every part that can be pressed carries a message, and `on` answers the messages.
```blood
enum Msg { ToggleBag, Pick(u64), Use(u64), Many(f32) }

fn draw(g: Game, mut v: ui.View<Msg>) {
    v.spot("purse", .TopLeft, ui.Area { dir: .Row, gap: 8.0 }) { mut v =>       // a place of the display over the game
        v.icon(.Coin, 24.0)
        v.number("${g.run.coins}")
    }
    if !g.bag_open { return }
    v.window("Bag", ui.Window {}, .ToggleBag) { mut v =>                        // the message is for its close button
        v.row("panes", ui.Area { gap: 14.0 }) { mut v =>
            v.grid("items", 6, 8.0) { mut v =>                                  // columns, gap
                for i in 0..g.run.items.len() {
                    let t = g.run.items[i].clone()
                    v.cell("item$i", ui.Cell { icon: t.icon, count: t.count, chosen: g.chosen == .Some(i) }, .Pick(i))
                    v.tip { mut v => v.small(t.about) }                         // beside the part just before, while the pointer rests on it
                }
            }
            v.card("chosen", ui.Area { gap: 8.0, w: .Px(240.0) }) { mut v =>
                if g.chosen is .Some(i) && i < g.run.items.len() {
                    v.heading(g.run.items[i].name)
                    v.button_as("Use", ui.Button { tone: .Accent, off: g.run.items[i].count < 1 }, .Use(i))
                } else { v.small("Choose a thing") }
            }
        }
        v.slider("How many", g.many, 1.0, 9.0) { x => .Many(x) }
    }
}
fn on(mut g: Game, msg: Msg) {
    match msg {
        .ToggleBag => g.bag_open = !g.bag_open
        .Pick(i) => g.chosen = .Some(i)
        .Use(i) => g.use_item(i)
        .Many(x) => g.many = x
    }
}
fn key(k: str) -> Option<Msg> { if k == "i" { .Some(.ToggleBag) } else { .None } }       // keys that the game passes on
```
The engine calls `draw`, `on` and `key`; write all three. Names in the first place (`"items"`, `"item$i"`) have to differ among parts of one box.
**Boxes**, with a block: `row(name, ui.Area)`, `col(name, ui.Area)`, `grid(name, columns, gap)`, `card(name, ui.Area)`, `spot(name, anchor, ui.Area)`, `window(title, ui.Window {}, close_msg)`, `tip`. `ui.Area { gap, pad: f32, w, h: .Px(240.0) | .Grow(1.0) | .Percent(50.0), align: .Some(.Start | .Center | .End), look: .Panel | .Card, scroll: bool }`.
Anchors: `.TopLeft .Top .TopRight .Left .Center .Right .BottomLeft .Bottom .BottomRight`.
**Parts**: `text(t)`, `small(t)`, `heading(t)`, `number(t)`, `icon(icon, size)`, `meter(name, value, ui.Meter { of: 100.0, icon, tone })` (a bar), `gauge(name, value, ui.Meter { of, icon, tone }, text, size)` (a ring),
`button(t, msg)`, `button_as(t, ui.Button { tone, icon, off: bool, w }, msg)`, `cell(name, ui.Cell { icon, color, count: u32, chosen, size }, msg)`, `option(t, right, icon, chosen, msg)` (a line to choose), `toggle(t, on) { yes => .Sound(yes) }`, `slider(t, value, from, to) { x => .Many(x) }`,
`tabs(["All", "Food"], index_u64) { k => .Kind(k) }`, `spacer()` (pushes the rest to the end). `ui.clock(seconds_f32)` gives "1:05".
**Tones** (`ui.Tone`): `.Normal .Accent .Danger .Good .Warn .Quiet`. **Icons** (`ui.Icon`): `.None .Heart .Star .Coin .Shield .Sword .Bolt .Potion .Key .Map .Flag .Home .Clock .Target .Trophy .Lock .Flame .Gem .Bag .User .Check .Close .Plus .Minus .Gear .Skull .Leaf .Info`.
