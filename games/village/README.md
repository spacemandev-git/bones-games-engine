# Lantern Eve

A third-person adventure for one evening in Fernbrook, a timber village by a river. A gust has carried off the festival
lanterns. Ask people, push, read, knock and climb until six of them hang in the square, carry the old flame over the
bridge to the chapel, and light the great lantern. English and German; native and in the browser from the same source.

    tools/shot.sh village build/out.png && build/village      # play in a window
    tools/build-web.sh village                                # build/web/village

| | Keys and mouse | Gamepad | Touch |
| --- | --- | --- | --- |
| Walk, look | W A S D, mouse | sticks | left half, right half |
| Hurry | Shift | RT or LB | |
| Talk, take, hang, open | E | A | the button that appears |
| Answers | 1 2 3 or a click | X Y B | tap |
| Journal, menu | J, Escape | up, Start | buttons |

The evening is saved whenever the story moves on. Eight wishes hang about the village for those who look.

## How it is put together
`Sim` (`sim.blood`) is the whole game as plain data: it reads actions, ticks at 60 Hz, and is what is saved, hashed and
replayed. `Live` holds physics (phys) and paths (nav), and is always built again from `Sim`. Everything else only reads.

| File | Systems |
| --- | --- |
| `world` `book` `props` `assets/village.scene` | town and terrain (the town lays its edits into the ground), places, props from a scene file |
| `story` `words` `sim` `bot` | logic: quests, dialogue, facts, schedule, saves, tapes; every text by key |
| `scenery` `green` `bounce` `grain` | sky from dusk to night, river (water), foliage, bounce light (gi) with moving lamps, plaster and stone from mat |
| `people` `things` `shapes` `banners` | cast (townspeople by trade), anim (placed feet, looks, a dog), model recipes, cloth for the cape and banners |
| `effects` `sound` `camera` `hud` | vfx, mixer (steps by surface, rooms, music by place), seq (talks and the film), ui |

Edit `assets/village.scene` while the game runs: things move at once and the story goes on. `EDIT=1` allows it on the web.

Settings, in the environment or the page's address: `QUALITY=low|medium|high`, `LANG_=de`, `TOUCH=1` shows the stick and the buttons before the first touch, `BOT=1` plays by itself, `FAST=n` runs
n ticks a frame, `SKIP=n` starts n seconds in (-1: at the film), `REEL=n` keeps a picture every n seconds, `SCREENS=1` checks and
films every screen in both languages at nine sizes, `HEAR=1` measures the sound of an evening, `TYPE=file` writes the bot's
evening down as keys for the playtester, `DRY=places` lists what stands where.

    tools/blood test games/village                            # the story from a save to its end
    TYPE=build/evening.txt BONES_HEADLESS=1 BONES_ASSETS=games/village/assets build/village
    tools/bones playtest village --script build/evening.txt --strategy scripted

The evening has 17 goals. With the bot's keys the playtester reaches them all; playing by itself (`tools/bones playtest village`) it reaches 4: it meets
Oda, pushes the crate home, gets the first lantern and asks the smith, then does not find its way out of the smithy. That run is therefore no sign of a broken game.

## Numbers
- The bot's evening is 11,701 ticks (3 minutes 15); a person who reads and looks about needs longer. A tape of it replays
  identically, and arm64 and the browser end with the same hash, 14109458974643386955.
- GPU at 1920x1080 on an M4 Max, whole frame (`rhi.TIMER_FRAME`), six views, CPU load 13; a plain M4 takes three to four times as long:

| ms | whole frame | opaque 1 | late 2 | tone 3 | vfx, grass 8-11 | bounce 12-16 | sky 20-24 | occlusion, bloom, shadows 26-32 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| low | 2.1-4.1 | 1.0-1.8 | 0.9-1.5 | 0.2-0.6 | 0-0.1 | off | 0.7-3.0 | 0.9-1.5 |
| medium | 4.4-6.3 | 2.4-3.2 | 1.1-2.8 | 0.2-1.3 | 0.1-1.8 | 0.4-0.6 | 0.7-1.9 | 1.2-2.8 |
| high | 7.7-12.8 | 3.5-7.3 | 2.9-8.3 | 0.3-2.6 | 0.2-0.6 | 1.5-3.5 | 0.7-2.1 | 3.0-8.4 |

  Passes overlap on this GPU, so slots add up to more than the frame. Slot 4, the ground's own shadow, takes about 2 ms when the sun has moved.
  Measured when low drew at 0.6 of the size and medium at 0.8.
- In a window the picture's size follows the load to stay near 13 ms. Low and medium draw at 0.9 of the size at most.
- CPU on arm64: a tick 0.56 ms, drawing 2.7 ms. Loading takes 2 to 3 s, in a browser 5 to 6 s.
- Browser: 6.0 MB of wasm, 0 GPU errors, 50 frames a second in low (it starts there), 28 in medium, on a busy machine.
- Town 1.07 million triangles; about 1,250 draws a frame in low, 2,150 in high.
- Sound: -21.6 LUFS over the evening, peak -1.5 dB.

## Limits
- In browsers the settings have no page for gamepads: pads the browser knows play as they come, and the feel or an unknown device is set up in the native game only. `u.pads_page()` would add it ([why not](../../docs/CONTROLLERS.md)).
- The town has no coarser models for the distance, and shadow passes hold most draws. Low has no bounce light and no lamp shadows.
- Awnings are part of the town and do not move; only the cape and the six banners are cloth.
- Props are coloured by their recipes; `mat` textures are on the town only.
- One lamp post stands at the edge of the lane to the chapel, and the game says so when it starts.
