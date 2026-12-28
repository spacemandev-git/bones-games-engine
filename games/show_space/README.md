# show_space: worlds from a few words

Six places to fly to: a blue world with its moon and a belt of rocks, a giant with rings and an ice moon, a world of lava, a red one, and a nebula behind them all. Every one of them is a line or two in [`assets/space.scene`](assets/space.scene); there is no picture and no model of them in the folder. Change a word or a seed while the game runs and save: another world stands there.

| | Keys | Gamepad | Touch |
| --- | --- | --- | --- |
| Steer | WASD or arrows | left stick | left thumb |
| Full thrust | Space | A | button |
| Next world | Tab | Y | button |

`VIEW=3` in the environment starts at the third place.

## How it is made
- The package `space` draws the worlds, the belt and the sky; the guide (`tools/bones guide space`) has all the words.
- `show_space.blood` is only the ship: how it flies and where the camera is.
- The ship is made of words too: `assets/spaceship.txt`.

## Limits
- One flies past worlds and does not land on them. Near the ground a surface has no more detail than fills a screen from a low orbit.
- Worlds have no body: a ship flies through them.
- A world throws no light on the ship.
