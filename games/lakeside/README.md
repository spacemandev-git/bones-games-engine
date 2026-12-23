# Lakeside

Soup tonight, and it needs three kinds of fish. One of them must be an eel, and eels only bite in the rain.

| ![A stone that glows between smaller ones, and the words "Call the rain"](stone.webp) | ![An eel on the line, in the rain](eel.webp) |
| --- | --- |

**Play.** WASD, arrows, left stick or a thumb on the left walk, Shift runs. At a rod F casts, strikes when the float goes under, and reels: hold it, and let go when the fish pulls.
E touches the stone, B opens the fishing book. It rains by itself now and then; the stone is for those who cannot wait.

## How it is made

The game is an example of [organs](../../docs/ORGANS.md), modules that extend the engine. Two of them do most of the work:

- [`fishing`](../../organs/fishing/README.md) brings the rods, the fish, the line that can break and the book. A `fishing_spot` in the scene is all it needs.
- [`weather`](../../organs/weather/README.md) brings rain, mist and storm. `fishing` asks it whether it rains.
- `lakeside.blood` is what is left, under 140 lines: the basket, the stone, and when the soup is ready. The stone sends `weather` a wish; the basket reads what `fishing` says was caught.
- `assets/lake.scene` is the place. Edit it while the game runs. `tools/bones scene check lakeside` knows the blocks of both organs.

## Settings

| | |
| --- | --- |
| `WEATHER=storm` | begins with it, for pictures: own, cloudy, mist, rain, storm or snow |
| `CALM=1` | easy fishing: one press does it all. `tools/bones playtest lakeside --env CALM=1`; players find the same in the settings |
| `DEMO=1` | it rains, and she fishes alone until the soup is done |

## Limits

- In browsers the settings have no page for gamepads: pads the browser knows play as they come, and the feel or an unknown device is set up in the native game only. `k.pads_page()` would add it ([why not](../../docs/CONTROLLERS.md)).
- The playtester cannot wait for a bite and strike in time. With `--env CALM=1` it reaches 2 of the 3 goals: it tries for the soup for only 6.8 s, too short for three kinds of fish, and reports it as not reached. The game can be finished; `DEMO=1` shows it.
- The grass is a texture and tufts of a model, not `engine/foliage`.
