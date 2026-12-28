# A native game shows no window while it starts

Seen on 28 December 2026 in the state `a28ad46f8` on SpaceTower (Linux, NVIDIA card, Wayland), and as old as 0.8. **First on the list of the next release.** Nothing is changed yet; this page has the numbers, the cause and what to try.

## What a player sees
They start the game, and for seconds nothing at all happens: no window, no sign that it runs. Many will start it a second time. In browsers there is a page with the name of the game from the first moment.

## Numbers
Seconds from the start of the program to its first picture, which is when the window appears. One start each.

Alone on the machine:

| Game | started before | first start, the driver has compiled nothing yet |
| --- | --- | --- |
| `start_race` | 4.4 | 6.8 |
| `start_flight` | not measured | 8.3 |
| `start_boat` | not measured | 9.0 |

"First start" is an empty folder for `__GL_SHADER_DISK_CACHE_PATH`.

Three games at a time, so rather too long:

| Game | started before | first start |
| --- | --- | --- |
| `start_race` | 5.9 | 7.1 |
| `start_boat` | 3.9 | 14.6 |
| `start_third` | 3.6 | 6.0 |
| `video_demo` | 3.3 | |
| `show_space` | 2.7 | |
| `start_side` | 1.9 | |
| `start_flight` | 1.8 | 13.7 |
| `start_first` | 1.6 | |
| `ui_demo` | 1.6 | |
| `start_blocks` | 1.0 | 5.8 |
| `start_tiles` | 0.9 | |
| `start_top` | 0.8 | |

## Cause
- `open_all` in `engine/plat/native/platform.c` makes the window with `SDL_CreateWindow` and then opens the card. Under Wayland a window is there only when something is shown in it.
- The first `plat.Plat.present()` comes at the end of the first frame (`App.end` in `engine/app/app.blood`). Before that the whole `init()` of the game runs in one go: land, plants, models, pipelines (`games/start_race/start_race.blood`, for one).
- `bones_plat_loading`, which shows the bar in browsers, draws nothing natively.

Under X11, on Windows and on macOS the window should come at once and stay empty, and on Windows be called "not responding" after some seconds. That is from reading, not tried.

## What to try, the smallest first
1. **One plain picture right after `card_open`**, in the background colour of the theme, in `open_all`. The window stands at once with its title. A few lines; to be tried on all native systems, for each has its own rules on who may show a picture when.
2. **A word in it**: "loading", or the name of the game. `ui` is not awake by then, so either a picture that the build makes, or the first picture comes from `kit` before `init` goes on.
3. **A bar that moves.** `init()` has to give way for it: that is a change to every game or to `Kit.open`, `Kit.ready` and `Level.open`, which could show a picture between two things. Events have to be read there too, so that the window can be moved and closed and Windows does not call it dead.
4. **A shorter first start**: what takes seconds more there is the driver compiling, one pipeline after another. Several threads, or first those of the title and the rest behind it; not looked into.

## How to see that it is mended
Start each of the twelve games in a window with an empty shader cache and take the time until the window is there and until the title is. The first should be under half a second. Close the window while it loads: the game has to end.
