# Controllers

A game on the kit is played with a gamepad from its title to its results without a line of code for it: walking, looking, every `k.bind`, menus, settings, words to type.
What follows is for games that want more, and for whoever holds a pad that behaves oddly.

**Not tried with real pads yet.** Everything here was tried with devices made of software: SDL's virtual joysticks natively, and a stand-in for `navigator.getGamepads` in Chromium. Whoever has a pad can help with the [ten minutes below](#ten-minutes-with-a-real-pad).

## In a game

```
k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)               // PAD_A is the lower button, whatever is written on it; PAD_L2 and PAD_R2 are the triggers
let words = "${g.k.keys("jump")} jumps"                         // the key, or the sign of the pad in the hand. Before `let u = g.k.ui`, which borrows the kit
u.scene_text(words, 24.0)
k.shake("hit", 1.0)                                            // tap hit land shot blast end by themselves; engine heartbeat go on until power 0
k.pads.light(k.pads.lead, 0xff8800, 1)                         // light bar, number of the player; where `needs { plat.Plat }` stands, as at `frame`
let throttle = k.pad.rt                                        // 0 to 1; or let _ = k.actions.add("gas", "Up RT") once, then k.actions.value("gas")
k.pads_page()                                                  // once a frame after `begin`: the settings' page for gamepads in browsers too
kit.KitDesc { stick_points: true, .. }                         // only the mouse plays this game: the left stick moves a pointer, A clicks
```

Without the kit: `let pads = app.Pads.new()`, `pads.read()` once a frame, `pad.take(pads)` for the interface; `ui.Pad.read` does both for the pad used last. For several players `pads.list[i]` holds pad `i`
(`on`, `info`, `v`: six axes, fifteen buttons, the triggers as buttons), `pads.came` and `pads.gone` say who came and went in this frame, and a pad that comes back finds its number again. `k.mine = .Some(i)` ties the kit to one pad.
`plat.Plat.gamepad(i, …)` answers for eight pads as it always did.

- **Signs.** `ui.pad_sign(family, ui.PAD_A)` is one letter that `ui` draws in any text: cross on PlayStation's pads, B on Nintendo's, A on Xbox and Steam Deck. `ui.sign_words(text)` writes them out. They are Unicode's private code points U+10F000 to U+10F032.
- **Yes and no** sit where the family has them: on Nintendo's pads the right button says yes. The player can turn that round.
- **Feel.** Round dead zones inside and at the rim, a curve, speed, turned axes, swapped sticks, the point where a trigger counts as pressed (it lets go lower, so it does not flutter). `app.Feel` holds it, the settings page changes it, and each kind of pad keeps its own.
- **Looking.** `let (right, down) = look.step(x, y, feel, dt)` with `app.Look` turns a stick into radians: gentle near the middle, faster the longer the stick is held out. Use it for cameras of your own, so that every game turns alike.
- **Turning the pad** aims in games with `mouse_look`, when the player switches it on: always, or while the left trigger is held. The sensor measures how far it is off whenever the pad lies still for half a second; pressing the right stick levels the view, unless the game uses that button.
- **Rest.** Motors stop when the game pauses, ends, or its window is left. The game pauses when the pad in use disappears, and says so.
- **Typing.** A `ui.field` or `ui.secret` opens a keyboard on the screen for a pad: letters, signs and accents of Latin script. `ui.write_last()` opens it for a line that a button of the game brings up.
- **Buttons over a running game** are out of the pad's way, so that nobody presses one while walking. A panel or a dialog takes the pad by itself; for others the player presses View (Create, Minus, Select).
- **Settings, Gamepad** is there in every native game. In a browser everything above works without it, with the feel of a new pad; the page itself comes with the line `k.pads_page()`, or `u.pads_page(mut settings, mut pad)` in a game on `ui` alone, because each visitor would download its 15 KB (gzip). Every `games/start_*` with settings has the line; taking it out of your game saves those 15 KB. A game that leaves it out says so in its README.

`tools/bones playtest my_game --pad` plays to the goals on a gamepad instead of the keys. Tools press pads too: `tools/bones play my_game "stick left 0,1 2s, pad A"`. `BONES_PAD=xbox|playstation|nintendo|deck|generic` is what such a pad claims to be. Runs without a window ignore pads plugged into the machine, unless `BONES_PADS=1`.

`pad`, `stick` and `trigger` mean the first gamepad; `pad2` to `pad4`, `stick2` … and `trigger2` … the others: `"pad3 Start, stick3 left 1,0 2s"`. A file of `frame kind code x y` lines says it in numbers:
`60 15 6 1 0` presses Start of the first gamepad in frame 60, `64 15 6 0 0` lets it go, `60 16 256 1 0` pushes the second one's left stick to the right. The code of a button (kind 15):

| Button | Code | Button | Code | Button | Code |
| --- | --- | --- | --- | --- | --- |
| A | 0 | Guide | 5 | R1 | 10 |
| B | 1 | Start | 6 | Up | 11 |
| X | 2 | L3 | 7 | Down | 12 |
| Y | 3 | R3 | 8 | Left | 13 |
| Back | 4 | L1 | 9 | Right | 14 |

Axes (kind 16): left stick 0 (right is 1) and 1 (ahead is -1), right stick 2 and 3, left trigger 4, right trigger 5 (0 to 1). Add 256 to a code for the second gamepad, 512 for the third, 768 for the fourth.

