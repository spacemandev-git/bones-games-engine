# Interfaces in Bones: the critic's verdict

`v09/ui-critic`, 28 December 2026, on `join/0.9` (682821a8c), on Linux arm64. I built nine interfaces as a newcomer, photographed them at four sizes, with a gamepad, with text at 150 % and in all 14 themes, let three fresh models judge them blind among five known games, and read how eight other toolkits make this easy. I mended nothing in the engine.

- The trial games and what each cost: [`tools/research/ui/README.md`](../../../tools/research/ui/README.md)
- The ten ready screens, described to be built: [`screens.md`](screens.md)
- How others make it easy, one table: [`others.md`](others.md)
- Pictures: [`pictures/`](pictures/) (reduced, ours only). Full size: `build/uic/pics` (65) and `build/uic/themes` (112) in this worktree, not in Git.

## The marks

| | Mark | Why |
| --- | --- | --- |
| **Ease**, for a screen made of ready parts (shop, lobby, scoreboard, own theme) | **7 of 10** | One build each, no refusal, 55 to 85 lines, gamepad and tooltip for nothing. What costs is 30 s to see each change, and that nothing can be seen without the game. |
| **Ease**, for a screen that needs dragging, a cool-down, a link, or a place in the world | **3 of 10** | All by hand in pixels, 62 to 97 lines, no gamepad, no touch, no theme, no check. Two silent traps (faults 1 and 2 below) cost 5 of my 20 builds. |
| **Ease, altogether** | **4 of 10** | The marks of the brief ask for 10 lines of the game's code a screen. I needed 48 to 97. |
| **Looks**: the themes and the ready menus (title, pause, results) | **8 of 10** | Fourteen looks that truly differ in letters, material and frame, from 25 lines of text. This is better than what Godot, Unity or Roblox give a newcomer. |
| **Looks**: the game screens one can build today | **5 of 10** | Tidy and readable, and nobody would take them for a game's own. |
| **Looks, altogether** | **6 of 10** | Order, spacing and contrast are at the level of the known games shown beside them. Identity is not. |

