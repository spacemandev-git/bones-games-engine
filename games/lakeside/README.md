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
| `DEMO=1` | it rains, and she fishes alone until the soup is done |

## Limits

- `tools/bones playtest lakeside` walks to the rod but cannot fish, since a bite wants a quick answer, and reports `catch_fish` and `soup` as not reached, and E as dead, which only works at the stone. With `--env DEMO=1` the game is played to its end.
- The grass is a texture and tufts of a model, not `engine/foliage`.
