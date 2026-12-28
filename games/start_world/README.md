# start_world

![The last stone lands, and everybody cheers](still.webp)

A ring of fallen stones on a hill. Take hold of a rope and pull: one person needs 45 seconds for a stone, two half of that. Three ropes lead to each stone, with
room for twelve. On the last bit it falls by itself: it lands, rocks, throws up dust and shakes the ground. When all seven stand everybody cheers and there is a feast, and after 45 seconds they lie down again. WASD or arrows walk, E takes hold, Q waves, F throws an apple to whoever is in front of you, Enter talks to those near you.

```sh
tools/bones run start_world --window       # a server on this machine, and you in it
tools/bones run start_world --window       # the same again: a second player
tools/bones run start_world --crowd 100    # a hundred who walk by themselves
tools/bones stop start_world               # everybody out; the world is saved
```
`run` prints REALM_URL and REALM_KEY, which lead other programs there: `--web` plays in a browser, and a page takes both from its address.
Without them the same hill is inside the game, with six who walk by themselves. That is what `play`, `screenshot` and `playtest` see: it is the same every time.

## The files
| | |
|---|---|
| `rules.blood` | what is true: walking, ropes, stones, who hears whom. The same code on the server and in the game. Knows no files, sockets or pictures. Begin here |
| `server.blood` | who may come in, what is kept, and `serve` and `crowd` |
| `link.blood` | the way to the server, or the hill in here |
| `folk.blood` | who one meets there: 28 finished characters in clothes of their own, four of them (`SETTLED`) only for residents, plain people beyond that; how they pull, dance, drink and cheer |
| `start_world.blood`, `hud.blood` | what one sees, hears and presses: the stones and their landing (`lean`, `THUMP`), the ropes |
| `meadow.blood` | the grass, which bends where people walk |
| `assets/ring.scene` | the place: edit it while the game runs. Where tables stand is said in `rules.blood` too (`TABLES`), so that nobody walks through them |

**Change the numbers first**: `WORK`, `FEAST`, `VOICE` and the others at the top of `rules.blood`. The tests count in them, so they still hold.

**To add something to do**: a bit of the input or a word to the server is a wish (`HOLD`, `SAY`); `Hill.step` or `Hill.hear` decides; a number in `s.put` shows it to
those who are near; `see` and `Body.step` draw it. Raise `VERSION` when the rules change, and say in `start_world_tests.blood` what must stay true.

## What it shows about shared worlds
- Players send wishes, and the server decides. Your own steps are seen at once and corrected if the server disagrees.
- An apple is caught by whom it meets on the thrower's screen, however slow their line: `s.hull` and `s.fly` in `rules.blood`. How many you have in the pocket only you are told: `to: .Owner` in `world_desc`.
- Everybody is told of those within 45 m, of the 150 nearest at most, and hears those within 22 m. Words have a price, so a few cannot drown the rest.
- With a name and a password your place and the number of your stones are kept. Guests need nothing and leave nothing behind, so strangers cannot fill the disk,
  and there is nothing to gain from making many accounts.
- A stone and all who raised it are saved in one piece: after a crash both are there or neither.
- When the connection breaks it comes back by itself. When the server begins again, stones that stood still stand.

## People who live here
`build/start_world serve --residents games/start_world/residents` lets three characters live on the hill: Oda counts the stones, Bram raises them, Nell keeps the fire company. Their names say that
they are machines, and `/mute oda` quiets one. Say a name and that one answers or nobody does; without a name the nearest within 5 m does. Each looks the same to everybody, and no guest looks like them. `residents.blood` is what they can do here; the files in `residents/` are who they are. [The guide](../../docs/RESIDENTS.md).

## For others
`tools/bones run` serves this machine only. For real, build the program and let it serve:
```sh
tools/blood build start_world.main -o build/start_world
build/start_world serve --lan --data my-world      # prints its key; `serve --help` lists the settings
REALM_URL=udp://203.0.113.5:24700 REALM_KEY=... BONES_ASSETS=games/start_world/assets build/start_world
```
[engine/realm](../../engine/realm/README.md) tells the rest: running it as a service, browsers on `https://` pages, copies of what is kept, limits against strangers, and what
it has not been tried with: it has not met the internet.

## Numbers
101 players on loopback, on a machine that other work kept busy (load about 60 on 24 cores): half of the ticks took up to 1.3 ms, 99 % up to 14.5 ms, and the server sent
268 KB a second in all.
In the game, moving 41 people takes 4.2 ms a frame, in a browser 6.8 (half of the frames took less; load about 50).
A picture of 1920x1080 draws 4.5 million triangles. The game holds about 310 MB of memory when every frame waits for the graphics card (`BONES_SYNC=1`; the smallest
starter, `start_click`, takes 255 then), and 330 to 360 in `bones profile`, which runs a few frames ahead of the card. Woods cost most per thing: every shadow draws them again. More trees or finer ones:
`wood_1` to `wood_3` and `pine` in `ring.scene`. `tags=ghost` spares each tree half a megabyte of shapes for collisions.
Not in it: a list of friends, words to somebody far away, and talking on a phone: only the Enter key opens the line for it.