## Devices

| Device | Native | Browser | Tried with |
| --- | --- | --- | --- |
| Xbox pads | all; motors in the triggers | all; those motors in Chromium | virtual pad 045e:02ea; stand-in |
| PlayStation pads | all; light bar, player lights, motion, touchpad's finger as numbers | buttons, sticks, rumble | virtual pad 054c:0ce6; stand-in |
| Nintendo pads | all; player lights, motion | buttons, sticks, rumble | virtual pad 057e:2009; stand-in |
| Steam Deck | buttons, sticks, motion as SDL gives them | as an Xbox pad, for that is what Steam shows | its signs only |
| Other pads, arcade sticks | what SDL knows works at once; any other after the page *Set up the buttons* | with the mapping `standard` at once; any other after that page | virtual joystick of an unknown make; stand-in without a mapping |
| Wheels and pedals | through that page: wheel as the left stick, pedals as triggers | the same | numbers in tests |

**Set up the buttons** is under Settings, Gamepad: a picture of a pad blinks where to press, and what the device does not have is passed over after six seconds, so it needs neither mouse nor keyboard. The answer is kept for this kind of device.

In a browser a page learns of a pad only after a press on it, and only while the page is in front: the title says so while no pad has answered. Pages inside a frame need `allow="gamepad"`.

## Numbers

Everything for pads adds 17.5 KB (gzip) to the browser build of `start_tiles`, 1.9 %: drawn signs, reading eight pads, families, shakes, the pointer, menus. With `k.pads_page()`, as it ships, it is 32.4 KB, 3.6 %. A frame of `start_tiles` without a pad takes 0.148 ms with it and without it (nothing drawn, best of five runs, a busy Linux PC).
`tools/bones playtest NAME --pad` reaches every goal in all eleven starters that have goals, without a key: `start_first`, `third`, `side`, `top`, `tiles`, `click`, `race`, `flight`, `boat`, `coop` and `world` (`top`, `tiles` and `boat` with `CALM=1`; without it the tester lost). `blocks` is not among them: the tester cannot dig. In `first` and `third` the same presses also lead from the title to the results.

## Ten minutes with a real pad

You need a gamepad, this repository and no knowledge of the engine. Note the name of the pad, cable or wireless, and every place where something else happens than is said here.

1. **Plug in.** Start `tools/dev.sh start_third` and press any button of the pad. The line at the bottom of the title shows your pad's own signs: a cross on PlayStation, A or B on others.
2. **Play a minute.** Press the button that says yes on your console. Walk with the left stick, look round with the right one, jump. Look round slowly, then hold the stick out: it turns faster. Let go of both sticks: nothing moves by itself.
3. **Unplug.** Pull the cable or switch the pad off while you walk. The game stops and says that the gamepad is gone. Bring it back: you go on with the same pad.
4. **Wireless.** The same three steps without the cable. Leave the pad alone until it falls asleep, wake it, and go on.
5. **Settings, Gamepad.** Move both sticks and pull both triggers: the picture lights up in the same place, and nowhere else. (The other buttons work the menu here; step 8 tries them all.) Change the signs and one of the sliders, end the game, start it again: it is as you left it.
6. **Every game for one minute**: `start_first`, `start_top`, `start_side`, `start_tiles`, `start_click`, `start_race`, `start_flight`, `start_boat`, `start_coop`, `start_world`. Can you begin, play, pause and leave without touching mouse or keyboard?
7. **Rumble.** `BONES_PAGE=pads tools/dev.sh ui_demo`. Try each shake; they should feel different. Switch on *engine* and click on another window: it stops. On an Xbox pad *shot* is felt in the triggers.
8. **Press what blinks.** Settings, Gamepad, *Set up the buttons*. Follow the picture; for what your pad does not have, wait. On the last page the buttons press nothing, so try each one: it lights up where it is. Hold the one that says yes to keep it all. *Forget my set-up* brings the old order back.
9. **Keyboard on the screen.** On the page *Widgets* of `ui_demo`, open a name field with the pad and write two words with a capital letter and an accent.
10. **Two pads.** Plug in a second one and press a button on it: the signs change to it at once. Then start `start_split` (Crown Hill): the second pad joins with A or Start, each pad moves its own player, also after both were unplugged, and the Start button of either opens the pause and closes it. (The second player of `start_coop` joins over the network instead.)
11. **Turning**, only with a PlayStation or Nintendo pad: switch on *Aim by turning it* in `start_first`, lay the pad down for a second, then turn it. The view follows and does not creep. A press on the right stick levels it.
12. **Browser.** Steps 1 to 3 in Chromium or Edge, and in Safari if you have a Mac. Here the title first asks for a press on the pad.

## Limits

- Trigger resistance is left out: SDL has no common call for it. Force feedback of wheels too.
- Browsers tell neither battery nor motion of today's pads, and set no light.
- Two pads of the same make that give no serial number may change places when both are pulled and come back.
- The touchpad moves no pointer; `app.Gyro.finger` says where the finger is.
- The keyboard on the screen writes Latin letters only.
- `stage`, on which the game `starter` stands, moves its hero by the first pad alone, with a dead zone of its own that the settings do not reach.
