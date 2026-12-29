# app

The window, the main loop and the input of a game, over [`plat`](../plat/README.md). Keys, fingers and pads are in [`input`](../input/README.md), which comes with it. The same code runs in a window, in a browser, and without either for tests and pictures.

```blood
pub fn walk_about() needs { rhi.Host, plat.Plat } {
    let a = app.App.open("My game", 1280, 720)
    let x = 0.0f32
    while a.begin() {                                                    // reads input, moves `time` and `dt` on
        x += a.input.axis(app.KEY_A, app.KEY_D) * 4.0 * a.dt             // -1, 0 or 1
        if a.input.hit(app.KEY_SPACE) { app.log("jump at ${x} m") }      // `hit` only in the frame of the press, `held` while down
        if a.input.hit(app.KEY_ESCAPE) { a.quit = true }
        a.end()                                                          // draw before this, with gfx.Frame
    }
}
```

- **`App`**: `w`, `h`, `frame`, `time`, `dt` (seconds, never over 0.1), `quit`, `headless`. For rules that must repeat exactly, step 60 times a second yourself; [`kit`](../kit/README.md) does.
- **`Input`**: keys, `button`, `button_pressed`, `mouse_x`, `mouse_dx`, `wheel` (1 a notch, on every machine; also two fingers that spread on a Mac's trackpad: `distance *= (-i.wheel * 0.1).exp()` follows them), `wheel_x` (sideways), `steps` (whole notches, for one place at a time such as the tool in hand), `touches`, typed `text`, and the raw `events`. Actions with names and rebinding are in [`logic`](../logic/README.md).
- **`Pads`**: `read()` once a frame, then `list[i]` for eight gamepads: `on`, `info` (name, family, what it can), `v` (six axes, then buttons, dead zones and curve applied), `lead` (the one used last), `came`, `gone`. A pad that comes back finds its number again.
- **`Look`** turns a stick into a camera's radians, **`Gyro`** a turned pad; **`Shaker`** plays shakes by name (`tap hit land shot blast engine heartbeat`); **`Feel`** holds what a player set; **`Learn`** asks for the buttons of a device nobody knows. [All about controllers](../../docs/CONTROLLERS.md).
- **`App.loading("none")`**, the first line of `main`: what a player sees while the game loads. Without it a drop of blood walks along a bone under the word BONES, natively and in browsers; `"none"` shows the plain start, `"cover.png"` a picture from the game's `assets`. Write the text itself there, not a name for it: the browser build reads that line. In a phone's app the system's start picture stays.
- **`App.keyboard(on)`**: every frame, whether a text field waits for typing: `a.keyboard(ui.wants_keyboard())`. Phones show their keyboard then; typed characters come as `text`, corrections as Backspace.
- **`App.edges`**: on a phone, in the browser as in the app made for it, how many pixels the notch, the round corners and the home bar cover, from the left, the top, the right and the bottom. `kit` stays clear of them; without it say `g.ui.keep_clear(g.app.edges)` before `Ui.begin`.
- **Left for another app** (a call, the home button): `EV_BLUR` comes, and the game has that frame to save in. On a phone nothing runs after it until the player is back, and the system may end the game meanwhile without another word.
- **`App.tell`**: what the interface says to a screen reader, `g.app.tell(g.ui.tells())` after `finish`. `kit` does it; browsers listen, native games do not yet.
- **`app.env("NAME")`**: a setting, from the environment or from the address of the page. **`app.log`** writes a line to the terminal or console. Both need `needs { plat.Plat }` in the signature, and so do all callers.
- **`app.clock()`** is seconds since 1970, **`app.hour()`** the time of day where the player is. For tools and tests it is always noon on 1 January 2026; `--env HOUR=20` and `--env AWAY=3600` (how long the game was closed) set them.
- **`App.log`** needs nothing: `g.k.app.log("hit ${n}")` in any function that has the game as `mut`. The line comes out at the end of the frame. Read settings once, in `init`, and keep them in a field.
- **`app.recall(key)`** and **`app.keep(key, x, ms)`**: in browsers, what took long to make is there on the next visit. [How](../kept/README.md#the-next-visit).
- **`App.rehearse()`** and **`App.making`**: for a game with a loading screen of its own. The world is drawn unseen for three frames, and a browser makes its pipelines while the loading screen goes on. The comment at `rehearse` has the three lines it takes, `show_worlds` uses them.
- **`App.covered`**: true while a page keeps its loading picture although the first picture stands, because trees or grass are missing: an iPhone's first visit, 6.5 s at most. `Ticks` stand still then. Only a game that keeps a clock of its own asks for it.
- **`Quality`**: how much the game draws, found while it runs. [Below](#quality).
- **Even pictures without `Quality`**, or with a tier that the player chose: a game that misses more than one beat in five of a screen of 115 Hz or more for two seconds is shown on every second one (see "Fast screens" below).
- **`Pace`**: call `tick(a.dt)` once a frame; `level` falls while pictures come too slowly and climbs back after smooth seconds.
- **Without a window**: `BONES_HEADLESS=1 BONES_FRAMES=90 BONES_SHOT=out.png build/GAME` plays 90 frames of 1/60 s and writes the last one. `BONES_SCRIPT=file` plays input, a line each: `frame kind code x y`; `30 1 26 0 0` presses W at frame 30.

A browser has no `while` loop: export `bones_start` and `bones_frame`, as [`starter`](../../games/starter/starter.blood) does.

## Quality
`app.Quality` finds out how much a machine can draw. `kit` and `stage` have it built in; a game with a frame of its own does this:

```blood
pub struct Game { app: app.App, frame: gfx.Frame, sky: sky.Sky, quality: app.Quality }   // quality: app.Quality.start()
fn Game.adapt(mut g: Game) needs { rhi.Host, plat.Plat } {                                // every frame, after `App.begin`
    let _ = g.quality.tick(g.app)                                                        // true when the tier has changed
    g.frame.grade(g.quality.tier, g.quality.scale)                                       // pixels, shadow maps, how a small picture is enlarged
    g.sky.grade(mut g.frame, g.quality.tier, g.quality.scale)                            // clouds and air
    g.frame.env.shadow_distance = g.quality.pick([45.0, 65.0, 90.0, 110.0])              // whatever else your game can do with less of
}
```

- **Two dials.** `tier` is 0 low, 1 medium, 2 high, 3 ultra: what takes a moment to build. `scale` is the share of the screen's width that is drawn, and changes in small steps.
- **Below Low**, for cards to which even that is too much: call `quality.allow_lean()` right after `start` and `g.frame.lean(g.quality.lean)` before every `grade`, and it gets there by measuring, says so in the log, and begins with it at the next visit. A phone or tablet begins its first visit in a browser there and stays, only with more pixels. If 60 pictures a second are still too many it holds an even 30. `kit` and `stage` do it by themselves. `BONES_LEAN=1` shows it, `0` forbids it. [What it leaves out](../gfx/README.md#beauty-and-speed).
- **Where it begins.** In a browser on Low, or one below the tier that held at the last visit; natively on High. It climbs to High by itself, to Ultra only when a player asks.
- **What counts as slow.** One picture in five that comes late, or almost one a second from a card that is full. Timers alone prove nothing: Apple's cards work on two frames at once and both count that time, so 24 ms may be told of a card that needs 14.
- **Why a picture is late.** The graphics card (its timers near the time there is), the page (the game's own code), or neither. For the card it draws fewer pixels, then a lower tier. For the page a lower tier helps, so the pixels stay; on Low it tries fewer of them once, for a page may also wait for the card. When a step down wins nothing, it goes back and leaves that alone for two minutes, unless there are under 25 pictures a second.
- **When it climbs.** While a frame takes under 60 % of its time, and only as far as the next step is predicted to stay under 80 %. It learns what a step costs on this machine. A climb that was too much makes the wait before the next two and a half times as long, up to five minutes; a page that is only busy with its start costs one short wait of 1.5 seconds. A tier changes while the view is calm.
- **A strong card shows it early.** Where the card needs less than 35 % of the time, two looks are enough, half a second at the start and a second later on. It then goes up at once to the best tier, with all its pixels, that should take less than half of the time. Without timers it climbs step by step. A reading counts only when it came after the last change or loading screen: a browser may read the timers once a second or less, and until then they tell of what was there before.
- **Tries.** A card with time to spare slows its clock, and its timers then make every frame look up to 1.7 times as dear: such a card would stay on Medium for ever. So after eight seconds without late pictures it tries one step more, a tier or half as many pixels again, whatever the timers say. Three late pictures in five seconds, or a few more than before in the next minutes, and it goes back in one step. The next try then waits 48 seconds, after that five minutes, half an hour, three hours. A machine that held a higher tier at the last visit has its first try after three seconds.
- **One step, one rebuild.** In the first seconds a new tier and its pixels come together, and in a browser both wait for the canvas. Later the pixels change only when there are at least 15 % more to win.
- **After a disturbance.** It remembers the best that went well for five seconds and what that cost. When things cost as little again, it goes back there in one step after 1.5 calm seconds. Each time that was too early this wait is four times as long, so a load that comes and goes does not make it swing.
- **What it ignores.** A loading screen (`agent.loading`, or `App.loading` set on every frame of it), a hidden or resized window, single long frames, and late frames in which pipelines were made or a file was read. Of those only three seconds in a row: a machine that is late for longer is slow. In the opening seconds it begins to look a third of a second after the last long frame of that kind, whether the world was built in one or in several.
- **What it waits for.** In a browser another tier may need pipelines that are not compiled. With `ready = false`, set before `tick` in every such frame, tier and pixels stay as they are, for the first half minute at most: `if !g.frame.tiers_ready() { g.quality.ready = false }`. `kit` and `stage` do that.
- **Fast screens.** 90 Hz and more get all their pictures while at least Medium has time for that. Otherwise, from 115 Hz on, it aims for 60 a second or a little more and draws better:
  every second beat at 120, 144 and 165 Hz (60, 72 and 82 pictures), every fourth at 240. Each picture then stands equally long, for a row of 8, 17, 8, 17 ms looks worse than 17 all the time.
  Gaps that are uneven all the same count as late. A game whose own code misses every second beat is shown evenly too. Now and then it tries all pictures again; when that fails, quality stays as it is, and the next try comes later.
  At 75 and 90 Hz two beats would be 38 and 45 pictures a second, so nothing is held there.
  In a window the screen's rate comes from the system. Where the window really gets fewer pictures than that, holding stops after half a second.
  A browser that waits for no screen, as in a benchmark, has no beat, and nothing is held there.
- **Another screen.** When the window goes to a slower one, or the browser shows fewer pictures than the screen could, the time for a picture grows with it, and quality stays.
- **Players and tools.** `hold(tier)` when a player chooses, `release()` for automatic; `ui.Settings.steer` does both. `fix(tier)` for films and bots. Without a window it holds High, so pictures and tests repeat. `BONES_QUALITY=0` to `3` holds a tier anywhere, `auto` lets it look.
- **Your own numbers**: `fewest` and `finest` (millions of pixels per tier), `lines` (what the page's canvas keeps to), `most`. `flat()` sets it up for a 2D game.
- **Rules never ask for it.** The same input gives the same game on every tier: `node tools/test/tiers.mjs GAME` checks that.

`node tools/quality-trial.mjs GAME` shows how it gets on in Chromium while the card and the processor are kept busy. What it did there: [Performance](../../docs/PERFORMANCE.md#quality).

## Limits
- One window. Key codes are places on a US keyboard, not letters.
- Gamepads were tried with devices made of software only, not with real ones yet. Browsers tell neither motion nor battery.
- `screenshot` and `BONES_FILM` are for native games. `load_now` reads at once only there; in a browser it gives `None` until the file has come: ask once a frame, or load with [`asset`](../asset/README.md). A loop within one frame would wait for ever, so it stops the game and says why.