**The blind look.** Three judges (Opus, Sonnet, Haiku, fresh calls, no names) first got five pictures, three with planted faults (a list laid over a card, a window cut by the screen's edge, rows washed out): each found all three and invented none on the two clean ones. Then 14 pictures in shuffled order, 9 of ours and 5 of known free games (0 A.D., OpenArena twice, Thrive, Veloren).

| Judge | Ours taken for a released game's | The known ones taken for released |
| --- | --- | --- |
| Opus | 0 of 9 | 5 of 5 |
| Sonnet | 3 of 9 (lobby, shop, ability wheel) | 5 of 5 |
| Haiku | 7 of 9 | 2 of 5 |
| **Together** | **10 of 27 = 37 %** | 12 of 15 = 80 % |

The mark of the brief is "at least half": **not reached**. The two judges who told the known games apart gave ours 3 of 18. Their numbers say where the gap is (means of Opus and Sonnet, 1 to 10):

| | Hierarchy | Spacing | Contrast | Belongs to the game's look |
| --- | --- | --- | --- | --- |
| Ours (9) | 6.7 | 6.9 | 6.5 | **4.1** |
| Known games (5) | 6.6 | 5.9 | 6.5 | **8.0** |

Ours are as well ordered and better spaced. They lose on one thing only. In the judges' words: "identity and content decide it, not neatness"; "a swappable skin over an unrelated scene"; "one-colour stock symbols or a placeholder portrait"; "few sample values". No judge called a button of ours unclear in its deed; they asked what the icons meant (the target beside the ammunition, the bolt on the second bar, "x1" in the shop).

## What the pictures say, as an art director

**Good, and to be kept as it is**

- The corner display ([`hud.jpg`](pictures/hud.jpg)): the bars with their discs are the best single part of the kit: weight, gloss and number sit right at 720 and 1080.
- The lobby ([`lobby.jpg`](pictures/lobby.jpg)): clear order, one main button with its key, a quiet "Leave". The only screen two judges of three took for a game's.
- Pause and results in every theme ([`sheet_theme_pause_2.jpg`](pictures/sheet_theme_pause_2.jpg), [`sheet_theme_over_2.jpg`](pictures/sheet_theme_over_2.jpg)): Neon, Chalk, Comic, Arcade, Timber each look like a game. Words on the scene with their rim read over grass and sky alike.
- The button that shows `Enter`, and `A` in a ring as soon as a pad is touched ([`sheet_pad.jpg`](pictures/sheet_pad.jpg)).

**Not good**

- **Hierarchy.** Every window of mine has the same three weights: a huge title (60), body (16), small (13). Nothing lies between, so a price, a name and a hint look alike, and the title shouts over the one thing the screen is for (the purse in a shop, the points in a tree). The best games give the window's name little (Hades: a small cap line) and the deciding number much.
- **Spacing.** Inside the panels fine. Outside: on a phone the windows touch both edges ([`sheet_phone_c.jpg`](pictures/sheet_phone_c.jpg)); the ready `dialogue` takes 40 % of the height at 1080p with answers 90 pixels apart and hides the one who speaks ([`talkready.jpg`](pictures/talkready.jpg)).
- **Size.** Tabs carry the smallest letters of the window in its widest bar; the count on a cell (size 13) is the smallest thing on the screen and the most needed.
- **Contrast.** Dark on dark twice: titles in the theme's text colour with a black rim in six light themes ([`shop.jpg`](pictures/shop.jpg), [`sheet_theme_shop_2.jpg`](pictures/sheet_theme_shop_2.jpg)), and things in cells that are near black in every theme ([`bag.jpg`](pictures/bag.jpg): red, brown, blue on navy). Empty cells are as heavy as full ones.
- **Rhythm.** The cells of a bag, the rows of a list and the buttons each have another radius and another shadow: three kinds of "thing to press" on one screen.
- **Icons.** Forty signs of one weight, each a single flat colour. A sword in a shop is the same sign as a sword on a button. This is what the judges named first.
- **How it moves.** I could judge only stills and three moments. A panel rises as the theme says; nothing else moves: no number counts, no bar lags behind a blow, no cell answers the pointer but by a thin rim, no list comes in row by row. What I built by hand (numbers that pop and rise, a wheel that grows) shows that the canvas can; the kit does not offer it.
- **Belonging.** A game without a theme gets one from the letters of its name (`engine/kit/wear.blood:67`): the same meadow got Lagoon glass for "t bag", Meadow for "t shop" and Comic for "t talk". My own theme, a submarine's console, was the best-ordered picture and got 2 and 3 of 10 for belonging: a good skin on the wrong world is worse than a plain one.

**What the best do that ours do not** (from memory of the games; no picture of theirs was kept)

- *Hades*: every frame, rim and button is drawn from the world's own stuff (bronze, laurel, marble); a boon has a painted picture, a rarity colour and one sentence. Ours: material comes from the theme (good), pictures do not exist.
- *Persona 5*: the menu **is** the look of the game: slanted, cut, moving type; nothing is a rounded box. It moves at every press. Ours: `Canvas.free` could do it, no ready screen uses it.
- *Dead Space*: health on the hero's back, ammunition over the gun: nothing lies on the glass. Ours: marks in the world are 82 lines by hand.
- *The Legend of Zelda: Breath of the Wild*: almost nothing on the screen, and what is there fades when not needed; an inventory of large painted pictures on plain cells with one line of text. Ours: nothing fades, cells outweigh their content.
- *Diablo* and *Path of Exile*: a thing has a size, a rim in the colour of its rarity, and a tooltip that is a small page (name in colour, kind, numbers, a line of story). Ours: one line of plain text.
- *Hollow Knight* and *Celeste*: three or four parts, each drawn for this game, each with a small movement when it changes (a mask cracks, a berry counts). Ours: parts are right, none is the game's own, none moves.
- *Overwatch* and *Apex Legends*: the cool-down is a sweep over the ability's own picture with the seconds in it and a flash when ready; the ping marker and the edge arrow are one system. Ours: neither exists as a part.
- *Slay the Spire*, *Balatro*: numbers are the stars: they count, shake, grow. Ours: a number is text.

## The faults and gaps, best gain for its work first

"How often" counts my nine trials, the 11 screens photographed, or the 14 themes, as said. Work is my guess: S under a day, M some days, L a week or more.

| # | Fault or gap | How often | Picture | File and line | What a good one does | Work |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `rect_of` answers nothing for a widget not yet made in this frame; the page says "where it was drawn last frame". Silent. | 2 of 9 trials, 3 builds, the one look into source | none (nothing appears) | `engine/ui/kit.blood:649` | keeps last frame's boxes by name (Dear ImGui: `GetItemRectMin` of the last item, always valid) | S |
| 2 | With `kit`, everything the canvas draws lies **under** all widgets, and finishing by hand changes nothing, because `show` finishes again. So a dragged thing, a link in a tree, a cool-down on a cell, a number over a window cannot be drawn. The README says "pixels, on top of the widgets". | 3 of 9 (bag, tree, bar), 4 builds | [`tree.jpg`](pictures/tree.jpg) (the panel is my own box, so Timber's wood is lost) | `engine/kit/kit.blood:969` and `:1189`, `engine/ui/paint.blood:8` | a named place in the order: "under", "between", "over" (ImGui's background and foreground lists; Godot's `z_index`) | S |
| 3 | `TextStyle {}` is white whatever the theme, and `theme.text` is the only name a newcomer finds for "a colour", though cells are dark in every theme. | 3 of 9; the check found one of them | first build of the display; [`bag.jpg`](pictures/bag.jpg) first build | `engine/ui/text.blood:6`, `engine/ui/widgets.blood:308` | text takes the colour of what it stands on; a name `on_well` beside `on_accent` | S |
| 4 | `title` inside a panel: the theme's text colour with a black rim. It clogs in the six light themes, and the check then calls it "1.4:1 on #000000", a false alarm on every such screen. | 5 of 11 screens, 6 of 14 themes | [`shop.jpg`](pictures/shop.jpg), [`sheet_theme_shop_2.jpg`](pictures/sheet_theme_shop_2.jpg) | `engine/ui/widgets.blood:48` | the rim only for words on the scene; in a panel a plain strong line, and smaller (36, not 60) | S |
| 5 | A theme's text: faults come one a run, only when the game runs, choices need capitals (`Outline`) that no page shows, `name` cannot be set, and no page shows a theme at all. `cut true` did nothing I could see. | 3 refusals in 1 trial | [`theme.jpg`](pictures/theme.jpg) | `engine/ui/theme.blood:594` to `:604` | `bones check` reads `KitDesc.theme`, names all faults at once with the choices; `bones theme show NAME` prints one to begin from | S |
| 6 | `bones check GAME` reports the faults of other games and none of one's own. | 1 (it stopped all work until seven other games were mended) | none | the tool, against `AGENTS.md` | what the page promises | S |
| 7 | `bones api` shows the first sentence of a comment only: "`shown` is seconds" of `dialogue` is lost. `--find` knows no "drag", "tooltip", "cool-down", "mouse pointer" for the interface. | 4 searches, 3 guesses | none | `engine/ui/screens.blood:600` (the lost sentence) | the whole comment for a single name; searches that answer "there is none: do it so" | S |
| 8 | `--play` cannot hold a mouse button (`"mouse" is not a key`), so dragging cannot be tried by any tool, and a tooltip did not come up under the tool's pointer (it did with focus). | 2 of 9 | [`sheet_misc.jpg`](pictures/sheet_misc.jpg), top left | `tools/agent/script.mjs` | `down left … up left`, `drag x y to x y` | S |
| 9 | `slot`: only one of 40 signs in one colour, no picture, no rim for rarity, nothing over it (cool-down, lock, "new"), a dark well in every theme, empty as heavy as full. It is the part five of nine screens are built from. | 5 of 9 | [`bag.jpg`](pictures/bag.jpg), [`tree.jpg`](pictures/tree.jpg) | `engine/ui/widgets.blood:308`, `engine/ui/paint.blood:284` | a cell takes a picture or a sign, a rim, a count, a state (empty, locked, waiting with a share, new) and looks like the theme | M |
| 10 | No dragging. `slot` answers a click; taking, carrying, joining and changing places are 35 of the bag's 97 lines, work with a mouse only, and nothing tells gamepad or finger how. | 1 of 9, and every bag, shop with trade, crafting and card hand to come | [`bag.jpg`](pictures/bag.jpg) | `engine/ui/kit.blood:674` (`Act` has click, hold, focus) | three answers on a part: what is carried, may it land here, it landed; the preview follows by itself (Godot, UMG, ImGui, Roblox: see [`others.md`](others.md)) | M |
| 11 | Marks in the world are all by hand: 82 lines for bars, numbers, one marker and one prompt, in pixels, with no theme and unseen by the check. `kit.pixel_of` exists, but the guide names the harder `view.project`. | 1 of 9, and nearly every 3D game | [`world.jpg`](pictures/world.jpg) | `engine/kit/lens.blood:78`, `engine/ui/README.md:58` | one line a mark: `k.prompt_at(place, "use", "Open")` (Roblox's `ProximityPrompt`), `k.bar_over`, `k.number_at`, `k.marker` | M |
| 12 | On an upright phone rows do not fold. The shop's names vanish, the tree's cells get no width, the display's corners collide; the check says so. The bag's labels break letter by letter and the scoreboard drops two of its columns, and the check says **nothing**. | 6 of 11 screens faulty, 2 of them unseen | [`sheet_phone_a.jpg`](pictures/sheet_phone_a.jpg), [`sheet_phone_c.jpg`](pictures/sheet_phone_c.jpg) | `engine/ui/kit.blood:299` (`narrow` is all the help), `engine/ui/check.blood:103` | a row says what it becomes when narrow (a column, a sheet); the check knows a word broken inside and a column that got no room | M |
| 13 | Text at 150 %: buttons cut their words ("Buy f…", the check says so), a heading is cut with dots, and body text appears in the display letters (the sentence in the shop, the names of the scoreboard). The last I did not trace: I set the scale by `access.text_scale` in the game, not in the settings, and that may be its cause. | 4 of 5 looked at | [`sheet_text.jpg`](pictures/sheet_text.jpg) | `engine/ui/widgets.blood:27` (sizes grow, boxes of fixed width do not); the face not found | a button and a card grow with their words; the face follows the part's role, never its size | S |
| 14 | The ready `dialogue`: no face, 40 % of the height at 1080p, answers 90 px apart, nothing chosen at first, the speaker hidden behind it. | 1 of 6 ready screens | [`talkready.jpg`](pictures/talkready.jpg) beside [`talk.jpg`](pictures/talk.jpg) | `engine/ui/screens.blood:602` to `:625` | see screen 5 in [`screens.md`](screens.md) | S |
| 15 | No table: cells are boxes of fixed widths; a head row and a row on a well do not align; a list row (`option`) takes only text at its right end, so no coin beside a price. | 2 of 9 | [`scores.jpg`](pictures/scores.jpg) | `engine/ui/widgets.blood:221` | `u.table(columns, rows)` with right-aligned figures of equal width and one's own row marked | M |
| 16 | A theme is chosen by the letters of the game's name, not by what the game looks like. | 9 of 9 (three themes for one meadow) | [`hud.jpg`](pictures/hud.jpg), [`talk.jpg`](pictures/talk.jpg) | `engine/kit/wear.blood:67` | from the art style and the scene's light, or asked for at `bones new`; the judges' "belongs" fell to 2 where skin and world disagreed | S |
| 17 | Seeing a change costs 28 to 40 s (build and picture) and needs the game; a screen's own clock stands still in tools unless one knows `drawing()`. No gallery, no command that prints a screen's code. | every one of 20 builds | none | none: it does not exist | a screen alone in a window, reloaded when its file is saved (Godot F6, RmlUi's reload, ImGui's demo) | L |
| 18 | The check does not see what the canvas draws: the wheel is cut by the phone's edge, the notes are empty. | 2 of 11 screens | [`sheet_phone_b.jpg`](pictures/sheet_phone_b.jpg), left | `engine/ui/check.blood:103` | ready parts for wheel and marks make this vanish (9 to 11) | with 9 to 11 |
| 19 | A small picture is smoothed: a face of 16 points is a blur; I found no way to keep it sharp, and none to make a face from the game's own figure. | 1 of 9 | [`talk.jpg`](pictures/talk.jpg) | `engine/ui/painter.blood` | `Image { sharp: true }`; `k.portrait(hero)` | S and M |
| 20 | Signs: forty, one weight, one colour; the coin on an accent button is a black disc. Nothing for things (bread, bow, boot, ring, scroll), nothing for ranks. | all 9; first reason of two judges | [`theme.jpg`](pictures/theme.jpg) (the button) | `engine/ui/icons.blood:87` | `bones sprite` already draws pictures: a cell should take one by name, and a starter set of 60 things in each art style would change the judges' answer most | L |
| 21 | Nothing moves by itself: no counting number, no bar that lags, no shake, no flash when ready, no rows one after the other. | all screens | none (stills) | `engine/ui/widgets.blood:275` (`bar`) | each ready part brings its movements, with times, as in [`screens.md`](screens.md) | M |
| 22 | Single faults: `hint` is one line of plain text (`engine/ui/kit.blood:657`); the focus ring on a cell is thin and pale ([`sheet_pad.jpg`](pictures/sheet_pad.jpg)); "Play aga…" is cut in Arcade's results at 1080p ([`sheet_theme_over_2.jpg`](pictures/sheet_theme_over_2.jpg)); `kit.PAD_A` exists but the shoulders only as `ui.PAD_RB`; a list of words as a constant (`const N: [str] = […]`) is refused with `view_escapes` and no mend; `TextStyle.spacing`'s unit is nowhere. | 1 each | as named | as named | | S each |

The first eight are small and are traps, not wishes: they cost me about half of my 20 builds, all ten refusals that were not plain slips of mine, and every silent failure. 9 to 12 are the parts that `v09/ui-parts` is to make; 17 and 20 are what would move the two marks most.

## Ways of writing I would have wished for

I did not coordinate with `v09/ui-ways`; these are what my hands reached for while building.

**1. A ready screen is one call that takes a list and answers a deed.** The game keeps its things; the screen keeps nothing.

```blood
// The whole bag of a game: ten lines, dragging, tooltip, gamepad, touch and phone included.
let things = [ui.Thing { name: "Iron sword", icon: "sword", count: 1, kind: "hand", says: "Cuts 12." } for … in g.pack]
match g.k.ui.bag(ui.Bag { title: "Bag", cells: 24, worn: ["head", "body", "hand", "off hand"], purse: g.coins }, things) {
    .Moved(from, to) => g.pack.swap(from, to)
    .Joined(from, to) => g.pack.join(from, to)
    .Used(at) => g.use(at)
    .Dropped(at) => g.drop(at)
    .Closed => g.open = .None
    .None => {}
}
```

**2. Deeds on the part made last**, as `hint` and `offer_last` already are. No rectangles, no mouse.

```blood
if u.slot("cell$i", thing) { chosen = i }
u.tip(ui.Tip { name: thing.name, kind: "Weapon", rows: [("Cut", "12")], says: thing.says })   // a small page, not one line
u.carries(i)                                   // this part can be taken up; what is carried is the number `i`
if u.takes() is .Some(from) { pack.swap(from, i) }   // it was let go here: mouse, finger (long press) or pad (A, A)
u.waits(0.35, "3")                             // a cool-down over it: the share left and the seconds
u.badge(.New)
```

**3. Things in the world by a place, in one line each**, hidden, shrunk and themed by the engine.

```blood
if g.k.prompt_at(chest, "use", "Open", ui.At { reach: 2.2, hold: 0.6 }) { g.open_chest() }
g.k.bar_over(foe.head, foe.hp / foe.most, ui.At { name: "Wisp", reach: 25.0 })
g.k.number_at(foe.head, 18, .Hit)              // rises, fades, joins with the next
g.k.marker(goal, .Flag, ui.At { main: true })  // on the thing, or an arrow at the edge with the metres
```

**4. Fields with defaults instead of seven arguments in a row.** `u.slot("c", .Sword, colour, 5, false, 64.0)` and `u.bar("health", 0.6, .Heart, .Good, "62", 260.0)` cannot be read without the page. `u.bar(ui.Bar { value: 0.6, icon: .Heart, text: "62" })` can, and grows without breaking old games (keep the old call beside it).

**5. A row that says what it is on a phone**: `ui.Area { dir: .Row, narrow: .Column }`, and `narrow: .Sheet` for a detail card.

**6. A table**: `u.table(["#", "Player", "Lamps>", "Points>"], rows, ui.Table { mine: 1 })`, where `>` aligns to the right.

**7. A place in the drawing order**: `u.over { c => c.line(…) }` and `u.under { … }`, so that the canvas can draw upon a panel with `kit`.

**8. For seeing**: `bones ui show t_shop.shop --theme Timber --size phone` draws one screen function with sample data, without the world, and again when the file is saved; `bones ui take bag my_game` writes the ten lines of way 1 into the game.

## What must stay as it is

- **Writing a screen as calls in reading order.** Shop and lobby came out right on the first build because `panel`, `row`, `spring`, `option`, `button_as` say what they mean. Do not replace this by a file one must learn; a file may come beside it.
- **Units of 1/720 and the anchors**: every picture at 720 and 1080 is the same picture.
- **Themes as 25 lines of text that bring letters, material, frame, movement and sound**, and `Theme.named`. This is the best thing in the kit.
- **`check_screen` and the note `interface` in every tool's answer**: it found my white-on-white number, the cut button at 150 % and four of six phone faults, in sentences one can act on. Widen it (12, 18), never weaken it.
- **Focus, gamepad signs and `prompt` for nothing**: every screen of ready parts worked with a pad at once, and the main button showed `Enter` or `A`.
- **`hint` and `offer_last`** ("the part made last"): the right idea, to be used for more.
- **Markup in text** (`<b> <dim> <good>`), `spring`, `rule`, `toast`, `tabs`, `option`.
- **Title, pause and results** as they are; the words on the scene with `mark` and `edge`.
- **The bars of the display** with their discs.

## What I did not test

- **No person played**: no real mouse, finger or gamepad; focus was two or three presses of a simulated pad on four screens. Dragging was never tried at all (no tool can hold a button); it type-checks and that is all I know of it.
- **Movement** only as stills and by reading; no film, no sound.
- **No browser, no phone, no Windows, no Mac**: all pictures are native on Linux arm64, headless. "Phone" means a window of 430 x 932 and 932 x 430, without a notch and without touch.
- **Right to left, other languages, high contrast, reduced motion, colour-blind palettes**: none.
- **The settings screen and `loading_screen`**: my way of putting a theme on (`set_look` every frame) mixed two themes in the settings and made its labels vanish, which is my doing; I threw those pictures away. For the same reason the letters of headings in the shop's 14 pictures are those of the game's own theme; frames, colours and materials are right.
- **Size and time**: I did not measure how many bytes or microseconds my screens cost.
- **The mark "a small model in 8 calls"**: not tried.
- **The blind look is small**: 3 judges, 14 pictures, one round; the known games are five free ones whose pictures are public, of middling polish, none of the best named above; all of ours share one meadow with orange boxes, which a judge can hold against the interface although told not to. The 37 % is an upper bound in kind, not a measurement to two digits. The best games I judged from memory, not from pictures.
- **The other toolkits**: from their documents as I know them; only Godot's `Control` and two pages of Roblox were read again today.
- **The minutes of part 1** are a model's (18 for nine screens) and say nothing of a person's; I stopped at the first right picture and did not polish.
