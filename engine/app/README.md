# app

The window, the main loop and the input of a game, over [`rhi`](../rhi/README.md). The same code runs in a window, in a browser, and without either for tests and pictures.

```blood
pub fn walk_about() needs { rhi.Host, rhi.Plat } {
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
- **`Input`**: keys, `button`, `button_pressed`, `mouse_x`, `mouse_dx`, `wheel`, `touches`, typed `text`, and the raw `events`. Actions with names, rebinding and gamepads are in [`logic`](../logic/README.md).
- **`App.keyboard(on)`**: every frame, whether a text field waits for typing: `a.keyboard(ui.wants_keyboard())`. Phones show their keyboard then; typed characters come as `text`, corrections as Backspace.
- **`app.env("NAME")`**: a setting, from the environment or from the address of the page. **`app.log`** writes a line to the terminal or console.
- **`Pace`**: call `tick(a.dt)` once a frame; `level` falls while pictures come too slowly and climbs back after smooth seconds.
- **Without a window**: `BONES_HEADLESS=1 BONES_FRAMES=90 BONES_SHOT=out.png build/GAME` plays 90 frames of 1/60 s and writes the last one. `BONES_SCRIPT=file` plays input, a line each: `frame kind code x y`; `30 1 26 0 0` presses W at frame 30.

A browser has no `while` loop: export `bones_start` and `bones_frame`, as [`starter`](../../games/starter/starter.blood) does.

## Limits
- One window. Key codes are places on a US keyboard, not letters.
- `load_now`, `screenshot` and `BONES_FILM` are for native games; in a browser load files with [`asset`](../asset/README.md).
