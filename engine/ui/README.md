# ui

Batched 2D drawing, distance-field text, a widget kit with themes and ready screens, touch controls, and a check that finds layout faults. Everything except `Painter` runs without a GPU, so screens can be tested.

```
let u = ui.Ui.new()                  // once
let paint = ui.Painter.new()
u.strings = ui.Strings.parse(MY_WORDS)   // .Ok / .Err names the line; the ready screens bring their own English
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
- **Letters of titles and counters**: `u.wear("comic")` each frame before the interface (`KitDesc.letters` with kit). Eight faces come with the engine: `comic` (for the art style comic-ink), `paper` (cut-paper), `block` (low-poly), `stencil` (Midnight), `carved` (Parchment), `racing` (Redline), `bubble` (Meadow), `future` (Relay); the name of the style or theme does as well, and `NAME` takes `assets/fonts/NAME.ttf`. A build holds only the one it names, 21 to 55 KB. Titles, results, gauges, large words and lines with a number wear it; hints and small print stay plain, and so does a word with a letter the face lacks.
- **Gamepads**: `ui.pad_sign(u.family, ui.PAD_A)` is a letter that shows what is written on the button of this pad, in any text; tabs by the shoulders, sliders by the cross, scrolling by the right stick, and a keyboard on the screen for fields. The settings have a page for the gamepad; in browsers with the line `u.pads_page(mut settings, mut pad)` before the screen. [More](../../docs/CONTROLLERS.md).
- **Strings**: `[en]` tables, `{name}`, plurals ` | ` for every language of Unicode's list (Arabic has six forms, Japanese one), `number(1234567)`, `choose(app.languages())` for the player's language and `language()` for the one in use. `pseudo` and `pseudo_rtl` find what is not translated or does not fit.
- **Every language**: see below. One call, `speak`, and a game that leaves it out carries nothing of it.
- **Touch**: `stick`, `touch_button`, `Swiper`; hidden until a finger is used.
- **Check**: `ui.check_screen(mut u, ui.check_sizes()) { v => my_screen(mut v) }` returns clipped, overlapping, off-screen, unsafe, too small, low-contrast, untranslated and glyph-less items as sentences. Put it in a test, as `games/ui_demo/pages_tests.blood` does. `u.dump()` prints the tree with rectangles;
  `u.shows()` gives the words on the screen and what can be chosen, as a person reads them.

## Every language

```
u.strings = ui.Strings.parse(MY_WORDS)     // [en] … [ar] … [ja] …
let _ = u.strings.choose(app.languages())
…
u.finish()
u.canvas.speak()                           // each frame, before `paint.draw`; with kit: k.speak() before k.show()
```

- Arabic joins, Hindi reorders, Hebrew runs from the right, Thai and Japanese find their line ends, emoji have colours: by the packages `lines` and `letters`.
- **Coloured emoji** come from the browser, on a Mac from its emoji font, and on Linux from an installed `NotoColorEmoji.ttf` with pictures in it (the tables CBDT or `sbix`), as Ubuntu ships it. Fonts that draw emoji with coloured outlines (COLR, such as that of Windows) are not read in colour. Natively on a Mac what is joined of several signs is not put together yet: a key cap shows its digit, a flag its two letters, a family, a job and a skin tone their first sign in yellow. On Linux about 340 different ones have room on one screen, about 100 where text is higher than 60 pixels; more stay empty until others leave. Bones ships no emoji of its own: what every player must see is a picture of your game.
- **Whole screens turn round** when the language is Arabic, Hebrew, Persian, Urdu …: panels, rows, sliders, arrows. `u.mirror = .Some(false)` keeps them. The parts of several players (`within`) each turn within themselves. What must not turn, such as a map or a stick, is drawn by you or stays as it was.
- **Fonts come by themselves**, for each script the first of: your own file (`assets/fonts/thai.ttf`; one that is broken is named in a line on the terminal and passed over), the pack of the engine (`engine/ui/packs`, 15 to 214 KB each), the system's font. Builds for browsers and `tools/pack.sh` add the packs that the words of your game need; `BONES_FONTS="arabic thai"` or `all` adds more, for what players may type. In a browser, letters without a pack are drawn by the browser's own fonts. Chinese, Japanese and Korean have no pack: they use the system's or the browser's font, or your own file `ja.ttf`, `zh.ttf`, `ko.ttf`. A mark that several scripts share (`。`, `「`, `।`, `؟`) takes a font of one of them, also behind a Latin name; natively a box is drawn only when no font of those scripts, none for signs and none already loaded has it.
- **A small download**: a whole Japanese or Korean font has 4 to 5 MB. `tools/bones font cut build/NotoSansJP.otf games/my_game/assets/fonts/ja.ttf --text games/my_game/words.blood --range 20-7e` leaves the letters of your texts and draws them exactly the same. How much stays depends on the font: 300 signs take 0.4 MB of Noto Sans JP and 1,800 take 0.7, but 1.2 MB (0.6 compressed) of Noto Sans CJK, because widths and rules of all its 65,535 glyphs stay. So take the font of one language. From a collection, `.ttc`, `--face 0` takes the first font; `font show` lists them. Letters that it lacks, such as names players type, come from the next font in the order above. How to load a font of your own for Latin text: [letters](../letters/README.md#a-font-with-only-the-letters-a-game-needs). Cut again when the texts change; put the licence of the font beside it.
- **The ready screens** speak only English, because nobody who knows the other languages has read a translation: your table brings their texts, under the keys of [`words.blood`](words.blood) (`ui.play = …`, and `ui.name` for what the language calls itself). `tools/bones words my_game --lang ar` lists what is missing, ready to be filled in by somebody who knows the language; what your table says wins, in English too.
- **A sign in the world** is text at a projected point, drawn after the widgets: with kit `let p = k.view.project(place, w / h)`, then `k.ui.canvas.text(words, (p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h, ui.TextStyle { size: 30.0, align: .Center, outline: 0.1 }, 0.0)` before `k.speak()`, with `w` and `h` the size of the picture in pixels. Leave it out when `place` lies behind the camera.
- **The first frame guesses**: `Canvas.measure` of a text that `speak` has not seen yet can be half too wide, and is exact a frame later. Measure every frame.
- `ui.check_languages(mut u, sizes) { v => my_screen(mut v) }` is `check_screen` in each of your languages with its fonts, and once more from right to left. It names letters no font has, texts too long, words not translated. Fonts in `games/my_game/assets/fonts` are found when `BONES_ASSETS=games/my_game/assets` stands before the test command.
- **Fields** move and select (Shift, double click, Ctrl or Command A) by whole letters, copy, cut and paste, and take input methods in browsers. An arrow moves the caret one letter the way it points, also where Arabic and English meet. Delete takes the whole letter. Backspace takes the sign typed last where a syllable is built of several, as in Hindi, Thai or Arabic with vowels: `श्री` becomes `श्र`; Latin, Greek and Cyrillic letters go with their accents, emoji and flags whole.
- **What strangers write** stays in its place: at most three marks on a letter (eight of a script's own), kept inside their line; direction signs end with their text; 20,000 letters in a text, 2,000 on one line, eight glyphs a letter. With a hostile font 20,000 letters can still take 0.75 s: cut lines of a chat at a few hundred.
- **A player's name inside a sentence** can turn the words around it, when it is Hebrew or Arabic or holds direction signs. `u.strings.fill("opens", [("who", name)])` closes it off by itself. In a sentence put together in code write `"${ui.name(who)} opens the door"`: it puts U+2068 before the name and U+2069 behind it, and leaves out signs in the name that would end that early.
- **More letters than fit**: the atlas holds some 1,800 different signs of small text, 1,100 where the browser draws them. When it is full it is emptied, at most every two seconds, and what is on the screen is drawn anew. A screen that alone has more keeps those that fit and lacks the rest.

[`languages`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/languages) of v0.4.0 shows 51 languages on one page.

## Numbers (M4, least of 300 frames, machine shared with other builds)

| | items | CPU | GPU 1080p | GPU 4K |
|---|---|---|---|---|
| title | 177 | 7 us | 0.36 ms | 2.5 ms |
| hud | 156 | 10 us | 0.12 ms | 0.37 ms |
| settings over blur | 307 | 12 us | 0.69 + 0.06 blur | 11 + 5 blur (noisy) |
| canvas + 20 000 boxes | 20 529 | 0.3 ms | 0.46 ms | |

One draw per layer; a dialog adds a blur and a second draw. A glyph costs about 0.05 ms the first time it is seen. Timer slots 61 (shapes) and 62 (blur). Buffers grow as needed.

## Limits

- Without `speak` only Latin, Greek and Cyrillic are drawn. The scripts of the packs were compared with other programs; Tibetan, Mongolian and rarer ones come only from system fonts and nobody has looked at them here.
- Tried with system fonts of macOS only; the names of those of Windows and Linux are listed but untested. Input methods (Japanese, Chinese, Korean) work in Chromium; natively they were not tried, nor was pasting from another program.
- No vertical text, no small letters over Japanese signs, no hyphenation, no justified lines, no dates by language. Thai lines end by a list of words, Lao, Khmer and Burmese by syllables: [lines](../lines/README.md) has the numbers.
- Packs have one weight; bold is that one with thicker lines.
- Fonts with overlapping contours show faint seams; flatten them first as `fonts/make.py` does.
- A field is one line. Under a finger a `field` opens the phone's own keyboard when the game passes `Ui.wants_keyboard` to `App.keyboard` (`kit` does), and a `code_field` a pad with its letters. For a gamepad a keyboard comes up, with Latin letters and accents only. Blur shows the scene and lower layers, not the same layer.

Fonts: subsets of Inter, Overpass and STIX, renamed, SIL OFL 1.1 (`fonts/OFL.txt`); the packs are subsets of Noto Sans, renamed, SIL OFL 1.1 (`packs/OFL.txt`).
Sources: Bjorge, *Bandwidth-efficient rendering* (SIGGRAPH 2015) for the blur; Green, *Improved alpha-tested magnification* (2007) for distance-field text; Jimenez, interleaved gradient noise (2014); Okabe and Ito palette; WCAG 2 contrast; CLDR plural rules; Adobe TN 5176/5177 (CFF).
