# ui

Batched 2D drawing, distance-field text, a widget kit with themes and ready screens, touch controls, and a check that finds layout faults. Everything except `Painter` runs without a GPU, so screens can be tested.

```
let u = ui.Ui.new()                  // once
let paint = ui.Painter.new()
u.strings = ui.Strings.parse("${ui.WORDS_EN}\n${MY_WORDS}")   // .Ok / .Err names the line
u.set_look(ui.themes()[1], ui.Access { text_scale: 1.2 })

u.begin(app.input, pad, app.w, app.h, app.dt)                  // every frame
u.open("vitals", ui.Area { anchor: .TopLeft, dx: 24.0, dy: 24.0, gap: 10.0 })
u.bar("health", hp, .Heart, .Danger, "82", 260.0)
if u.button("@ui.play") { start() }  // `@key` is looked up; `Buy##2` tells equal labels apart
u.close()
if paused { match u.pause_screen() { .Resume => { paused = false } _ => {} } }
u.finish()
u.canvas.circle(x, y, 8.0, ui.Paint { fill: ui.rgb(0xffcc00) })   // pixels, on top of the widgets
paint.draw(mut u.canvas, mut cmd, .None)                       // after gfx.Frame.finish; .Some(c) clears first
```

- **Layout**: `Area` has `dir`, `columns`, `anchor`, `w`/`h` (`Fit Px Percent Grow`), `scroll`, `look`. Units are 1/720 of the height, or 1/430 of a phone's width.
- **Widgets**: button, toggle, slider, choice, tabs, option, field, code field, bar, progress, gauge, speedometer, minimap, slot, swatch, prompt, toast, hint, dialog. Mouse, touch, keys and gamepad all work, and `u.control(bindings, "jump")` names a control for the one used last; `u.busy` says the pointer belongs to the UI. `u.offer_last()` after a button lets Enter and gamepad A press it before anything has focus; the title, pause and results screens do so.
- **Screens**: `title_screen pause_screen settings_screen results_screen loading_screen dialogue`. Settings has rebinding and saves with `Settings.text` / `load`.
- **Text**: `<b> <accent> <good> <bad> <warn> <dim> <#ffcc00> </>`; outline, glow, `reveal` for typing out. `Fonts.add` appends a .ttf/.otf to the fallback chain; `Canvas.glyph_run` draws glyphs shaped elsewhere.
- **Themes** are text (`Theme.parse`): Midnight, Parchment, Redline, Meadow, Relay. `Access` adds text scale, high contrast, reduced motion and colour-blind palettes.
- **Gamepads**: `ui.pad_sign(u.family, ui.PAD_A)` is a letter that shows what is written on the button of this pad, in any text; tabs by the shoulders, sliders by the cross, scrolling by the right stick, and a keyboard on the screen for fields. The settings have a page for the gamepad; in browsers with the line `u.pads_page(mut settings, mut pad)` before the screen. [More](../../docs/CONTROLLERS.md).
- **Strings**: `[en]` tables, `{name}`, plurals ` | `, `pseudo` locale.
- **Touch**: `stick`, `touch_button`, `Swiper`; hidden until a finger is used.
- **Check**: `ui.check_screen(mut u, ui.check_sizes()) { v => my_screen(mut v) }` returns clipped, overlapping, off-screen, unsafe, too small, low-contrast, untranslated and glyph-less items as sentences. Put it in a test, as `games/ui_demo/pages_tests.blood` does. `u.dump()` prints the tree with rectangles.

## Numbers (M4, least of 300 frames, machine shared with other builds)

| | items | CPU | GPU 1080p | GPU 4K |
|---|---|---|---|---|
| title | 177 | 7 us | 0.36 ms | 2.5 ms |
| hud | 156 | 10 us | 0.12 ms | 0.37 ms |
| settings over blur | 307 | 12 us | 0.69 + 0.06 blur | 11 + 5 blur (noisy) |
| canvas + 20 000 boxes | 20 529 | 0.3 ms | 0.46 ms | |

One draw per layer; a dialog adds a blur and a second draw. A glyph costs about 0.05 ms the first time it is seen. Timer slots 61 (shapes) and 62 (blur). Buffers grow as needed.

## Limits

- No shaping: Arabic, Hebrew and Indic text needs glyphs placed by you. No Chinese or Japanese font ships.
- Fonts with overlapping contours show faint seams; flatten them first as `fonts/make.py` does.
- Fields have no selection or clipboard. Under a finger a `field` opens the phone's own keyboard when the game passes `Ui.wants_keyboard` to `App.keyboard` (`kit` does), and a `code_field` a pad with its letters. For a gamepad a keyboard comes up, with Latin letters and accents only. Blur shows the scene and lower layers, not the same layer.

Fonts: subsets of Inter, Overpass and STIX, renamed, SIL OFL 1.1 (`fonts/OFL.txt`).
Sources: Bjorge, *Bandwidth-efficient rendering* (SIGGRAPH 2015) for the blur; Green, *Improved alpha-tested magnification* (2007) for distance-field text; Jimenez, interleaved gradient noise (2014); Okabe and Ito palette; WCAG 2 contrast; CLDR plural rules; Adobe TN 5176/5177 (CFF).
