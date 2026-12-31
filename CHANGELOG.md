# Changelog

What changed for people who make games with Bones, newest first. Each version is a tag (`v0.1.0`) and a
[release](https://github.com/spacemandev-git/bones-games-engine/releases). `tools/bones version` tells which one you have.

Versions are MAJOR.MINOR.PATCH. While MAJOR is 0: MINOR goes up for new features, and for changes that ask you to change your game;
PATCH goes up when things are only repaired or made faster. Entries that ask something of you stand under **Changed** or **Removed** and say what to do.

## [Unreleased]

## [0.11.0] - 2026-12-31

Bones 0.11 is made for Blood 0.0.28 and mends what the new compiler brought to light. Games look and play as before. It asks one thing of you: record replays anew, and raise the version of your rooms.

### Changed
- This version is made for Blood 0.0.28. In your checkout: `git pull`, `blood toolchain install 0.0.28`, then `tools/blood pkg fetch`. A project in a folder of its own: `blood toolchain use 0.0.28`, then `blood pkg lock`.
- **Recordings, replays and rooms of 0.10 do not go on in this version.** `math.Vec3.cross` and `math.Quat.integrate` round more exactly since Blood 0.0.27, and `phys` is made with them, so the same inputs lead elsewhere after a while. (`phys_bench hash 3000`: 18158923824148951061, was 9888975918775647997.) Within this version all is as it was: the same bits natively, in a browser and with any number of threads. Record replays and demos anew, and raise `RoomDesc.version` of your rooms and `RealmDesc.version` of your realm, so that players with an older copy are told so. The folder of a realm stays readable as it is.
- Blood 0.0.28 refuses a borrowed text as one end of an `if` whose other end is a new one, where the result is kept: `if plain { names[i] } else { "${names[i]}_l" }`. Write `names[i].clone()`.
- A build for browsers is up to 1.6 % larger than with 0.10: `starter` 5415 kB of wasm, was 5333.

### Fixed
- `gfx`: a coarser mesh of a cup, a bell or another thing with a thin wall no longer shows a small gap where the wall comes through itself. Such meshes were drawn without the far sides of their triangles, for in a running game they were only looked at in a few places when they were cut in more than 64. Now it is asked exactly wherever that takes no more than about twelve milliseconds, spread over many pictures.
- The tests of `kit` no longer fail on a slow machine for want of time: the one about the ways of a land of 3,000 m may take a minute.
- Tools: `tools/check-all.sh` and `tools/test-all.sh` with several jobs do each game and each package once on Ubuntu 26.04 as well. Its `mkdir` can tell several callers at once that they made the same folder.
- `tools/bones organ undo`: what it needs is safely on the disk before a file is changed. After a power cut in the middle of a change, the copy it keeps could be torn.
- `sculpt`: modules that fit each other, and tiles of ground, meet corner for corner whatever they measure and wherever they stand. Where two parts end close to each other, as a wall and its foot do, a corner could go to the outline of the wrong one, and a gap of up to some centimetres stayed at the joint. Make such models again to have it.
- Tools: `tools/test.sh` on Windows no longer stops with `spawn ENAMETOOLONG` where one package has some hundred tests: their names go to the compiler in parts.

## [0.10.0] - 2026-12-29

Bones 0.10 makes games in the browser of a phone run well, hears rules said in everyday words, lets people speak, and can tell you how your game does at its players'.

**In the browser of a phone**
- Weak graphics cards get a step below Low by themselves, with a plainer light and fewer pixels. `start_third` goes from 36 to 60 pictures a second on an iPhone 15 Pro Max, with a sharper picture, and from 13 to an even 30 on an Android phone of the middle class. Flat games run at 60 on the iPhone and at 55 to 60 on the other.
- The first visit to `start_third` shows its first picture after 4.6 to 5 s on that iPhone, where it took 28 with 0.9, and after 4.4 to 5.4 s on the Android phone. Later visits take about 1 and 4 s. Other 3D games take up to 7 s at the first visit.
- While a game loads, a drop of blood walks along a bone under the word BONES. A picture of yours can stand there, or none.
- The picture reaches under the notch, menus keep clear of it, the screen stays on, and a game goes on the Home Screen with its icon. `tools/bones phone start my_game --web --system ios` opens a game in the browser of a real phone, and `--follow` brings every save there. [What a game must do for a phone](docs/GUIDES.md#phones).

**Rules in everyday words**
- `tools/bones guide "a bear runs after me and I hide in a cook's uniform"` answers how such a rule is built, what to settle first, and with a tested example. The new package `rule` holds what such rules need. The [Game Mechanic Mixer](https://davidnorman.dev/game-mixer/) set this off; the entries are our own.
- `tools/bones new my_game --kind board`: cards, crates, chess, match three. Every move can be taken back.
- `bones playtest` names what makes a game dull, and `bones guide play` says what to look at before a game counts as done.

**Voices, tunes, people**
- `k.say("voices/hello.ogg", "Good evening!", "Mira")` plays your recording, and the lips of who speaks move with it, guessed from the sound.
- Tunes are texts that you write and change, with voices that come in when danger does; six are ready. Every sound can have several versions.
- Figures from files keep their levels of detail, take colours of their own, and hold long things in both hands. Creatures of `sculpt` walk, and its heads blink, talk and show feelings.

**Worlds and screens**
- Seen from above, roofs and walls open round the hero (`k.reveal`), and people behind something show as an outline (`behind = .Outline`).
- A moon has no air and little weight: dust flies in arcs and people lope. Its craters have all ages.
- Castles and dungeons have round towers, galleries and courts: the word `grand`.
- `theme: "Hush"` is a quiet look for menus, words without plates. `k.saved = true` puts Continue on the title.
- A shared world can be walked with clicks, its server packs into one small file, and players come in with the account of your own site.

**How your game does out there**
- `KitDesc.tells` names your own address and all that may be sent there: speed, rounds, your own events, and that a game broke off. Players are asked once and may say no. Bones sends nothing unless you give an address and the player says yes, and nothing ever comes to us: [telemetry](docs/TELEMETRY.md).

**Making a game**
- F2 in a running game, and you move things by hand; the scene file follows.
- A game may live in any folder, with one engine for many. `bones feature add my_game shop` gives each feature a file of its own, and `bones team` and `bones join` let several agents work on one game at once.
- Menus and dialogs speak to screen readers in browsers, without a line in your game.
- An edit of a scene, a screen or a sound builds nothing any more, and `bones go` does its parts side by side, with quick builds.

**What you have to do**
- Build your game again and upload all files together. [UPGRADE.md](UPGRADE.md) has every step, with before and after.
- Browser builds refuse Clang and LLD 23.1.0 to 23.1.7, which can make wrong code. Take 23.1.8 or newer, and publish again what was built with one of those.
- A link to a game for players sets only how it looks, an invitation, and what the game names in `web_settings`.
- `k.burst` is one event now: a fire that shall go on starts with `k.emit`. A notch of the wheel is 1 on every machine.
- 15 older looks of people and animals are gone, and some names that nothing used. `tools/blood check` finds them.
- A server that does work before `realm.serve` puts it into `realm.prepare() { … }`. Now it warns; from 0.11 on it does not start without.

**How fast it is**
- Houses, things and ground are drawn plainer far away: `start_third` has half the triangles, and nothing changes near by.
- Browsers without WebGPU are asked for less than half the calls, and 3D games start there on phones with a Mali card. People are posed only for the pictures that are shown.
- A browser build is one file for both visits; the second one no longer downloads another.

**Repaired**: plants could hang the graphics card of an iPhone 15 Pro or a Mac with an M3 in Safari, black rows on phones with a Mali card, an Android app that ended when one left it by the home button, Firefox without sound for a whole visit, a click on steep ground that ended metres beside what one sees.

**Known limits**
- No consoles. Two phones were tried, no others. A village in 3D does not reach 60 pictures a second on a phone of the middle class, a phone that grows warm gives less, and the first visit to a 3D game takes about five to seven seconds. As an app, games on phones were not measured again but for their start.
- Lips meet about half of the closed sounds m, b and p. Screen readers get nothing from native games, and no real one was tried in browsers.
- The last letter of telemetry is a good try and no promise. It was tried on Linux, in Chromium, in part in Firefox, and on one iPhone and one Android phone.
- Several agents at once were tried in one game: they were a third faster, cost twice as much and made the worse game. Use them for features that share nothing.
- The [list](skills/bones/references/limits.md) has the rest.

### Changed
- Nothing grows by itself on ground in space: a scene with `sky look=space` or `look=airless`, or with stars, a planet or asteroids in it, has grass and small stones only where it says `cover`.
- Browser builds for players, and on Windows the modelling tools, refuse Clang and LLD 23.1.0 to 23.1.7, which can make wrong code of a loop. Take 23.1.8 or newer: `brew upgrade llvm lld` on a Mac, the [release of LLVM](https://github.com/llvm/llvm-project/releases) on Linux, MSYS2 on Windows (`docs/WINDOWS.md`). Then build and publish your game once more, if it was built with one of those.
- `mat.Painter`: a mesh that is closed no longer shows its inside while the eye is outside it. Nothing has to be said: it is proven for each mesh, and meshes with a gap, with holes, glass or a shader that moves them stay as they were. A shader of your own that moves points far says how far: `// @reach 1.2`, in the measure of the mesh; without that line such a mesh is never left out.
- `logic.Column.gen` is only to read now. A game that writes into it by hand uses `set` and `drop` instead, or queries pass over what it wrote.
- `model export --atlas`: the one material has the name of the model, or of the file for a kit, no longer always `atlas`. Whoever looks for it by name asks for the new one.
- `model export --atlas` and all files with levels of detail leave a level out that saves less than an eighth of the triangles of the one before it, and say so. Whoever loads a level by its number asks `gltf.levels` how many there are.
- `gltf.write` with `jpeg` stores a picture as PNG where that is smaller, such as a glow that is nearly all black. With `small` the weights of a skin take a byte each instead of a float.
- A first visit on a phone or tablet, in its browser, begins with the step below Low and stays on it: only the picture gets larger, within seconds. Later visits go up one level at a time, after a long calm. `KitDesc.lean = false` forbids the step.
- On an iPhone's first visit to a game with a wood the loading picture stays until the trees and the grass stand, 6.5 s at most. The game waits under it: no tick runs, no sound plays and nothing pressed counts, so no play is lost. `App.covered` says so to a game that keeps a clock of its own; in a page `bones.cover()` does. Where plants are there at once, as on a desktop, nothing changes.
- In a browser something new that comes while a game runs, such as a model with a shader of its own, no longer stops the pictures until its shaders are made. The game goes on without it, and it appears when all it is drawn with is ready. An effect that plays once, such as a burst, begins then, with its light and its flash. What is drawn only once, such as a portrait, waits as before, and so does everything where tools count frames; `BONES_WHOLE=1` in the address waits for all.
- `foliage.Forest.compute` takes the forest as `mut`: `pub fn draw(mut g: Game)` where it was `g: Game`.
- `cast.Job.finish` and `finish_with` take the steps that nobody has taken yet. `cast.from_text(name, text, o)?.finish()?` gave a figure without a body, and said nothing.
- `bones guide board` begins with that game, says how the playtester is told what to press (`agent.note("level 1 by", "press right")`), and what to put in place of the crates for cards, chess and match three. The page of three lamps is gone.
- `gfx.Post.one_sample` and `KitDesc.one_sample` work without `taa`, too: the scene is drawn with one sample a pixel instead of four, `fxaa` smooths its edges, and the light of the scene is no longer copied before the last passes. A flying game went from 31 to 59 pictures a second on an iPhone by this alone. A game that had set it without `taa`, where it did nothing until now, gets slightly rougher thin lines: take it out for the old picture. `BONES_ONE_SAMPLE=1` or `0`, also in the address of a page, switches it to compare.
- `Input.wheel` has one measure everywhere: a notch of a wheel is 1, and a hundred points of a trackpad are too. On a Mac a notch was anything from 0.04 to 4 in browsers, and natively a trackpad turned ten times as far as in a browser.
- The `x` of `EV_WHEEL` is above 0 to the right in browsers, too; there it was the other way round. If your game reads it from `events` and turns the sign for browsers, take that out, or read `Input.wheel_x`.
- An action on `Wheel` is pressed once for each whole notch. Two fingers on a trackpad pressed it with every small part of their way.
- `tools/bones guide "…"`: an idea that says who the player is ("you're a mailman on a tiny island …") or names several things gets the plan of a game with its rules in it.
- `kit.Actor.behind = .Outline` costs next to nothing for a figure in the open: its line is drawn only while something may stand before it, and not where `Kit.reveal` opens the way. In the open an arm or a cape held out to the camera is no longer tinted. `gfx.Outline` alone does as before.
- `realm`: `AccountsDesc.workers: 0` counts as 1. Before, nobody could log in to such a realm, and whoever tried waited without an answer.
- `realm`: recordings have version 2, for the time of day is in them. Those of before still play; a server from before does not read the new ones.
- `look real` with `sex=female` has a woman's face: full cheeks, a short round chin, open eyes, a short nose, a slimmer neck, a round hairline. Until now it was nearly a man's. Girls grow into it. `face female=0` keeps the old one. People without `sex=female`, and those in flat planes or painted, stay as they were.
- `hair crop` on such a woman is parted at the side, fuller and a little longer; behind it follows the skull down to the neck, with the ears free. Numbers in the recipe win.
- Necklines and collars lie close to a slim throat.
- Where the processor draws, for want of a graphics card, surfaces take the short light too: shadows of the sun lie half a texel closer, and ground is wet when it rains, where it stayed dry. Nothing to do.
- `bones new NAME`, called from a folder outside the engine, now makes the game there and no longer in the engine's `games/`. To get the old way, stand in the engine's folder.
- An MCP server (`bones mcp`) that is started in a folder without a game makes its games there, and no longer in the engine's `games/`. Started in the engine, in your home folder or where it may not write, it works as before.
- The empty games `third`, `first`, `side`, `top`, `click` and `tiles` begin as a game with a choice: points are carried home, a full load counts by its square, and a shade hunts the faster the more one carries. Three hearts, three waves, a kept best. Before, all of them were "gather five points in ninety seconds", won in about twelve seconds by walking.
- The empty games `race`, `boat` and `flight` give time only at gates and less of it each lap; a chain of gates gives more; the best is kept.
- With `CALM=1` in the environment nothing catches the hero of these games: so the playtester, which walks straight on, can reach the goal.
- The pages of `third`, `first`, `side`, `top`, `tiles` and `race` show a pursuer with an answer (`k.hit`, a sound, hearts) in place of a silent loss of seconds.
- Games that exist already stay as they are.
- `logic`: `Facts`, `Journey` and `Talk` save a little more. Saves of 0.9 are read as before, and nothing has to be done. A recording made with 0.9 (`BONES_RECORD`) of a game with one of them reports a difference at its first tick: record it anew.
- `logic.Quests`: a goal whose words began with `@` now has its first word as its name. Two words in a condition, such as `[has ore]`, were a mistake and are now a question to the game.
- `residents`: what one visitor said, and what a thinker noted in a talk with them, is in no note about a talk with another. Only the number (`Who.id`) counts, never a name. Shall they pass on what they hear, as before? Set `village.gossip = true`. Saves load as they are; whose words an old note holds is known only for what visitors said themselves, so an old note of a thinker is kept out of talks until a newer one replaces it.
- `residents`: when nobody talks, a thinker sees its own notes about visitors, marked `"private":true`, and may act on them, but its `say` is refused, and `say_limit` is 0. So after visits it is seldom heard at nightfall; the lines for that in the file are said as before. `gossip` changes this, too.
- `residents`: what somebody did is remembered under their number, `event:robbed:17` in place of `event:robbed:Bob`, and reads `robbed (Bob): words`. Two with one name no longer replace each other.
- `residents`: while the thinker has a question the habit is silent, for up to 20 s, where it spoke after 5 s until now. Show who is thought about (`take_thinking`), or set `village.late` to fewer seconds.
- `residents`: a recording (`Tape`) made by an older Bones is refused in words, for residents now ask at other times. Record it anew.
- `kit.Level`: walkers and loose things pass through the leaf of a house door while it is open or on its way; before, it pushed and held them. A shut door is a wall as before, and blows, looks and the camera still meet an open leaf.
- `logic.Inventory` saves one field more. Saves of 0.9 are read as before. A recording made with 0.9 (`BONES_RECORD`) of a game with an `Inventory` reports a difference at its first tick: record it anew.
- `sculpt`: large hollow parts with many cuts, torn holes and deep marks take seconds and under one gigabyte, where they took minutes and up to 18 GB: a box of three metres with eighty cuts takes six seconds. The net asks only near the surface, and each place only the lumps and marks that reach it. Models whose parts have less than three million points in their net are the same to the bit.
- `sculpt`: a part whose net would have more than three million points gets wider cells and says so with its name and what to do, instead of taking all memory.
- `sculpt`: marks laid `around=` an axis that lies nearly level keep the side on which their numbers count when the axis leans a little. With an axis that sloped slightly to the left they lay mirrored. Whoever turned the numbers round to mend that turns them back; `bones sculpt look` shows it.
- `sculpt`: materials with `glow=` keep their colour in a picture. Light brighter than about 1 came out nearly white, whatever colour it had, because each channel ends at white by itself. Models exported anew glow in stronger colours.
- `sculpt`: the material in an exported file has the name of the text, no longer always `skin`. Whoever looks for it by name asks for the new one.
- `realm`: whoever comes in twice with one account leaves first. `World.leave` for the older connection is now called before `World.admit` for the new one; until now it came after, and a world that read the bag in `admit` could double it. If your world refuses the newcomer, the older connection is asked for again (`admit`, then `enter`). Worlds without `accounts` learn who somebody is only from `admit`: read what is kept in `enter`, not in `admit`.
- `realm`, `ws`: `--origins` keeps out other web pages, and no longer native games, which send no `Origin`. Use `World.admit` to keep out players.
- `realm`: `--proxy-from` with an address of IPv6 is refused in words. The server listens on IPv4 only, so it never matched.
- A fresh copy of Bones is 50 MB smaller, and the install lines say `git clone --depth 1`: 70 MB to fetch in place of 420. `git fetch --unshallow` brings the history. Pictures and measurements of the notes and the finished trials of `tools/research` lie under the tag v0.9.0.
- [docs/PERFORMANCE.md](docs/PERFORMANCE.md) and [docs/WINDOWS.md](docs/WINDOWS.md) hold today's numbers and the advice, half as long. The record of older versions stays at v0.9.0, and both pages link to it.
- Browser builds for players leave out what edits a running scene, unless the game itself calls `Level.edit` or `Level.open_with`: 83 kB less, 36 with gzip, in every `kit` game with a scene. `BONES_WITH=tuning tools/build-web.sh GAME` keeps it. Variants of `agent.variant` are in builds with the tool link only (`BONES_AGENT=1`); a game that edits its scene for a variant calls the new `Level.open_varied`.
- The web site says first why somebody would use Bones, each reason with a measured proof, and what Bones is not good at. All 156 features stand in one list by what you want to do, with a search and a link to the guide of each, and "What came when" shows what each version brought.
- `site/features.tsv` holds that list, one line each, `site/versions.txt` the versions and `site/packages.txt` the packages. Who adds a feature adds a line; `node tools/site-features.mjs --check` says what is wrong with it.
- The README says at its top why to use Bones and what it is not good at.
- The finished demos of the web site are a file of the release, `site-demos.tar`, and no longer in the repository. `node tools/site-demos.mjs make VERSION` builds them all and says with which Clang and LLD; `tools/build-site.sh` fetches them. If the release cannot be reached, nothing is published and the page online stays.
- A demo of the web site shows the loading picture of the engine over its still, instead of a thin bar.
- The web site, `docs/llms.txt` and the README say what 0.10 does in the browser of a phone, with phone and date, and that a game sends nothing unless its maker gives an address and the player says yes.
- `tools/blood` runs as many compilers at once as the machine has room for (one for every two cores and every 4 GB, at least 3), no longer 6 everywhere, and begins none while less than 3 GB of memory are free. One session has at most half of them, so a long test run no longer keeps everybody else waiting. `BONES_SLOTS=N` holds as before.
- `tools/bones go`: plays QUICK builds, natively and for the browser, and says so in its last line. They play the same, tick for tick, but are neither small nor fast. `bones go GAME --full` takes the builds that players get: do that before you hand a game in or publish it.
- `tools/bones screenshot`, `sheet`, `play` and `run` without a window take the quick build, too: the picture is the same. `--full` on `screenshot` and `sheet` asks for the build that players get. A full build that is still true to the sources is taken as it is.
- The list of commands that an assistant reads at its start is 4,900 letters shorter, with every command and argument still in it.
- While somebody measures on a machine, `tools/blood` begins no compiler. A build or a check waits five minutes at most and then goes on with two cores, behind everybody else; tests wait to the end. Whoever waits is told who measures, what, and for how long at most. `BONES_MEASURING=1` in front of a command goes ahead; an empty `BONES_CARD_LOCK` no longer does that. A folder in `BONES_CARD_LOCK` counts as before.
- `tools/bones phone install`, `start` and `play` take a quick build and say so; `--full` takes the one that players get. `phone build` and `phone store` always make the full one.
- Android: what is only tried is signed with one key for the whole computer, `~/.config/bones/android-debug.keystore`, and no longer with one for each checkout, which could not replace each other's app. The first checkout that builds brings the key it has. An app signed with another key is still never taken off by itself.
- No answer of `tools/bones phone` names a phone by its number or by the name its owner gave it: it is "the phone", and with several each has a short name such as `phone-3f2a`, which `--device` takes.
- `tools/bones playtest` and `go`: the way that won last time is played first, and only where it wins no more the playtester looks for another. The answer says which of the two it was. `--full` on either looks for a way anew: do that before you hand a game in. A playtest that finds a fault keeps no way, so the next one looks for itself.
- `tools/bones go`: draws the start of the best run, the moments around each goal and one frame a second, not all it can. A slow step of the game is still found where nothing is drawn. `--full` draws as before.
- `k.burst` and `burst_as` are one event: an effect that loops, such as `poison_cloud` or a fire, plays for its own seconds and fades instead of going on for ever. What shall go on until `k.fx.stop` starts with the new `k.emit("fire", vfx.Place { pos })`: change it where you keep what `burst` returns. A game that moves or stops a loop after `burst` has ended it is told so in its log.
- The game's own name goes first: a `look=card` that you draw with `screens.look`, a picture that you hand over under the name of a sign (`coin`), and a sound or an effect that you teach under a name of the engine. A name taught twice means the last. `bones check` tells, with file and line, when `assets/coin.png` stays unseen because `coin` is a sign of the engine.
- `ui`: sentences that a player makes larger keep the letters for reading. Up to now a text whose size passed 22 by `text_scale` turned into display letters, in some themes stencil capitals. A text that is written that large is as before.
- `ui`: a tip stands beside its part where there is room for all of it, and no longer moves or flickers while the pointer rests there.
- `ui`: a quiet button that lies straight on the world is drawn in the theme's colour for marks with a rim, as `scene_text` is, so it can be read on any ground. In a panel it is as before.
- `ui`: the slider for the size of the interface goes from 50 % to 150 % and acts when it is let go. A size below 70 % is no longer forgotten.
- `ui`: what `Ui.over` draws in a box ends with that box's window or corner of the screen: a window opened over it covers the drawing too. Up to now it showed through.
- `ui`: larger text grows only as far as its words have room, and down to its size at 100 % before a word is cut or breaks. Two words on a button stand in two lines rather than end in "…". Tabs are of one width only while every word fits.
- `library`: on a phone the ready screen `shop` has the name of a thing above its picture; the picture is 50 instead of 56 wide.
- `bones play` keeps to the clock in a world on a server, for the others there do not wait; and with `--web` it plays in the browser that `bones run --web` has open, instead of starting another. `--fresh` still does.
- **A link no longer plays a delivered game.** `?BONES_SCRIPT=…` in a link was played as the mouse and keys of whoever clicked it, and `REALM_URL` or `BONES_RELAY` led them to a server of the link's writer. A build for players (`tools/build-web.sh`, `tools/pack.sh`) now takes from its address only how the game looks and runs, such as `BONES_QUALITY`, `BONES_STYLE` and `LANG_CODE`, invitations to rooms, and what the game names in its `package.blood`: `// web_settings: ["LEVEL", "SEED"]`. Scripts, servers and keys cannot be named there. All else is left out, and the browser's console says so. On `localhost` and `127.0.0.1` every setting counts as before, as it does in the builds of `tools/bones`. A game that took a setting of its own or `BONES_RELAY` from links has to name the one and bring the other as `<meta name="bones-relay" content="wss://…">` in its page.

### Removed
- 492 functions and constants that only their own package used, and no paper named, are no longer public and no longer stand in `bones api`. Today they can still be called; a later version of Blood closes them. If you need one, say so in an issue.
- `anim`: `ARM_BASE`, `ARM_FWD`, `ARM_OUT`, `ARM_ROLL`, `ARM_SIZE`, `BODY_Y`, `BROW_ANGRY`, `BROW_IN`, `BROW_OUT`, `BROW_SAD`, `BROW_UP`, `Bird.beat_rate`, `CHANNELS`, `Controls.set_hand`, `ELBOW`, `FINGERS_R`, `FOOT_POINT`, `FOOT_ROLL`, `FOOT_X`, `FOOT_Y`, `FOOT_YAW`, `FOOT_Z`, `FORE_ROLL`, `GRIP`, `HAND_IK`, `HAND_X`, `HAND_Y`, `HAND_Z`, `HEAD_NOD`, `HEAD_TILT`, `HEAD_TURN`, `HIP_LEAN`, `HIP_TILT`, `HIP_TURN`, `HIP_X`, `HIP_Y`, `HIP_Z`, `KNEE`, `KNEE_OUT`, `LEG_BASE`, `LEG_FWD`, `LEG_IK`, `LEG_OUT`, `LEG_SIZE`, `Motion.to_xf`, `POINT`, `POSES`, `Rig.of_nodes`, `SHRUG`, `SNEER`, `SPINE_LEAN`, `SPINE_TILT`, `SPINE_TURN`, `SPREAD`, `SQUINT`, `STARE`, `THUMB`, `TONGUE`, `WRIST`, `WRIST_SIDE`, `apply_pose`, `fill_morph_normals`, `hand_named`, `keep_above`, `make_additive`, `mix_bodies`, `mix_v`, `mood_named`, `other_side`, `retarget`, `ring_at`, `shape_named`, `shape_names`, `two_bone`.
- `app`: `CAN_ACCEL`, `LEARN_WAIT`, `family_named`, `family_of`, `tier_name`.
- `art`: `Map.draw_layer`.
- `bench`: `MAX_PER_TICK`, `stat_of`.
- `blocks`: `Format.is_astc`, `Format.is_bc`, `STEPS2`, `STEPS3`, `STEPS4`, `THIRDS`, `THIRD_ANCHORS`, `encode_bc4`, `encode_bc5`.
- `cast`: `ASIDE`, `BLOCK`, `Body.arm_at`, `Body.cling`, `Body.head_at`, `Body.hip_y`, `Body.knee_y`, `Body.leg_at`, `Body.leg_x`, `Body.neck_y`, `FORE`, `GLOSS`, `GLOW`, `GLOWS`, `GO`, `HEX`, `HORN`, `Job.socket_of`, `LIT`, `LIT2`, `OCT`, `PITCH`, `PLATE`, `ROLL`, `SOCKETS`, `STEEL`, `STRANDS`, `Sculpt.girdle`, `Sculpt.mould`, `Sculpt.tailor`, `WOOL`, `YAW`, `stress`, `townsperson_of`.
- `city`: `AWNING`, `BALCONY`, `BLADE_SIGN`, `BOLLARD`, `BUS`, `COOLER`, `City.add_area`, `City.add_building`, `City.build_up`, `City.nearest_node`, `DORMER`, `HATCH`, `HYDRANT`, `KERB`, `LAMP_POST`, `LAMP_TALL`, `MAST`, `PERSON_COAT`, `PLANTER`, `PLANT_ROOM`, `SHELTER`, `SIGNAL_LAMPS`, `SIGNAL_POST`, `SIGN_POST`, `SKYLIGHT`, `SOLAR`, `SUV`, `TREE_A`, `TREE_C`, `TRUCK`, `VAN`, `WATER_TANK`, `in_ring`, `ring_area`.
- `cloth`: `BEND`, `Body.pin_bone`, `SHEAR`, `STRETCH`.
- `dungeon`: `Dungeon.steps_from`, `Dungeon.storey_at`, `FLOOR`, `GLOW`, `RISE`, `TRIM`, `lock_color`, `shine_at`.
- `fluid`: `MAX_COLLIDERS`, `Matter.mud`, `Matter.sand`, `Solids.update_ground`, `StrandDesc.long_hair`, `WALL_ALL`, `WALL_FLOOR`, `WALL_LEFT`.
- `foliage`: `BARK`, `MAX_MOVERS`, `PUSHERS`, `Planting.clearing_at`, `Recipe.sheds`, `STEM`, `Woods.plot`, `acacia`, `agave`, `bamboo`, `banana`, `baobab`, `cactus`, `cypress`, `kapok`, `maple`, `mushroom`, `palm`.
- `gen`: `CELLS_MOST`, `FLAGS`, `PIECE_MOST`, `ROOMS_MOST`, `SIDE_MOST`, `TEXT_MOST`, `THINGS_MOST`, `TRIES_MOST`, `WORK_MOST`.
- `gfx`: `Frame.capture_every`, `Frame.resolve_scene`, `Frame.resume_late`, `MAX_LIGHTS`, `MAX_PICTURE`, `MAX_PICTURES`, `MAX_PROFILES`, `MAX_SHAPED`, `SHADOW_POINTS`, `SHADOW_SIZE`, `SHADOW_SPOTS`, `SHADOW_VIEWS`, `SHAPED_LIGHT`, `TIMER_AO`, `TIMER_BLOOM`, `TIMER_CLUSTERS`, `TIMER_EXPOSURE`, `TIMER_FINAL`, `TIMER_RESOLVE`, `picture_named`.
- `gi`: `HIT_LIGHT`.
- `globe`: `Shape.BALL`.
- `gltf`: `read_obj`, `read_ply`, `read_stl`, `read_with`.
- `gltf.fbx`: `Pen.longs`, `Pen.prop_int`, `Pen.prop_long`, `Pen.prop_nums`.
- `graft`: `derive_api`.
- `kit`: `Kit.join_words`, `Kit.name_standee`, `Kit.shake_of`, `Level.actors`, `PAD_R3`, `PLAYER_COLORS`, `SPACE_BLOCKS`, `VIDEO_BLOCK`, `car_named`, `stuff_of`, `theme_of`.
- `logic`: `Actions.is_listening`, `Checkpoint.is_set`, `Out.end_item`, `Recorder.last_hash`, `derive_state`, `part_hashes`, `read_pad`.
- `mat`: `NODES`, `Painter.map_box`.
- `mixer`: `BANDS`, `BLOCK`, `Biquad.gain_at`, `Clip.from_interleaved`, `Clip.is_stereo`, `Mixer.set_fx`, `Player.sounding`, `Room.outdoors`, `Room.reverb`, `loudness`, `note_name`, `pitch_of`, `qoa_decode`, `to_db`, `vorbis_decode`, `wav_decode`.
- `model`: `Clay.add_solid`, `Solid.corner_normals`, `Solid.join_flat`, `Solid.lattice`, `Solid.open_edges`, `Solid.roominess`, `Solid.to_mesh`, `boolean`, `ellipse`, `extrude`, `regular`, `revolve`, `round_profile`, `skin_matrices_of`, `spline`, `spline2`, `squircle`, `thicken`, `turntable_fine`, `turntable_inked`.
- `nav`: `Crowd.crowding`, `DANGER`, `DROP`, `GRAVITY`, `Mesh.nearest_where`, `Mesh.polygons`, `ROAD`, `World.reground`, `ballistic`.
- `net`: `LAN_PORT`, `MAX_FILE`, `MAX_HELLO`, `MAX_LOOSE`, `MAX_MESSAGE`, `MAX_PLAYERS`, `MAX_SHOW`, `NO_SLOT`, `PROTOCOL`, `Reader.align`, `Rollback.first_difference`, `SEAL`, `SESSION_PROTOCOL`, `Wire.new_code`, `Writer.align`, `entropy`, `new_code`, `open_into`, `seal_into`, `state_hash`.
- `organ`: `derive_set`.
- `phys`: `World.joint_alive`, `World.touching`.
- `pieces`: `CAP`, `GARDEN`, `LANDMARK`, `LANDS`, `MOST_BYTES`, `MOST_PIECES`, `MOST_TILES`, `PASSAGE`, `PROOFS`, `SQUARE`.
- `pilot`: `BUTTON_DOWN`, `BUTTON_UP`, `MOUSE_AT`.
- `press`: `PHONE_CUTS`.
- `puppet`: `Maker.end_of`, `Maker.start_of`, `Mat.det`, `SOFT_EASE`, `brushed`.
- `realm`: `CALL_TICKET`, `CALL_YOURS`, `Chart.check_links`, `KEY_MAX`, `Keeper.in_haste`, `Keeper.withdraw`, `LOG_BYTES`, `MAX_RECORD`, `NAME_MOST`, `Passed.is_older`, `ROAD_SILENCE`, `Realm.reel_end`, `Store.is_clean`, `TICKET_LEN`, `VALUE_MAX`, `Zones.come_back`, `Zones.introduce`, `Zones.is_away`, `Zones.ticket_for`, `check_keys`, `check_passwords`, `write_reel`.
- `residents`: `DAYBREAK`, `ENDANGERED`, `EVENTS`, `FULFILLED`, `Known.event_name`, `NIGHTFALL`, `NOTE_LETTERS`.
- `rhi`: `Pipeline.auto_layout`.
- `rtc`: `MAX_CARD`, `MAX_PLACES`.
- `ruin`: `IRON`, `MOST_BONDS`, `MOST_PIECES`, `makes`.
- `scene`: `Ink.from_linear`, `MAX_ITEMS`, `parse_number`, `parse_vec3`, `text_width`.
- `sculpt`: `Recipe.module_names`.
- `seq`: `Damp.tick_angle`, `Sequence.within_shot`, `Switcher.want_in`, `avi_with`, `draw_text`, `fov_of_lens`, `rad`, `text_width`.
- `sky`: `TIMER_AIR`, `TIMER_CLOUDS`, `TIMER_FOG`, `When.days`.
- `space`: `AUTO`.
- `sprite`: `Art.rivet`, `View.to_screen`, `soft_noise`.
- `stage`: `warm_evening`.
- `standee`: `Standees.add_from`.
- `terrain`: `GROUNDS`, `default_ground`.
- `tester`: `LET_GO`, `VERBS`, `key_code`.
- `town`: `CLOTH`, `EARTH`, `GLOW`, `IRON`, `KNEE`, `LIES`, `PARTITION`, `PLASTER`, `Pen.batten`, `Pen.lay_floor`, `Pen.quad4`, `Pen.stair_tower`, `Pen.turret`, `Roof.height_in`, `SLAB`, `STEEPEST`, `STONE`, `THATCH`, `TILE`, `TIMBER`, `place_name`, `suggest`.
- `ui`: `Bindings.rebind_pad`, `Canvas.clip_to`, `Canvas.unclip`, `PAD_DOWN`, `PAD_LEFT`, `PAD_NONE`, `PAD_RIGHT`, `PAD_RIGHT_STICK`, `PAD_UP`, `PAD_WORDS`, `Settings.learning`, `Theme.on_well`, `Ui.big_title`, `Ui.ending_screen`, `Ui.teaches`, `derive_shown`, `icon_named`, `icon_word`, `leftward`, `number_in`, `plural_form`, `scale_for`, `write_sfnt`.
- `vehicle`: `Body.attitude`, `Body.point_vel`, `CarDesc.torque_at`, `Foil.coefficients`, `GRAVITY`, `SEA`, `Wheel.suspend`, `air_at`, `box_inertia`, `hover_model`, `hull_rise`, `hull_width`, `lift_limit`, `magic`, `mast_at`, `prop_thrust`.
- `vfx`: `Layer.on_gpu`, `Studio.push_set`, `Studio.set_plate`, `guess_empty`, `show_color`, `show_curve`, `show_gradient`.
- `vgeo`: `Impostor.cast_from`, `PAGE_WORDS`, `simplify_within`.
- `voxel`: `DRY`, `PIECE`, `UNKNOWN`, `WOUNDS`.
- `water`: `GRAVITY`, `LOOP`, `SEAWATER`, `Style.muddy`, `Weather.dominant`.
- `worlds`: `TILE`, `height_of`.
- `ws`: `may_send`.
- `rhi.Plat` and `rhi.Net`, the names from before 0.5: write `plat.Plat` and `plat.Net`, and name `plat` among the `deps`.
- `globe`: floor plans (`Plan`, `Storey`, `House`, `Room`, `Named`, `ITEMS`, `OUTSIDE`). Houses from plans are made by `town` (`Kit.from_plan`) and `floorplan`.
- `scene`: `IdView`, `Lens`, `Built.id_view`, `pick`, `label`, and `merge` with `Merged` and `Conflict`. `kit.Kit.under` says what lies under the pointer, `kit.Kit.pixel_of` where to write a name.
- `anim`: `contact_sheet`, `Sheet`, `SheetDesc`. `tools/bones character film WHO --move walk` shows a motion.
- `city.SAMPLE_MAP`, a map that only a test read.
- Names that nothing used, in Bones or in its papers: `anim.morph` and `Morph` (use `anim.morph_mesh`), `cast.Body.skirt_bones`, `cast.Job.bone` and `close_hand`, `gfx.Frame.group_for_sky`, `ui.pad_name` and `pad_word`, `ws.System` (name the services yourself), `fluid.CoatDesc.BLOOD` (write `CoatDesc {}`), `fluid.StrandDesc.fur` (`StrandDesc {}`), `geo.Look.cost`, `gfx.Wall.free`, `globe.Place.show` and `tidy`, `globe.View.cover`, `View.stats` and `Stats`, `gltf.fbx.Pen.letter` and `prop_word`, `kept.In.strange`, `lines.script_of`, `lines.Tables.is_word` and the constants `ARABIC`, `HEBREW`, `THAI`, `LAO`, `KHMER`, `MYANMAR` (compare `lines.script_name`), `lobby.Lobby.ticks` (use `tick`), `puppet.Player.draw_bones`, `seq.clear_of_walls`, `vehicle.sail_model` and `TankDesc.track_link`, `voxel.Map.measure`, `wasm.Value.i32`, `i64`, `f32`, `f64` (match on the value), `water.shaders`. `globe.Planet.map_of`, `Ground.color` and `seq.lens_of_fov` still work inside their packages only.
- `cast.Sculpt.hair_comb`, which only the hair of 0.8 used. `Sculpt.lock` lays hair in broad locks, `Sculpt.hair_cap` the ground below them.
- The looks of 0.7 and 0.8: `drawn as=0.7` and `drawn as=0.8` in a recipe of a person or an animal, and the field `cast.Cast.old`. Take the line out; people and animals are drawn as today, and `seed` and `person:N` in `look facet` deal today's people. To keep an earlier figure, export it with 0.9 (`tools/bones character export`) and load the file.
- The look of menus of 0.7: `theme: "old"` and `"old Parchment"` in `KitDesc`, the field `ui.Theme.old` and `ui.Look.Shade`. Name one of the 15 themes, or `Plain` for a sober one. Take the line `old false` out of a theme's text of your own.
- The example games `first_game` (all of it stands in [Your first game](docs/FIRST_GAME.md)), `show_space` and `show_pixels` (recipes show the same; the games stay at [v0.9.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.9.0/games)). `gltf_demo` makes its two sample models itself.
- `tools/build-site.sh --demos`: it is `tools/site-demos.mjs make` now. `tools/build-site.sh --without-demos` shows films only, to look at the page without them.
- `tools/site-loop.sh`, and the films and sixteen pictures of the web site that only its old page used. The sixteen starters stand in one place there now.
- `tools/card-free.sh`. Scripts of your own that asked it call `node tools/quiet.mjs`.

### Added
- `kit.Actor.behind`: `hero.look.behind = .Outline` shows a figure as an outline wherever a wall, a roof or a tree stands before it, in the colour `line`; for friends and foes too. The same with WebGPU, with WebGL2 and with the short light of phones. Off unless a game asks.
- `gfx.Batch.outline` and `gfx.Outline`: the same for figures that a game draws without the kit.
- `bones look` and `bones playtest` name what a camera from above or from the side never shows: people, doors, benches, chests, goals and things to pick up that lie behind something from nearly everywhere one can stand near them, with their place and what hides them. The tag `use` adds any other thing.
- `kit.Level.unseen`: the same list for a test of your own.
- `kit.Kit.reveal(at, radius)`: the roof over somebody and the walls between them and the camera open softly round them, and all shadows stay. For games seen from above: `k.reveal(g.hero.at(k.alpha()), 3.0)` right after `film`. Buildings, models and meshes of the level open, not the ground, nor planted forests, nor houses that can break. A game that never calls it pays nothing.
- `gfx.Batch.open`, `may_open` and `open_wide`: the same for games that draw without the kit.
- Scenes: `behind=outline` in an `npc` block shows that person as an outline behind walls and roofs.
- `start_top` and `start_click`: the hero, foes and the keeper show as outlines behind things, and each has a small house to walk into whose roof opens; a heart that heals lies in one, an ember in the other.
- Scenes: `sky look=airless weight=0.165` makes a moon of a scene: a black sky with its stars and planets, hard shadows, no haze, dust in arcs, slow falls, and people who lope. `air=` and `weight=` also stand alone, for a world with thin air or a heavy one. Without them everything stays as it was.
- `games/show_moon`: a walk over craters under stars and a planet.
- `k.space("sky look=airless weight=0.165")` gives air and weight, too: to effects and to a `Level` by itself, to a world of your own by `k.nature.gravity()`.
- `bones new --empty --idea "a walk on the moon"` begins under a black sky, light on one's feet and on bare grey ground, and the plan of such an idea names `craters`. The words "the moon" for a land give the same picture as before.
- Worlds with other air and other weight. `geo.Nature { air: 0.0, weight: 0.165 }` is the Moon, and `Nature {}` the Earth, where every picture and every motion stays as it was.
  - Effects: after `Vfx.live_in(nature)` dust flies in arcs and comes down, smoke does not rise, and wind blows nothing where there is no air. A glow or the signs of a spell go on as before.
  - People: `anim.Walker.weight` and the last argument of `Stride.plan`. Where things weigh little a run is a lope with long steps and more time in the air, begun at a lower speed; on a slope it stays closer to the ground.
  - Physics: `Nature.gravity` gives `phys.World.gravity`, and `geo.weight_of` the weight back.
- `stage airless` for effects, and `vfx.stage_env("airless")`: a black sky (`vfx.BLACK_SKY`), hard shadows, no haze, shade that one can just see into. Effects are reviewed there with the air and the weight of the Moon.
- `space.Backdrop.fill`: light for shade under a black sky.
- Land: `craters many=0.6 smallest=8 largest=300 worn=0.8` strews impacts of all sizes and ages, many small and few large, with sharp young ones among worn old ones. `crater` digs a single one as before.
  - `ground kind=mud rays=0.9` lays a kind of ground only where young ones lie, in bright rays round them. Give it a pale `tint`.
- Models: `dirt=#c8d2d8` on `style`, a part or a `material` is the colour of what gathers in corners, at the foot and on top. Without it dirt is brown as before.
- `dungeon`: the word `grand` in a sentence, or the line `grand yes` in a recipe, makes levels with round halls and round towers, courts open to the sky, galleries over high halls with a stair up to them, chapels, colonnades and a great hall as the goal. `tools/bones world many "grand crypt with 14 rooms" --seeds 6` shows six of them. Without the word a level stays what it was, tile for tile.
- `dungeon`: four plans for grand levels: `citadel` (a ring round one great hall), `cloister` (round a court), `nave` (a long hall with rooms on both sides) and `rotunda` (a round hall with a walk about it). Without `plan` the seed picks one.
- `dungeon.Area.round` and `Area.open` say whether a room is round or has no ceiling, `Dungeon.decks` holds the galleries and `Dungeon.blocks` what stands lower than a ceiling, for rules and maps of your own.
- `town`: `castle plan rotunda` in the text of a town, or `building kind=castle plan=rotunda` in a scene, whose block `building` has the field `plan` now: a round great hall in the yard with a throne, tables, a gallery and a way from that into the keep. `Castle.middle` is where the hall stands. Seeds go on choosing among the six older plans, so no castle changes.
- Move things in the running game. In a build for trying, F2 (or two fingers held beside each other) stops the round and frees the camera; what the pointer is on is outlined and named with its line of the scene file. Drag it over the ground, over tables or along a wall; turn, height and size by wheel or by handles for a finger; X snaps to 0.25 m and 15 degrees. Copy, delete, add by name, undo, redo. Lamps show how far they reach; starting points, goals, cameras, sounds and paths show as signs.
- What is moved so changes its own lines of the scene file and no others. What a rule places (`place row of 3 …`) says which line it is; "Set free" gives each copy a line of its own. In a browser the tool that opened the page writes the file; without one the text can be copied. With several players the editing stays shut, and builds for players do not hold it.
- `mat.Painter`: the log names the shader that was refused, with its line and the reason; also one that only the graphics card's compiler refuses. Before, the line stood there without a name.
- `vfx`: `shadow no`. Debris and smoke of such a layer throw no shadow; smoke still shades itself.
- `vfx`: `even yes` for `meshes`. Pieces stand as they were modelled, upright in the effect, in one shape, tone and glow, for marks and signs. `angle` and `spin` turn them about the effect's axis.
- `vfx`: six plain looks for sprites and decals, `disc`, `hoop`, `dashes`, `square`, `cross` and `arrow`. `detail` makes their lines finer, `erode` their edge softer.
- `vfx.Vfx.add_picture`: a picture of the game's own as a decal, `picture 1` in the text of an effect. It bends over the ground and fades, turns and pulses like a look.
- `vfx.Vfx.shoot`: an effect flies from one place to another at `shot 20` metres per second, and `vfx.Vfx.arrivals` tells when and where it is there.
- `vfx.Vfx.carry`: for effects that hang on something drawn, as the flame on a torch in a hand. Particles with `ride 1` are drawn exactly where it is, however fast it moves; with `move_to` they are up to two ticks behind.
- `bones model export` and `bones sculpt export` take `--for web`: small numbers, joined meshes, pictures as JPEG or PNG, and maps no larger than is sharp. A chest with three levels takes 1.2 MB instead of 3.5, a painted knight 2.1 MB instead of 5.8. In our pictures from twelve metres off no difference shows. At one metre fine cracks and scratches of a painted thing are softer, for its map has 1024 texels a side and no longer 2048: `--map 2048` keeps them.
- Every exported model says in one line what it weighs: bytes for maps, shape and list of contents, memory on the graphics card, meshes to draw. `gltf.weight` and `bones model export FILE.glb --list` have it for any `.glb`.
- `bones model export barrel,crate,chest --atlas --save build/kit.glb`: several recipes in one file, each a part under its own name, on one set of maps. `gltf.together` does it for models.
- `bones model export --no-maps`: no pictures, each material one colour. `--map 512` with `--atlas` sets the size of the map.
- `bones sculpt export knight --piece all --save "build/knight_{piece}.glb"`: every piece of a line `wear` into a file of its own; `--piece helmet,belt` some of them.
- `sculpt`: `head … moves` makes a sculpted head that blinks, talks and shows feelings: eyes that turn, lids that close, lips, teeth and a tongue, on the joints that every figure of Bones has in its face. It needs no `fine=` and hardly more triangles. After `cast.adopt` it answers `a.face = anim.Face.of(.Happy)`, `k.speaker` and what it looks at, as all others do. The farthest level keeps still. Heads without the word stay as they were.
- `sculpt`: `eye eyes gold (0.09,0.34,-0.16) r=0.03 look=(1,0,-0.3)` gives a creature with `bone` lines a pair of eyes that turn, with a lid above and below; `open=` how wide, `pupil=0.01,0.05` for a slit, `lid=` its material. A ridge over each eye scowls, grieves and laughs: `brow=horn` gives it a material, `brow=none` leaves it out, and a part of your own may hang on `bone=brow` instead. Up to four `eye` lines, each a pair, blink, look and frown with the first. With `bone jaw … of=head` the mouth opens too.
- `sculpt look --face happy,talk,blink`, or `all`: a text or a `.glb` with these faces side by side, from the front and from one side; one alone from three sides, `--near 2` nearer.
- `sculpt export --shapes`: the face also as 29 shapes under the usual names, `jawOpen`, `eyeBlinkLeft` and so on, for programs that know no joints of a face; 1 to 3 MB more.
- `anim.Acting.face`, `gaze` and `seed`: a figure with its own clips shows feelings, talks and looks aside if its file has the joints of a face, and blinks by itself if it has lids. The jaw goes on from where a clip holds it.
- `anim.lids_of(model)`: how far the lids of a model have to turn to close, for `FaceRig.shut` and `shut_low`.
- Library: `hermit`, an old man who talks; `traveller` and `beast` have faces that move.
- For shaders and frames of your own: `rhi.Caps.first_visit` is true at the first visit of an iPhone or iPad, where what a first picture is right without can come after it (`rhi.ready`). A line `//#wide 1` in a shader marks what fills much of the picture and is made first of what comes later, `//#wide 2` what fills it next. A pipeline's `until` may itself have an `until`.
- `rhi.Host.lost()`: 1 once the graphics card went away for good. `telemetry.Telemetry.broke()`: the game has to end although nobody wants it to, so the next start tells of it; `kit` says it by itself.
- `plat.AskDesc.bare`: a question from a browser that brings neither the cookies nor the address of the page along. Letters of `telemetry` go so; all other questions stay as they were.
- `theme: "Hush"`: a quiet look of plain letters on dark, warm panels, 15 themes in all. Its `button Bare` is words alone, without a plate or a shadow, and serves your own themes too.
- `kit.Kit.idle()`: seconds since the player last walked, pressed or touched something, for words that teach.
- `logic.load` says in `away` how many seconds ago the game was saved, so a game knows how long it was closed: in windows, browsers and phone apps. It is 0 without a save, for saves of older versions, which load as before, and when the clock was put back. `app.clock()` and `app.hour()` tell the time of day. Playtests and recordings stay the same each time: there `away` is 0 and it is noon, unless you say `--env AWAY=3600` or `--env HOUR=20`.
- `kit`: `k.saved = true` puts "Continue" on the title, which leaves the game as you loaded it. `k.starting()` stays false then, `k.ticks` is never 1, and `k.restarts()` does not count; "Restart" below it begins anew. Games that do not set it keep their "Play".
- `bones character` works on Windows: it draws, checks, films and exports in the browser build, as `playtest` does there.
- `ui.Theme.parse` takes `name Evening` as well as `theme Evening`.
- `bones api` finds `ui.rgb` when it is asked for `ui.Color.rgb`, and its map of a package writes such functions with the package before them.
- `plat.Ask`: a game asks a site over HTTPS, natively as in browsers, without waiting for it: `plat.Ask.start(url, headers: […])`, then `done()` once a frame, which gives a `plat.Answer` with `status`, `body`, `text()` and, when there is none, one sentence in `why()`. GET, POST, PUT and DELETE, with a limit for size and time. A native game gets its note for `realm.Pass.Signed` this way.
- Only `https://`, and `http://` to this machine for trying it, in Android apps made to try, too. Certificates are always checked, redirects are not followed, and no cookies are kept natively. The system asks with its own TLS (NSURLSession, WinHTTP, Java's HttpURLConnection, `fetch`), so games get no larger and bring nothing along.
- `bones new NAME --kind board`: an empty game of moves. Crates are pushed onto plates on a field seen from above, by keys, arrows, stick, click or finger; nothing happens until the player moves, every move can be taken back, a crate that can never move again turns red, and the level reached is kept. Its rules are one struct, `Field`, and one function, `Field.play`, which a test plays without a picture.
- The words of an idea such as cards, crates, chess, match three or minesweeper lead to it.
- `KitDesc.pause`: `.Runs` lets a world that is shared with others go on behind the pause page and the settings; with `.Own` Escape, Start and the pause button press the action `pause`, and the page is the game's (`lay_aside`). `Kit.show_settings` opens the kit's settings from there. Without it all stays as it was.
- `KitDesc.right_button` and `Kit.right_clicked`: the right mouse button, and for fingers one that rests for half a second. A tap is then `clicked` when it lifts.
- `Kit.spot` and `Kit.under`: what lies under the mouse or the finger. A finger may miss a thing by its own width.
- `Kit.offer` and `Kit.offered`: a menu beside the pointer with what can be done with a thing, for mouse, finger, keys and gamepad. The world goes on behind it.
- `kit.arm`: the ray of the hero's camera, for a camera of your own: what is thinner than a hand does not stop it.
- `KitDesc.ears`: `.Subject` hears from where the camera looks instead of from the camera, for a game seen from above. New games of the kinds `top` and `click` have it; yours stays as it was until you say so.
- `kit.Screens.choose`, `write`, `over` and `sheet`: what `ui.Screens` has under these names, for a game with the kit.
- `gfx.Light.daylit`: how much of the day reaches the place a lamp lights, 0 in a room to 1 in the open. A `kit.Level` finds it out for the lamps of its scene; for a lamp of your own that hangs in the open say `daylit: 1.0`, and it costs no shadow by day.
- `Frame.lamps_yield`: lamps that sun and sky outshine give no light either, not only no shadow. Every lit pixel is then spared the walk through them, and by day the walls beside a lamp lose their faint glow. New games and the starters say `k.frame.lamps_yield = true` after `k.ready()`, which takes 7 to 13 % off the graphics card's time by day in `start_third`; your game stays as it was until you write that line.
- `kit.Ground.open("assets/town.scene")`: the ground of a scene without a window, a graphics card or a `Kit`, for servers, tools and tests. It has the entities, the heights, everything that stands for physics and for whoever finds a way, and says what is wrong with the scene. `Level` stands things up with the same functions.
- `geo.Heights.sum()` and `nav.Mesh.sum()`: a number for a land and for its ways, to compare two programs.
- `nav.World.entrance(point)`: where people come in. Ground that no way leads to from there is no goal any more. Without an entrance nothing changes.
- `nav.Mesh.part(spot)`: which part of the ground a spot lies on. Within one part everybody gets everywhere and back.
- `nav.Mesh.narrower_than(world, width)`: the places of a map that somebody so wide cannot pass although the ways go on behind them.
- `nav.World.outside(shape, point, height)`: metres on the map from an obstacle, below 0 inside it.
- `nav.Bake.bare`: metres per voxel where a map holds nothing but its ground, for lands of kilometres. `nav.World.across()`: how wide a map is.
- `gfx.Environment.cracks`, off by default: small shadows of the sun in the cracks and joints of bricks, rock, pictured walls and ground, from the occlusion that their maps already hold. They grow as the sun sinks. In a game of the kit: `k.env.cracks = true` in `setup`. Not on phones, in WebGL2 or in a drawn look.
- While a game loads, a drop of blood walks along a bone under the word BONES, natively and in browsers, and its trail is the progress. It costs the page no request and 3.6 KB, shows nothing in a start of less than a third of a second, and stands still for players who want no motion.
- `app.App.loading("none")` as the first line of `main` leaves it out, and `app.App.loading("cover.png")` shows a picture from the game's `assets` instead.
- `boot` of `host.js` takes a fourth argument, `(ready, of) => …`, for a page of your own: how much of the shaders is made.
- **A step below Low, for graphics cards to which even Low is too much, as many phones are.** One sample a pixel, no glow, no shade in corners, coarser clouds, the short light; trees, blades of grass, ground and models take their coarser forms sooner; brightness, cloud shadows, waves, foam and the shade in smoke are worked out in turn over several pictures. The size of the picture settles within seconds and then stays. If 60 pictures a second are still too many it holds an even 30 and draws them as sharp as there is time for. Low and all above it look the same bit for bit.
- `app.Quality` finds out by measuring whether a card needs the step, says so in the log, and begins with it the next time, with the size and the pace that held (`Quality.lean`). Games of `kit` and `stage` have it by themselves; `KitDesc.lean = false` forbids it. With a frame of your own: `quality.allow_lean()` after `start`, and `frame.lean(quality.lean)` before the first pipeline and before each `grade`. `BONES_LEAN=1` or `0`, also in the address of a page, shows or forbids it.
- `gfx.Batch.lean`: how much coarser things may be below Low. It counts on top of `gfx.Batch.detail`; what a game sets there stays as it is.
- `water.Water.spread`: the work of the sea in two halves, by turns. Wakes, foam and spray stay.
- `Input.wheel_x`: sideways, above 0 to the right.
- `Input.steps`: whole notches, for what goes on one place at a time. Small parts of a trackpad are added up.
- On a Mac two fingers that spread or close on the trackpad zoom: natively, in Chrome, in Firefox and in Safari they turn `Input.wheel`, so every game that comes nearer with the wheel follows them. `distance *= (-i.wheel * 0.1).exp()` goes exactly as far as the fingers. The page itself no longer grows.
- `kit.Actor.walk`, `stride` and `place`, for people whose hands no rule asks for. In the tick `look.walk(mut walker, go, at, .Some(yaw))` takes the place of `walker.tick` and `settle`. For the picture `look.stride(mut k, mut walker)` makes the pose, and says whether it is new: then lay over it what the body does besides, with `reach` or a blend. `look.show(mut k, look.place())` draws it.
- **`tools/bones guide "a bear runs after me and I hide in a cook's uniform"`: rules in everyday words.** 94 of them are understood in a sentence, alone or inside the idea of a whole game: how each is built, what to settle first with what we would take, and what two of them ask of each other. `bones guide mechanic` lists them, `bones guide mechanic climb` prints one with a tested example, and `bones new --idea` answers with them, too. They are about:
  - time, luck and turns: turning back time, echoes, dice, risk, bets, cards, the clock, rounds, the beat;
  - fights: the right moment to block, chains of blows, shots and recoil, blows from behind, shields, whom a foe goes for, waves, towers, how hard it is;
  - ways and places: jumps in the air, climbing, stamina, ice and belts, checkpoints, a circle that shrinks, places to hold, disguise, carrying, balance;
  - people and tasks: talk, bonds, promises, companions, orders, quizzes, letters, locks;
  - things and money: trade, auctions, a full backpack, hunger, wear, growth, places for charms, found things of which none is like another.
- `rule`, a package: the cores that such rules need and the engine lacked, as plain data to save and test: `Past`, `Echo`, `Pace`, `Turns`, `Rooms`, `Marks`, `Meter`, `Luck`, `Deck`, `Offer`, `Stock`, `Standing`, `Yard`, `Larder`, `Wear`, `Ballot`, and
  - `Window`: one moment in which a press counts, for a parry, a mark on a bar, a prompt: early, good, perfect, late or missed, and one press for each, so that hammering the key helps nobody;
  - `Slots`: few places for many, such as three of eight heroes in the fight or charms of different sizes. A swap keeps the place or changes nothing; who is wounded or used rests; the dead are gone;
  - `Affixes`: properties of found things out of a list by weight, never two alike or of one group, each a whole number between two ends; one can be thrown anew while the others stay, and the thing gets its name.
- `realm.Pass.Signed`: players whose account is on your site come in with a note that the site signed for this one call: who they are, their name, their role and until when it is good. `AccountsDesc.site_keys` or `--site-keys` names the site's public key, `Visit.wanted` gives the key of the call, `Visit.answer` takes the note, and `Visit.no_answer` says that the site gave none, so that the visit asks again a little later. A visit asks anew before each call. `AccountsDesc.site_role` is the highest role that a note may give: players only, unless the game says otherwise. `realm.Note` says how a site signs in Node, what is safe and what is not; `realm.site_account` finds an account by the site's own number.
- `realm.Store.now`: the time of day for a world, in seconds since 1970, in `tick` and in every other call. A recording has it and plays it again, so a world needs no clock of its own.
- `realm.Visit.number`: a number beside the words when somebody is not let in or has to go, such as `realm.NO_WRONG` or `net.NO_OLDER`, for games in other languages. A world gives its own from 1000 on with `World.number`. `net.Session.number`, and `net.Session.close(why, number)`, are the same for a session.
- `realm-data`: `ban`, `unban`, `role`, `logout` and `password` also take a name with a number behind it (`"Alice (7)"`), an account's number (`account:7`) and the site's own (`site:u-4711`), and say which account it was. `realm.account_name` gives an account's name.
- `cast.Actor.tint`: a colour of its own for one material of an actor, by the name it has in the file, while all share one model. `gfx.Batch.tint` does the same for whatever was pushed last.
- `gfx.Batch.retexture`: gives a model finer or other textures under the same handle.
- `cast.adopt_lods`: takes a figure in up to three levels of detail out of a file, all on one skeleton. `bones character adopt`, `sheet`, `film` and `check` take every level a file has.
- `bones character keep FILE.glb`: a figure from a file, or a person, with levels, pictures and moves as one `.cast` file. A game loads it with `store.load` and `cast.from_store`, or opens its bytes with `cast.open`.
- `bones character export NAME --lods`: all three levels of a person in one `.glb`.
- `cast.Actor.both`: something long in both hands, for every person and every figure from a file. `Actor.lead` takes it along a path while a move lasts.
- `cast.Actor.moves`: every move that is to be seen just now, how far it is, and how much of it shows.
- A move in three parts: `loop FROM TO` in the head of a recipe. It begins, goes round between the two keys as long as it is played, and ends by itself on `Actor.stop`: sit down, sit, stand up. A second `stop` breaks off.
- `gaze off` in the head of a recipe: head and eyes belong to the move while it plays, and `Actor.look` waits.
- `bones character film WHO --move moves.txt:NAME`: films recipes of your own. `--stop SECONDS` ends the move there, so that the last part of a `loop` is seen.
- `bones character`: several files with commas, as in `sheet a.glb,b.glb`.
- `face female=0..1`: how far a natural face has a woman's form. `face taper`, `arch` and `throat`: a face that narrows to the chin, brows that rise, a slim neck, for everybody in `look real`.
- A short light for the cards of phones. It belongs to the step below Low; `BONES_SHORT=1` in the address of a page or in the environment shows it on any other. The sun's shadow takes two looks, lamps shine without throwing shadows, and there is no occlusion, contact shadow or mirror. Materials, scenes and shaders of your own need no change. `gfx.Frame.short` says whether it is on.
- A game may live in any folder, with one engine beside it for many games. Stand in the game's folder and call the engine's `tools/bones` by its path: all commands work as for a game in `games/`, and the name of the game may be left out (`bones go`, `bones go --web`, `bones check`). The engine is only read and may be write protected; what is made goes to `build/` of the game and to `~/.cache/bones` (or `BONES_CACHE`).
- `bones new NAME` there makes a complete game with `package.blood`, `workspace.blood`, whose first line says where its engine is, `AGENTS.md` and `.gitignore`. A name that the engine has already is refused.
- All games beside one engine share one build of it, may be built at once, and one that does not compile stops no other.
- `tools/worktree.sh --remove NAME` takes a worktree away with its branch, its builds and the compiler's stores, and says what would be lost instead when something is not committed, not merged and not pushed.
- `bones guide play`: seven rules of play before a game counts as done (a goal in the first ten seconds, somebody against the player, a choice, a rise, an answer to every press, chance, a reason to play again), with the call for each. Every page of a kind of game names them in one line.
- `bones playtest` names what makes a game dull, after a pass and never as a fault: who stands still is never in danger, only the clock can be lost to, the first try wins at once, half a minute without anything heard, a key without any answer, one sound for everything, no number kept, no chance. Of a game of moves, one without a figure, it asks no pursuer, no longer round and no chance.
- Pages for agents are shorter: `bones guide third` (also `first`, `side`, `top`, `tiles`) shows of the empty game what one changes first, and names the rest by its line; the answer of `bones new --empty --idea` says the rules of an idea once, not twice.
- `anim.Walker.steer` and `Walker.stride`: the two halves of `tick`, for crowds of your own. `steer` in every tick says where somebody is, `stride` makes the pose when it is shown, for all the time since the last one.
- `logic.Quests`: goals can have names, `- @key Find the key [has_key]`. What a player has met is kept by name, so words, conditions and order may change after players have saved. A goal without a name goes by its condition: give it one before you change that.
- `logic.Journey.recall`: for saves of 0.9, which only count goals, when goals were put in, moved or taken out since: call it after loading with the text the players knew.
- `logic.Facts.answer`: talks and quests can ask the game, `[has ore >= 5]`, and a function of yours answers: `facts.answer(quests.asks) { kind, name => bag.count(name).to_i64() }`, each tick before the talk and the quests look.
- `logic.Facts.whole` and `set_whole`: whole numbers of any size in talks and quests, exactly.
- `logic.State` for `i64`.
- Menus and dialogs for people who use a screen reader, in browsers and for every game, without a line in it: headings, buttons, switches, sliders, choices, fields, tabs, lists and bars are elements of the page that only a reader finds, with name, value and state. What the reader focuses, presses, sets or types is what a key would have done. An open dialog keeps the focus, and in play it goes back to the canvas.
- `g.k.announce("Goal! 2 to 1")` says something to who hears the screen, `ui.Ui.announce` the same without `kit`; with `true` behind it, it interrupts. Short messages, prompts, speech bubbles without a voice, and talks do it by themselves.
- `ui.Ui.heard` lists what the interface says in this picture: role, name, value, state, place, focus. A game without `kit` calls `g.app.tell(g.ui.tells())` after `finish`.
- `ui.Ui.check` and the check of `.ui` files find a button that is only a picture and has no name.
- `tools/bones phone … --system ios --device phone`: the iPhone on the cable. It signs the app to try, puts it there, starts it, and `log`, `stop`, `picture` and `play` work as with the simulator; `play` puts real fingers on the glass, several at once.
  `--register`, once, lets Xcode enter the phone in your developer account. What only you can do on the phone is said with the place to tap.
  An iPhone for trying that has no passcode may sleep: the next command wakes it.
- `bones state`, `look` and `play` speak to a game on that iPhone, through the cable. The game listens only on the phone itself, and only in a build to try, never in one for the store.
- `phone play` knows `swipe`, `finger`, `away` and `turn` in the iPhone simulator, too, and `phone start --env` works on iOS.
- `residents.Village.take_thinking`: who spoke and will be thought about, to show until words or a nod come. `asked(i)`: whose question the thinker has now. `Word.to`: whom words answer.
- `residents`: visitors who speak while the thinker is busy wait their turn, up to eight, and are asked about one after the other.
- `residents`: the note to a thinker holds the last eight turns with this visitor (`talk`), as far as there is room, the other `residents` and where they are, the `topics` of `talk TOPIC`, and `say_limit`, the longest answer in bytes. `talk TOPIC` is not offered to somebody without topics.
- `residents`: up to 5,000 thoughts a day, until now 288. `Village.talk_share` says how much of them talk may have, `purse` how many a visitor may have in an hour of real time in place of a part of the day, and `share_left(i, who)` how many are left, so that a game can say "tired" before somebody types.
- `residents.Note.shown_to(who)`: what of a memory a game may show to this visitor.
- `residents.Village.late` and `patience`: how long the thinker may take, and how long somebody waits for their turn before the habit answers.
- `logic` needs no rights any more: a package with `caps: []` can use it, `Dep { name: "logic", caps: [] }`. `caps: [.Scheduler]` stays right.
- `logic.Inventory.deal`: takes these and gives those in one step, or changes nothing and says what is missing or has no place. `logic.trade` does the same between two bags.
- `logic.Inventory` with `fixed: true`: things stay in the place where they lie, and `shift` moves, splits, joins and changes them. Numbers that a player sends can go in as they are.
- `logic.all_or_nothing`: one step over several parts of your rules, such as bag and purse, that leaves nothing half done when it fails.
- `logic.Table`: reads tables of rules, `steel sword  price=40 slot=main hand`, with bounds for numbers, and names each fault with its line and what was probably meant. `logic.nearest` is that "did you mean" alone.
- `logic.Slot`: the thirteen slots of `logic.SLOTS` as an enum, which reads `main hand` and `main_hand`.
- `logic.Books`: for tests with random wishes: finds the step that makes a thing out of nothing or loses one.
- `logic.Tally`: numbers from many plays, the middle, the lowest and the highest with their seeds, as a table: for trying out an economy or a fight before anybody plays it.
- `logic.ticks(2.0, 20.0)`: ticks at another pace than 60 a second, for servers.
- `logic.Vital`, `Hands` and `Threat`: fights of many against many: health with a shield, abilities with a shared wait and a wish that waits for its moment, whom a foe goes for, when it gives up, and rewards divided to the last piece. In whole numbers, and in ticks of whoever calls.
- `bones pack NAME --server`: the server of a shared world alone, one file of 3 to 4 MB without the renderer that starts in any Linux container (Debian, Alpine, an empty one), with `realm-data`, a Dockerfile and a README. Worlds made before 0.10 need `alone.blood`, four lines that the command shows. `bones pack NAME` without it is `tools/pack.sh`. A world that is walked by clicks has its scene packed along.
- `swarm visit url=… key=… game=…`: up to 60 players of any world at any address, each with an account if you like. With `restart=60` they stand still, you start the server again, and it says who is not back or not where they were.
- `realm-data say FOLDER "Update in 5 minutes"` tells everybody in a running world, or in one zone of it. Games that show `Visit.words` show it for half a minute without a change; `Visit.notice` has it alone. All else about people still wants the server stopped.
- `realm.trial`: a test for any world that nothing players own is made or lost. People come, leave, come in twice and do what your test wishes, some of it doubled, late or garbled; the server stops or dies at any tick, with a disk that is behind; after every tick your count must stay the same. `realm.TestDisk` is that disk alone.
- `sculpt`: `sculpt NAME rot=(13,0,4) at=(0,-0.2,0)` turns the finished thing round (0,0,0) and moves it, its joints, moves and points too.
- `sculpt`: `look` and `export` say with line and reason what a text asks for and the model does not have: marks that meet no surface, lie behind their board, on the other side of a mirrored part or wholly under another part; plates beside what they are laid over; parts and boxes thinner than their net; lines `age` that reach nothing; `reach`, `point`, `grip` and `hold` for joints that are not there. `sculpt.Made.lost` has these sentences.
- `sculpt`: the first line of `look` and `export` names the part with the most triangles; `fine=0.7` on its line takes fewer. `sculpt.Made.most` has it.
- `sculpt`: a part on a joint such as `shin` that reaches over the middle and would tear between both legs is told, with `bone=shin_l` and `bone=shin_r` for one side.
- `realm.prepare() { … }`: put around what a program does before `serve`, such as making a map with `par` or `nav`. Then SIGTERM saves everybody. Without it `serve` writes a WARNING on Linux when a thread is there that a signal would kill; from 0.11 on it will not start then.
- `realm`: `--proxy-from` takes ranges (`172.16.0.0/12`) and `any`, and `--proxy-skip N` passes over the addresses that further proxies add. So 40 players behind two proxies count as 40.
- `realm`: `--tcp-bind WHERE` and `--udp-bind WHERE`, an address or a name for each, for hosts that want UDP on an address of its own.
- `realm.Store.tell_safe(uid, call, data)`: words that go out only when everything set so far is on the disk, such as "sold".
- `realm.World.known`: a world with ids of its own says who somebody is before the realm counts. So whoever takes over from themselves comes in when the world is full, and the older connection leaves before `admit`, as with an account.
- `realm.World.later`: a no of `admit` is only for now, and the player's game tries again by itself.
- `realm.Visit.silent`: milliseconds since the server said anything, for a sign on the screen and for tests.
- `realm.Visit.weather`: a bad line acted out, over UDP, WebRTC and WebSocket alike. New shared worlds take it from `BONES_LAG="120 20 5 1"`; yours does with `v.weather(net.Weather.parse(app.env("BONES_LAG") ?? ""))`.
- `ws.ranges`, `ws.Range`, `ws.listen_on`; `ServerDesc.tcp_bind`, `udp_bind`, `proxy_ranges`, `proxy_skip`.
- `geo.Image.alike` tells whether two pictures show the same, and `geo.Model.clip_for` finds a clip by its name or puts an empty one there.
- `bones sprite show SHEET --with "at=32"`: every picture of a sheet at the size at which a game shows it, on dark, on light and in grey, with the five pairs that look most alike there.
- `mixer.Play.most`, `within`: no more than so many of one sound at once, or in the last so many seconds; the nearest and loudest are the ones heard.
- `mixer.Recipe.takes`: `takes 4` in an `.sfx` file, or the word "varied" (`k.sound("step", "boot in dust, varied")`), makes four versions of a sound; the same never plays twice in a row.
- `bones sound page DIR`: every `.sfx` file of a folder on one page, to listen to and to mark what you do not like. It needs no net.
- `bones sound alike a,b,c`, `mixer.Clip.alike`, `mixer.pairs_alike`: how much sounds resemble each other; above 0.7 they are easily taken for each other.
- `mixer.Mixer.gaps`: how often the loudspeakers ran dry, to measure on a phone. Print it after ten minutes of play.
- `mixer.Mixer.forget`: a long loop made from a recipe gives its memory back after 180 seconds in which nobody played it, and is made again when it is played. `std.f32.INFINITY` keeps them all.
- Several people or agents can add features to one game at the same time. `bones feature add my_game shop` writes `shop.blood`, a file with all of the feature: what it remembers, its keys and sounds, its rules, its picture and its words on the screen, and `shop_tests.blood` for its rules. It is a namespace of its own, so two features may use the same names. Two lines in `features.blood` join it to the game, and Git keeps those of both sides when branches are merged.
- Empty games for one player (`bones new NAME --empty`) call their features by `g.run_features(...)`. A game without features can stay in one file. Games that exist already stay as they are; `bones feature add` says what to add to them.
- `kit.Level.also("shop")`: the things of `assets/shop.scene` stand in the level too, and the prefabs of each file serve the other. So two features never meet in one scene file.
- `scene.Doc.join`: the same for whoever reads scenes without a level.
- `bones team 5` gives five agents or people a checkout of one game each, on a branch of its own, beside the game's repository. It starts nobody. `bones join` brings their work together, one branch after the other. A branch that has a name the game has got meanwhile (a function, a key, a control, a sound, a goal, a save, a thing in a scene) or that changed the same lines stays out whole, and `join` says where and what to do. New packages are named. At the end the game is checked, tested, played and shown once. `bones team --remove` takes away the checkouts whose work is joined.
- In a game with `features.blood`, `bones ui add` writes there, and no longer into the main file. The screen's own things are then in `g.features.bag`, and the screens in `g.features.screens`. Only the wardrobe still changes the hero in the main file.
- `bones feature add shop` is enough in the folder of a game. It names the packages that `package.blood` lacks.
- `bones team wishes.txt`: a file with a wish for each, `shop: sells lamps for 5 shells`. What several wishes speak of (a thing that is counted, a key, a place on the screen, another wish) is named first, and no checkout is made until it is in the game once and told in the file as `shared: …`. Then each checkout has a brief with its wish and the shared part, word for word. A team is for features that share no thing and no key, or for when that part is in the game.
- `Kit.prompt_else("use")`: a key for what has no place, such as calling a dog. It hears only when `Kit.prompt_at` offers nothing for that key in reach, so a stall, a bench and the dog share one.
- `bones join` proposes that one key before other ones. It tells when a feature takes a key that the game had, and when two files count the same thing.
- `bones go` names texts that overlapped on the screen in its best run.
- **What your game tells you, if the player says yes.** `KitDesc { tells: TELLS }` names the address of your own Collector of OpenTelemetry and everything that may be sent, and the player reads the same text. The title asks once, after the first round, with two equal buttons; the settings get a switch and the page "What is sent", with the address and the last letter word for word. Before a yes nothing leaves the machine, and no number ties two starts together. How the game runs and how rounds go is told by itself: time to the first picture, times of a picture, stops, memory, the graphics card, quality, rounds begun, won and lost, and at the next start that a game broke off. `Kit.tell` tells of what is the game's own. A game without `tells` shows none of it, and its browser build grows by less than 2 KB.
- `telemetry`: the package behind it, with events, sums, spreads and spans, and limits for all of them.
- `ui.Settings.tells`: the same switch for a game without `kit`; `ui.Ui.focus_none` for a question whose answers weigh the same; `ui.Ui.heading` takes several lines when asked to.
- `plat.Plat.memory(what)`, in megabytes, 0 where the system does not tell. 0: what the game takes now; in browsers that is the memory of its code and data, without textures and the browser itself. 1: what the whole machine has, in browsers a rough number that Firefox and Safari do not give.
- `realm`: `--tell http://127.0.0.1:4318` (`REALM_TELL`, `RealmDesc.tell`) tells a Collector of OpenTelemetry how a server does: ticks, players, bytes, losses, saves, logins, changes of zone, and what went wrong. Nothing about players, only within your own network, and off unless you ask for it. Its document says how, and docs/TELEMETRY.md has a Collector that writes files.
- `ws.address_of(name, ms)`: the IPv4 address of a name, for a thread that must not wait long.
- `bones run GAME --tell`: what a game tells its maker, in words in the terminal; `--tell out.jsonl` writes it to a file, and `--web` does the same from a browser. The game asks nobody then, and the letters stay on this machine. No link to a page can switch it on.
- `bones telemetry read FILE...` sums such files up, and those that an OpenTelemetry Collector writes: starts, speed and stops for each system and graphics card, rounds, your own events and numbers, where the game broke off, and what was left out. `--json` is for programs.
- `bones check` reads TELLS. It names a slip with its line, a name or fact that a call tells and TELLS does not have, a name that nothing tells, and a value that a player typed.
- `bones phone`: a game with an address in its TELLS gets the permission to send on Android, Apple's privacy list names what may be sent, and `check` says what to answer in both stores.
- [docs/TELEMETRY.md](docs/TELEMETRY.md): the lines to write, what players see, and a Collector that keeps a file for each month and no addresses of players.
- `plat.AskDesc.keep`: a question that may outlive its page or program, for a last letter to a site. Browsers send it on after the page is gone; at its end a native program waits for it, half a second at most. All such questions under way have 64 KB together, and one too many is refused with a sentence in `why()`.
- `plat.Answer.retry`: how many seconds a busy site asks us to wait (`Retry-After`, as a number or a date), else 0. In a browser another site has to let the page see it, with `Access-Control-Expose-Headers: Retry-After`.
- `plat.Plat.away()`: 0 the player is here, 1 the page is hidden or the phone's app has left the screen, 2 the page is being left or the window closed. A game that asks gets a frame for it at once; one that never asks pays nothing.
- `plat.Plat.random`, the same bytes as `plat.Net.random`, and `rhi.card()`: the graphics card as its driver names it, in browsers maker and family ("nvidia lovelace"), "" where nothing is said.
- Who waits for a compiler learns after two seconds who is running: session, what it does, since when.
- `tools/bones measure -- COMMAND` measures while nobody builds: it waits for the compilers that run, lets none begin, holds the quality of games at High, and gives the machine back at the end, after ten minutes (`--for`), or when its process dies. It says how far the number scatters, how busy the machine was with other work before, during and after, and how fast the graphics card ran its clock. `--read "GPU total"` takes a number from what the command says, else it is the time.
- `tools/bones measure --pair A -- B` runs two commands by turns and says how much they differ, or that it can show no difference.
- `node tools/web-paths.mjs GAME --browser=safari` counts pictures in Safari itself, on a Mac.
- `BONES_QUALITY` in front of `tools/bones` reaches the game that it starts, in a browser too.
- `tools/bones phone start GAME --web --system ios|android`: a game in the browser of a real phone on the cable, with one command. It builds, opens the page over the whole screen and answers when the first picture stands, with what the page has said and every error. The same command after an edit builds what changed; a scene or a model goes into the running game without a new page, code loads the page again. `--follow` does that after every save and prints what the page says. `--safari` takes Safari itself on an iPhone, `--full` the build that players get. `phone picture`, `play`, `log` and `stop` take `--web`, too.
- Every answer of `tools/bones phone` ends with what each step took: `build`, `files`, `resources`, `sign`, `Xcode`, `send`, `install`, `load`. A start on an iPhone also says when the first picture came by the game's own clock.
- Android and iOS: C code of a game or of its packages comes into the app. As a phone has no word of its own in `Ffi`, Android takes what `package.blood` names for `linux`, and iOS what it names for `macos`.
- `vfx.Vfx.once` plays a loop for its own `duration`; `outlived` tells who still steers it afterwards.
- When a game stops in the browser, `screenshot --web`, `playtest --web`, `go --web` and visits with `--keys` say so within seconds, say that it was the browser, and name the functions: "an index past the end in ui.Ui.look_at, called from my_game.Game.hud". A loop that never ends is told after 20 s, with its place. Until now they waited for minutes without a word.
- `mixer.Song.parse`: a tune as a text that you write, read and change. Voices, key, tempo, chords, notes in letters, parts that repeat, loud and soft. Every mistake is told with its line and what would be right. It plays, changes and takes stingers like a composed song.
- `library/tunes`: six tunes for different games, found with `bones assets search "boss music"`.
- `k.tune("harbour", text)` and `k.layer("danger", true)` in `kit`: play a tune, and turn the voices `with danger` on and those `without danger` off from the next bar.
- `bones sound render FILE.tune`: what is in it, notes outside the key, clashes, clicks, how much repeats, the loudness of every voice, and the memory it takes.
- `bones sound level FILE.tune`: measures a tune and writes the level that brings it to the loudness of the others, by the measure that sounds are held to. Of sounds it names those far louder or softer than the rest.
- `bones sound page DIR` shows and plays tunes beside sounds, at rest and with all their layers.
- `.ui`: `right=NAME` for the places of a grid, told by `did(NAME)`, and `over=NAME`, told by the new `ui.Screens.over(NAME)`: which row the pointer is on.
- `ui.Screens.choose(screen, name, row)` and `ui.Screens.write(screen, name, text)`: the game chooses the first row of a list, or empties the field of a chat.
- `.ui`: `icon=things:sword` shows one part of a sheet that the game gives with `ui.Screens.sheet`. `bones ui look` and `check` read `things.png` and `things.json` beside the screen by themselves.
- `.ui`: `case=as-written` on a box, a heading, a button or tabs, and `ui.Button.as_written`, where a theme would write in capitals. Capitals stay the default.
- `.ui`: `fixed` holds a form at its place, `h=` gives a `bar` its height (`ui.Meter.h`), `off=` makes an `option` pale and deaf, `tone=` tints a picture.
- `bones ui look --theme FILE` and `bones ui check --theme FILE`: a screen in a theme of your own, before a game has it.
- `ui.Ui.look_last`, and in `.ui` `look=NAME` with `ui.Screens.look(NAME)`: the game draws a button, a field, a place of a grid, a switch, an option, a tab, a window or any other box itself. `ui.Own` tells the drawing how the part stands: pointer, press, focus, chosen, off, its words and its row. Keys, gamepad, touch, focus ring and `shows` stay as they are. `bones check` names a look that nobody draws.
- `.ui`: `field secret` hides what is typed and does not let it be copied, as `ui.Ui.secret` does in code. No reader is told how long the word is.
- `ui.Ui.arrows`: `false` for a game that turns its camera with the arrow keys. They walk through buttons then only in a window over the game.
- `.ui`: `field focus`, and `ui.Ui.focus_new` in code: the field has the cursor when it comes up.
- `gfx.Level.shape`: how far the surface of a simpler level lies from the finest one, apart from what is painted on it. Shadow maps go by this alone, so they take the simpler level sooner.
- `gfx.Batch.add_tiles`: takes one model apart into many pieces, each with its own levels, while its materials and pictures lie on the card once: for a ground, a path, a wall.
- `model.Levels`: works out the simpler levels of a model once (`Levels.of`), can be kept with `kept`, and gives them back in no time (`Levels.models`), each with its measured `error` and `shape`. Each part keeps the colour that it has near by. Whoever keeps levels puts `model.LEVELS_MADE` into the key.
- `town.Town.levels`: a part of a house for near by, for a street away and for afar, to give to `gfx.Batch.add_levels`.
- `kit.Kit.say`: a game plays a recorded sentence from a file of its own, `k.say("voices/hello.ogg", "Good evening!", "Mira")`: Ogg Vorbis, QOA or WAV, decoded only as it plays, with the music lower meanwhile. A new sentence breaks off what the same person was saying, or waits until everybody has finished (`waits`). The words are a text, the key of one, or a file of subtitles (`.srt`, `.vtt`); they stand in a bubble over the head while the player sees it, else at the lower edge, and "Voices" and "Subtitles" appear in the settings. `k.saying` and `k.hush` go with it.
- `kit.Kit.speaker`: gives the mouth of who speaks for their face, worked out from the sound itself, in any language: `a.face = anim.Face.of(.Happy).over(k.speaker("Mira", head))`. Nothing is asked of a service or the network. Jaw, wide and round lips follow well; of the closed lips of m, b and p about half are found.
- `kit.Actor.face`: what the face of a person of the kit shows.
- `mixer.lipped`: puts the lips of a recording behind its sound, about a hundred bytes for a second, so that a player's phone has nothing to work out. The file still plays everywhere.
- `mixer.Mixer.add_speech`, `say`, `line`, `tell`, `at`, `mouth`, `part`, `seconds` and `mixer.Line.tell`, `part`: the same without the kit.
- `theatre.Stage.recording`: a recording for a line of a film; `voice` speaks the lines that have none.
- `games/voices_demo`: two people and a voice from nowhere, with files that the engine's own voices speak. Put your recordings in their place.
- `net.Path` and `net.MyPath`: walking with clicks where a server decides. Both sides find the way with a function of yours and take the same steps; one's own figure sets out with the click, what the server corrects fades instead of jumping, and a wish of before a lost line is forgotten.
- `bones new NAME --kind world --walk click`: an empty shared world walked with clicks and taps through a small town. The server stands up the same scene as every player and keeps where they were; a key kept by the machine or the browser makes whoever comes back the same person, without a password. `REALM_AS=2` is another person on the same machine.
- `click thing 12` among the steps of `bones play`, natively and with `--web`: it waits for what the game calls spot 12 (`g.k.spot`), turns the camera until the pointer is on it, clicks, and says where; when something else is under the pointer it says what, and does not click. Games of your own without `kit` tell tools the same with `Agent.pointing`.
- `node tools/net-walk.mjs`: two people in two browsers walk through a town on a bad line, over both kinds of line and across a restart of the server.
- `net.Client.settled()`: whether the server has answered every input that was sent.
- In a phone's browser the picture reaches under the notch and to the round corners, and menus, HUD and thumb buttons keep clear of them: `app.App.edges` tells them there too. Up to now a phone on its side showed bars left and right.
- Every browser build and release can go on the Home Screen, with the game's title and `games/GAME/icon.png`. From there it has the whole screen; on an iPhone no page gets that in another way.
- The screen stays on while a game is in front in a browser, as in the app of a game.
- In a phone's browser a long press selects nothing and opens no menu, and pulling down or tapping twice moves nothing. When a game had to stop, its message can be touched to load the page again.
- A page can bring settings of its own, which no link changes: `<meta name="bones-set" content="REALM_URL=wss://play.example.org">`, a line for each. So the page of a shared world names the server.
- Windows: `bones go`, `playtest`, `screenshot`, `sheet`, `run`, `play`, `review` and `profile` work there. They take the browser build, with or without `--web`, for tools cannot play a native game on Windows; the tester looks for the way in the pages themselves. `bones run NAME --window` stays native.
- Windows: `bones test` runs without Microsoft's headers. The compiler then runs the tests itself. It names those that it could not judge, because they take too long there or need the system, and counts them neither as good nor as bad.
- Windows: a game in a folder of its own, beside the engine, works there as in `games/`, also where its path holds a blank.
- `sculpt look --view 35:30 --fov 28 --beside ref.jpg`: the finished thing from the place and with the lens of a reference picture, both on one sheet. Several views with `;` between them, several texts and `.glb` files with commas: a row each, on one scale or with `--fit each` as large as each fits. `--size 960x540` for pictures that are not square, `--at` and `--clip "walk 0.4"` as before.
- `sculpt look --map 512`: a look in about half the time.
- `sculpt`: `mat visor #0e1418 clear=0.5` is glass: a material of its own in the file, it hides nothing and throws no baked shade on what is behind it; far levels have it closed and dark.
- `sculpt`: `mat accent #b03418 dye` keeps the colour out of the maps: parts of it have a material `accent` at every level, and the game sets `materials[i].albedo` where `material_name(i)` is `accent`.
- `sculpt`: `point muzzle at=(0,1.2,-0.8) to=(0,1.2,-2) bone=hand_r` puts an empty node with that name into the file, looking towards `to=`, on a joint or module; `pair` on both sides. `anim.Acting.at(own, model, "muzzle")` finds it while the figure moves; `sculpt look` shows it as a red thorn.
- `sculpt`: numbers and states in a text, written as in `model`: `param tilt=0 wreck=no`, sums in every value, `if` and `else` with the lines below them, `make crashed wreck=yes tilt=13` for a state with a name. `sculpt look` and `sculpt export` take `--with crashed` or `--with "crashed tilt=4"`; with `--view` and `;` between them several states stand on one sheet.
- `sculpt`: `use pod` at the top of a text puts another one before it, from beside it or from `library/sculpts`; a `mat` of the same name replaces its own. Messages name the file and the line in it. Programs: `sculpt.laid_out` before `sculpt.asked` and `sculpt.read`, with the files of `model.read_recipe(path, root, sculpt.grammar(), [])`.
- `sculpt`: `rot=` turns every shape round its middle, not only `ball`, `box` and `hoop`.
- `sculpt`: `torn=0.02` on `outline`, `slab`, `inset`, `raise` and `paint` bites into the edge as of torn sheet.
- `sculpt`: `part NAME MATERIAL loose` is meant to touch nothing, and the look no longer complains of it.
- `sculpt`: creatures move. `leg a arm fore paw` makes a leg of three joints, on both sides at once; `gait walk time=1 stride=0.3 duty=0.6 lift=0.08` lets the legs step, two in turn, four at a trot, six by threes, or as `order=` says; `clip attack 1.1` tells moments below it, such as `0.5! head=(-16,0,0) a_r=(0,0.25,-0.2)`. Feet hold on to their places while the body moves, and a foot that would slide is told with its line. The clips are in the `.glb` at every level; `anim.Own` plays them by name.
- `sculpt look --clip "attack 0.5"` shows that moment of a clip.
- `model.View` has `fov`, the lens in degrees, and `far`, how far off the camera stands; `model.Scene.near` tells from where a lens sees all of a model.
- `k.expect("witch", looks)` says that a person will be needed, for instance after a title that shows nobody. They are made bit by bit while the pictures go on, and `k.actor` with the same name and wishes then has them at once.

### Faster
- The build works out the textures of every `material` of a scene and lays them into `SCENE.scene.baked`, so the first start of a game does not make them any more: about a third of a second of work for the grass of `start_third`, for 110 KB. Native games have them too.
- The build also works out where one can walk in a level and lays it into the same file: another fifth of a second of work for `start_third`, for 270 KB (150 to 400 KB in the other starters). A game that uses `Level.also` makes it on the player's machine as before.
- What the recipes of a level worked out beforehand (`SCENE.scene.baked`) travels zipped to browsers, about half the bytes: 156 instead of 289 KB in `start_third`.
- A scene added with `Level.also` finds what was worked out for it when the game was built, as the level's own scene does.
- `cover` of a scene and `Kit.grows` send only the places where something grows. Of the triangles of a meadow 87 to 98 % were places that the shader threw away; the picture is the same bit for bit. On the lowest tier `start_third` sends 6,900 for its meadow where it sent 74,800, with and without WebGPU.
- `start_world`: a rope that is farther away than a few steps is a plain tube of 12 triangles in place of 288.
- Browsers without WebGPU: a 3D game asks WebGL2 for half as much, for the same picture. Counted at Low, by picture: 6,900 calls became 2,700 in `start_world`, 6,400 became 2,600 in `start_third`, 3,700 became 1,750 in `start_side`. Draws of one mesh that follow each other are one call where the browser has `WEBGL_multi_draw`, each mesh keeps its vertex array, and of a storage buffer only the texels that changed are sent when they lie in one row. Not timed yet.
- Browsers without WebGPU: what a pass gives up (`rhi.Store`) is no longer kept by the graphics card. Phones, which paint in tiles, need not write it to memory.
- What stands near is drawn before what it hides, now also for models with levels, which are most things of a scene; floors and ground come after what stands on them; and a mesh draws its outside before its rooms. The picture and the number of draw calls stay the same, fewer pixels are lit only to be painted over. Pixels lit, as multiples of the picture, in the first view of each starter: start_top 3.42 to 1.41, start_third 2.63 to 1.80, start_first 2.04 to 1.45, start_side 1.53 to 1.45, start_world 1.49 to 1.33.
- `mat.Painter` leaves out what lies outside the view or is too small to see, in the picture and in each shadow map, as `gfx.Batch` does, and draws the nearest first. Shadow maps rest while nothing of the painter's moves.
- `logic`: worlds of millions. `Ids.attach` and `Column.mark` take memory only once a game uses them. `each`, `each2`, `with`, `with2` and `with3` look at 64 slots at a time: full stretches run without a branch, empty ones are passed over. Same names, same order, same saves and recordings.
- **The first visit to `start_third` on an iPhone 15 Pro Max shows its first picture after 4.6 to 5 s, where it took 28.** Safari makes shaders one after the other, and a game waited for all that it ever asked for. Now the first picture waits only for what it draws with. A build writes down which shaders that are (`game.first`, about 40 KB, fetched by phones alone), the page begins them while the game is still on its way, and three hidden, empty frames make them beside it. Trees come next, then grass, then clouds, particles and people's finer materials; a sea, clothes and lacquer are drawn with a plainer shader until their own is there. The finished picture is the same. `BONES_BAKE=0` leaves the list out. A game that says `agent.loading` while it builds its world gains, too.
- On an iPhone a game no longer has to stand still when its first effect plays, or anything else is drawn for the first time: once it runs, a hidden frame makes the shaders that no picture has asked for yet, at every visit, and goes when it is done.
- On an Android phone with Chrome later visits to `start_third` show the game after 3.7 to 4.4 s. The shaders of the first picture are begun as soon as the graphics card is open, from the same list.
- Every game with a sky starts sooner. The textures that clouds and the Milky Way are drawn from cost the graphics card less than half the work, on an Android phone 0.49 s in place of 1.26 s; the light that air scatters more than once is a table in the engine; and the shapes of single clouds are made only when a game places one (`sky.placed`). The pictures are the same.
- Without WebGPU a running game does without grass, plants, glass and effects until their shaders are made, as in Chrome with WebGPU, and gets two shaders at a time instead of sixteen or more.
- A game with a long start that runs in a worker, as in Chrome, begins its shaders as soon as the graphics card is there. Now and then they waited for the end of that start, up to a second.
- Trees and bushes take about half as many draws: the far ones of all kinds share one a ring, in the picture and in the shadow maps. Nothing looks different. A desktop card takes as long as before.
- Lamps of a scene throw no shadow while sun and sky outshine them. Their shadows come by themselves as evening falls, and go in the morning. A lamp in a room keeps its shadow by day for whoever is within its reach.
  Whoever stands in the village of `start_third` by day has no lamp shadow map drawn, where it was four in every picture; near the lamp in the house it is two of three. Starters whose lamps outshine their evening sun keep all of theirs.
- The shadow map of a lamp draws only what its light reaches, and not all that stands behind that. No picture changes.
- A level of 3,000 m has its ways after a quarter of the time, and they weigh 90 MB instead of more than a gigabyte. Those of smaller levels take about a third less memory while the game runs, and are the same as before.
- In browsers a level is built in pieces of about 50 ms when it is first loaded, and no longer in one frame. The page draws its loading bar meanwhile and takes shaders that are ready. The rules see no difference: the order is the same, and `Level.follow` is true once, when everything stands. Until then `Level.ready` is false, and the level neither moves nor is drawn. Tools, native games and edits build it at once, as before. A game that asks earlier gets the same as while files are on their way: `spawn_of` answers with the middle of the world, `way` with nothing, and a ray meets only what stands already; nothing reports it and tools do not show it, so wait for `Level.ready`, or set `level.pieces = .Some(0.0)` to see it natively, too.
- Building a level does less: the plan of a house and the hulls of models take a third to two thirds less, and where a browser has threads, houses, the tiles of the ground and what the graphics card gets of each mesh are made side by side. The result is the same to the bit.
- `foliage.Grass` finds out first whether a blade grows at a place, and works out the rest only for those that do: on every card, with the same picture.
- `stage`: only those mountains are drawn that may be in the picture, about a third of 97,000 triangles.
- `kit`: a game's own people can get their pose once a picture as well, as the people of a level do: the slower the machine, the more it saves. `start_world`, `start_party` and `start_coop` do it.
- `gfx.Batch`: models with levels of detail cost the processor less in every view. All of them share one list, and what is out of sight is passed over at once: in `start_world` a picture asks for memory 1,190 times and no longer 4,293 times.
- With the short light a pixel of a plain solid thing takes about a seventh of the steps on a Mali graphics card, one of a person less than a tenth, and its shaders are compiled in three quarters of the time.
- Android: the first start of an app shows its first picture much sooner: 3.4 instead of 6.2 seconds for `start_third` on a phone with eight cores. Several threads, half as many as the phone has cores and four at most, make what the driver compiles of the shaders. It takes up to 72 MB more memory meanwhile. Later starts are as fast as before.
- `kit`: people are posed for the picture and no longer in every tick. Arms, gaze, face, cloth and hair of everybody (`kit.Actor`, `kit.Hero`) are made once a picture, for the time it shows, and people of a level get their whole pose that way: the slower the machine, the more it saves. Who is small in the picture gets a new pose in every 2nd or 3rd tick, who is outside of it in every 8th, by turns. Runs without a picture make none. Rules see what they saw before: where people stand, `Hero.steps`, and `look.pose` and `look.world` in a tick.
- `tools/build-web.sh`: the linker's work is kept once for the whole machine (`~/.cache/bones/lto`, at most 2 GB; `BONES_LTO_CACHE=DIR` puts it elsewhere). A game that was built before, in whatever checkout, is linked with 0.4 instead of 50 to 90 seconds of processor, to the same bytes.
- `tools/test.sh --changed` after a line in one game takes 40 seconds instead of 5 to 7 minutes: a suite does that game alone, or nothing. `--quick` is for after each edit: the tests of the packages that you edited, types and what is written wrong, in seconds.
- What passed for one assistant counts for all of the machine: the name of the session is no longer part of a kept pass.
- A new suite `places` opens every place of the example games for a third of a second, without a graphics card. A place that fell over at its first picture (the portraits of `show_styles`) was seen by no suite.
- `tools/test/faults.mjs PACKAGE` plants faults in a package, one at a time, and writes down which tests notice; `tools/test/faults-table.mjs` makes tables of it. Clothes on every build in every move are tried with `--fresh` only; a short form with the hardest builds and moves always runs.
- More long cases are tried with `--fresh` only: people on foot, half of the moves inside clothes, the knight's steel, 12 of 16 rows of dungeons. No planted fault was noticed by them alone. Five old repairs of low-poly clothes have quick tests of their own now.
- The web site loads 313 KB on a phone before the first tap instead of 480, and about 3 MB instead of 7 to 10 when all of it is read.
- `mixer`: finished sounds and the notes of songs are kept in 16 bit instead of 32: half the memory (60 sounds: 24 MB instead of 48, a song 4.5 to 10 MB instead of 9 to 20).
- In browsers and in tools that run in Node, jobs on several threads that make and drop many small lists no longer wait for each other's memory: `sculpt look` with maps of 1024 on eight threads takes 22 s in place of 45 to 57. Games of ours are as fast as before; `game.wasm` is 1 kB larger, and each helper keeps at most half a megabyte.
- `tools/bones` builds a program again only after an edit in a package that it is made of. An edit elsewhere in the engine no longer costs a build before the next picture, sound or model.
- Sessions and games in one checkout are built side by side by `tools/bones build`, natively and for the browser, no longer one after the other.
- A second checkout on a machine is ready in a second: `tools/fetch-native.sh` keeps what it fetched and built in `~/.cache/bones/native` and copies it from there (0.1 s in place of a minute). `tools/worktree.sh NAME [FROM]` makes a worktree with everything in it.
- The first `check` and the first build in a new checkout begin with what the nearest checkout on the machine has built already: `tools/blood` copies the compiler's store of that one. Everything checked in 9 s in place of 50, a first game built in 3 s in place of 11 to 24.
- An edit of a scene, a screen, a move, a sound or an effect builds no program any more: the next picture natively begins at once, the browser build takes over the file in 0.2 s.
- `tools/bones go` and `go --web`: check, tests and builds run at the same time, the browser plays while the best run is drawn natively, and the picture is taken as soon as that run is known. The pages load while the way is still looked for, and who looks for it needs no graphics card. After a changed line the builds take seconds, not a minute.
- `tools/blood`: where many compile at once, a slot that becomes free goes first to a check, a quick build or the tests of a game. Beside three test batteries the builds after an edit began after 6 s, not after 55. No more compilers run at once than before.
- `tools/bones check` and `test`: each has a store of the compiler for itself, so that after an edit only what it touched is looked at again, also when both are asked in turn.
- `tools/bones playtest --web`, `go --web` and every picture of a browser build after a longer play: ticks that nobody sees are played as fast as the browser can, not one for each picture of the screen. A minute of play takes three seconds.
- After the first time only what changed goes to a phone. Android: the new program or the changed files are laid beside the app, which is neither signed nor installed again, so what the phone has compiled of its shaders stays. iPhone: changed files are copied alone, and a changed program is linked and signed without starting Xcode. Where a phone or Xcode refuses that, the whole app goes there as before.
- Levels worked out beforehand, icons and resources of an app are made again only when something they are made of has changed.
- A page on a phone that stands as it should is not loaded again when nothing was edited.
- A start on an iPhone asks the phone while the game is built, and once where it asked five or six times, one after the other.
- `phone play` on Android no longer waits three seconds after a start: it asks the game whether it plays.
- Android apps keep what the driver has compiled of their shaders from one start to the next, in their own `code_cache`. The log says at the first picture how many pipelines there were, how long the driver took and how much was kept.
- `tools/bones screenshot --web`, `playtest --web` and `go --web`: a page draws at most 60 pictures a second, and the last stretch of a run, after its last key, was played at that pace though nobody saw it. Now only the 24 ticks before the picture are: a run of 43 s to its picture in 2 s in place of 8.
- A page that a tool holds rests between two steps. It drew the same picture over and over before, and took half a core and the graphics card from the pages beside it. What moves with each drawn frame, as clouds do, now stands at the same place in the picture of the same moment.
- `tools/bones go --web`: play begins as soon as the native program is built, not when the browser build is there too, and the pages load as soon as that is. On a laptop of four cores `go start_third --web` after one changed line takes 43 s in place of 56. `go` without `--web` takes 25 s there, in place of 37.
- `tools/bones go`: the end of the playtest could end the game that was loaded for the last picture, and it loaded once more.
- `tools/bones playtest` and `go`: a game loads in its first tick, a level for seconds, and the playtester let its copies do that one after the other. Now all load at once, at the start, and the game for the last picture loads while the others play. The best run is drawn while the game is watched and disturbed, and what is drawn again goes back in the same process. `start_third` on four cores: 5 to 8 s of play in place of 16, with the browser 11 to 14.
- What a build bakes beforehand (levels, things to wear, lips of recordings) is kept in `build/cache/bake` and taken again as long as nothing that goes into it changed: 0.1 s in place of 1.7, and in place of half a minute where the baking program has to be built first. `BONES_BAKE=new` bakes anew.
- Scenes draw houses, things made from recipes, round `mesh` blocks, the ground and paths plainer the farther away they are, in the picture and in every shadow map. Nothing has to be set, and near by nothing changes. Triangles in a picture and in all its shadow maps together: start_third 2.26 to 1.09 million, start_first 1.37 to 0.93, start_world 2.22 to 1.57, start_party 0.63 to 0.43. The baked scenes of a build are larger for it, by 50 to 360 kB. How far things keep their detail is `Batch.detail`, as before.
- A shadow map rests while only things move that are out of its reach. Before, a coin that turned at the other end of a village had every map drawn again in every picture.
- A browser build is one game file for both visits. Up to now the second visit, which may use several threads, downloaded another file as large as the first. `game.threads.wasm` is gone; `game.wasm` runs on one thread and on several. Building a game for browsers takes one link instead of two.
- A game with people whose title shows none no longer stops when the first one comes: their shaders are asked for once the title stands. In `start_world` the seven people of the hill are made there, too, and the page made no shader for people after "Play" any more. A game without people asks for nothing.
- The shadow maps of lamps rest beside smoke, a camp fire and small debris. One torch, camp fire or dust devil had every lamp's map in the scene drawn in every picture. Standing in `start_world` it is 5 maps in a picture where it was 12, in `start_top` 3 where it was 11, in `start_click` 9 where it was 12. No picture changes.

### Fixed
- `kit.Level.hides` and `Level.sees` count the shut door of a house, as they always said.
- `start_top` and `start_click`: no bite and no blow goes through a wall or a shut door.
- An app on Android could end when somebody left it with the home button, most often once it had run for a while. Android now waits for the moment in which the game lets go of its window before it takes it away, so leaving and coming back works at any time.
- A game on Android that is left while it still opens waits for its window and opens when the player is back.
- `tools/bench-start.mjs` stopped at once with every game that has letters of its own.
- The page of a game no longer asks for `favicon.ico`, which was missing at every visit.
- On Windows, of several commands that start at the same moment in one session none fails any more with `EPERM` for `by.json`.
- `tools/bones world many`: a hall with something in its middle and piers around it counted as a place nobody gets to with `--body no`. It looks at nine spots of a room now, not five.
- `show_players`: names over the figures no longer slide under the list at the left, the pause button or the box below, where they were cut on a phone held across. A name moves beside or below what lies over the picture, and a figure whose head is under it has none.
- `scene`: an edit of a scene keeps the spaces, the order, the comments and the kind of line end of the line that it changes, and of added lines. A comment with an empty line below it stays when the thing under it is removed.
- `mat.Painter.set`: a value is cut only where the parameter has an `@range`; one without is free, as its page says.
- `vfx`: smoke and dust had hard edges at the side of the picture while the camera turned, in frames of one scene pass.
- `vfx`: dust close to somebody who moves was missing where that one had stood a moment before, in frames of one scene pass.
- `model.lods_apart` makes coarser levels of a model without vertex colours or without texture coordinates too. It stopped the program there.
- Models in levels, and those of `model export --light`, are no longer dark all along where only their ends lie in shade: the planks of a chest, the sides of a bookshelf. The quick bake asked for shade at corners alone; it now cuts long edges where shade changes, in 3 % more triangles over the library, for 6 % more rays. `model.Bake.coarse` is that way of cutting, and `--shade corners` the old one.
- `model export` with levels no longer ends with `CHANGED on the way: normals` for a shape that had a sliver without width: thinned out, that got a normal of no length. Where something does change it says by how much.
- A coarser level that has nothing left of a part says which one, and that `keep` holds it. Empty meshes no longer get into the file.
- An atlas is solid everywhere. Between its pieces it was see-through, and programs that pack pictures lost the colour there.
- `sculpt export` says in its last line how many things of the text are not in the file.
- `cast.adopt`: lids of a file with our joints close exactly, by its own eyes and not by a usual measure; and one that has the shapes of face capture beside the joints is no longer moved by both.
- A head with eyes of its own that is worn (`= file sage.glb`, slot `head`) fits whoever wears it, low-poly people too: it is made as large as their head, its eyes stand where theirs turn, and its lids close all the way.
- The eyeball sinks 1.3 mm in a blink, so that no iris shows through the lid of somebody who looks up.
- Browser builds of games with many copies of a fine mesh had no list of shaders for a phone's first visit, and the build said `web-first.mjs: unreachable`: their first picture came later than it could.
- `bones playtest GAME --web` without `npm ci` says so at once, not after the native build.
- The playtester no longer takes a key that puts the player at the start for walking, and so does not ask the left stick to do the same ("dead gamepad control" in show_players).
- `bones playtest` says so when a goal has a marker but the game does not tell where the player is (`agent.player`). It said that there was no marker. In a browser it no longer asks for `agent.rewind`, which cannot help there.
- In a browser `bones go` and `bones playtest` no longer end with "nothing in it has read what tools ask for" when a game takes more than 10 s to load, as it does with several pages at once on Windows. `bones go` says into a file, too, what it is doing.
- On Windows a game that `bones run` keeps open stays open, too, when the tools of another Bones started that one.
- A player's no in one tab or window now stops the others too, with all that waits and is under way. A no that cannot be written down, as on a full disk, is written again until it stands, and nothing leaves meanwhile.
- A graphics card that went away was told to nobody. It is now a fault of the card and a game that broke off.
- On Linux and Android a site that hung up in the middle of a letter could end the game, where an older libcurl leaves the writing to OpenSSL.
- `bones phone`: an address in the TELLS of a package that the game is built on counts, and a TELLS that cannot be read before the game runs is named; the check no longer says then that no data is collected.
- `bones telemetry read` and `bones run --tell` show signs that would steer a terminal instead of sending them to it.
- A new event named `yes` or `always` is asked about like any other.
- On an iPhone's first visit a game that begins elsewhere than it was built with, as from a saved game, could wait six seconds and more for its first picture.
- Safari and Firefox: effects could stay away for the rest of a visit when a shader was given back that a part had joined before its turn.
- In a browser a damaged list of first shaders (`game.first`) no longer keeps pipelines from being made, and is no longer remembered; a hidden tab rests once its connections are closed.
- A shader of your own may call `bones_light_plain` again, as in 0.9. Its name is now `bones_light_short`.
- Trees and bushes no longer draw in the way that can hang the graphics card of an iPhone 15 Pro or a Mac with an M3 in Safari before 27.3 (WebKit bug 321876). There a game with plants could stop the whole device.
- Menus take the button that a finger came down on. The first finger on a phone's title could press the button beside it, for the title changed under it from its form for keys to that for fingers. A phone or tablet in a browser is also known as one before the first touch.
- On touch screens boxes of your game at the upper edge stand below the pause button when it would cover them.
- A theme that names `accent` and not `accent2` has its accent in sliders, tabs and bars, too, and no longer the violet of the standard look.
- `kit.Kit.keys("walk")` says that there is no such control, and which there are; it was an empty text and silence.
- `kit.Kit.model`: a recipe with `style art=low-poly` finds the style by itself, among the game's own and in the library, as in a scene. Builds for the browser and packed games carry the styles that the code of a game names.
- `bones api` with more than 20 names says which ones it did not answer.
- Browser builds made on Windows keep everything that the files in `assets` ask for. They looked for `/assets/` in paths with `\`, so a game whose recipes name an art style came out as `DELIVERY` without any of these models.
- `tools/build-web.sh` ends with an error that names the art style and the recipe when the finished game would not hold a style it asks for. Before, only the console of the player said so.
- `tools/bake.sh` says in one sentence that a computer without C headers bakes no levels, and that the game is whole all the same.
- `kit`: a key, button, wheel or finger is heard in a picture that a tool leaves out, also where a game asks behind `drawing`. That picture is drawn now; before, only games with screens from files had this.
- `kit`: the hero's camera looks past a lamp post, a rail or a rope instead of jumping close to the player.
- `Kit.bind` says so when it is given a key that no action can have. The control was dead without a word.
- `kit`: clothes and armour from a file with levels of detail are whole from far away too when its levels number their joints differently. They were torn before. A level without joints is told by name; it stopped the game.
- `geo.Heights.ray` meets the very triangles that `Heights.mesh` draws. Before, a click at a flat angle ended beside what one sees, by metres on steep ground. It is also quicker. The normal of the hit is the smooth one, as before.
- `nav.Mesh.nearest`, `random` and paths no longer end on islands that nobody can reach, once the world says where people come from: `world.entrance(point)`.
- An empty flying game (`bones new NAME --kind flight --empty`) took gigabytes as soon as it was tested, and was killed on machines of 16 GB. Each copy that a playtest keeps of a game held the ways of the whole land.
- A playtest under Linux keeps fewer copies of a game while less than 3 GB of memory are free.
- A browser build with a linker that is too old, such as the LLD 18 of Ubuntu 24.04, says so and names the version to take. It ended with `unknown argument: --allow-multiple-definition`.
- `model.lods`, `model.lods_apart` and `model.reduce_mesh`: far forms of a model with baked shade are as bright as the model near by, and of the same colour. Thinning keeps the corners of a face, where shade is deepest, and gives up its light middle: at 5 % of the triangles a tower was half as bright, a shovel lost 29 %. Each part that is left now has the mean colour that it had. The same numbers of triangles stay; files with `--lods` have other colours in their far levels, and working them out takes 1.7 times as long: 80 instead of 47 ms for three levels of an average model of the library. Two things remain: a part so thin that a level loses it takes its colour along (`keep` on its line holds it), and shade hidden under a band that lies close on a surface still shows in the far form, as on the traffic cone.
- `ui`: a `<` that begins no tag, as in "3 < 10 left", counts as the sign that is drawn. `Ui.dialogue` took what followed it for a tag: it offered the answers before the sentence stood there, and with reduced motion the rest of the sentence never came.
- `gfx`: on a phone with a Mali card every second row or column of the 3D picture could stay black for seconds, and clouds could stand before hills and trees in every second column along the horizon. The last passes and the copy of the scene's depth no longer begin from black; with that it was not seen again. Why it happens is not known.
- `terrain`: where the processor draws, the ground was black wherever one kind of it covered everything.
- Where a browser gives no times of the graphics card, as with WebGL2, the size of the picture changes about a third as often, and a page that waits for the card is no longer taken for slow code.
- On a Mac control and click is the right mouse button, natively and in browsers. Not while the game holds the mouse: there control may be the key to crouch.
- In browsers on a Mac a key stays pressed no longer when it was let go of while Command was down.
- Firefox was silent for a whole visit now and then: when the player clicked before the sound was ready, on a page with several threads and the game in a worker. That holds for Firefox on every system.
- `tools/bones api --find "load a level from a file"` names `kit.Level.open` first.
- `cast.adopt`: a file whose finger joints are called `fingers` or `curl`, as Bones writes them, comes back with all fingers. The middle one stayed straight.
- `cast.adopt`: the brows of a figure that Bones wrote no longer swing like a tail.
- `cast.adopt`: the skirt and the cloak of a figure that Bones wrote come back on the joints they left with. A ranger had 197 joints instead of 141, over the limit, and its cloak swung like a tail.
- A person who bends, crouches or sits down leans back as far as the lap needs, and keeps the forearms above a skirt that lies on the knees. Belly and thighs went into each other there, and with them whatever was worn between: a shirt came 23 mm through a vest in `pick_up`, trousers 43 mm in `stand_up`. Such moves look a little more upright now, most of all on heavy people.
- `bones character check`: works on a figure from a file, where it crashed, and says what it cannot know of one.
- `bones character sheet --view top` and `behind`: show a person from above and from behind. Both showed the front.
- `anim.describe`: a word that belongs to another part of the body says to which.
- Painted people: an open mouth is dark inside. Skin filled it.
- `Anim.mirrored` and `Anim.retargeted` keep what a move says about standing still.
- `bones character check --move`: a name that no move has is a fault. It said "no faults".
- What is wrong with a pipeline that a thread makes is told with one of the next pictures, also when nothing draws with it.
- `bones phone install --full` always installs the whole package. Before, it could lay a new program beside an older app, which came back when the app's data were cleared.
- `bones phone install` sees that the app's data were cleared on the phone, and installs the app again instead of saying that nothing had changed.
- A game in a folder of its own keeps what the linker of its browser build remembers in its own `build/`. It went into the folder of the engine, or was lost where nobody may write there, and the next build took longer.
- `anim.Spring`, and the cloth and arms of `cast` characters: they swing alike at 30, 60 and 144 pictures a second.
- `logic.Quests`: a goal put in front of one that was met no longer pays that one's reward a second time, and one put behind the last no longer makes a finished quest unfinished.
- `logic.Talk`: a talk that was saved half way goes on behind the words said last, also when lines were put in front of them. It repeated a line, and paid its effect twice.
- `logic.Facts`: `gold += 1` does something beyond 16,777,216.
- The example for a talk greets once: `[met]` stands above the line that sets `met`. If you copied it, turn the two lines round.
- `residents`: whoever speaks gets words or a nod, never both and never neither. Until now a slow thinker's words came after the habit's, nods came for people who then got words, and an answer without words, a refused or a late one left them without a sign or waiting for five seconds.
- `kit.Level`: nobody is locked in any more in the corner between a door that opened inwards, the wall and a chest.
- In Safari small things could be missing for good after a game had loaded: an index buffer that many meshes share turned to zeros after it was written to again. The page now writes what is new into a fresh copy there.
- `sculpt look --clip "die 1"` shows the last moment of a clip of one second, not its first.
- `sculpt`: numbers put into a text are written `12` and `0`, not `12.0` and `-0.0`, and a wrong name of a joint is told the nearest one also where it stands on both sides.
- `sculpt`: a corner of an inset or another rim could slide along the face beside it when the finished mesh was made light, and the mesh lay folded onto itself. Such a part is now made once more with rims that keep their place, and what is still folded is told with its place, its line and what helps.
- `sculpt`: `scale=` moves joints, stances and what they carry with the mesh. Before only the mesh grew or shrank.
- `sculpt`: all levels of a piece of clothing have the same joints; a far level that had lost a finger had fewer, and its numbers meant others.
- `sculpt`: a far level that is left out because it would save next to nothing is told. It was left out in silence.
- `sculpt`: stones that lie on the ground beside a thing are no longer called a fault.
- `sculpt`: `hold` says which of its keys is missing.
- `model`: in the pictures of a clip the floor stays where the model stands at rest. It was drawn under the lowest point of each moment, so that nobody ever jumped or sank.
- `tools/bones world many`: on two storeys it said "one sees out of the level" where nobody does. The eye stands on the floor and on stairs now, no more in the air between them; the pictures of start, goal and best view do so, too.
- `realm`: after a server that was killed, players are back about a second after the next one listens. It says that it does not know them; until now they waited six seconds.
- `realm`: when two logins of one account cross on the way, the newer one stays.
- `realm`: a ban or a role for a guest, which does nothing, says so in the server's log.
- `start_world`: everybody's place is kept once a second, not only when they leave.
- The web site: on an iPhone with a Safari before 27.3, Isles and Dogfight show their film. A fault of WebKit (321876) can hang the graphics card of an iPhone 15 Pro or newer where many plants are drawn; nobody has seen it with Bones. `?demo=light` in the address plays them all the same.
- The web site: on a phone, demos again know that there are fingers. 0.10 takes no `TOUCH` from an address, so the page of a demo says it itself.
- Browser games are a little larger than with 0.9.0, for what is new in them: `start_tiles` 1668 kB instead of 1592, `start_third` 8220 instead of 8030, both built with the same Blood and before the server packs them. What they do not use stays out. What reads the lips from recorded speech and decodes long sounds, 167 kB, is only in games that use `add_stream`, `add_speech`, `Kit.say` or `Kit.speaker`.
- Two new parts that a game without them leaves out: what reads tunes written as text (84 kB), and roofs and walls that open round the hero (`Kit.reveal`, 15 kB). Nothing has to be said for it: the code, the scenes and the names of the files tell.
- A page on an iPhone took ever more memory while the size of its picture was found, 280 MB more over five steps, and a phone closes pages that take too much. The old pictures now go at once. Nothing to do.
- `bones api TYPE` shows every call of a type, also one that so far only the engine uses: `nav.Spot.found` was missing. `bones api --find "turn from three axes"` finds `anim.quat_of`.
- The check of a model no longer takes a name such as `lamp_post` for a lamp, nor parts of two different shapes for namesakes.
- A file that a program does not find is told with the places where it was looked for, and with what to do when `BONES_ASSETS` is not set.
- `theme: "auto"` waits in a browser for the light of the first scene when a tool looks on, as it does for a player.
- Starter `world`: a player stands at the gate from the first picture on, no longer in the middle of the hill until the server answers.
- A car with the handbrake pulled no longer drives backwards against it when the brake pedal is pressed too. In the starter `race` the speedometer showed 3 km/h on the grid.
- `mixer`: instruments with `wide` no longer click at the start of a note.
- `bones sound analyse`: a loop that is louder on one side of its seam than on the other is found.
- `space`: a game with `stars`, `planet` or another block of space no longer hangs at its first picture where nothing is drawn (`BONES_DRAW=0`), so `bones playtest` of it ends.
- A control that is bound after `Kit.ready` gets the key that the player once chose for it. Before, the choice was saved but not read.
- `realm`: in the numbers of `--stats`, what a player by WebSocket had lost moved over to UDP once their connection broke.
- `tools/bones build` and all that starts a game see an edit in a package beside it, as `games/start_coop_api` of `start_coop`. Before, the old program ran.
- `tools/blood` lets the compiler's cache grow to half of the free disk, at most 200 GB, no longer to 40: above that the compiler threw away what other checkouts had built, and quick builds took minutes.
- A command without `BONES_SESSION` goes on in the session that the same assistant has used in this checkout, no longer in `main` in silence. Two assistants in one session are told so.
- `BONES_STORE` also holds for `tools/bones check` and `tools/bones test`, and for every `tools/blood` with an option before its verb.
- A package that does not load stops only what needs it. Before, a half-written file, a broken `package.blood` or a package that names a game with a `main` in its `deps` stopped every check, build and test of the checkout. Now `tools/blood check`, `test` and `build` of one package, and `tools/build-web.sh`, leave out what that package does not need, say so in one line and go on, in a copy with only its own packages.
- `tools/bones check` is quick after an edit also in a checkout beside others: 0.2 s of the processor in place of 15. Its store of the compiler began as a copy of a neighbour's, and a copied one looks at everything again each time.
- `tools/bones go`: where the playtest had to play with `CALM=1`, the picture shows that run and no longer the same keys without it.
- `phone picture` and `play` on Android filmed and touched whatever the phone showed, also when the game did not run. Now nothing is touched or kept unless the game is in front, before and after the picture. In Safari on an iPhone only the page is filmed, without the tabs round it.
- `phone picture` and `play` with `--web` on Android took the page for being in front while the home screen lay over Chrome. Now the phone itself is asked: Chrome is brought to the front first, and if it does not come, nothing is touched or filmed.
- An iPhone that answers Xcode slowly, as it often does right after a stop, is waited for up to a minute instead of 30 seconds, and the command says that it waits. The advice after that begins with waiting half a minute and trying again, before the cable.
- `phone log --web` gave lines from a worker the time of the worker's own clock. All lines now count from the opening of the page.
- Linux with Wayland: the window of a native game stands as soon as the graphics card is open, in a plain dark colour, and no longer only when the game has loaded. `start_third` showed nothing for 4 s and now for 0.4 s.
- Closing the window of a native game while it loads ends it, and the desktop gets its answers meanwhile. Before, nobody read either until the first picture.
- `ui`, `kit`: a browser game stopped when a second screen file with `look=` was shown for the first time: while the file was on its way, `look` drew the parts of the screen before.
- `bones check` no longer calls the lists of a screen unknown when it is shown with what a function returns, `show(.., "hand", cards())`.
- `start_blocks` keeps the settings that a player saved: sound, size of the text, theme and keys. It was the only starter that never called `k.ready()`.
- `ui`: with larger text the word on a button with an icon, such as "Resume" in the pause menu, no longer runs into the key shown beside it.
- `ui`: letters and a click or Tab that come in one picture go each to the field the player was in. Up to now a slow picture put them into the wrong one, or into both.
- `bones ui look` and `check` show and measure the letters of the themes. The three ready screens `shop`, `wardrobe` and `bag` are in order in every theme at 150 %, and `shop` and `wardrobe` in the theme Arcade also at 100 %.
- `ui.Ui.check` measures faces made of points as they were drawn.
- `.ui`: `w=` and `h=` work on every part that can have a size, `fill` too; where a part takes none, the check says so. A size given by the game may be above 1000.
- `ui`: numbers and single words no longer break in the middle beside something wide: what has more room gives first.
- `.ui`: a line of a list with one of two `option` shown by `if` keeps its whole width. The text of `empty=` has the width of the grid.
- `ui.Ui.over` outside any box counts from the corner of the screen, not from its middle.
- `ui.Ui.shows` tells all words that are drawn, also while the next frame is being made, and calls a place of a grid by what lies in it instead of `slot`.
- `bones check`: a field and a list of one name are no longer taken for each other, and a name that the code asks for in a loop does not make others count as never asked.
- A browser takes the graphics card away from a page now and then, above all on phones, and Safari gives it no other. The game now gets one last frame in which it hears `app.EV_BLUR`, as when the player leaves, and can save; then the page loads itself again and comes back plainer. If that happens twice within ten minutes it says so instead.
- Firefox tells late that a picture is done unless it is asked; now the page asks, and the answer comes after 3 ms instead of 100. A game whose pictures take longer than one beat of the screen stood still for a tenth of a second again and again, and one that talks to others showed about 25 pictures a second for its first half minute.
- Without WebGPU, 3D games start on phones with Mali graphics. Their driver refused every shader with an array written in one go, such as `array(a, b, c)` in WGSL, and the page said that the browser was too old. The translator now fills such arrays value by value, in the shaders of your own game as well: nothing has to be written differently.
- Where the headers of the C library are missing, `bones build` and `bones test` say so. Before, they said that the graphics driver and the window library were missing, also when both were there.
- On a Windows PC reached over SSH or from a service, with nobody signed in at its screen, `tools/bones screenshot --web`, `playtest --web` and `page.screenshot` of a script with `visit` show the game. The browser leaves a WebGPU canvas out there, and the picture was black.
- Windows: a browser build no longer needs Microsoft's SDK. Blood, LLVM, Node and Git for Windows are enough.
- Windows: `tools/bones model`, `sculpt`, `mat`, `sound`, `sprite`, `style`, `level`, `world`, `scene check` and all else that opens no window need neither Microsoft's SDK nor the fetched libraries any more: they run as WebAssembly in Node, on all cores. So `check GAME` reads the recipes of a game there too.
- Windows: a recipe with `use` finds its files, and `scene view`, `scene export` and `seq` find the scene. `kit.Kit.path` takes `C:/…` and `C:\…` for full paths.
- `model` asks for the fetched libraries on no system any more: it is linked without them.
- `scene view` fails when the scene could not be read, in place of a picture of nothing.

### Security
- `residents`: a visitor whose name was a part of what another had said got that note put before the thinker: "Hanna" what "Hannah" said, and an account called `said` everybody's words. Do you run a server with `--thinker`? Update.

### Known limits
- A grand level with a gate to a landscape has no open courts: they are roofed.
- With `breaks=yes` the gallery of a round great hall is left out.
- Where two things have a face in exactly the same plane, the one that is drawn first shows, and that can now be the other one, or change as the camera moves. Move one of them by a millimetre.
- A head with eyes of its own is refused to low-poly people with few joints in the face (`body bones=few`, as townspeople such as `baker-1` have): its eyes would stay half open. The message names what helps: `bones=all`, `look painted` or `look real`.
- `plat.Ask` on Linux needs the player's libcurl (`libcurl.so.4`), which nearly every desktop has; without it `why()` says so. Tried on Linux, natively on Windows, in Chromium, and on one Android phone, in Chrome and as an app. Nobody has tried it on an iPhone as an app.
- In a browser another site than the page's own has to allow the page (CORS), and a certificate that is refused looks like a site that cannot be reached.
- `kit.Ground` leaves out what does not stay where it is: doors, people, cars, what scripts move and what physics carries.
- A house with `breaks=yes` stands in `kit.Ground` as its walls, whole.
- On a level wider than 1,200 m the ways are worked out on a grid of 1 m where nothing stands, near everything else on 25 cm as before. Wider than 4,800 m the coarse grid grows with the land, to 2.5 m. A level wider than 12 km has no ways of its own, and the log says so: keep a `nav.Mesh.open` round whoever walks there.
- `residents`: what a resident does can still give away what a visitor told it, and an answer to a visitor is heard by all who stand near, unless your game sends it to `Word.to` alone. A thinker with a memory of its own can carry words from one note to another.
- `realm`: the warning about threads that a signal would kill exists on Linux only.
- The last letter is a good try, no promise: a phone's system may end an app without a word, a browser that is killed sends nothing, and Firefox was seen to end a page in the middle of its farewell when its tab was closed (leaving for another page works there). What must not be lost is better sent now and then, and when `away()` turns 1.
- Tried on Linux, in Chromium, by hand in Firefox 162, and on one iPhone (the web view of an app) and one Android phone (Chrome and an app); not in Safari itself, on macOS or on Windows.
- `ui.minimap` has no marks of its own.

## [0.9.0] - 2026-12-29

Bones 0.9 brings games to iPhone and Android, gives people faces, and makes a screen, a film or a suit of armour a matter of a few lines.

**Your game as an app**
- `tools/bones phone` makes an app for iPhone, iPad and Android from any game, tries it in the simulator, films it, and writes the file for the shop. You do the upload. Tried in simulator and emulator, and on one real Android phone: flat games are fast there, a 3D starter reaches only 5 pictures a second.
- The interface keeps clear of notch and home bar, "back" does what people expect, and text fields bring up the keyboard only when they are used.

**People, animals and fine models**
- Low-poly people have new heads, faces, hair and bodies. Child and old, strong and slim are told apart from afar, and moods can be read. Animals are new too.
- `tools/bones sculpt`: finely detailed figures, ships and buildings from a text, as a light model with painted maps. They stand by one word, `stance ease`, and `cloth loose` lets a coat fall and fold by itself. Fine models of other programs keep their own skeleton, clips and relief.
- Clothes, armour and weapons change while the game runs: `hero.equip(mut g.k, "steel helmet")`. A window for it is ready to take.
- `style art=low-poly` builds models with few faces, about a quarter of what they had.

**More to show**
- Special effects are redone, look right in every art style, and now show in browsers without WebGPU too. `k.hit("heavy", …)` makes a blow felt with one call.
- Films: `k.roll("intro.mp4")` in browsers, on Windows, macOS, Linux and phones, or on a television in the scene.
- Planets, moons, rings and nebulae from a few words: `planet earthlike seed=4 clouds=0.5`.
- Levels, dungeons, villages and castles differ in kind and not only in detail, one can walk into every room, and a tool says what is dull about them.

**Screens as text files**
- An inventory, a shop, a skill tree, abilities with waiting times, bars over foes: a `.ui` file and one line of code, for mouse, touch, keys and gamepad. `tools/bones ui add my_game bag`.

**Playing together**
- Shots are judged by what the shooter saw. What only some players may know is sent only to them.
- Browsers get a direct line to the server by themselves, so a lost packet holds nothing up.
- A server writes down a session and plays it again to the tick where something went wrong.

**Easier for language models**
- `bones go` checks, tests, plays and photographs a game in one call. The page a model reads first is less than half as long, and answers name the line to write.

**What you have to do**
- `git pull`, `tools/fetch-native.sh`, then build your game again. Upload all files of a build together. The compiler is Blood 0.0.26 now and comes by itself.
- `package.blood` of your game needs a line more: Blood wants every package named whose types you touch. `tools/bones check` says which; mostly it is `Dep { name: "input" }`, with people also `Dep { name: "figure", caps: [.Scheduler] }`.
- A server's world from 0.8 is brought over once with `realm-data`: [how](engine/realm/README.md#the-tool-toolsrealm-data).
- Record replays again, and raise `version` in `RoomDesc` and `RealmDesc`: 0.8 and 0.9 do not go together.
- A seed gives another level, dungeon, village and castle than in 0.8. Count seeds in old saves as gone.
- Look at your people once: `drawn as=0.8` in a recipe keeps the earlier body, face and hair.
- If you made normal maps by the look of Bones' own, turn their green round: green says up now, as in glTF.
- Exported people face +Z now, as other programs expect.

**How fast it is**
- The untouched starters start as fast as with 0.8.0 and cost the graphics card the same. Eight of twelve are smaller to download, by up to 7 %, four larger, by up to 6 %.
- Browsers without WebGPU: the graphics card needs about half. The game runs in a worker there too, in Chrome and Edge.
- Physics takes a quarter to a half less time than in 0.8. On one thread no engine that is released for browsers was faster in any of our scenes on an M5 Max, and one of them in one scene of 20 on a PC with Linux. The slowest single ticks are still behind in a few.
- Safari 26.2 on a Mac runs games on four threads again.

**Repaired**: flickering shadows near lamps, a night that began too bright, surfaces that fought each other on castles, houses and in dungeons.

**What it cannot do**: consoles. 3D is too slow on the one real Android phone we tried; on an iPhone only two games were tried, and films on no phone. The faces of fine figures do not move. Browsers without WebGPU go without fluids and bounced light, and have fewer particles. The [list](skills/bones/references/limits.md).

### Changed
- This version is made for Blood 0.0.26, which comes by itself. A project in a folder of its own: `blood toolchain use 0.0.26` there, then `blood pkg lock` and `blood pkg fetch`.
- Blood 0.0.26 refuses a package that uses the types of another one without naming it in `deps`, even where they come through a third: `k.actions.pressed("jump")` belongs to `input`. The message names the line to add, and new games have it.
- Blood 0.0.26 refuses `provide { rhi.Host }` in the `main` of a package that another one lists in its `deps`. If one of your games is also a library for a second one, put what they share into a package without a `main`. In Bones that gave these programs new names: `plaza_server.main` (was `realm_demo.server.main`), `zone_server.main`, `thinker.main` (was `residents.thinker.main`), `recorder.main`, `data_check.main`, `model_bench.main`, `start_world.day.main` (was `residents_day.main`), `dogfight.write_land.main`. The commands of `tools/bones` are the same.
- `realm`: the folder of a world has format 2. One written by 0.8 or older is refused and left as it is; `realm-data export` of the old version and `realm-data import` of this one bring it over ([how](engine/realm/README.md#the-tool-toolsrealm-data)).
- `logic.Queue`, `logic.Sequence`, and `logic.State` for lists and options: what they hold must own what it reaches (`std.Storable`), as all plain structs do. Only a generic function of your own over `logic.State` needs `T: logic.State + std.Storable`.
- `cast`: animals have legs that carry and heads that are seen: in flat planes about a quarter to a third as thick as the trunk is deep (a sixth before), in painted and real a part of that. A fox is low and long with a tail nearly as large as its trunk, a cat small and round-headed with its tail up, an eagle upright on feathered legs; a dragon has a deep chest, a heavy head and wings that stand over its back. Ruffs, manes, cheeks and tails are masses with a torn hem instead of loose blades. Animals of existing games change by themselves; `drawn as=0.8` keeps the earlier body.

- `cast.described`: seeds other than 1 give animals of one kind that differ in build, ears, tail and coat, no longer by 6 % of size; the numbers stand in the recipe. Seed 1 is the plain kind.
- `bones character describe`: a creature that is not there (snake, shark, an unknown word alone) is refused with the nearest that is, instead of a stranger with "not used". Programs find this in `Told.refused` and still get a recipe.
- `cast`: spots and rosettes in flat planes are patches on the skin instead of whole planes in another colour.
- `look facet`: people have new bodies, built of few large planes: `strong`, `slim`, `lanky`, `heavy`, `stout`, `curvy`, children of any age and the old are told apart by their outline alone. Limbs are thick where muscles are, the shoulder lies over its joint, shirts and coats hang from the body. Recipes stay as they are and total heights are the same; hands and shoulders of some builds are a few centimetres elsewhere (a strong person's shoulders 6 cm farther out on each side). `drawn as=0.8` keeps the old body, face and hair to the last bit.
- `gfx`: green says up in every normal map, as in glTF. The patterns of `model` recipes (brick, planks, tiles, scales, cloth), printed marks and the ground of `globe` had it the other way round, so that the light
  on their relief came from below: they look different now. A game that made its own maps for `geo.Material.normal_tex` after the look of those turns their green round (255 - green).
- `dungeon`: with `loops` above 0 there is always a way round through entrance and goal, so nobody walks back the way they came; a deeper level has two flights of stairs from storey to storey. `loops: 0` means none at all. A lock may close all doors of a hall together, so that no way leads round it.
- `dungeon`: the goal has a hall of its own, the largest, highest and brightest of the level; rooms come in two or three sizes, some cross-shaped, bent or with piers. In a dead end waits a key or, with `loot`, a chest. Foes stand where one must pass and grow more towards the goal; the room before it is quiet.
- `dungeon`: a seed gives another level than in 0.8. Recipes and saved texts are read as before.
- `rhi.Blend` has one more entry, `Marks`. A style of your own that reads the alpha of the picture itself must use `page_lined(uv)` instead.
- `bones ui add` brings the other files a ready screen needs, and makes the hero a character that can change clothes where the screen asks for it.
- A game that uses none of this grows by 1.3 kB packed, also one that takes mods: a mod brings new pieces to a game that has equipment, and none to one that has not; the log says so. A game that wants them all the same is built with `BONES_WITH="gear crafted" tools/build-web.sh my_game`.
- `Kit.unlearn`, which a game calls when its mods have changed, also reads the list of things to wear again, and makes those from files anew. Where a mod brings another model for a thing, the browser no longer takes the one made ready with the game.
- `look facet`: all hair and beards are new, carved from a few large masses with an outline of their own on every level. Recipes stay as they are. `drawn as=0.8` keeps the old hair.
- `look facet`: `seed N` and `person:N` deal other people than before, face and hair together, ruled by the age and the sex of the recipe. `drawn as=0.8` gives the people of 0.8.
- `look facet`: people have a new head, carved in few large planes that keep the light clean: children, women, men and the old are told apart by the shape of the skull and the jaw, moods and speech read from farther away, and the far levels are the same person. Recipes stay as they are. `drawn as=0.8` keeps the earlier face, hair and `seed` together.
- A low-poly person whose recipe names no `sex`, but a `bust`, has the face of a woman.
- Browser builds of games that name no low-poly person leave out the code for them: `starter`, `start_side` and `start_first` are about half a megabyte smaller. A recipe with `look facet` that such a page gets later is refused with the reason. Code for `drawn as=` stays out in the same way. So does the code for people with the head of an animal and for golems in games that name neither `animal_head` nor `golem`: about 35 KB.
- The same people age by their form: bags, folds, sunken cheeks and jowls come with `age` from 45 on, for women too, and dealt and ready people get them by themselves.
- A low-poly head with a very short neck no longer floats above it.
- Children below 12 have a flat chest in `look facet` and `look painted`, girls and boys the same; it grows until 17. `drawn as=0.8` keeps the old shape.
- Blows have a body and a colour: `hit_impact` and `k.hit("light")`, `"heavy"`, `"critical"` burst in gold and orange, by day too, instead of white sticks, and leave sparks, crumbs and a puff.
- `landing_dust`, `ground_slam` and `k.hit("land")`, `k.hit("slam")` raise one cloud instead of a ring of balls. The dust of grass and earth is lighter, so that a landing is seen on a meadow.
- `sparks`, `hit_flash` and `muzzle_flash` have colour by day, and their lamps light what is near instead of a floor three times as wide as they are.
- `magic_charge` lets go at its end: a ring runs over the floor, ribbons and stars fly out, circle and light fade. Before, it was cut off after a white flash.
- `house_fire` lights the ground, its outline changes all the time and its foot is soft. `critical_hit`, `stardust_trail`, `dust_devil`, `sandstorm` and `candle_flame` are fuller, `level_up_beam` is gold and leaves the floor its colour.
- `show` of `hit_impact`, `landing_dust`, `ground_slam`, `hit_flash`, `pickup_glint` and `magic_charge` lasts until they are over.
- Styles `one-bit` and `woodcut`: fire is paper with a black rim, smoke is dots or cut lines. Before, solid black smoke hid the flame.
- `start_first`: the torch in the hand burns, with the effect `hand_torch.vfx`, instead of three smooth drops of glass.
- Effects of the library and the presets look better, under the same names. Fire is one body of flame with a hot core. Blasts show their shape in the first picture and no longer turn the screen white. Water is a clear film with round drops. Dust, sand, snow and ice hold together as one mass. Glass is clear.
- Lamps of effects are no wider than what shines: sparks, laser hits, slashes and muzzle flashes no longer lay a bright pool on the floor, and fires light what stands round them and not the whole place.
- Rain, snow, waterfalls and paper streamers no longer glow by night; smoke, dust and water take the light of sky and moon instead and stay visible, black smoke too: its shape shows against a dark sky.
- What lasts as long as its effect (`life 1000`: portals, shields, flames, lamps) opens in 0.3 seconds.
- `sword_slash` has the size for a person of 1.7 m.
- "Ice fire" and other cold fires from words keep their flames.
- An effect from words that nobody would see at play distance is made larger before `describe` hands it out, and the line for the game says so.
- Games that name no effect in code or scene leave the words of effects out of the browser build.
- Games whose effects are named in plain words (`small puff of brown dust`), as in all starters, leave the 72 kB that understand what happens out of the browser build. A mod cannot bring them: there it is plain words or a file.
- Effects of water and weather, drawn anew for day, night and distance: `water_fountain` is a body of water that rises, breaks at the top and falls, with drops at its edge and rings where it lands; `water_splash` has a thick pale crown that stands out on grass, by moonlight and in drawn styles; `rain` falls in three depths, fades close to the camera and leaves rings on the ground, as dense over WebGL2 as over WebGPU; `snow_step` throws powder and grains, `blizzard` drives snow along the ground, `lava_bubbles` swell and burst in a crusted pool, `waterfall` is a falling sheet with an uneven lip instead of threads, and `rising_bubbles` come in three sizes and are seen by night.
- `look splash`: the whiter its colour, the less one sees through it, as with foam. Water of a darker colour stays clear.
- `wgsl.wasm`, which only browsers without WebGPU fetch, moves the particles too. It belongs to the same build as `webgl.js` and `host.js`: upload all files of a build together. Where an older one is still kept, the page asks for it anew; if it stays old, the game plays without particles and the console says why.
- Browsers without WebGPU: in Chrome, Edge and their kin the game now runs in a worker of its own, as with WebGPU, so a page that is busy no longer holds its pictures back. Nothing to do; `BONES_WORKER=0` in the address keeps it on the page. Safari stays on the page, and Firefox too unless the address says `BONES_WORKER=1`.
- `bones character export` writes people and animals that face +Z, as glTF files and `bones model export` do; they faced -Z, so other programs saw their backs. Skeleton and clips turn along. If you turned such files by hand, or with `gltf.turn` after `gltf.read`, leave that out for files that you export anew. `cast.adopt`, `kit` and levels take old and new files alike. `Cast.export` and `Creature.export` in code still give models that face -Z: call `gltf.turn` before `gltf.write` when the file is for other programs.
- `start_top`: the knight's blade cuts when it arrives, 4 ticks after the key and no longer with it.
- `start_third`, `start_side` and `start_top` make landings, pick-ups and blows with `k.hit`.
- `gen`: a seed gives another level than in 0.8, also with an old text: rooms get the size the text wants, places on finished land lie far apart with one unbroken road, no piece from the side comes twice running, and ground that nobody can reach becomes the rock, wood or sea beside it. A game that keeps seeds in saves should count those of 0.8 as gone.
- `gen`: `apart=` also keeps away from things of the same name that an earlier line has placed.
- The starters `rogue` and `platform` have new levels: floors with a great hall, two ways round or a short cut, a chest at every dead end; stages that climb, crest or dip, each with a sight drawn by hand, high and low ways and hills over passages. So have the texts `crypt`, `cave`, `isle`, `farm` and `ridge` of `bones level new`.
- `gen`: `place … each` keeps `apart=` as well, and under a side way on planks the ground has a dip: levels from the side differ from those before.
- The starter `platform` and the text `ridge` have no long bare ground any more: a step, a gap or a stone every few columns, narrower secrets, and no two foes in a heap. In `rogue` and `crypt` a chest lies before each door that opens from the other side only. In `crypt` coins lie in the corridors; in `cave` and `isle` the goal is locked, and its key lies in a crystal room or a camp: whoever copied these texts needs a door and a key.
- `bones guide third` (and `first`, `side`) answers with a short page of 10,300 letters; it was one whole game of 23,600. The short page is the empty game that `bones new NAME --kind third --empty` writes, printed whole, so that nobody reads those files again, with the lines for the playtest and the names of sixteen parts. `bones guide third animal door` gives the lines for those parts, each under the function it stands in, 400 to 3,100 letters a part: person, animal, moves, carry, door, rules, sounds, effects, light, words, end, keys, things, land, camera, foes. The whole game they are cut from is `bones guide third --whole`, unchanged, and `node skills/bones/game.mjs third NAME` writes it as before.
- `bones guide`, the list, begins with one line for each kind of game, so that nobody reads two pages to choose one. The first page and the skill name the kinds the same way.
- `bones api kit.Level` and the other types name without a signature only what the short page shows in use. A call that stands in a part of the whole game comes with its signature (`slide`, `talker`, `tagged`, `way`, `height`): nobody may have asked for that part.
- `bones api` with more than three names leaves out an example that only repeats the names of the signature (`l.find(name)`).
- An empty game of the kinds third, first, side, top and click begins `Game.step` with `needs { plat.Plat, std.tasks.Tasks }`. Saving (`logic.save`) needs `plat.Plat`, and adding it cost a failed build.
- `bones new NAME --kind third --empty` (and `first`, `side`) names `bones guide third` as the page that prints its files; it used to ask for the file to be read whole.
- The list of MCP tools is 59,300 letters, it was 62,300: the steps of an input and the settings of a game stand whole at `play` and `run`, and with one line and that name at the five other tools. No tool and no argument is gone.
- `bones guide TOPIC` answers with the topic's own page, and names what stands behind it with its size and its parts: `bones guide gfx "decals"` gives one part of a README alone. The READMEs are no longer glued behind a topic by themselves; `--page 2` and further give everything in order, as before.
- `bones check GAME` tells every mistake of a scene on a line of its own, with its own place, instead of all of them behind the first.
- `bones guide --game NAME "wish"` begins with what this game has for the wish: the line where it sets its music, its sky, its camera, its hero, and what to write there. "it should be night" names the scene's `sun` line and `sky look=night` to write in its place; "play music in the background" finds `song: .Some(mixer.SongDesc …)`. A game that has none is told which line to add where. What the engine has ready comes next, places of the words after it; hits in the engine that share only letters with the wish are gone (`Shaker.play` for music, `shadow` for night). An answer is seldom over 1,500 letters.
- Words of degree and direction (`higher`, `faster`, `too close`, `more`, `fewer`, `bigger`) are no longer searched for: they turn into the setting they mean for the thing beside them, with the way the number goes: "the camera is too close" answers `distance 5.2: a larger number is further away`. A wish of such words alone is asked what it is about.
- `bones playtest GAME`: a goal that has no place of its own, such as "all coins" beside the coins, no longer fails at once with `it has no marker`: it waits until the goals that have a place are played, and is then found reached. Each `pickup` of a scene is still walked to by itself. A goal that stays without a place is told the line to write: `agent.marker("all coins", PLACE)` with the nearest thing that is left. The best run comes with the command that replays it to its end.
- `bones play`, `bones screenshot --play` and `bones playtest --keys` take the same words. A key alone is pressed (`Enter, hold W 2s, Space`), which only `--keys` knew and `play` refused with `"Enter" is not a step`; `shot NAME` among the steps of `screenshot --play` is a picture of that moment. The page playtest names the steps that a real keyboard and mouse cannot do (`look`, `tap`, `type`, a gamepad) as steps of `play`.

- `bones guide "can it play a video?"`: asked as "can it", the calls for what is wished stand beside the statement, or beside its absence: `k.roll("intro.mp4")` for a film from a file, `k.hit("heavy", kit.Hit { pos, dir })` for a blow that is felt, `bones phone check` for an app. A plan knows films from files and felt blows.
- The long MCP list says the same in 61,757 letters. With the new command `world` and three options of `vfx` it had grown to 64,076, over its limit of 62,000. Shorter: what many tools say alike (`out`, `game`, `web`, `save`, an art style), the arguments of `model`, the description of `check`; an empty `required` is left out; the numbers of a gamepad in recorded input lines stand in `docs/CONTROLLERS.md` and no longer at the tool `play`. The short list has 15,820.
- The first page for agents no longer has the line about WebGPU in a headless browser: `bones build GAME --web` says it when it matters, and the page on browsers has it. Both first pages lost padding in their small table. AGENTS.md has 5,744 letters, the skill 5,904.
- The page for `blocks` says that the package `blocks` is another thing (compressed textures) instead of sending every reader of a digging game to its 3,700 letters.
- `bones check GAME` beside a game that does not load: the compiler reads every game before it looks at one, and stopped at the other's fault, so nothing of the game at hand was told. Now the first line, at once, names the other game with its file and line and says that it is left out; then the game is checked alone, in a copy of links under `build/agent/alone` that is made anew each time. Its own faults come as ever; a clean game ends `ok: … alone: games/OTHER does not load (FILE:LINE) and was left out`, with a note if its recipes could not be read. Without such a fault nothing is copied. The first such check of a checkout takes about a minute, later ones under half of one.
- `bones go`, `bones test` and every build beside such a game say whose fault it is (`…, because games/OTHER does not load`) and that `bones check GAME` looks at the game alone meanwhile. They said "GAME does not compile".
- `bones api NAME` for up to three names shows the whole comment of each, to 1,500 letters. Among many names the first sentence stays.
- `bones api --find "drag an item"`, `"cool-down on a button"`: for what the engine has no call yet, the answer begins `Not there yet:` with the way by hand in the calls that are there (`u.rect_of`, `k.app.input.mouse_x`, `logic.Cooldown`), then the names found. Such a line falls silent when a public name for it appears. `tooltip` finds `ui.Ui.hint`, `cool-down` finds `logic.Cooldown`, `mouse pointer` finds `app.Input`.
- The long MCP list has 58,115 letters, the short one 15,258; with interfaces from a text file the long one had grown to 63,442, over its limit of 62,000. `model` and `sprite` no longer carry the beginning of their page in the list (2,700 letters): their first sentence says `Begin with do=guide: one page, all you need for a first recipe`, and that one call gives the page. An art style and the idea of a game are told whole at one tool and named at the other; a hint for clients (`readOnlyHint`, `openWorldHint`) is written only where it differs from what the protocol takes without it. No tool and no argument is gone, and `bones help` says what it said.
- A plan for a game (`bones guide --idea`, `new --idea`): a way of feeling that no longer fits into the answer in full is named with what to set or call, `also Input buffering (`sprite.Feel.buffer`)`. Since blows are told with `k.hit`, the plan for "heavy hits, no shake, jump just before landing" had only the name left of the jump that was asked for.
- `bones api PACKAGE --more` and `bones api TYPE`: a call counts as used where it is made on a name that is said to be its type (`k: kit.Kit`, so `k.light(..)`). Counted by its bare name, `Kit.take`, `Kit.join` and `Kit.back` stood with their signatures on the strength of a level's `take` and a string's `join`, and as `kit` grew they pushed out `Kit.open` on the map of the package and `Kit.light` on the page of `kit.Kit`. Of a type that holds state and that no game writes out, the fields games seldom read are told by name.
- The pages lead to what 0.9 brought. Both first pages: a row for a film from a file (`tools/bones guide videos`, `video add intro.mov my_game`) and planets beside land (`tools/bones guide space`); `AGENTS.md` has 5,899 letters, the skill 5,969. The skill no longer says how to add the MCP tools (its page "setting up" does), and the row of other uses leads to training data through "every use".
- Pages of the skill: people (new heads and hair of `look facet`, `drawn as=0.8`, `hair bald`, `balding`, `choppy`, `grey=`, `thin=`), things from text (models with few faces; a section on planets), packages (a dungeon's `plan`, `d.notes`, `d.loops()`), commands (rows for screens from a text file and for films), browsers without WebGPU (particle effects and their limits), playing together (a recording of a server and its replay).
- `tools/bones guide many`, `models`, `characters`, `effects`, `browser`, `dungeon` and `levels` each have the line on what is new: the recording of a server, models with few faces, earlier people, effects and pages without WebGPU, the plan of a dungeon, seeds of 0.8.
- Both first pages: a row for armour and gear (`tools/bones guide equipment`, `ui add my_game wardrobe`), and fine detail in the row of models (`tools/bones sculpt guide`). The letters came from four places: "The page alone: `tools/bones guide third`", "Omit `--quick` for the release build", "is the one page" for "is one page, all you need", and in the skill the line `screenshot my_game --web`, which "Done" now names. `AGENTS.md` 5,908 letters, the skill 5,909: two labels of rows and three lines of the skill are said more shortly, so that the pages before a first game fit their 46,000 again (the list of guides had grown by three topics).
- The page of Blood and the page of the world's packages lose the blanks that lined up the comments in their code, and nothing else: 11,492 letters become 11,019 and 20,054 become 19,375. What a game from the side reads before its first line is 45,480 letters (limit 46,000).
- Parts of a game page (`bones guide third animal door light`): the page says that one call gives all the parts you name and what all 17 cost together; from the third call for parts of one kind the answer ends with the parts not yet asked for as one command, with its letters, and the whole game with its letters. For `third`: the whole game 23,950 letters, all parts in one call 29,210, the usual three 8,032.
- Several parts of a game page in one call say once what they share: the head of a function is in full where a part first has it and `fn Game.step(…) {` after that, a comment is not printed twice. Every part still stands by itself. All 17 parts of `third`: 29,210 letters before, 27,098 now; the usual three 8,031 and 7,880.
- `bones screenshot GAME --until … --menus` is no longer refused: a round's end is filmed as a player has it anyway, and before another moment the answer says that `--menus` was left out and why.
- `bones character check`: where something comes through a coat as a fault, the finding names what passed when it was tried (`coat low=0.7`, a heavy build `low=0.8`, or a coat without `low=`) and says that ease, flare and tucks do not mend it.
- `bones check`: a word for a material that the library lacks comes with the two it has that are nearest in kind (`"polished chrome"`: steel, foil, and the line to write), or, where nothing is near, with all the names, once in a run.
- `bones scene blocks`: the table of all blocks had grown to 10,892 letters with the ten blocks of 0.9. It has 9,921 now and loses no block, field or name to choose from: a moon says "fields as planet, but kind=rock · radius=60", fields side by side that differ only in name stand together (`haze, clouds, sea, ice=0..1`), a million is `1e6`, and a line to copy is left out where the first sentence already shows it.
- `bones api kit.Hero`: a call that only passes on to a part (`Hero.equip` to `Actor.equip` of its look) is told in that call's words, so `equip`, `unequip`, `worn`, `wear` and `ready` have their sentence; a type with at most 40 calls gets 3,300 letters in place of 2,700, so that `learn_file` keeps its signature. `kit.Kit` and other large types stay as they were.
- Pages of the skill: things from text have a section on sculpts (what they are good for, and what not), people the line on what they wear and hold (`gear.txt`, `npc wears=`, `gear name=`), commands a row for equipment; the page of limits says what `sculpt` does not make.
- `style art=low-poly` (now version 2) builds models with few faces instead of flattening them: round things get their sides from their share of the whole, no edge is softened that the recipe leaves sharp, each face has one shade, and all that is opaque is one material. A chair has 192 triangles instead of 304, a house 260 instead of 694, the models of the library about a quarter of what they had in this style. For the look before write `style art=low-poly@1`. Models without the style are the same to the byte.
- `realm`: after a line stood still for a second, what a player does counts in time again after about 5 s instead of 20 (`net.Server.hurry`).
- A replay asked for a thing that never was (`--replay-thing N`) says so and names the numbers there are.
- `phys`: things rest where they touch, no longer 2 mm inside each other, and contacts settle faster. Every simulation goes other ways than in 0.8: record replays, ghosts and expected hashes anew, and let all players of a room have the same version. If a game's rules ask for exact heights of what rests, look at them again.
- `phys`: bodies now gain speed and move by fours, and each length in it is rounded once less than before. So every simulation ends with other last digits than before (`phys_bench hash 3000`: 9888975918775647997, was 9053350508233135548), the same ones everywhere: natively, in a browser, with any number of threads. Heaps, towers, ragdolls and cars are as steady as before, in 278 numbers judged over 288 runs. Where a ray or a sweep meets two things at the very same distance, another of the two may be named.
- `model.atlas`, `model export --atlas`: patches are packed by their outline and no longer by the box round it. They fill 62 to 77 % of the texture instead of 19 to 60 %, so the same size shows up to three times as many texels: the scales of the library's dragon are sharp now. `atlas` needs `std.tasks.Tasks`. `model.pack` does the same for whoever cuts a surface himself.
- Browser builds: a game that takes mods is 24 kB smaller. What serves only normal maps of model files, and squeezed KTX2 maps in them, is there when a file of the game has such a map (parts `reliefs` and `squeezed` of `held`). A mod that brings one to a game without gets a line in the log: the relief leans only roughly as it was baked, and a squeezed map is left out.
- `kit`: people walk into the rooms of a `building` and up its stairs. The walkable mesh of a level is three times finer where houses stand; before, more than half of the rooms could not be reached. A level with four houses bakes 30 ms longer, once.
- `town`: a castle is 37 to 50 m wide.
- `town`: the same recipe and seed give another village, another castle and other furniture than in 0.8, for doors, stairs, landings and gaps have grown. Texts of recipes stay readable; `plan court` is the castle of 0.8 in its outline, `lie bridge` its village.
- `town`: the keep of a castle ends in a deck behind battlements that a stair leads to; the walk on the wall runs through every tower.
- `kit.blueprints`: a castle is 10 to 25 structures instead of 13.
- `tools/bones screenshot --play` draws the frame in which a key falls, and all while a window of `kit.Screens` is open, so that screens hear it.
- `ui`: text without a colour (`TextStyle {}`) takes the one that reads on what it stands on; it was white in every theme, also on light paper. Say `color: ui.WHITE` where you want white.
- `ui`: `title` inside a panel is a plain line of the theme, without the black rim, and `Ui.check` no longer calls it hard to read. On the scene it is as before.
- `Ui.rect_of` knows a widget of the last picture before it is made again, and forgets one that is gone.
- The ready screen `skills` has no field `open` and no `Skills.look` any more: the tree knows it.
- `bones new --idea` names the ready screens that an idea asks for. Its plan, `bones api --find` and the pages for whole games lead from "abilities", "tool wheel", "health bars over the enemies", "inventory" and "shop" to the text files and the ready screens.
- A playtest sees that a wheel opened and that an ability was used, and calls their keys dead no more.
- A game from `bones new --empty` names `logic` among its packages from the start: dice, saves, quests and actions need no line in `package.blood` any more.

### Added
- `tools/bones phone … --system android`: a game as an Android app, with the same words as for iOS. It builds an `.apk` to try and an `.aab` for Google Play, starts games on a phone or in an emulator, films them and plays fingers, gestures, turns and a gamepad. `phone check` and `phone store` say what Google Play still wants; nothing is uploaded ([docs/PHONES_ANDROID.md](docs/PHONES_ANDROID.md)). Neither Gradle nor Android Studio is needed.
- `tools/fetch-native.sh android` brings SDL and wgpu for Android, checked by their sums.
- `tools/bones phone start` and `play` take `--env NAME=value`, as `run` does.
- Phones: the start picture stays until the game's own first picture is finished, and a ring turns on it when that takes long. Before, the screen was dark while the shaders were made. `kit` holds the game back meanwhile, as in a browser.
- `app.App.leave` and `KitDesc.back_leaves`: "back" on the title of an Android phone puts the game behind the other apps. In menus and in play it stays Escape.
- `bones character sheet`, `film`, `check`, `text` and `export` take animals and other creatures: a ready name (`wolf`), plain words (`"red fox"`) or the file of `describe --save`. The sheet shows one from all sides, its levels, a walk, a gallop and a view at 40 pixels; `check` tells how thick its legs are at that size and what goes into the ground; `export` writes a `.glb` with skeleton and clips that loop. `character list animals` shows the ready ones.
- `cast.Creature.export`, `cast.Creature.gait`, `cast.creature_kind` and `cast.Being.corners`: the same for programs of your own.

- `cast`: forms `fox`, `cat` and `eagle`, and a coat `pattern=hood`.
- `bones character describe` and `cast.described`: 24 more kinds and breeds (grey fox, black bear, white tiger, snow leopard, squirrel, robin, bald eagle, swan, dalmatian, dachshund …), and the creatures that are no beasts: thornback, giant spider, crab, scorpion, gustling, ashwarden, grumm, palemaw. `cast.animal_kinds()` lists all.
- `geo.Material.baked`: the relief of a material was baked for its mesh, by Blender, Maya, Substance, Marmoset or `model` itself, and is shown without seams and without turned slopes. Models that `gltf` reads
  (glTF, FBX, OBJ) have it by themselves. `geo.Mesh.tangents` gives the tangents (MikkTSpace), `geo.Mesh.split_mirrored` gives both sides of a mirrored seam vertices of their own. Only parts with such a
  relief pay for it, and only builds that can read models hold it.
- `gltf`: normal maps whose green says down (DirectX) are recognised, turned round and named in the warnings; `geo.Image.green_down` tells of any map.
- `gltf` reads KTX2 pictures packed with Zstandard, and `gltf.squeeze_ktx2` makes them: half the download or less, and the blocks go to the graphics card as they are.
- `tools/assets.sh texture MODEL OUT bc` gives all maps of a material one size and packs them for the download too: four maps of 2048 come to 8 to 12 MB, and to 21 MB on the graphics card where they took 85.
- `gfx`: many different fine figures with joints (2,000 triangles or more each, 100,000 together in view) get coarser meshes by themselves, as many copies of one do. Only in builds that can read models.
- `anim.Own`: a figure from a file keeps its own skeleton and its own clips, whatever it is built like, and finds idle, walk, attack and die by their names. `tools/bones character adopt FILE --own` shows it.
- `anim.Own.begin` reads such a figure one clip at a time, for a game that runs meanwhile. Clips of files are taken in quicker than before, to the same bit.
- `asset.Store.take_model` hands a model over to whoever changes it. `gltf.take_any` and `gltf.coded_in` read a file without copying it.
- `model.atlas` takes skinned meshes, with their joints and shapes.
- `tools/bones character adopt` says which pictures of a file were not found, which clips were left out, and in one line each that a body has more than two arms or a head that no skin follows.
- `cast.adopt`: a robe, a coat or a long skirt of a figure from a file hangs on joints of its own and falls over the knees, where it was pulled along with the legs. `robe = none` in the table leaves it to the legs.
- `cast.adopt` takes figures without a skin whose stiff parts hang on each other, as robots often are: each part follows one joint. It says so in words when all parts hang on one root, and what to change.
- `bones character adopt` tells how large the file and its maps are, at what size they are drawn, what they take on the graphics card and what would make them lighter. Its picture also shows the figure walking from the side and from afar, 100 and 40 pixels tall.
- Guides `figures from files`, what the report of `adopt` means, and `exporting figures`, what to switch on in Blender, Maya and others.
- `dungeon`: `Recipe.plan` (in text `plan`, in a sentence the word itself) says what the whole level is: `ring`, `wings`, `hub`, `court` (a walk round the hall of the goal) or `hall` (a long one with rooms along it). Without it the seed picks, so levels differ in kind and not only in detail. `dungeon.PLANS` lists them, `Dungeon.loops()` counts the ways round.
- `dungeon`: `d.notes` says in plain words where a recipe makes a dull level: `loops: 0`, fewer than five rooms, nothing that waits anywhere.
- Fire, smoke, explosions, magic and sparks are drawn as the art style draws, in all 24 drawn styles and in your own: flat tones, a brushed or a hard rim, one line round the whole effect, and 6 or 8 pictures a second beside big pixels and lines. In `one-bit` fire is white with a rim of dots, in `woodcut` it is bare paper with cuts that rise with it, in `silhouette` what burns is the lightest thing there is. Two settings of a style say otherwise: `tones=` and `pulse=`; `tones=1 pulse=60` keeps effects soft and smooth.
- A style's shader can draw effects itself with `look_effect(q: InkEffect)`; its page knows them by `q.effect` and `page_effect(uv)`.
- People change what they wear and hold while the game runs: `hero.equip(mut g.k, "steel helmet")`, `unequip`, `wear` for a whole outfit from one line of text that is saved and sent like any other, `ready` to make things ahead. The things are lines of `assets/gear.txt`: a name, facts for your rules, and what it looks like: words of a character's recipe, or a model of your own. Slots, two-handed things, and what does not go together are seen to. Guide: `bones guide equipment`.
- A ready screen `wardrobe`: `bones ui add my_game wardrobe` puts a window with slots and bag beside the hero into a game, with a list of things and saving.
- Armour that was made round one body is fitted to slim and stout people when its file says how wide that body was (`body=` in the note `gear`).
- `npc wears="head=steel helmet; main hand=iron sword"` in a scene, and `gear name="steel helmet"` for a thing that lies about, with `pickup` to be taken.
- `window "…" side=left` or `side=right` in a screen's file: the window stands at the edge and the game beside it stays clear.
- Models that people wear are made ready when a game is built, so a change costs no more than a few pictures: a cuirass of 7.7 MB travels as 2.6 MB.
- `tools/bones character film … --move face.laugh`, `blink`, `gaze.-40.10` and `say.Good_morning`: the studio shows a named face, a blink, a look aside and a spoken line, also as a cell of `sheet --view` (`face:0:face.sad:0.5`).
- `tools/bones character sheet … --view … --size 150x150 --cols 12 --bare` and the view `quarter` (the head from three quarters): faces at the size a game shows them, in a grid without captions.
- `hair bald`: a bare scalp in every look; a `seed` deals no hair to it. In `look facet` also `hair balding`, a wreath round a bare top, and `hair choppy`, short tufts that lie forward.
- `check` names a key that a `hair` line without a cut does not know, and the cut it means: `hair kind=bald` was passed over in silence.
- `hair … grey=0.4 thin=0.6`: white from the temples on, and hair that recedes until a wreath is left, in `look facet`. Beards and brows grey along.
- `library/styles/faces.wgsl` and `folds.wgsl`: what a look of your own needs to keep a face of planes readable: `look_mark_planes`, `look_mark_lips`, `look_mark_under`, `look_mark_skin`, `look_mark_lock`, `look_turn` and `look_fold` (README of engine/style).
- `games/show_styles` has a fourth place with eight people in a row, to look a face in the eye in every look, by day and by night (`SHOW_NIGHT=1`), and with recipes of your own (`SHOW_PEOPLE`), animals too.
- Numbers of a low-poly face that only other looks had, or none: `wide slant open corners lash`, and `temple middle slope fore back apart hood high tip`.
- `bones model look FILE.glb` and `view FILE.glb` show a finished model or an exported person; they said "cannot read" before.
- Effects: a negative `delay` on a layer with a `rate` lets it begin full, as if it had run so long already: `delay -3`. Snow, rain, leaves, mist, blizzards, fires and smoke of the library use it.
- Effects: meshes with `facing motion` lie along their flight and are made long with `aspect`, for spikes of ice.
- Effects: `drop` with `erode 1` is opaque, for slime, blood and paint.
- Effects from what happens: `k.effect("land", "the boss lands")`, `"the sword hits metal"`, `"the hero picks up a coin"`; `bones vfx describe` says in one line what it guessed. Of 30 sentences kept aside unseen 27 give the right effect, before 7.
- The 46 effects of the library go by name and by words, in `k.effect("hit", "hit_impact")`, in scenes and in `bones vfx`. Builds for browsers and packs lay the files that a game's words lead to beside it; none is in the program.
- `bones vfx review` shows the first six frames one by one, the life by day and by night, from play distance by day and by moonlight, and the outline of the particles alone. `--game` shows it between two people on a meadow, `--style cel` in an art style, `--film build/x.avi` as a film and `--film build/x.png` frame by frame.
- `bones vfx review`, `describe` and `refine` say what is wrong, the worst first, each with a sentence for `refine` that mends it: burnt out to white, a pool of light wider than the effect, popping in or out, too small, gone by moonlight, matter that shines by night, a loop that is long empty. `bones vfx faults a,b,c` says only that.
- `vfx.Effect.describe_from`, `Vfx.recast` (another effect in the place of one that plays), `Studio.review`, `Studio.complaints`, `avi_of`.
- **Effects in browsers without WebGPU**: fire, smoke, explosions, sparks, trails, debris, marks on the ground, lightning, slashes and shock waves show there as with WebGPU, all presets and those of the library, by day and by night and in the drawn styles. The processor moves the particles, the same shaders draw them. A game changes nothing for it. Before, such players saw games without most particles.
- `?gpu=webgl2` in the address, or `BONES_GPU=webgl2` natively, shows it on any machine. [These notes](https://github.com/spacemandev-git/bones-games-engine/tree/v0.9.0/notes/next/effects/web) have pictures of both ways and say how to measure the cost.
- Browsers without WebGPU: `?BONES_PROFILE=1` in the address shows what the graphics card took for each pass with WebGL2 too, where the browser has a clock for it (Chrome and Edge have); Ctrl+Alt+P in a game that runs already does not, for the clock is asked for when the card is opened. `bones.perf()` gives `gpu` and `passes` there as with WebGPU. A game itself is told nothing new: `rhi.timing` stays 0 without WebGPU.
- `node tools/test/webgl.mjs GAME 60 gpu=webgl2 --ways` compares a game on the page and in a worker over WebGL2; the comparison waits for files that are still on their way.
- `Kit.hit(word, kit.Hit { pos, dir, power, of, who })`: one call that makes a blow, a shot, a blast, a landing or a pick-up felt. In one tick it plays an effect turned along the blow and scaled by its power, bits of what was hit, a lamp, a push of the camera, a sound at that place, the gamepad and a mark on the ground, all weaker from afar, and gives the ticks for which those who take part should stand still.
- Twelve words for it: `light`, `heavy`, `critical`, `shot`, `blast`, `land`, `slam`, `pickup`, `block`, `parry`, `break`, `heal`; and thirteen stuffs, from `stone` to `magic`, each with bits, dust and a sound of its own. `Kit.hits(lines)` changes both tables or adds to them, and gives the settings a page to turn camera shake and flashes down.
- `Kit.flash(who, tint)` and `Kit.flinch(who)` draw whoever was hit white for a moment and pushed along the blow; `Hero.who` does it for a hero.
- `Hero.still` and `Chaser.still`: ticks for which they stand still in the middle of what they do. A jump that was asked for meanwhile comes afterwards.
- `Hero.landing()`: what `Kit.hit("land", …)` needs to know about the feet and the ground.
- `gfx.Batch.push_skinned_tinted`: a figure with joints in a colour of its own.
- `tools/bones guide hits`.
- `app.App.edges`: in an app made for a phone, how many pixels the notch, the round corners and the home bar cover. `kit` keeps its interface clear of them by itself.
- `tools/bones phone`: a game as an app for iPhone and iPad. It checks what is missing, builds, starts it in a simulator, films it, plays input and makes the file for the App Store; nothing is uploaded ([docs/PHONES.md](docs/PHONES.md)).
- `phone.txt` in the folder of a game: its name, id, version, icon and orientation as an app, for iOS and Android.
- `ui.Ui.keep_clear`: one line keeps the interface of a game without `kit` clear of a phone's notch and home bar.
- `gfx.Batch.graded([near, middle, far])`: says that these models are one thing from near to far, among which your game chooses. Many different figures of that kind get no coarser meshes on top, which would cost time for nothing. `cast` and `kit` say it of their people.
- `gen`: `via=hall` on a `way` or `loop` for the rooms that are always on it; `place … each in=ROLE` for one thing in every such room; `height 0.1,0.9,0.4` for the line of the ground from the side; `roof` for hills over passages and cliffs that hang down; room shapes `cross` and `ring`.
- `bones level check` and `bones level many` say in plain words what is dull, in how many levels, at which line and what to write instead: no foe on the way, end rooms with nothing in them, long stretches of nothing, a piece again and again, one plan for all seeds, seeds nearly alike. In code: `gen.Spread.dull`.
- `gen.Level.tour`: the cells that whoever wins a level walks through, keys and gates in order. `gen.Level.way`, `gen.Level.loops`.
- `bones level check` and `many` name long level ground where one only walks past foes.
- `geo.Faces.near`: how far apart two planes may lie and still count as one, for `clashes`.
- `town.House.footing()`: the ground a building stands on, and its rooms there. `scene.Block.text()`: a block as a line of its file. `kit.extents` gives both to `scene.Doc.resolve`.
- `bones screenshot GAME --until lost`: a picture of a moment that no time names and that the best run does not pass through. The game is played on without drawing, the input of `--play` first and then no key, until it happens: `lost`, `won` or `over` for the end of a round, `"lives < 3"` or `"score changes"` for a value or note the game tells (`bones state` lists them), `"goal door"` for a goal that is done, `"time >= 90"`. A value is filmed in the tick in which it was seen, with the state of that tick; a round that ended is filmed half a second later without the tool link, so the picture is the closing screen a player gets, which a tool never sees. What does not come within ten minutes of play (or `--frame`) is refused with the rounds that did end and the values, notes and goals at the end; a slip in a name is told at once with the nearest one. 100 s of play are looked through in under a second.
- `bones go GAME` that passes ends with two lines: such a moment for this game, with a value of its own (`--until lost` for a game with rounds, `--until "gate changes"` for another), and how a person plays the finished game: `tools/bones run GAME --window`, and for a browser `tools/build-web.sh GAME`, then `python3 -m http.server -d build/web/GAME 8000` and the address.
- `bones check GAME`: a call, method or field that is not there comes with the nearest that are, of the type where the compiler names one: `math.Mat4.translate(v)` is answered with `near it: math.Mat4.from_translation(translation: Vec3) -> Mat4` in place of the signature of another type's `translate`; `v.lenght()` with `math.Vec3.length()`, `d.jump_hight` with `phys.CharacterDesc.jump_height: f32 = 1.1`, `g.k.captoin("x")`, where the compiler names no type, with `kit.Kit.caption(text: str)`. Where nothing is near it names the type's page (`bones api kit.Hero`); for a type of the game's own it guesses nothing.
- `bones api NAME` with a name that is not there: another form of the same word is nearer than a slip of the finger. `math.Mat4.translate` and `.translation` lead to `from_translation` (it was `transpose`, `from_scale` and `Vec3.truncate`), `math.Vec3.len` to `length`, `math.Vec3.dist` to `distance`. One other letter in a word of four counts for two: `dist` is not `list`.
- `bones playtest`: a hint about a goal is written in the words of the game at hand, read from its source: who speaks (`g.k.agent`, `r.k.agent`, `g.agent`), the file and line where goals stand, and a place the game can name: `g.k.agent.marker("reach the mill", g.level.find("mill") ?? math.Vec3.ZERO)` when an entity of its scene is near the goal's name, the expression of a marker it has already, or how the game itself writes a place (`math.Vec3.new(x, 0.0, y)` on a flat map). A goal that is no place is told how to say how far it is: `g.k.agent.probe("NAME distance", WHAT_IS_LEFT)`. A game that declares no goal gets both lines, where they go, and the sentence that two steps are two goals, declared in their order; it was `add agent.goal and agent.marker for a real test`.
- `bones playtest`: a goal without a marker of its own name is walked to by a marker whose name is near it (goal `reach the exit`, marker `exit`), and the answer says so. Renaming until both were equal is no longer needed.
- The pages `third` and `side` push a mesh of one's own at a place with `math.Mat4.from_translation`; `first` did so already.
- `bones new NAME --empty --idea "a fox gathers berries behind a locked gate before night"`: makes the game and answers with all there is to read before the first line: what the plan says of this idea alone, the short page of its kind with the files as they were written, and the three parts its words name most, the others by name. One call of about 17,000 letters, where the plan, the page, the new game and its files were four calls and 33,000. The kind comes from the words, or from `--kind`. `bones guide "idea"` names this call as the next one.
- `bones guide "can it run on phones?"`: a question about what the engine can do (`can`, `does`, `is there`, `how many`, `how large`, `which browsers`) is answered with up to three statements, word for word and each with its page, from the page of limits, the pages on browsers, phones, Windows, gamepads and playing together, and the `Limits` of every package: about 1,000 letters. It was answered with the plan of a game. What no page states is said to be unstated ("so do not promise it"). How something is done is answered as before.
- `bones go GAME`: what a maker runs after every edit, in one call and one answer of about ten lines: check, the game's own tests, playtest, and one picture of a third of a second before the best run ended (in its last frame a round that was won is over, and for tools the next has begun), with the last lines the game logged. A step that is wrong answers in full; after a wrong check or test nothing else is run. The first page, the skill and the game pages name it first. A game that tells the playtester nothing gets check, tests and a picture.
- A camera that jumped because a thing of the scene came between says which: `"wall_a" (games/yard/assets/world.scene:41) came between the camera and the player`, and the hint is one line to write: for what is low the game's own camera line with a steeper pitch (`camera: "orbit distance 5.2 height 1.5 pitch -30 recenter 2.5"`), for what is high the start turned round (`entity start at=0,0.1,10 yaw=180`). It was "looks like a wall that came between them or a zoom" and a hint about `rig.desc`. `kit.Level` tells `agent` the thing (`Agent.between`), natively only.
- `bones api` shows a call with values where the kinds alone did not say what to write: `u.bar("health", 0.7, .Heart, .Danger, "70", 220.0)` for `ui.Ui.bar`, and so for `ui.Ui.gauge`, `ui.Ui.progress`, `kit.Kit.hearts`, `agent.Agent.goal` and `agent.Agent.marker`; the last two say what a goal without a place needs. The examples are compiled by the tests.
- `bones guide blood`, the first screen: what numbers can do (`x.to_u64()`, not `u64(x)`; `.min .max .clamp .abs .sqrt .floor .round .sin .cos .pow` on a float, `std.num.max`, `min`, `clamp` for whole numbers), and a helper of your own that calls what `step` calls: it names the same things after `needs`, `needs { plat.Plat, std.tasks.Tasks }`.
- `bones state` has a line for the camera: where it is, how far from the player, and the thing that stands between them and keeps it nearer.
- What a game logged with `app.log` or `g.k.app.log` ends the answer of `bones screenshot`, `bones play`, `bones playtest` and `bones playtest --keys`: the last six lines, each with the time of the game, and the file with all of them. The engine's own lines of every start are left out. Nobody has to look for a log file or replay a run to read one line; the game pages say so in one line.
- `bones check GAME`: a line under `write:` has been read by the reader of scenes before it is printed, so it can be pasted; what cannot be put right in one line is told without one. `mesh cube at=1,0,1 size=1,1,1` is answered with `mesh box offset=1,0,1 size=1,1,1` (it was a line that was refused again).
- `bones check GAME` knows more ordinary words of a scene: a block by another name (`lamp`: `light`, `tree`: `plants`, `coin`: `pickup`), a field by another name where the block has it (`at`, `pos`: `offset`; `colour`: `color`; `scale`: `size`), a colour by its name where a block wants `#rrggbb` (`orange`: `#f28c1e`), and one number where three are wanted.
- `bones check GAME` and `bones character check`, `sheet`, `film`: a person's line that was read and then left out is refused: a key that hair or a beard without a name does not have (`hair kind=bald` drew full hair), a colour and a stuff that are none (`boots color=purplee`, `of=lether`). A starter is no byte larger: only the tools ask.
- A person's key or value in ordinary words is answered by what it means: `face mood=furious` with "`mood` is a line of its own: `mood angry`" (it was `did you mean "odd"?`), `hair kind=bald` with `hair shaved`, `hair colour=red` with `color=red`, `body age=old` with `age=72`, `body build=fat` with `build=heavy`, `hat kind=tophat` with "`hat` comes in one kind".
- `bones character check "hair bob color=red; boots"`: lines of a recipe on one line, with `;` between, are a recipe. They were taken for plain words, and nothing in them was checked.
- `bones guide blood`: the screen that the first page asks every reader for before a first line of Blood, alone (5,200 letters; the file has 10,900), with its other parts by name: `bones guide blood "shapes"`. Both first pages name the command.
- `bones check GAME`: an animal or a move by another name is answered by meaning: `unicorn` with `horse`, `backflip` with `roll`.
- `bones mcp --few` (or `BONES_MCP=few`) offers a short list: the fifteen tools that every game needs, `go` among them, and one tool `bones` that takes any other command as it is written on the command line (`model look build/chair.txt`, `help sound`). The list a session reads before its first word is 15,500 letters in place of 62,300. Every tool is still answered by its name; `bones mcp` alone lists all 48 as before.
- `bones check GAME` refuses, with the line and what to write: an action that was asked for and never bound (`k.actions.pressed("dash")`), wrong words of a camera (`camera: "orbit dist 5 tilt -14"` is told as `"orbit distance 5 pitch -14"`), and words of a sound or effect in a scene of which nothing is understood.
- `bones check GAME`: a word is first looked up by what it means, then by its letters. `sky look=sunset` is answered with `golden_hour` (it was `dust`), `mesh cube` with `box`, `cover heather` with `meadow`; below a mistake of a scene stands the line put right, to paste.
- `bones check GAME`: words of a sound that were not understood come with the engine's own word (`ding`: `bell`) and with a recorded sound of the library that fits (`cat meows`: `cat_meow`).
- `bones guide --game NAME "the jump: higher"`: the road for a game that exists. One answer says what the game is made of, where the words stand in its files, what the engine has for them, and how this game reaches a setting: `g.hero.body.d.jump_height = 1.1`.
- `bones api --find` finds settings as well as calls: `--find "jump height"` names `phys.CharacterDesc.jump_height: f32 = 1.1` beside the call that jumps. Words for playing together find `net.Online.open` and `realm.Realm`, and a wish that is a whole way names its guide. Eight common wishes that found the wrong call first find the right one: `raycast` and `shoot` (`phys.World.ray`), `random number` (`logic.Rng.new`), `open a door` (`kit.Level.slide`), `day night cycle` (`kit.Kit.wear`), `pause the game` (`kit.Kit.playing`), `health bar` (`ui.Ui.bar`), a line of sight (`kit.Level.hides`).
- `bones api NAME` of a constant shows its whole value: `bones api mixer.PRESETS` lists the 52 ready sounds.
- Styles for models: `coarse=1` builds with few faces, `coarse=2.5` and more the same recipe for far away. `bones model lods` and `export --lods` build the far levels of such a recipe anew, whole and coarser, instead of thinning them out; in code `Kit.farther`.
- The word `far` in a recipe: 0 near by, 1 and 2 for the far levels of a style with few faces, so that a recipe says itself what goes there: `if far<2`.
- Colour that shapes: `color=[brown,green]` runs from the foot of a part to its top (`(z,a,b,c)` along another axis), and `paint=(top,white)` gives the faces that look up another colour or material. Both on parts, blobs and `edit`; `paint=(odd,brown)` every other face round about, as the staves of a barrel; neither costs a material. `color=(0.8,0.2,0.1)` is red, green and blue.
- `bones model look` shows the model at 40 pixels, the size of play, with its black outline, in its last cell; a clip takes the place of the lower close-up. `--transparent` has the cells it had.
- `bones model check` and `look` name the parts that are a hair or gone at 40 pixels and how thick they should be, print the triangles of a low-poly model against what such a thing may have, and say when glass stands before a wall.
- `bones model guide lowpoly`: the rule of a low-poly set on one page, with its colours; page one has a low-poly example and a stool with thicker legs.
- Ten low-poly props in the library, in one hand: `lowpoly_` barrel, crate, chair, table, lantern, house, tree, pine, cart and fence, 60 to 554 triangles each and one draw (the lantern two), made to the measure of a person of 1.75 m; from far away barrel, crate, table, house and pine have a third. `bones assets search "low poly barrel"`.
- `mirror x in=window` mirrors about the middle of a part.
- [docs/PERFORMANCE.md](docs/PERFORMANCE.md#beside-threejs): the finished 0.8 beside three.js on a Mac mini M4, with twelve of three.js's own examples and five whole games, the losses too.
- `net`: shots judged by what the shooter saw. `Server.hull` says what can be hit; `Server.shot`, `fly` (what flies) and `ball` (blows and blasts) ask where it stood on the shooter's screen, at most `ServerDesc.recall` ticks ago. Clients of this version need no new line for it, and older ones are judged by their newest snapshot. `Client.drawn` tells from which picture a shell sets out.
- `net`: what only some players may know. `Field.to` gives a number to the owner, the group or the holders of a key (`Server.keys`); `Place.key` and `Server.hide` do the same for whole things. Everybody else gets the same packets as if it were not there.
- `net`: `Place.turn`, for boxes that turn.
- `start_world`: F throws an apple, and whoever it meets on your screen catches it. How many somebody has in the pocket only they are told. Its `VERSION` is 5.
- `net_bench` takes a number of shots a tick, and two hidden numbers.
- `tools/net_line` measures what a bad line does to a player: real browsers and native clients in one real `realm`, each over a line of their own that loses, delays and jitters packets or is dead now and then, in a network without root (Linux). What came out for WebSocket, WebRTC and WebTransport stands in [notes/next/net/line.md](https://github.com/spacemandev-git/bones-games-engine/blob/v0.9.0/notes/next/net/line.md).
- `realm`: `--record FOLDER` writes down what goes into a world, and `--replay FOLDER` plays it again with the same program, without sockets and hundreds of times as fast. If something comes out otherwise, it names the first tick, the thing, the number and both values. Up to a tick with `--replay-to`,
  from the last whole state with `--replay-near`, one thing with `--replay-thing`. Off by default. Never in it: addresses, passwords, keys and tickets; names, words and saved records only with `--record-words`, or where the game says that they are harmless (`World.record`).
- `realm.World`: `record`, `save` and `load`, all three may be left out. `realm.Replay` plays a recording in a test.
- `net.packed`, `net.unpacked`: any data that derives `bind.Pack` as bytes and back.
- `realm`: players in browsers get a direct line to the server beside their WebSocket (a WebRTC data channel), so one lost packet no longer holds up all that come after it. The session moves over by itself, goes home to the WebSocket after a second of silence and tries again later; nobody leaves, no input counts twice, and games change nothing. The server finds its address on its network cards; `--address` says it where a router or a container is in between, `--address none` turns it all off, and `RealmDesc.stun` names a server to ask.
- `tools/relay`, `net.Wire`: players who find no direct line to each other, or look for none, get one to the relay in the same way, beside their WebSocket. The relay learns nothing new. It needs this version of the relay and UDP to reach it (`--address`, as above); old relays and old games go on as before. `Wire.beside_relay` says whether it stands.
- `ws.Lines`: the same for a server of your own.
- `net.Beside`: that line for a client of your own, beside any connection that can carry two cards.
- `rtc.Host`: many peers behind one UDP socket, for a server that browsers call. It calls nobody and gives no address more bytes than came from it before that one has proven itself.
- `ws.Reach`: where browsers find this machine, from its network cards or from a name.
- `tools/swarm`: `direct=2` gives players direct lines beside their WebSockets, some of which die in silence; hostile clients `cards`, `stuns` and `lines`.
- `tools/net_line`: browsers with and without a direct line, and `CUT=` lets UDP die in the middle or from the start.
- `tools/test/line.mjs`: a real browser against a real world server, with the direct line and without.
- Bodies in `sculpt` with the real shapes of limbs, and clothes that hang on them: `cloth loose`, `tight` or `thick` under a part lets it fall and fold by itself where the stance bends it, held by belts, straps and boots, every side in its own way.
- `stance ease`, `watch`, `stride` or `brace` in such a text: a figure stands with its weight on one leg, by one word.
- Bare heads in `sculpt`: `head`, `hair swept`, `crop` or `parted`, `beard short` or `full`, and a line `face` that says whose. New example: `library/sculpts/traveller.txt`.
- `sculpt look --at` takes a joint too, and from where to look: `--at fore_l@20`.
- Hands with five fingers in `sculpt`: the bare hands of a body with nails, knuckles, tendons and the lines of the palm, by its age, sex and build; gloves of any thickness with `glove thick=0.003 cuff=0.06,0.01 seams`, and gauntlets with `plates=steel`. Every finger bends at its joints. In a pose they rest, unless a line says `grip hand_r 70`, `fist`, `open` or `point`; round what they `hold` they close until they touch it. New example: `library/sculpts/gauntlet.txt`.
- `bones sculpt export` writes three levels of detail that share one set of maps, and the maps as JPEG at 42 decibels: a figure with maps of 2048 takes 5.7 MB instead of 10.1. `--exact` keeps PNG, for who paints on or packs for the card.
- `gltf.write(…, jpeg: 92)` and `gltf.write_lods(…, jpeg: 92)`; `gltf.read_lods` reads every level of a file; `gltf.notes_of` carries over what a file says of itself.
- `blocks.cook(…, thrift: 8.0)`: blocks of BC7 and ASTC that pack a quarter to a third smaller for the download.
- `gfx`: maps of 1024 and more are kept in blocks by themselves, in builds that can read models and on cards that have BC7 or ASTC: four of 2048 take 22 MB there instead of 87. The shader for it is made with the first such map, but only until the first picture of the game: a large map that comes later, in a game that had none before, stays plain rather than stop the game for half a second. A game that wants the same for its small maps calls `pack_textures` as before.
- `gfx`: a model with three maps of 2048 is taken in in 6 ms instead of 19: pictures that are there already are recognised six times faster.
- `sculpt`: several things in one text that share one set of maps, a line `module` for each: walls, windows, gates and corners that can be set beside each other in any order, without a joint to be seen. Example `library/sculpts/masonry.txt`.
- Scenes: `model file=set.glb part=wall` takes one thing out of a file that holds several, at the origin, and its placement rules measure that part. The file is read once and the parts share its pictures on the card. In code `gltf.part` and `gltf.parts`.
- `tools/bones sculpt guide`, `look`, `export`: finely detailed figures, ships, buildings, rocks and bones from a text of parts and plates, as a light mesh with one set of painted maps (colour, relief, roughness, metal, glow) and, for figures, a skeleton with stances. `look` draws eight pictures, for our examples in 6 to 8 s, and says what a player would see that is wrong, from where, on which line, and what to do. Twelve examples lie in `library/sculpts`.
- A line `wear helmet helm visor slot=head hides=hair,ears` in such a text, and `sculpt export FILE --piece helmet`: one piece of armour or clothing as a file of its own, with its map, the joints it hangs on, where it is worn and what of the wearer it hides (`asset.extras.gear`).
- Package `sculpt`: the same as functions. Plain data without a graphics card, the same bytes on every machine. A game takes the finished `.glb` and does not name the package.
- `sculpt make` and `sculpt look` also name what the check of finished files finds: a hole one looks into, faces that look inwards, two colours in one plane. Thorns and stones whose foot is buried keep it, and no longer leave a rag that looks inwards.
- A plate that a wing sticks through counts as held by it, and the cut ends of a `module`, where its neighbour goes on, are no holes.
- `space`, a new package: planets, moons, rings, asteroids, nebulae and stars from a few words, computed from a seed. In a scene: `planet earthlike seed=4 radius=300 clouds=0.5 air #6fa8ff night_lights`, `planet gas bands=9 storm`, `rings`, `moon craters orbit=700`, `asteroids belt n=400`, `nebula #a8506a #5a98b8 dense=0.6`, `stars milky_way`; from code the same lines in `k.space("…")`. Eight kinds, and nine worlds by their names (`mars`, `saturn` …). Air glows at the rim, clouds drift and throw shadows, seas shine, towns light up at night, rings and moons shade each other. It works on WebGPU and WebGL2 and in all drawn art styles ([engine/space](engine/space/README.md)).
- `games/show_space`: six worlds to fly around, and four recipes (`homeworld`, `ringed`, `rocks`, `nebula`). `tools/bones guide space` tells the way.
- Scenes: in the blocks of `space` a word that is on or off may stand alone (`storm`), and a colour or a number may follow its word without `=` (`air #6fa8ff`).
- `sky look=space`: a black sky with stars and the band of the galaxy, no air, light from wherever the sun stands. `sun height=` may be below 0.
- `gfx.Batch.add_mapped_levels`: a model with textures from the graphics card that has levels of detail. `gfx.Environment.open`: no ground and no horizon, the sun also shines from below.
- `town`: a castle has one of six plans, by seed or `plan court|ring|wall|gate|double|spur`: a square yard, a round wall about a round keep, the keep in the wall or as the gate, two walls, a wall that comes to a point; with two to four storeys, round or square towers, roofs or battlements, and by seed other angles of the walls and another place of the keep. In every yard stand a smithy, a barn, a well and a market stall. `House.castle()` gives its walls, towers, steps and keep as numbers.
- `town`: a village lies in one of six ways, by seed, word or `lie bridge|ford|road|green|crossing|hill`: "village round a green", "hamlet on a hill", "town at a crossroads". Its tracks lead to a farm or off the map, with a tree and a bench to rest at on the way; fields lie along them, low in the land.
- `Town.check` names every room that a body as it comes cannot walk into, by house and place, and every stair that is too steep.
- `ruin`: `piece 0.8` on a wall of stone sets the length of its stones.
- Screens as text files: `assets/bag.ui` says what a display, an inventory or a shop shows, `g.screens.show(mut g.k, "bag", g.bag)` shows it with a struct of the game (`@derive(ui.Shown)`), and `g.screens.did("use")` tells what was pressed and in which row. Places, rows, grids, cards, windows, bars, slots whose things are dragged by mouse or finger and carried by keys or gamepad, tabs, tables, skill trees, conditions and sample values stand in the file; mouse, touch, keys, gamepad, phones, letters of 150 % and right to left come with every part. A saved file is taken while the game runs, in browsers too. A game without screens carries none of it.
- `tools/bones ui`: `list` shows the ready screens, `add GAME NAME` puts one into a game with the Blood it needs, `look FILE` draws one with its sample values without the game (`--all`: five themes on desktop and phones), and `check FILE` goes through every theme, six sizes, letters of 150 %, right to left and empty lists. Ready to take: `hud`, `bag`, `shop`, `skills`. The page to read is `tools/bones guide screens`.
- `tools/bones check GAME` reads screens and the text of a theme: every wrong word at once, each with its line and the words that exist; also a value that the game has not, a button nobody asks for, and a screen that is not there.
- `ui`: `Ui.table`, `Ui.window`, `Ui.meter` and `Ui.tip_box`, the parts of these screens as calls. An icon may be a picture of the game's own (`icon=bread` is `assets/bread.png`). `Image.sharp` keeps the pixels of a small picture hard-edged, `Area.narrow` gives a row another direction on a phone, `ui.theme_faults` tells all faults of a theme's text.
- `tools/bones check` puts a constant list right: `const NAMES: [str; 2] = …` for `[str]`, which the compiler refuses without a word of help.
- `Ui.check` tells of a word that is wider than its room and breaks in the middle, and of a button that lies outside the box it is in.
- `kit`: marks on things in the world, one line each: `prompt_at` (the key and what it does, over the nearest thing; also to be held), `bar_over`, `number_at`, `marker_at` (metres, and an arrow at the edge when the place is out of sight) and `says_at`. On phones a prompt is a button; in a split screen every player sees them in their own part, with their own keys. `Level.sees` keeps them from showing through walls. A game without them carries none of it in a browser.
- `kit`: `abilities`, a row of actions with their keys and waiting times that becomes buttons at the thumb on phones, and `wheel`, to choose a tool while a key is held: by mouse, stick, finger, arrow keys and digits.
- `ui`: `Ui.cell` shows a picture or a sign, the rim of a rare thing, count, badge, lock, waiting time with seconds, what is left of an effect, and a key. `carries`, `lands` and `dropped` move things between cells by mouse, finger, keys and gamepad. `Ui.tip` is a small page about a thing, `Ui.refuse` a shake for no.
- `ui`: `Ui.under` and `Ui.over` draw with the canvas between widgets, in the units of `rect_of`.
- `tools/bones screenshot --play` and its kin: `drag x y to x y`, `drag finger …`, `mouse down` and `mouse up`.
- Screens from files say what a player sees while playing: `abilities LIST action=…` is the row of abilities with keys, cool-downs and thumb buttons, `wheel LIST "{name}" action=…` a wheel that is open while a key is held, and `mark over=door` puts a `bar`, a `prompt`, a `marker` or a speech bubble (`says`) over an entity of the scene, over each of a list (`mark foes over="foe_{nr}"`) or over a `math.Vec3` of the game. `g.screens.did("cast")` tells a press only when the ability is ready. Bars hide behind walls. The words: `bones guide abilities`. What a screen does not name stays out of the browser build.
- `given` in such a file holds lists that never change: tools, kinds of things, skills. The game's list of the same name adds what does change, `{kind.icon}` finds the row that begins with a thing's `kind`, and a short list stands in one line: `tools name icon: Axe sword, Key key`. `-` is an empty place.
- `Vec<Option<Item>>` is a bag whose places may be empty, and `ui.put_down` puts a thing onto its like or changes places. `tip="Name" says="more"` is a tooltip of two lines. A tree works out by itself what is `open`, and `x=`, `y=` and `after=` may be left out where the values have these names.
- `tools/bones check` names the line of a screen whose key is not bound with `k.bind` or whose entity is not in the scene. `tools/bones ui look` shows abilities, an open wheel and marks as well.
- A ready screen `abilities`: `bones ui add my_game abilities` puts four abilities with keys and cool-downs, a wheel of tools on Q and bars over foes into a game, with its keys bound.
- Screens from text: an outermost box may name its place (`column top-left gap=6`), the kind of a text may stand before its words (`text small "…"`), and a wheel knows the part in use by its name as well as by its number.
- `bones check` names an icon that does not exist in a file's own list, with its line. It writes `[for x in xs { f(x) }]` and `.normalize()` right.
- Films play in native games too, by the same lines as in browsers, with what the system has: Media Foundation on Windows, for `.mp4` with H.264 and AAC, and `.webm` where Windows has its codec; AVFoundation on macOS and iPhone, for `.mp4` and `.mov`; MediaCodec on Android, for `.mp4` and `.webm`. No decoder is bundled but on Linux. Their sound is mixed by the game, and is their clock. The program grows by 38 kB.
- `Mixer.guests` and `Mixer.join`: sound that somebody else decodes joins a bus of the mixer. `Mixer.at_ears` is `reach` without the faders.
- `tools/film-look.sh FILE` tells what a system makes of a film. `WHEN="60P 180J"` presses the keys of `games/video_demo` where nobody can.
- Videos, by `engine/video` and `kit`: `k.roll("intro.mp4")` shows an opening film or a cutscene, with subtitles (`.srt`, `.vtt`) and skipped with any key, tap or button; `k.screen("news.mp4", kit.Screen { … })`, or `video file=news.mp4` in a scene, is a television with its sound; `k.clip("jump.webm")` is a clip for a page of the interface. A film that cannot be played is left out, and the log says why. A game without a video grows by nothing.
- `tools/bones video add film.mov my_game` makes the two files of a video that together play everywhere, and `bones check` says when one is missing. A release holds only the one its system plays.
- Games for Linux bring a small free player for their videos (dav1d and Opus, 0.34 MB packed), and nothing of it when they name none. A checkout from before needs `tools/fetch-native.sh` or `tools/build-player.sh` once.
- `bones world many WHAT --seeds 24`: many seeds of any maker of 3D worlds in one sheet (plan, start, goal, best view), and in words what is wrong and what is dull, worst first, with how many seeds, an example and what to change. WHAT is words (`"river village with an inn"`, `"flooded crypt"`, castle, city, `"green hills with a river"`), a scene, a recipe, a set of pieces or a game. `--seed 7 --at x,y,z` shows one in large where a finding points; `--pair` the two seeds most alike.
- `survey`: the package behind it. A game's own maker takes part with one function, `survey_of`; `games/isle_demo` and `games/show_endless` have theirs. `surveyed` does it for dungeons, towns, castles, land, cities and towns from pieces.

### Faster
- **Browsers without WebGPU: the graphics card needs about half.** `start_third` takes 1.9 ms a picture instead of 3.6 and `starter` 1.2 instead of 2.3 (1920x1080, Chromium on Linux, RTX 5090; medians of three rounds by turns; at 3840x2160 `start_third` 2.9 instead of 6.0). Shadows are compared through depth textures, the exposure is weighed in short steps, and a drawn compute shader fills up to eight layers in one pass. For the last of these `wgsl.wasm`, which only such browsers load, is 3.9 kB larger with gzip.
- Browsers without WebGPU: a picture holds the page for a quarter less (`start_third` 3.6 instead of 4.9 ms, `starter` 2.2 instead of 2.9, at 1280x720). Only what changed is bound, copies stay on the card, and errors are asked for between two pictures.
- Browsers without WebGPU: in its first minute a game no longer stops now and then to ask the graphics driver for errors, 10 to 70 ms each time on a busy machine. The question waits until nothing is on its way, and a target that cannot be drawn into is named.
- Browsers without WebGPU on Windows: a first visit waits less for Direct3D. The first picture of `starter` comes after 6.9 s instead of 8.8 and that of `start_third` after 6.9 instead of 7.2, and what follows runs smoothly a second to two sooner (Chrome 159, fresh profile, medians of five visits by turns). Loops of shaders that paint once are not written out, pipelines with the same texts share a program, and programs with several outputs are made ready before they are needed. The price: about the fifth picture takes some 144 ms, also on later visits, where the slowest was 36 in `start_third`; the first picture of a later visit comes no later than before.
- `floorplan.read` and `read_image`: a scanned sheet full of dimension lines, hatching and lettering is answered in about a second instead of after minutes; every reading stays the same. Found, with the first half of the cure, by Caelum (caelum0x), issue 10.
- Making coarser meshes of figures with joints no longer takes up to 3 ms of single pictures in a browser: half a millisecond of work in a picture was counted as four times as little as it was.
- Shadow maps in which nothing moves rest in more scenes: up to 512 pushed things in view of a map are looked at one by one, 64 before, and what physics has laid down counts as standing still.
- `phys` in a browser on one thread: a rain of 1,500 mixed shapes and heaps take at least a third less time, 2,000 hulls half, rays into a crowded scene a fifth less. Part of it: whole records are no longer copied only to be read, for each copy is a call out of the compiled code there.
- `phys`: `ray_all` and `sweep_all` no longer copy the trees they search.
- Browser builds with threads: a job of a single piece wakes nobody, so small worlds no longer pay for helpers.
- `phys`: a tick takes a quarter to a half less time than in 0.8: 5,000 bodies in a heap 6.4 ms instead of 10.7 on one thread and 2.6 instead of 4.0 on four, 160 ragdolls 1.7 instead of 2.3, a drum of tumbling things half.
- `phys`: cars on a mesh take half the time, and now share it among threads.
- Browser builds with threads: the solver no longer pays for atomic access that it does not need, and helpers stay awake where another job follows at once. Those that are awake share jobs from 0.01 ms of work on, no longer only from 0.03: with four threads 100 ragdolls take about a tenth less time, fast bullets a sixth in Chrome.
- **Games on several threads keep them in Safari 26.2 on a Mac.** That Safari has a fault with shared memory that grows, so since 0.5 every game ran there on one thread. Now it gets all its memory at the start, 1 GB at most, and four threads. In `start_top` the longest gap between two pictures in three minutes was 35 ms and not 222 (Mac mini M4). iPhones and iPads stay on one thread. A game that stops there, as one does that needs more memory, makes the page start anew, once, with one thread ([docs/WEB_THREADS.md](docs/WEB_THREADS.md)).
- Browser builds are linked with LLVM's `-O2` instead of `-O3`: `game.wasm` is 1 to 2 % smaller (`start_third` 154 kB, `start_top` 207 kB), with the same results to the bit and no loss of speed. Materials with scattered marks (`scatter`) are made faster, and so are voxel columns in Safari.
- Browser builds fold functions that are the same byte for byte: another 25 to 130 kB of `game.wasm` (`start_third` 79 kB, `start_top` 129 kB), 0 to 15 kB with gzip. A quarter of a second more for a build; `--quick` leaves it out. In builds that keep names, such a function bears all of them: `a = b = c`.
- Games with mods are 79 kB smaller in browsers (28 kB with gzip): a graft dropped on the page is kept as the file it came in, no longer unpacked and packed again.
- Browser builds hold what decodes a sound while it plays (`mixer.Mixer.add_stream`) only when the game's code names that call: 38 kB less for every other game.
- Browser builds no longer carry what can only run natively or for a tool: the look through models for flickering faces, the look over the interface without a tool link, the comparison of a level that changed on disk; and no JSON reader for sheets of pictures when they hold no pictures. `start_third` is 105 kB smaller, `start_tiles` 15 kB.
- A page for players asks its server once for each scene, screen and other file that it follows. It asked for each two to four times a second for as long as somebody played. On the maker's own machine or net a saved file is still taken at once; elsewhere `?BONES_FOLLOW=1` does it.
- Every game made with the kit is 20 kB smaller in browsers (10 kB as it is sent): the search for faults of an interface goes only into builds with a tool link.

### Fixed
- `foliage.Grass`: ferns, flowers and the ground between the blades no longer flicker while nobody moves. Which blades cast a shadow was left to the order in which the graphics card finished them, and on an AMD card that is another one in every frame.
- `tools/pack.sh NAME TITLE windows` on Windows works the levels out beforehand again (it did not find `SDL3.dll` and left it to the game's start), and no longer asks for `zip`, which it does not use there.
- The report of the measuring panel (Ctrl+Alt+C) no longer tells the secret in the address of a picture or script that held the page up as it arrived: `SCRIPT[src="…?BONES_TOKEN=…"].onload` stood in it whole, since 0.8.0 too. The address now ends before its `?`.
- `kit`: a figure that is posed once, as the hand with the torch in `start_first`, is no longer torn in pictures between two ticks: on every screen that does not show exactly 60 pictures a second, and on slow machines. `Actor.settle` once is enough.
- Last Post (`show_sprites`) no longer logs a sound that is missing at every blow.
- A window whose colours can only be stored as RGBA, as on Android, gets its picture; before, only BGRA was tried.
- `cast.described`: "red fox" keeps the russet, white and dark of a fox, "brown cow", "black bear", "grey wolf", "blue tit" theirs; a coat of another colour no longer gives a pink belly.
- `cast`: the tail of a horse no longer sinks into the ground, nor do the haunches of a bear and a hare that sit, the feet of the dead and the tails of a wolf, a fox and a cat at rest.
- `cast`: `look painted` in the recipe of an animal was taken for `look facet` in silence, and `beast canine` for the default; the line that names the kind of body may now stand anywhere.
- `look facet`: trousers with low shoes had no shins from the middle distance on.
- `look facet`: thighs no longer come through shirts, coats, dresses and shorts while somebody walks, runs or sits, nor the lining of a hem through its front.
- `look facet`: ponytails and plaits no longer stand up from the crown before they fall.
- Browser builds of games with houses but no castle leave the castle out altogether: 17 kB less of `game.wasm` in `start_third`. Since castles have several plans, five places brought it along without asking.
- `cast.adopt`: a hard plate that followed one joint of the file keeps its shape when that joint is shared out to several of ours. Joints called `Leg05` or `hand06`, which name no side, are told apart by where they are.
- Pictures: a PNG with zeros behind its end, as many exporters pack them into a `.glb`, was taken for damaged and left out, so that a figure came without its colours.
- `rhi`: a browser without WebGPU draws maps packed as BC7, ASTC and ETC2, where it has them (`caps().bc`, `.astc`, `.etc2`): a quarter of the memory on the card. Until now it said no to all.
- `asset`, `gltf`: a model with large maps held up a browser game for 100 to 450 ms while it was read, because its bytes were copied about ten times. Four packed maps of 2048 now cost one late picture at most.
- `model.atlas` and `model.Scene`: a baked relief keeps its slopes when parts are turned, mirrored or packed into one picture.
- `model`: a file with several skeletons is posed with the right one for each mesh; a picture of such a file could end the program.
- `gfx`: the coarser meshes that many copies get by themselves keep the tangents of a baked relief.
- `gfx`: a clear layer that lies exactly on a wall, as lit windows on a hull, is drawn. Where a picture is clear nothing shines or glows, and what a file calls unlit mirrors nothing.
- `gltf`: a clip that is damaged is left out and named in the warnings; it no longer refuses the whole file. Draco and meshopt are named, with what to switch off in the export.
- `cast.adopt`: clips move every mesh of a file whose meshes have a skeleton each, and a joint called `headbase` is the head.
- `cast.adopt`: a weapon in the hand makes neither hand nor forearm thicker, and a plate on one shoulder no longer pushes that arm out.
- `bones model export --light`: a model whose relief is baked was called changed on the way ("triangles or texture coordinates") though its file was right.
- `gltf`: a part whose normals look into it, as some exporters leave mirrored arms and hands, was lit from the wrong side. They are turned round, and a warning names the part (`geo.Mesh.mend_normals`). `bones assets check` goes on naming such parts, and says whether the normals or the triangles are turned.
- `dungeon`: from inside one no longer sees the sky: gaps beside the frames of a mine, over the landing at the foot of its stairs, and beside a door next to stairs.
- `dungeon`: a chest or a key no longer stands in the gap behind a pier, where furniture could shut it in.
- In drawn styles, smoke and explosions painted grass, leaves and near ground black, shock waves left dark squares there, and fire lost its glow. `fire_ring` had no flames at all. Glass, rain and see-through things of a game's own had the same fault.
- `one-bit` and `woodcut` show effects by day; before, they were white on white.
- `bones vfx print`, `review` and the others say when there is no effect of that name, and end with an error; before, they went on with `fire`.
- `look facet`: hair below the brim of a hat no longer vanishes on heads with a low `crown`.
- A head that lies on the ground rests on its hair and no longer sinks into it.
- Looks: people of `look facet` keep mouth, nose and brows in `pencil`, `woodcut` and `one-bit`, and dark skin is darker than pale skin there and in `vaporwave`. Faces lose the rash of large dots in `halftone`, black patches over the eye in `comic-ink`, dark streaks in `leaded-glass`, grey-white patches in `watercolour`, and thin lines on foreheads and noses in `cel`, `clear-line`, `comic-ink` and `halftone`. `clay` has no rings in hair. No look has grey plates on dark skin, hair or beards of planes any more (`cel`, `clay`, `vaporwave`). `comic-ink` shades such faces with a darker tone alone, without hatching over neck and eyes. Mouths in `woodcut` have two lips and are no black hole. In `one-bit` heads far away have solid hair, eyes and a mouth; the cuts of `woodcut` stay calm on a face that turns.
- `tools/bones style list looks` also names `comic-ink` and `cut-paper`, which a game can wear as well as a drawing.
- A browser build left out the code of a part that only a text with line breaks named, such as `"look facet\nanimal_head kind=fox"` in the code of a game.
- `bones character export` writes people of `look painted` again: it stopped with "loose must hold one value per vertex".
- `look painted`: the sleeves of a shirt that a recipe puts on under steel, but after clothes with a lining, stay at the shoulder when an arm rises.
- Effects whose ticks were lost in a long frame: what rides along (`ride 1`) stayed behind by as much as the effect had moved, and what burns for ever never appeared if it was to be born just then.
- `dust_puff` and other smoke showed a square corner.
- Specks smaller than ten centimetres no longer throw shadows like blades under a low lamp.
- The shadow of thin dust goes when the dust goes.
- `refine` with "1.4x bigger", as `compare` advises it, was taken for a layer named `1`.
- Without WebGPU on NVIDIA cards, a shader that names textures of several kinds but gets nothing from them drew nothing at all, without an error.
- The left and top edge of the picture had a strip five pixels wide of another shade where `Post.ao` is on: a slope towards nothing. It is gone, with WebGPU and without.
- The water of `kit.Pools` has the same waves on every graphics card. Its pattern came from the sine of large numbers, of which each driver makes something else.
- Browsers without WebGPU: edges beside bright windows and lamps are as soft as with WebGPU, for the samples of a pixel are weighed by the exposure there too.
- `bones.perf()` had no times of the graphics card in a game whose quality is held (`BONES_QUALITY=2`): the clock rested until the game asked for its numbers, and such a game never does.
- Browsers without WebGPU, Chrome on Windows: `textureDimensions` of a texture that is read from a smaller level on gave half of the true size or less, for the driver says so. Bloom and whatever else reads such views get the true size now, from `webgl.js`.
- Browsers without WebGPU: the exposure is measured on the same smaller picture as with WebGPU again. For a while it was read from the full one, a way round a fault of Chrome on Windows that `webgl.js` has mended since, and every surface came out a little brighter or darker (`start_third`: 18,856 pixels more than 3 of 255 away from WebGPU, now 2,155).
- **WebGL2 on older iPhones, and in the iPhone simulator**: games there were black but for the sky, with `a wrong target, rgba16float, …` in the console. Light is worked out for eight layers in one pass, which wants 64 bytes a texel; those chips have room for 32. How much the card takes is now tried at the start.
- `hair crop` of low-poly people no longer looks like the ears of a cat from afar.
- Low-poly people: no skin shows through short hair, curls and braids at the back of the head, near or far.
- Low-poly women and children: no hard dark patch on the forehead beside the fringe.
- `bones model look FILE.glb` shows exported animals from the front, if they were exported with this version.
- A sound device that never answers, such as that of a remote desktop without its visitor, froze a native game for ever at its first sound. The game now goes on in silence after a second, says so in the log, and has sound when the device comes later. In a browser, a device that fails no longer holds up the sounds of a game.
- `show_isle`, `show_worlds`, `starter` and `first_game` keep their signs and buttons out from under a phone's notch.
- A graphics card that lacks indirect draws or gives a shader fewer than eight storage buffers, as in the simulator of iOS and in some old phones, gets the picture of a browser without WebGPU by itself, with one line in the log. Before, the screen stayed black. `BONES_GPU=small` tries it on any machine.
- `kit`: a setting that was just changed is kept when the player goes to another app and the system ends the game there.
- `vfx` makes nothing for particles where they are left out: such a start has some 20 pipelines less.
- The keyboard of a phone no longer comes up as soon as a game opens: natively, text input begins there only when a field waits (`app.App.keyboard`, which `kit` calls). Desktops are as before. A finger on the field brings the keyboard back after the player put it away. Found by Caelum (caelum0x), issue 8, who also had Bones running in the simulator first, issue 9.
- `ui`: the keyboard of a phone takes an emoji of several code points away whole and leaves the letters before it alone.
- A native game on a phone hears that another app comes in front (`EV_BLUR`), has one frame to save in, and then stands still, without sound and without drawing, until it is back.
- `tools/bones phone play` and `tools/bones play` in Apple's simulator give their picture; they ended with "Maximum call stack size exceeded".
- `nav`: short ways on rough land no longer go round something small on the wrong side. Of 17,551 ways there and back 43 were more than a tenth longer in one direction, now none. The searches are as quick as before. Causes and mends reported by pkyanam, issue 11.
- The profiler for browsers (`BONES_PROFILE=1`, Ctrl+Alt+P, `tools/bones profile GAME --web`) no longer takes a slow game for a slower screen. A game that worked 25 ms for each picture was called smooth on a screen of 120, 144 or 165 Hz, for its beats look like those of 30 or 36 Hz. The rate is now taken from beats that nothing held up. Opened in the middle of a game that is slow all the time, it may still name a rate that is too low, such as 72 for 144, but it does call the game slow.
- `residents` on Windows: a thinker is no longer told `MSYSTEM`, which the shell of Git gives back to every program that is started without it.
- [docs/WINDOWS.md](docs/WINDOWS.md): Windows 11 works, as a user reports, and two steps of building there are shorter: its own `tar` opens the archive of LLVM, and xwin has a program for Windows. The three tests that failed for them on a screen of 144 Hz now ask for what the engine promises, at 60, 120, 144 and 165 Hz.
- The starter `platform` no longer paints the dark wall of a cave into the open sky below a cliff.
- Whoever walks near a lamp no longer flickers, and the shadow that they throw no longer moves in jerks. Lamp shadow maps were drawn four views a picture in turn, so a figure stood in the shadow of where it had been one or two pictures before. Now every view of a lamp that lights something on screen is drawn in each picture in which something moves in it.
- On Low the shadow that somebody throws in the sun five to twenty metres away moves evenly. It moved in every other picture only.
- Where many lamps stand, shadows no longer jump from one to another as you walk past: the old one fades out, then the new one in. A lamp that is brighter for a moment only takes no shadow away.
- A night no longer begins too bright and then darkens in steps. After a leap of the hour or the weather the light that the sky gives was that of before, and followed in jerks of up to 4 of 255 levels over the whole picture, for five seconds and longer on Low. In a browser every scene whose hour is not that of `KitDesc` began so, natively each cut from day to night. Now the first picture has its own light; after a leap of the weather alone the sixth.
- The shadow of a car or a plane keeps up with it far away too. It fell behind in every other picture, on every quality.
- Surfaces that lay in one plane and flickered as the camera moved: on castles the copings of flat roofs and the walks at square towers, on palaces the porch, in stone villages the stones that came through dormer windows, and shutters against the lintel over them.
- In mines the sleepers of a bend lie under the bend, not across the straight track before it.
- The floor of a house on level ground, `building` in a scene, no longer lies in one plane with the ground: grass flickered through the boards and grew in the rooms, in the village of `start_third` too. Whole houses stand 4 cm higher, like a door sill; those with `breaks` have no floor of their own and stand as before.
- More surfaces that lay in one plane: pillars of crypts whose heads ran into each other, the lowest step of stairs in dungeons, the rock over landings in mines, the window sills of towers and pagodas against the stone foot of the wall, corner posts of temples, the round pavement of a village square against its straight rows, the layers of a rug, the walls of the chamber in `start_first`.
- `place scatter ... avoiding inn` keeps out of a house: a `building` had no size there, so tufts and stones came to lie in its rooms.
- What stands in a house at the height of the house, or has no height of its own, stands on its floor and no longer 4 cm in it.
- Baked light has no bright scalloped rims any more where walls, floor and ceiling of a dark room meet. In corners the shader dropped every probe that counted little, and where no other was left it took the light of the open sky.
- `bones guide third person` answered with the short page a second time, and `bones guide third person animal` with the animal alone: the part `person` was read as the second word of the kind's name. The part wins now, and who meant the kind is told its page in one line.
- A plan for a game on a phone said "nothing ready: an app for the shops". It names `bones phone check`, and what is missing: a trial on a real phone.
- The page of limits said nothing of videos: they play in browsers only so far.
- The game on the page about driving (`skills/bones/references/drive.md`) asked for the action `run` and never bound it, so Shift did nothing and `bones check` refused the page's own game. It binds it.
- `bones screenshot GAME --menus` began in the round when the game ran natively, though its help and the page on driving say "from the title (press Enter)": only the browser build had the title. Both begin at the title now; `Enter` and `press Enter` are the same step and begin the round.
- The page of limits said "no phone apps". It says that apps for iPhone and Android are made by `bones phone` and were tried in a simulator and an emulator only.
- The camera that follows somebody (`orbit`, `chase` and the others that keep out of walls) goes through a slim thing that stays between it and its subject, a post, a beam, a box under 0.8 m, in a few ticks of 0.22 m. It used to come up to the thing's back and hop over it in one tick, by 0.8 to 1.2 m, which shows and which `bones playtest` reports as CAMERA JUMPS. A post passed on a sidestep: 11 of 300 tried cases hopped by more than 0.5 m, now none; a box on a thin post beside a landing: 73 of 360, now 6 (boxes of 0.79 m, seen through their diagonal). Walls, their ends and a house's corner are hopped over as before: the eye is never in them.
- The same camera looks once more when one of its four moments ahead finds something in the way, and so knows whether that passes or stays. Past the end of a thin wall, with the view turned by 1.5 degrees a tick, its widest step was 0.79 m and is 0.49 m; by 0.75 degrees 0.27 m and 0.13 m; for a wall of 1 m 0.46 m and 0.36 m.
- `bones playtest`: a camera that comes in fast while the view turns by 2.8 degrees or more in that tick (170 degrees a second) is no CAMERA JUMPS: the whole picture streaks then, and coming in fast for a wall is right. Up to now only a turn of 10 degrees a tick was left out, and the finding said "though the view was not turned" of a view that turned by 6 degrees. It now says "with the view turned by less than 3 degrees".
- `bones character export` of a person in the painted look (`look painted`; the ready `courier`, `falconer` and `ferryman` are such) was refused with `mesh "part": loose must hold one value per vertex`, naming no line of the recipe. The engine tidies a painted sculpt and leaves one list at its old length; a `.glb` has no place for that list, so the export leaves it out and the person is written.
- `bones playtest --strategy scripted`: a goal that was not reached said `it has no marker` also of a goal that has one. It says that nobody walked to it, because only the given input is played.
- `bones check GAME` in a checkout without the graphics driver and the window library says so at once, with `sh tools/fetch-native.sh`. On a busy machine it was silent for minutes first.
- `bones character export ranger --move walk,run` answered `no built-in move "walk"; near it: talk`. It says that a person's export carries no walking and running, why (Bones makes them while the game runs), what to leave out and which clips there are; a wrong name of a clip is sent to `bones character list moves`.
- `bones check GAME` took the recipe of a bird or a ghost that begins with its colours for a person, and refused its first line.
- `bones playtest NAME --keys …` and `--quick` with a game that is not there answered with a stack of the tool; they name the nearest game, as every other command does.
- A command with an option it does not have names the nearest one and the whole line put right: `bones model export chair.txt -o chair.glb` answers `Do: bones model export chair.txt --save chair.glb` in place of every option there is. The same for a command, a game and a guide that are not there, which listed all 49, 70 and 80 names.
- The greeting of the MCP server, `bones guide gameplay` and two references sent readers to other pages and another command than the first page does: all name `bones guide third` and `bones api` now.
- The page of limits said that films play in browsers only. They play in Linux games, on Windows and on a Mac too, and on iPhone and Android in the simulator and the emulator; no real phone has played one. It also names what a seed of 0.8 no longer gives: the same low-poly people (unless `drawn as=0.8`) and the same levels.
- The page of commands said of a check that names another package "fix or remove it first". `tools/bones check NAME` leaves the other game out and checks yours alone.
- `use FILE` found no parts in a recipe whose parts all stand below `if` and `else`.
- A part in a mirror that stands on or in a part outside of it lands about the middle of the model, not of that part: `check` now says so, with the line to write.
- `color=[a,b]` in a recipe was taken in silence and did nothing. Now it is a run of colours, and where it cannot be one (a group, `style`, a tool that cuts) the line says so.
- A game in the browser whose recipes write `style art=…` had an error 404 in its console for the style of its own that it does not have, and `bones playtest --quick` failed for it.
- `net`: whoever left a room just after their direct line to the relay had died stayed in it for the others for up to three seconds. Goodbyes now go over the WebSocket (`Wire.depart`).
- `rtc`: on a line that is dead for a moment now and then, or loses a few packets, games between browsers and native games stood still for up to 1.7 s now and then, although the line was dead for 150 ms: a single lost message set off the alarm for a silent line, which shrinks what may be under way to one packet and waits twice as long each time. Now only silence does that, and even then a packet a round trip goes out, so that the game goes on as soon as the line is back.
- `phys`: great pyramids and walls no longer sway for ever after some ways to set them down.
- `phys`: a chain with 1,000 times the weight of a link at its end opened by 0.9 m; now 0.14.
- `phys`: the wheels of a driving car sank up to 5 mm into the road and pushed its axles out of place.
- `phys`: a ball on a mesh or a height field rolled up to 7 % further than its spin allows, floated and hopped by up to 3 mm at the seams of triangles, and on hills lost up to 70 % of its energy in 2.5 seconds. Now it rolls as on a box. Games with balls or ball wheels on such ground: they roll further, so look at their speeds again.
- `tools/profile-web.mjs`: the first visit stays long enough for a game to write down what it made, so that the second one, which is measured, always finds it. Before, it was chance, and a start came out up to 0.4 s too long.
- Scenes: the coarse levels of a model whose pictures lie beside it had none, and each level unpacked the same pictures again.
- `sculpt`: parts of a mesh lay folded flat onto themselves and showed as dark shards. A step that would turn a triangle over is refused now, and `sculpt look` tells when more than a thousandth of the surface is folded.
- `sculpt`: melted boxes that end in one plane had holes there, and long straight edges notches of several centimetres. Both are gone.
- `sculpt`: with very few triangles a far level was empty and the export failed. It makes the fewest that still look like the thing, and says so.
- `sculpt`: narrow grooves that run askew had stairs and dots in the relief, and the dark line and light rim along them broke up into dashes. Where the shape turns within a texel or two, the texel is now told as a whole: what is narrower fades, and a line stays one line. It costs 7 to 11 % more processor time.
- `assets texture MODEL OUT etc2`: bumps too small to see from afar become roughness on older phones too, whose normal maps cannot say it.
- `assets texture MODEL.glb` kept only the finest level of detail and lost the notes of a file (where a piece of armour is worn, its art style). It keeps both.
- `model export` said "CHANGED on the way" of a sound file when the reader gave a corner of a mirrored seam one vertex more than the export had. It compares what each corner shows now, not the numbers of vertices.
- The test of the slide in whole pixels (`parallel: a snapped slide draws the same pixels, moved by whole ones`) holds on Apple's cards too: its floor is made of squares, for these cards cut a large triangle into smaller ones themselves.
- `town`: a body as `phys` gives it gets into every room of houses, chapels, towers, palaces and castles. No stair is steeper than 45 degrees (84 of 154 in single houses were 52), and there is head room over every step. Beds, tables, open doors and rails no longer cut off a part of a room.
- `town`: the two chambers of a palace can be entered; a tower stood in their landing.
- `town`: the inner corners of ruined walls no longer flicker where a lower part meets a tower.
- `town`: no street of a village ends in the water, and tracks stay on the map.
- `foliage`: "desert dunes with mesas" grows cacti on its rocks; before, `Planting.problem` refused it. A planting without plants is valid.
- `ui`: a speedometer has its gear in the hub of the needle, which passed over it before.
- `ui`: numbers in the themes Midnight and Timber no longer jump up and down as they change: the letters of these two have figures of uneven height, so a text that begins with a figure ("129 km/h", "0:31.2") is in plain ones there, in gauges, counters and results. The same with `letters: "starry"` or `"timber"`.
- `start_first`: the torch burns on the title too, and its flame has no holes after quick turns. An effect of your own that turns with the eye wants `soft 0` for the same reason.
- What tells of a chosen thing (`card things at=chosen`) puts its lines below each other; they stood side by side unless a `column` was around them. A grid whose slots stand in a part of the file's own keeps their size on a phone, and a single column of slots lies down there. `prompt wheel` in a screen shows the key of the action `wheel`.
- `bones ui add` put a screen's call after `g.k.show()`, so its window opened unseen in nearly every kind of game. It stands before it now, and the engine names whatever is drawn after the picture was finished.
- In a part of a screen's own file an empty place showed a blank tip and could be taken up. Empty tips are not shown at all now.
- A bar or another mark that stands inside the body of its own thing, such as a box for a foe, was hidden as if by a wall. `Level.sees` leaves out what the place is inside of.
- On a graphics card without indirect draws, as in the simulator of iOS and in some old phones, sparks, fire, smoke and the plants of `foliage` are in the picture, and the log no longer holds a graphics error at every start. What the program itself writes into a buffer with `BUF_INDIRECT` is now drawn there too; only one that a shader writes to is still refused.
- Films in browsers that let nothing play before a touch, such as Safari with "Never Auto-Play": they never began, not even after it. Now they wait for the first touch or key, and then play with their sound.
- A film over the screen stays where `k.videos[n].video.pause()` stopped it; it went on by itself.
- `vehicle.Driver` eases the throttle as its car slides. It kept it full until now, so a rival that had passed another car on the inside of a bend was carried wide or spun: in `start_race` in about every third race. The quickest one laps a little faster than before, and stays on the road.
- Water of a scene over open sea: no black line down the middle of the picture any more where its width is an odd number, as automatic quality often picks it.
- `mat`: the simplex noise of recipes had a seam at the edge of the tile on Radeon cards, up to 99 of 255. They divide 6 by 6 to a little under 1. The same division is safe now in the atlas of `globe`, for every number of tiles in a row, and in the crests of `water` at the shore; nobody has seen a fault there.

### Known limits
- The first start of a program on Windows with an AMD card takes 5 to 18 s to its first picture, while the driver compiles the shaders; later ones 0.6 to 3 s.
- Apps for Android were tried in the emulator and on one real phone, a Solana Seeker (Mali-G615 MC2): `start_tiles` shows 107 to 120 pictures a second, `start_third` 5 at the lowest quality, and its first picture takes 7 to 8 s, at a second start too; why is not known yet. They need Vulkan 1.1 and Android 9.
- One iPhone 15 Pro Max has run two games, put there with a tool that comes after 0.9: `start_tiles` shows 118 pictures a second, `start_third` about 51 at the lowest quality, where it looks soft, and its first picture takes 18 s after an install and 0.9 s later.
- A game with C files of its own does not link for Android: Blood 0.0.26 has no `ffi` link for it.
- Without WebGPU at most 12288 particles are in the air for all effects together, and an effect gets at most half of what is left when it starts. Heavy `rain` and `snow` are thinner there. The console says once that effects have fewer.
- Without WebGPU `collide scene` meets only the ground that the game has given (`set_ground`, `set_floor`), not walls and things.
- Without WebGPU effects are made ready one thing a picture, from a second and a half after a game has said that it may play some. One that is played before that may show late.
- A room with rollback cannot hide anything: every machine there knows the whole state.
- Across a border between zones `Server.hide`, `Place.key`, `Place.group`, `Place.turn` and heights do not pass; a thing with a key is not shown there at all.
- Whoever has just stepped behind a wall can still be hit by somebody on a slow line.
- Heads in `sculpt` are those `character` makes, with hair and beard of their own; their faces do not move.
- Films on iPhone and Android were tried in the simulator and the emulator only, not on a phone.
- See-through parts of a `.webm` are black on Windows. Windows N and KN need the "Media Feature Pack" for any film.

## [0.8.0] - 2026-12-27

Bones 0.8 makes a new game look finished sooner, builds worlds by itself, and starts faster with many different things.

**New worlds**
- Levels from a text and a seed: roguelikes and platformers in 2D, each played by the engine before you get it. `tools/bones new my_crypt --kind rogue`, `--kind platform`.
- A land without an end, with regions, roads and places, to dig in and to fell trees: `games/show_endless`. An island with village, road and crypt on one map: `games/isle_demo`.
- Dungeons with rooms you draw in letters, and a gate that leads in from a hillside.
- Towns, castles and stations from pieces that fit, which players build on.

**New looks**
- A whole running game in one of 24 art styles or through one of 7 cameras, by one line: `style art=cel`. `games/show_styles` changes from look to look while it runs.
- Title, menus and counters in one of 14 themes: `theme: "Timber"`.
- Grass, leaves, plants, paths and nights that one can play in, as words in a scene: `cover leaves`, `plants say="autumn birch forest"`, `sky look=moonlit`.
- People with better shoulders, cloaks and hats; people with the heads of animals, golems, small round ones. Models look used.

**Better to play**
- Stacks and chains stand. Edges stay calm in motion with `taa: true`.
- Pages start sooner on their second visit. Thousands of things that all differ start up to a fifth sooner and need a third of the memory on the card. Games that need much memory start sooner in browsers on Windows.
- A game in a frame of another site, such as a portal for games, may use several threads in Chrome and Edge, from the second visit on. Not yet tried on a real portal.
- A second match in the same room no longer ignores its guests. A mouse that the browser refused is asked for again at the next key.
- `tools/bones look at my_game` films your game and says what to mend first.

**What you have to do**
- `git pull`, `blood toolchain install 0.0.25`, `tools/blood pkg fetch`, then build your game again.
- Record replays again, and raise `version` in `RoomDesc` and `RealmDesc`: 0.7 and 0.8 do not go together.
- Look at your game once. What shall stay as it was takes one word each; the change log names them.
- **Look through performance reports that you have shown to others.** The report that the measuring panel copies could hold what stood in a script's address, such as a token or an invitation. 0.7.0 has this fault; 0.8 leaves it out.

**How fast it is**
- Beside 0.7: the untouched starters are as fast as before, not faster (DGX Spark, Chromium); the page's thread takes up to a tenth longer, and `start_top` starts later. A game over the line is mostly 4 to 7 % larger. A start with 64,000 different things in Edge on Windows takes 6.4 s, where it took 26 s and more.
- Beside three.js, driven the best way we know: ahead in some scenes, level or behind in others. Behind: the first picture on a slow line, panes that blend on an RTX 5090, sparks on an M4. A small page of three.js is half as large and mostly starts sooner.
- Two statements about speed in the papers of 0.7 were wrong or lacked their source. They are corrected, and the change log says which.

**What it cannot do**: consoles; phones are untried; the full light shader is trimmed in Chromium browsers only; browsers without WebGPU go without fluids and bounced light. The [list](skills/bones/references/limits.md).

### Changed
- This version is made for Blood 0.0.25. In your checkout: `git pull`, `blood toolchain install 0.0.25`, then `tools/blood pkg fetch`. A project in a folder of its own: `blood toolchain use 0.0.25`, then `blood pkg lock` and `blood pkg fetch`. Then build your game again, for browsers too.
- **Recordings, replays and rooms of 0.7 do not go on in this version.** Contacts and joints of `phys` take another course, and `sin`, `cos` and the `atan2` of `f64` round better since Blood 0.0.24, so the same inputs lead elsewhere. Record replays and demos anew, and raise `RoomDesc.version` of your rooms and `RealmDesc.version` of your realm, so that players with an older copy are told so. A snapshot of a `phys` world of 0.7 cannot be read; one of bodies that lie on each other is up to a quarter larger. Within this version all is as it was: the same bits on every machine, with any number of threads, natively, in browsers and after a rollback.
- Blood refuses some code that keeps a borrowed value without saying so (`view_escapes`): where your game or organ has `organ.Place { ..s.places[i] }`, write `s.places[i].clone()`.
- `par.Web` is a bundle now, no longer a layer. `provide { par.Web }` stays as it is.
- The picture that a page shows while it loads has the hour and weather of the game: a build takes them from `sky look=…` of a scene or `sky.Look.named("…")` in the code (night, dawn, day, grey, snow, sand). Every game showed the same sunset before; one that names no look still does.
- **A page built with `tools/build-web.sh GAME` leaves out the tool link.** If a program of yours drives that page with `BONES_LINK`, build it with `BONES_AGENT=1 tools/build-web.sh GAME`. `tools/bones` builds its own copy with the link; native games, `agent.Inside` and the profiler of the browser work as before.
- Grafts: `graft.toml` may hold only the eight keys that its page shows, each with a text in quotes on one line, a list of such texts, or a whole number. Anything else of TOML is refused with its line and the reason, where some of it was read before.
- `SCENE.scene.baked` is now made for scenes with houses or .glb models too, not only for those with recipes. Build the game again to have it; files made before serve as they did. What a game wrote with `kept.write` to files of its own and that holds a `geo.Mesh` has to be written again.
- **`dungeon`: every seed gives another level than before.** A level that has to stay as it was wants to be kept as data. `Kind` has one more case, `.Mouth`: a `match` over it needs a line for that.
- `show_sprites`: the frog croaks. Its sound was a wooden knock, for no words of the kit make a frog; the recipe `library/sounds/frog_croak.sfx` stands in the game now.
- `start_boat`: the two lamps of the jetty light its planks, the boat and the water.
- **`kit`: a `terrain` covers itself.** What grows or lies there suits its colour (meadow, forest floor, sand, snow, stones, earth), its tone changes over tens of metres, ways are worn from the player's start to people, goals and doors where the scene has no `path`, and it is wet and bare where water meets it. Made floors (`material` of bricks, tiles, asphalt …) and hills with `facets` stay as they were. `cover none` under the `terrain` brings back the old ground, `cover KIND tones=0 ways=no` the old cover.
- **Nights and low suns are lighter.** Things get more light of the sky and the moon, shadows of a low sun are softer, the night sky is darker than the land, and by day the shade is 15 % lighter. A `mesh` with `glow` and no `light` of its own lights the ground round it at night, and figures near the eye have a faint light of their own. `sky black=1` in the scene, `Weather.black: 1.0` in code, brings back the old light. `sky.Look.named("night")` is brighter too; the old one is `dark_night`.
- `kit`, `water`: water no longer glows in its own colour at dusk and at night; by day it is the same. That was a fault, so no word brings it back.
- `kit`: `plants kinds=` without a `season` have that of the look: colours in `autumn`, bare and white in `winter` and `snowfall`, light green in `spring`. `season=summer` brings back green.
- `kit`: a `light` in one entity with a `mesh` no longer throws the shadow of that mesh from within 35 cm: no black disc round the foot of a lamp post.
- `gfx`: ground with `rough` 1 drinks the rain, with few puddles where it was flooded before. 0.95 is as it was.
- `kit`: on High four fifths of the blades of `cover` are drawn, a little wider; on Ultra all of them. Flowers, ferns and stones end at half its `reach`, before at 0.65 of it.
- `bones new --empty`: grass, a trodden path, trees and bushes round a clearing, and the hour in one word, `sky look=fair`.
- `nav` reads a `geo.Heights` as the flat triangles that `phys` stands on, and gives banks as much room as walls. Ways that led up banks where a body stopped are gone: on 400 rough lands one way in ten was such, now none of 4,565. Meshes baked from height maps differ a little from before; steep land has less ground to walk on.
- **Title, pause and closing screen look otherwise in every game of `kit` and `ui` that uses them.** `KitDesc.theme: "old"`, or `"old Parchment"` and so on, brings the look of 0.7 back; without the kit `ui.Theme.named("old")` does. The title stands in the letters of the theme on the scene, with a soft dark behind the words only, and the view turns slowly about the hero; an entity `title` with a `camera` in the scene, or `k.front`, chooses another view. At the end the scene stays sharp, darker after a defeat, with what was reached in a panel at the side or at the foot; the best time of a won round is kept in the store under `best_time`. Before, the closing screen blurred and darkened the picture and stood over its middle. Hearts have a rim, the caption of `Hud` stands on a plate, and buttons make a small sound.
- **A game that names no theme gets one that suits its words, camera, art style and light**, the same at every start; a line of the console says which. Until now it was always Midnight: `KitDesc.theme: "Midnight"` keeps it. `KitDesc.letters` left empty, and `u.wear("")`, now mean the letters of the theme.
- `ui`: a game with an interface grows by some 10 KB of WebAssembly before packing.
- `kit`: a native game on a machine without a graphics card (Mesa's lavapipe, SwiftShader) draws plainer by itself, as a browser does there: simpler light, clouds and shadows, thinner grass. One line on the console says so. Pictures that tools take on such a machine change too; `BONES_GPU=card tools/shot.sh GAME build/a.png` gives the full ones, or that word in front of the built game. With a graphics card nothing changes.
- **Models made from words look used by themselves**: wood is boards with knots and sawn ends, iron is forged, rust dark and patchy, colour words washed out, corners hold dirt. `style new` makes them new. `model NAME materials=1` brings back exactly what a recipe without `materials=` was before; recipes that say `materials=2` stay as they were.
- Thin cloth in a recipe hangs between what holds it. `sag=0` keeps it flat, `sag=4` lets it hang most.
- Wheels, pots and other round shapes of a recipe have more sides unless `detail=` says how many.
- **`cast`: people with a `look` line are drawn anew**: sloping shoulders, leaner frames, cloaks that hang broad from the shoulders with uneven folds, deeper folds in long skirts, arms close to the body, hands half closed. Clothes, bones and moves keep their names. Your people as they were: `drawn as=0.7` in the recipe, or `Options { extra: "drawn as=0.7" }`. The oldest ready characters, which have no `look` line, are as before.
- `cast.described`: the same sentence and seed give another recipe than in 0.7, and nobody gets a tool, a bag or a hat that was not asked for, unless a trade brings it. A recipe you saved stays as it is.
- `anim`: `wave` waves beside the head, no longer before the brow, and `Walker.wide` holds arms as far off as before.
- `bones screenshot`, `sheet`, `playtest` (also `--web` and `--keys`) and `bones look at` end their answer with every `PROBLEM mistake:` line of the run, each once with how often it came; `look at` told only the first, `playtest` only those of the run it drew. A playtest with such a line fails.
- `bones check` also reads a person's recipe in the source that begins with its `look` line, and finds parts that this look does not build.
- `bones playtest GAME --keys "…"` takes settings: `--env START=boss` goes into the address of the page. One way to a late moment for all tools: a setting of your own, read where the round begins ([how](skills/bones/references/drive.md#what-is-asked-most)).
- `bones guide third`, `first` and `side` are each one page with a whole running game that uses what a small 3D game needs, each once and under its true name: walking and looking, keys pressed and held, things to take and to carry, a door, lamps, sounds once and in a loop, another person who walks, stands and waves, a hound that follows, words and a note on the picture, winning, losing, starting again, a best time that is kept, a decal, and dusk that turns to night. Below it stand the words for hours, lamps, people, animals, moves, poses, sounds, keys and things, and a person of your own from a few lines. `node skills/bones/game.mjs third NAME` writes the game. The page comes in one answer and is all a maker reads before writing; the ten edits it had before are gone.
- `bones api kit.Hero` tells a type as one writes with it, without `--more`: its fields with their defaults and a sentence each, and the calls on it, those that games use most first. One call is one reading: a type takes at most 2,700 letters, a call of several names such as `bones api kit.Level.take kit.Hero ui.Area` about 4,300 in all, a package with `--more` 5,000 and with `--all` 6,500, where it was up to 58,000. What does not fit is named, and what `bones guide third`, `first` and `side` show in use is named as being on that page. A field by its name, `bones api kit.KitDesc.theme`, is told whole with all its choices. Comments that only say the name again are left out. The questions that six makers asked before their first line take 178,000 letters now where they took 446,000.
- `bones scene blocks` is a table that fits one reading, 8,000 letters where it had 16,000: every block with a line to copy and every field as `name=default` with its choices, range and unit. `bones scene blocks --name light,decal` gives the fields of those blocks in sentences, as before.
- A plan from `bones guide "your idea"` ends with the one page to read next, for a game in first or third person, from the side or from above, a race, a game of tiles, of blocks or on a board. `bones guide top`, `race`, `tiles`, `blocks` and `board` print the whole game that their first command writes, between the commands and the ten changes that made it: one page, and no file to open before writing.
- `bones check GAME` also reads the game's `.level`, `.pieces` and `.style` files, the models that `use` other recipes or name an art style, and the model files among its assets. A mistake is told with its file and line, that of the used recipe too.
- `bones api kit` maps the package. Ask for one name for its signature, example and nearby calls, use `--more` for details or `--all` for the complete list. `bones api --find` looks up uses such as setting the time of day, and a misspelled name brings three suggestions.
- `bones screenshot` and `bones sheet` try a game's own shaders by the rules of a browser after a native run. A shader that runs on your card and would fail for players is named with its file, its line and what to write instead; what only follows from it is counted.
- What the engine could not take of a scene, a recipe, a material, a person, a decal, a camera or letters begins with `mistake:` in the log, and `bones playtest` reports missing and white models as well. A scene says why a recipe cannot be built, not only that it cannot.
- `terrain.Builder.step` takes shorter steps on large maps: alpine of 1024 samples 258 → 118 ms for the longest. The land is the same.

### Added
- `gltf.coded`, `Coded.decode`, `gltf.read_with` and `gltf.read_any_with` decode the pictures of a model where and when you like.
- `rhi.ready(p)`: whether a pipeline can be drawn with without waiting; in a browser asking for it has it made before those that nobody waits for. `rhi.part_likely`, `part_spared` and `part_there` do the like for a part of a shader. `app.Quality.ready` and `gfx.Frame.tiers_ready` are for games with a frame of their own that change quality by themselves.
- `model.Made.dyed`, `model.undyed` and `Weaves.dye_again` keep a finished model without the pixels of its patterns and bring them back to the same bits.
- `app.App.shown` tells a game of your own whether its first picture stands.
- **A camera without perspective**: `gfx.Camera.wide` and `gfx.parallel(target, from, metres)`, `iso wide 18` in `KitDesc.camera` and `seq.RigDesc`, `wide=18` in a scene's `camera` block. Light, shadows, fog, reflections, `taa`, culling, picking with the mouse, land, water, plants and effects all know it. `Camera.snap` (on in `kit`) slides such a picture by whole pixels, so nothing in it swims. Shaders of your own that should work with both kinds of camera use `bones_to_eye`, `bones_range`, `bones_deep` and `bones_eye_of`; `Camera.ray` and `View.ray` are for picking.
- `gfx.Post.flat`, or `picture flat 1` in a look: a whole picture whose colours come out as they are written, to 1 in 255, without exposure and tone curve. For palettes, paper, posters and pixels.
- `geo.Paint.Written`, `written(color)` in shaders of `mat` and `bones_written(color)` in your own: one surface that keeps its colour in a picture that is lit like any other.
- Scenes: `sky fog_near=… fog_far=…` gives fog two colours, near and far, and the sky ends in the same fog. In code `gfx.Environment.fog_hues`, `fog_near`, `fog_far`.
- `Level.camera(name)` gives a game the view of a `camera` block in its scene.
- `gfx`: `frame.time_effect(id, 4)` measures an effect of your own on the graphics card.
- `dungeon.Piece` and `Recipe.pieces`: rooms drawn by hand, a sign for a metre, with doors, chests, foes and furniture, "far from the entrance", "exactly here" or one of several. In the text of a recipe they are lines too. What cannot be had is told in `Dungeon.notes`.
- `dungeon.GateDesc` and `Recipe.gate`: a way in from outside, a door in a slope or a stair down from open ground. `Mouth.put` sets the level into the world, `Dungeon.opening` says what the land leaves open.
- `dungeon.Recipe.builder`: the level of `build` in steps of about a millisecond, for `par.Later`, so that no picture is late.
- `tools/bones sprite draw` paints in gouache, ink, watercolour, pencil, cut paper or enamel. Give the picture a light, join silhouettes, taper strokes and recolour eight ready parts with `use brush`. Start with `tools/bones sprite guide paint`.
- `sprite`: pixel art from few calls. `sprite.ramp(colour, n)` gives a stuff its colours from shadow to light; `sprite.palette("8-bit")` and nine others say what may be used, and `Art.to_palette` brings a picture into them. `Art` paints trees, rocks, clouds, bricks, crates, water, flames and more, `sprite.ground_tiles` tiles with edges and corners, `rim` an outline that follows the light. `Kind.auto` takes several sets of 47 tiles and mixes them.
- `sprite.Doll`: figures from a few colours and measures, with eight movements (`idle walk run jump strike hurt fall creep`), from one side, four or eight. Movements of your own are a few lines of numbers.
- `standee`, and in `kit` `k.doll`, `k.standee`, `k.stand` and the block `standee` of a scene: pixel figures that stand in 3D, lit, with shadows, from the side the eye sees. Hundreds are one draw call.
- `tools/bones sprite check FILE --with "palette=handheld size=16x24"`: colours that do not belong, lonely points and wrong sizes, each with its place and what to do; `--with screen` looks at a screenshot for points of mixed size.
- `mat.Screen.flat()`: screen effects over 2D games. New effects "glass tube" and "dither", and `mat.palette_effect(colours)`, which leaves only those in the picture; all three follow the points of the art.
- `sprite.Sky { exact: true }` shows every colour as it was painted; without it light ones bend towards white.
- Scene: `sky look=moonlit` gives hour, weather, wet ground and grading together; `KitDesc.look` and `Kit.wear` do it from code. New looks: `dawn`, `spring`, `moonlit`, `misty_night`, `dark_night`, `snowfall`, `autumn`, `tropical` and `dust`.
- `kit`: `cover leaves` and `cover earth`, `cover tones` and `ways`, `plants clear=26` for a clearing.
- `gfx`: `Environment.skylight`, light of the sky on things without a brighter sky; `Light.near`, what a lamp's shadow leaves out; `Light.hazy: false` for a point light that mist does not show.
- `nav.Walker.of(body.d.stride(), speed)`: the walker for one very body of `phys`, with its radius, height, step, slope and how high and far it leaps, so that the two cannot differ. `Walker.hop` and `run` set the leap by hand.
- `nav.World.finer(center, half, times)`: smaller voxels in one place of a large land, for a door, a stair or a narrow bridge.
- `nav`: `Mesh.open`, `roam` and `update_some`: a mesh that is a window on a larger land and goes along; `World.add_ground`, `swap_ground` and `swap_shape`.
- `geo.Heights.facet(x, z)`: height and normal of the flat triangle under a point.
- `phys.World.reheight` gives a height field other heights without a new shape; `phys.World.raise` is ground that comes up under crates and characters and carries them.
- `ui`: nine more themes, 14 in all: Lagoon (glass and gel), Timber (carved wood), Brass, Neon, Chalk, Blocks (toy bricks), Comic, Arcade (pixels) and Plain. Each has its own letters, frame, buttons, counters, way of moving and sound, drawn without pictures; a page fetches only the letters of the one it wears, 32 to 53 KB. `KitDesc.theme` takes a name or the lines of a theme of your own.
- `ui`: faces for screens, drawn for Bones: `pixel5` and `pixel8`, which stay on whole pixels, `terminal` and `typewriter` of one width, `seven` and `fourteen` of bars. `u.canvas.face("comic")` gives any face for any text, several at once.
- `ui`: text set free. `Canvas.free` turns, bends and rims a text, `Canvas.along` lays it along a way, `Canvas.letters` moves each letter by a rule of yours, `Ui.free` puts such a title into a panel. Five dances are ready: `ui.Dance.Hop`, `Wave`, `Swing`, `Shake`, `Arrive`.
- `letters`: two pixel faces as points, `letters.dots(letters.PIXEL5)` and `PIXEL8`, for sprite sheets, maps of cells and boards of lamps.
- `ui`: `Theme.named`, `Look.Dusk`, `Ui.big_title`, `Ui.closing_screen`, `Ui.felt` (the sound of a menu), `Ui.counter`, `Ui.icon_rimmed` (an icon that reads over any scene), `Paint.gloss`.
- **Levels for 2D games from a short text and a seed**: package `gen`, seen from above or from the side. Rooms with a purpose, keys before their locks, one-way loops, drawings by hand, caves, farms, islands, platform levels that follow a wanted tension. Every level is played before you get it, in every order of keys, or from the side by the hero of your game; wishes that found no room are named, with what would help. `tools/bones guide levels` has the way.
- `tools/bones level`, also over MCP: begins, checks, shows and tries out such texts. A fault comes with its line and the closest word; `many` makes hundreds of seeds and says how different they are and which failed.
- **Two new kinds to begin from**, small complete 2D games whose levels come from a text and a seed: `tools/bones new NAME --kind rogue`, five floors of a crypt with keys, gates, foes and chests, and `--kind platform`, a goat that climbs a ridge in four stages made for its own jump. Both have an empty version (`--empty`).
- `sprite.Jumper`: the hero of a platform game for `gen`, so that levels are measured and proved with the very `Walker`, `Feel` and size that play them. `Tiles.solids_of` makes the ground of a level.
- `seed`: one seed for a whole game and a tree of seeds below it, by name, number or place (`root.of("floor", 3)`), words as seeds, and dice that decide with whole numbers. A new part of a game changes no other.
- `mat`: `Painter.place` puts down for good what never moves, as `gfx.Batch.place` does, and `unplace` takes it away; `Painter.push_all` pushes thousands of things that all move from several threads; `Painter.free` gives back all its memory of the card. `sent_bytes` and `sent_material_bytes` say what the last `upload` sent.
- `geo.Mesh.settle`, `geo.Model.settle` and `gfx.Batch.know` settle ahead whether anybody can see the far side of a triangle of a mesh, for games with many meshes of their own; `gfx.Batch.far_sides_left_out` tells what the batch knows. `tools/far_sides FILE` tries a recipe or a `.glb` of yours and names a mesh that would lose a side one can see.
- `gfx.Batch.own_lists`: how many placed lots have a list of their own on the card.
- `fewer.Chain.of_all` makes the levels of one mesh for several surfaces.
- The words `new`, `clean`, `used` and `old`, on a part of a recipe or on `style`.
- Walls of plaster, concrete, stone, darkstone and sandstone lie in patches of a size that suits the part, so that a wall has no cracks as long as a person nor the same crack side by side; `cracks=0..1` says how many there are, `scale_tex` how large a patch is. Steel, aluminium, gunmetal, brass and copper have fine lines.
- `bones model export`: `--most 20000` keeps a file to a number of triangles, or says what to do; `--shade corners` cuts no flat face for the baked shade, so that a box has its 12 triangles, and `--shade none` bakes none; `--parts lid,handle` makes these parts nodes with one mesh for each material and joins the rest; `--unturned` leaves the top node unturned. `model.Bake.most` is the same limit in Blood.
- Model recipes: `sides=` on a ball, from 8 (coarse) up.
- A recipe in a scene may be in an art style (`style art=comic-ink`) and may use models of the library by name (`use barrel`). Browser builds and packed games bring those files along.
- `mat.Painter` uses the colours in a mesh's vertices: a model of many colours is one mesh and one draw. They reach shaders in `in.tint`; meshes without colours look as before. `Painter.meshes(model)` takes a whole model so, a recipe's in one line.
- Cars: `vehicle glass=0.6 gloss=1` in a scene, `vehicle.Paint { glass, gloss }` and `kit.Ride.painted` in code: windows one can look through, with seats, wheel and dashboard behind them. Dark windows stay the rule.
- `cast`: `headwear kind=` with nineteen hats, caps, helmets and cloths; `animal_head kind=` with fourteen heads of animals; `golem` for somebody built from boulders, with `moss`; `body proportions=round` for small, round people with large eyes. In a sentence: "frog man in a cloak", "stone golem with moss on its shoulders", "small and round".
- `cast.described` knows bare chests, arms and feet, hats by their kind, undertakers, nomads, maids, bards, spirits, robots and more.
- Characters from other programs can have living skin, shining hair and wet eyes: a line `skin = auto` in the table beside the model (`bones character adopt`), or `skin=auto` in the `model` block of a scene, finds the materials by their usual names; `skin`, `hair` and `eyes` with names decide by hand. Without the line a figure looks as before.
- `tools/bones character film`: `stand`, `turn`, `set_off` and `halt` show somebody who stands about, turns on the spot, sets off and stops.
- `phys.BodyDesc.steady`: for heavy loads on light things, cranes and chains. This body, and all that hangs together with it, is worked out in smaller steps: a load 100 times as heavy as the box under it sinks in 8 mm instead of 39, and a chain with such a load gives way by 8 cm instead of 31. That group takes about twice the time; all others stay as they were.
- `par.crew` and `par.hands`: one long job of many short passes that the threads share out among themselves, in browsers too. `par.chunks` stays the way for pieces of a list.
- `gfx`: `Post.one_sample`, and `KitDesc.one_sample` in the kit, beside `taa`: the scene is drawn with one sample a pixel instead of four. It saved 16 to 20 % of the graphics card's time on an RTX 5090; thin bright lines flicker 3.5 times as much while the camera turns, as much as without `taa`, and a little while it stands. For dense scenes on weak cards, not for wires, blades of grass or thin bright bars. Off by default, and no quality level switches it on. Cut-outs of your own with `alpha_to_coverage` need a part `//#single` in their shader to keep soft edges there.
- **A running game in an art style, with one line**: `style art=cel` in a scene, `KitDesc.style`, or `k.draw_as("cel")` while it runs, natively, with WebGPU and with WebGL2. There are 24 looks: `cel`, `comic-ink`, `halftone`, `clear-line`, `pencil`, `ink-wash`, `one-bit`, `woodcut`, `two-tints`, `folded-paper`, `flow-bands`, `glow-grid`, `old-rpg`, `early-console`, `watercolour`, `oil`, `gouache`, `haze`, `cut-paper`, `clay`, `yarn`, `leaded-glass`, `silhouette` and `vaporwave`. Paint, stitches and dots belong to the things and walk along with them. The README of `engine/style` says what each can be told and what looks poor in it; `games/show_styles` shows them in a yard, a valley and a hall.
- **A game filmed by a camera that is not perfect**, in the same way: `fish-eye`, `body-camera`, `night-vision`, `tape`, `old-phone`, `security-camera` and `old-film`, each with settings from nothing to too much. One look and several cameras go together: `k.draw_as("cel + tape slip=0.3")`.
- Looks of your own are two text files, `NAME.style` and `NAME.wgsl`; `library/styles/hand.wgsl` and `strokes.wgsl` have marks to share. Styles obey `Reduced motion`. `gfx.Batch.is_ground` says that a model is the ground, for looks that draw ground otherwise than things.
- `Kit.towards(x, y)` and `Kit.pixel_of(point)` go from a pixel into the world and back, through a bent lens too. `Kit.pointer` does so by itself.
- `bones style list` names the looks and cameras; `bones style list --what looks` says what each is. `SHOW_TIMES=all build/show_styles` tells what each look costs on your card.
- `rhi.dress` puts WGSL into every shader with the light of `gfx.PRELUDE`, and `gfx.Frame.wear` draws with it: for games without `kit`.
- `bones check GAME` finds names that point to nothing, without running the game: sounds, effects, marks, gestures, looks, fonts, people, plants, cars, places of a scene, files (loops, pictures, portraits, models) and materials in words, in code and in scenes, also through your own functions and lists. It gives file and line and the nearest names that exist, or the command that makes or fetches it. A name put together while the game runs is not guessed at.
- `bones check`: for habits from other languages (use after a move, a number without a type, `Vec.remove` left unhandled, `??` on a `Result`, `total_cmp` on an `f32`), and for a field that is put back though it was only looked at or read beside the one a call changes (`live_view`, `view_escapes`, `call_aliases`), it writes your own line put right, `write it like this: …`, or two short patterns where it is not certain. The first rows of the Blood page in the skill are the same.
- `bones model check` and `look` say when the numbers of a part were most likely meant otherwise: a radius for a width, half a height for the whole, a middle for a foot, a radius and a length the wrong way round, centimetres for metres. The line says what was read and what to write. `bones model guide` ends with one line for each basic shape that says what its numbers are.
- Ordinary words for clothes, hats, jewellery, tools, hair and beards in the recipe of a person: where the look has no such part, `bones character`, `bones check` and the mistakes of a run give the line to write instead, `"hood": nothing builds "hood" in this look; write in look real: headwear kind=hood`, the nearest there is, or the socket for a model of your own. `bones character words sunglasses` answers for one word, `describe` for each word it could not use. The words stand in `library/words/wear.txt`.
- `agent.note("lever by", "hold use 3s")` beside `goal` and `marker` tells `bones playtest` what completes a goal that it cannot guess: the goal's name and `by`, then any input of `--play`, with the names of controls for keys.
- `bones screenshot GAME --menus --play "press Enter, …"` plays as a player has it, from the title to the closing screen and its buttons.
- Lamps by a word, on the pages `guide third`, `first` and `side` and in `bones scene blocks`: candle 1, hand lantern 8, torch 20, fire in a bowl 40, lamp on a post 120, street lamp 300 candela, with the range of each and the rule that tells whether a place reads as lit.
- On the pages `guide third`, `first` and `side` the hound of the game sits down beside the hero (`b.play("sit")`), wags (`b.knob[i] = 1.0` for the knob `wag`) and gives voice when the gate opens (`b.play("roar")` and its mark `roar`), and one line each tells how a cat, a recorded meow or bark, ready smoke and dust come into a game.
- `tools/bones look at GAME` plays a game and puts the pictures on one sheet with up to five things to mend. Also `--web` and the MCP tool `review`. See [Look at a game](docs/EYE.md).
- `tools/bones playtest GAME --keys "Enter, hold W 2s, Space, shot finish"` plays the delivered page in a fresh browser with real keys and mouse, a timed console log and pictures. `playtest --folder DIR` tries a folder as it is. Errors and requests outside the folder fail the test. `visit(dir)` in `tools/browser.mjs` is the same for a tester of your own.
- `bones guide third`, `first`, `side`, `top`, `race`, `tiles`, `blocks` and `board` each give a playable game and ten edits. `bones guide build`, `publish`, `html` and `hosting` lead to the browser guide, and `bones NAME guide` is taken as `bones guide NAME`. Long guides give the command for the next page.
- Sounds from words: where two words name two sounds and only one is heard, as in "sword whoosh", or a word means nothing and another decides, as in "bow shot" (a gunshot), `bones check`, `bones sound render` and a game that runs natively say so and name the words. The sounds themselves are what they were.
- `app`: a constant for every letter, digit and function key, for Shift, Ctrl, Alt and Command on both sides, and for Insert, Delete, Home, End and the page keys; scripts of `bones play` know them by the same words. One table has them all: `engine/input/README.md`.
- `rhi.refused(why)`: for a package that draws something else in the place of a shader that will not do.
- Windows: `tools/bones playtest --folder FOLDER --keys ...` plays a finished page there with real keys, as elsewhere. Native games still have no link on Windows.
- **`worlds.Endless`: a land without an end** from a seed and plain rules (`worlds.Rules`): hills, mountains, fens, moors and table land, rivers, woods, villages, roads and bridges. It takes at most 2 ms of a frame, is forgotten behind the eye and comes back the same, natively, in browsers and with any number of threads. `dig`, `fell`, `log.text()` and `load` keep what players change as a short text; `worlds.Footing` and `worlds.Ways` bring the ground for `phys` and `nav` along; `Endless.attend` makes land without a card, for servers. `games/show_endless` is a whole game of it.
- **`worlds.Chart`: one map of a finite land that every maker reads and writes.** `chart.find(Wish { … })` gives a place, or says which part of the wish to loosen; `Chart.road` lays the cheapest way that nowhere climbs more than it may, with bridges; `Chart.town` and `town.Recipe.build_on` put villages on land that others have shaped; `worlds.lid` closes the land over a pit with rooms in it. `games/isle_demo` makes a whole island from one seed so.
- **`pieces`: towns, castles and stations from pieces that fit together**, written as text. A plan with a way to the top comes first, so everything built can be walked; players add and take away storeys, ways and gardens. `tools/bones pieces` checks a set, draws a sheet of it and shows what a seed builds. Two sets to begin with: `harbour` and `station`.
- Scenes: `plants` grows trees, bushes and flowers of `foliage` from the scene's text, by kinds (`plants kinds="oak 2, birch, fern"`) or by words (`say="autumn birch forest"`), all over the land or round one place. They keep off paths, water, houses and starting places, and their trunks stop people and cars.
- `foliage.Woods`: plants for a land without an end. Any rectangle is planted alone, in any order and on any thread, and fits its neighbours; what is felled or planted by hand stays so. `Forest.follow` shows them, `foliage.Turf.rolling` has grass that goes with the eye. In a kit game `Kit.grows` puts the grass, flowers and stones of a scene's `cover` on ground of your own.
- `terrain`: `mountains x= z= reach= long= angle=` puts one massif where you want it; `flatten over=1` makes a dry pad beside a river; `Map.left_out` and `Recipe.doubts` say when `rivers` give none, and which `catchment` would; `Builder.part(samples)` builds in smaller pieces while somebody plays.
- `town.Town.plots` and `gardens`: the ground of each house, and of each fenced garden.
- Scenes: `terrain facets=4` makes the ground of flat triangles, for low-poly hills. Feet, wheels, water and ways are on the same planes.

### Faster
- A flat game that never opens a 3D scene is smaller: it leaves the shaders of `kit` for one out, `start_tiles` 0.68 instead of 0.76 MB with gzip. A plain build leaves the tool link at home, and every page is 13 KB smaller, for the comments of its scripts stay at home too (`BONES_COMMENTS=1` keeps them). **Most 3D games are larger all the same**: see Known limits.
- **The first picture in a browser waits for less.** Shaders leave out what the first picture does not need: the sun, lamps with shadows, a sky that is the same in every direction, coats, cloth and glass of your own materials that name none. It comes as soon as something needs it, and a running game does not wait for it. A game no longer waits for a `game.pack` that is not there, and `mat.Painter` has its first shaders compiled while the first models are on their way.
- **The second visit starts sooner.** Patterns of textures are kept once and no longer with every model, so nearly all models are worth keeping. And a page whose first picture needs no shadows of lamps no longer begins with a shader that the first visit never made: on a Mac with an M4 a page with a sun and eighty boxes was there after 0.53 s, and is now after 0.08 s.
- In Chrome and Edge on a PC with eight threads or more, what the first picture does without for a moment, such as glass, is made beside what it needs and no longer after it. A room full of panes was whole after 0.97 s and not 1.36, `dogfight` after 3.7 s and not 5.9; the first picture of `dogfight` came 0.15 s later for it (RTX 5080, Windows).
- The pictures of a `.glb` or `.gltf` are decoded apart from the model, on several threads where there are some. The helmet of the glTF example of three.js, five pictures of 2048 px, is whole in a browser after 433 ms where it took 504. Without threads a model that a running game asks for is decoded one picture in a tick, so the game no longer stops for all of them at once.
- `gfx` and `ui` ask for memory of the card when something needs it: a scene without refraction saves up to 22 MB at 1920 x 1080, one without frosted glass 2.8 MB.
- Without a graphics card a native game shows its first picture much sooner: `start_third` after 9 s instead of 21, `start_top` after 8 instead of 13 (SwiftShader, 10 cores, 589 x 331).
- Games that need much memory start sooner in browsers on Windows, and where a page has no threads: the page sets memory aside by the lot, where the game asked for 64 KB at a time. In Edge 159 on Windows the way to 224 MB took 0.7 to 0.8 s and takes 4 ms, to 900 MB 11 to 14 s and takes 0.05 s.
- `dungeon`: a level is made in about half the time.
- **Thousands of different things, each with a mesh of its own, are at full speed almost at once.** Bones looked at each mesh while the game drew, for 2.75 s with 4,000; now it is through within half a second (0.75 ms a picture over the first three seconds instead of 3.0; Chromium, Linux, RTX 5090). Placed by the hundred, single things share their buffers: 90,000 of them asked the browser for 91,494 buffers and now for 1,029, and start after 8.4 s where they took 10.6; on Direct3D 12, where every small buffer takes 64 KB of the card, such a scene took 84 s.
- `mat.Painter` sends only what changed since the picture before: of 100,000 things of three kinds of which few move, 0.01 MB in each picture instead of 8. With thousands of materials their numbers lie together: 4,000 things with a material each take 1.1 to 1.2 ms a picture where they took 1.8 to 2.4 (RTX 5090, Chromium 148).
- A plain loop that pushes thousands of copies, `for x in all { b.push_tinted(id, x.placed(time), x.tint) }`, only writes down where they are, and `upload` packs them, in a browser on several threads. `push_all` also shares out what the game works out for each copy, and stays the fastest way.
- `gfx`: models that have the same mesh and differ in their material alone get their coarser meshes together, for the work of one: nine models of one dancer of 28,000 triangles have theirs after 230 pictures instead of 1,740.
- `gfx`: a lit shader in a browser has lamps, fog, the shadow of clouds and occlusion only where the scene has had them: 2 to 9 % off the scene pass of scenes without them on an RTX 5090, up to 18 % on an M4 with panes of glass. In Chrome and Edge, with WebGPU and a graphics card only; a scene that has all four, as every starter has, gains nothing.
- `gfx`: blended things such as glass read the sun's shadow in one cascade with four looks at fixed places, where up to 32 were taken before, and flat panes are drawn with one call instead of two. The near, soft shadows of `Post.soft_sun` stay as they were.
- `gfx`: a shadow map that would show what it shows already is not drawn again. A page of cascaded shadows takes 0.58 ms of the graphics card instead of 0.91 at 1080p on an NVIDIA GB10; while the camera walks a few pixels at the edge of a far shadow may differ.
- `gfx`: a plain look with one effect of `mat` takes two passes instead of four.
- `mat`: a solid surface of your own that says nothing of `alpha` can no longer drop a pixel, so that Apple's cards leave out what something nearer covers.
- `vfx`: sparks and other round glowing sprites with `soft 0` are drawn by a leaner shader, and effects keep the depth of the last picture only if one of them has `collide scene`.
- `phys`: heaps, stacks and rubble, for contacts are kept while nothing moves. A tick of a settling heap of 5,000 mixed bodies takes 11 ms on one thread where it took 17, and 4.1 on ten where it took 5.2; 4,000 bodies on a triangle mesh 10.5 ms where it took 26; a pyramid of 5,050 boxes 7.8 ms where it took 10.3 (Linux arm64, Cortex-X925).
- `phys`: ragdolls, chains, bridges and everything else on joints. A pile of 160 ragdolls takes 2.9 ms a tick on one thread where it took 4.7, a chain or a bridge half (the same machine). They hold as well as before.
- `phys` in a browser with several threads: contacts and joints were solved on one, however many the page had. In Chrome with four threads 10,780 boxes in many small pyramids take 6.8 ms a tick where they took 15.3, 5,000 bodies in a heap 6.5 where they took 8.7 (Linux arm64). A page without threads takes as long as before.
- **A game in a frame of another site, such as a portal for games, may use several threads**, whatever the site around it sends. It works in Chrome and Edge, from version 137 on a desktop and 146 on Android, and from the second visit on; the game needs no change, and scripts of the portal still load, though without cookies. Until now such a game had one thread. Firefox and Safari know no such way yet, and there it still has one. Not yet tried on a real portal. See `docs/WEB_THREADS.md`.
- `gfx`: `Post.taa` costs less, with nothing to change in a game. The passes of a still room with ambient occlusion and `taa` take 1.3 ms at 1080p instead of 1.8 on an NVIDIA GB10 in Chrome, and `taa` in `start_third` and `start_race` a fifth less than before; where no smoke, rain or glass is in the picture it takes another fifth less and holds 17 MB less at 1080p. A late pass that writes depth, as water does, costs one more copy.
- `kit`: with `taa` the clouds before the scene are drawn only where a cloud can stand before something: `start_race` with `taa` needs 14 % less of the graphics card (3.68 to 3.17 ms at 1080p on a GB10). A game that shows glass or other blended things gains nothing by it.
- `tools/build-web.sh GAME --quick` builds a preview in `build/try/GAME`. It keeps the program across scene edits and skips baking and the second wasm unless asked for threads. Also `--quick` with `bones build`, `screenshot` and `playtest --keys`. For delivery run `tools/build-web.sh GAME`.

### Fixed
- **In a browser a key, button or touch that came while the page still loaded was lost.** The game now hears everything once and in order; what was let go of meanwhile does not stick.
- `kit`: on a slow machine a browser game no longer plays unseen. Until its first picture stands it plays half a second and waits. Not in a game that talks to others, and never for more than 30 s after the last shader was made.
- In Chrome on a Mac a first visit stood still for moments soon after the title, while shaders for later were compiled. They are made one by one now, with rests. The quality changes in a browser only when the shaders for it are there, and in Chrome and Edge a running game no longer stands still when its first lamp with a shadow lights up.
- Browsers: a loop that waits for its file with `app.load_now` no longer hangs the page. Where a loop can never end, the page says so and stops.
- Browsers that have WebGPU but find no graphics card for it: after some seconds the picture froze. The game goes on by WebGL2 now.
- Browsers on Linux with an NVIDIA card: when the graphics process dies before the first picture stood, as driver 620.85 sometimes does, the page loads itself anew, once, in place of "The GPU was reset"; and what keeps the driver from it works at every visit, not only at the first.
- In browsers a shader that a game compiles itself (`rhi.try_shader`, and so every `mat.Painter` shader of a game's own) no longer brings `bad handle: shader … is gone, or never was`.
- **Corrections to the papers of 0.7.0.** In `docs/PERFORMANCE.md` the row of `mesh_batch` on an RTX 5080 said "0.56 with 0.6.0" behind a ratio, and it was milliseconds: 0.7 took 0.44 ms against 0.37 of three.js (0.84 times), 0.6.0 took 0.56 (0.65 times). `engine/rhi/README.md` said that `show_sprites` in three.js shows a picture 0.9 s late on a busy machine, without the browser and the day; it was not seen again in Chrome 159 in a window, where three.js was at most 0.24 s behind in another scene, so the sentence is gone. And "three.js in its fastest way" was too much: three quick ways of r188 were not tried then. With them 500 lamps are level on that card, where the table said 1.10 times, and so are 100,000 copies, where it said 1.23, if a grainier far field is taken in return.
- `dungeon`: the vault over an opening had undersides that were seen from above only, and in mines there were cracks in the corner of a room beside a door.
- `dungeon`: seeds 7919 apart gave levels that began alike.
- Drawings: `frame walk-1` is the frame walk-1, as `frame walk 1` is; it was refused as a calculation. Between two numbers `-` is still minus.
- `sky`: when the sun jumps by more than two degrees from one picture to the next, as in a cut to another hour, the next picture no longer shows clouds of both hours in squares.
- `water`: foam on waves and in rapids breaks into fine bubbles and curved streaks, at the same cost.
- `nav`: no side of a piece of walkable ground cuts more than 0.8 of a voxel into a wall.
- `phys`: a character that walked down a slope along the foot of a bank too steep for it stood still for good. It now follows the foot of the bank.
- `Actions.pressed` and `Actions.released` tell of a key, mouse button, pad button or touch that was let go and pressed again between two ticks, and of a tap that follows another at once: a quick second jump was lost. Recordings keep it. (#6)
- A tap shorter than a tick goes the way of its key: with `-A +D` a very short A moved to the right for one tick. The same for a pad's button, a touch and the wheel.
- `ui`: outlined and glowing text no longer has a faint dark box round every letter, and `TextStyle.outline` goes up to half the size, as thick at every size; beyond a tenth of it large letters used to get a box instead of a rim.
- `rhi`: in a browser, a game that the graphics card cannot draw at the full pace of the screen comes at even steps, and answers sooner. Before, a picture that took one and a half beats of the screen came after one beat and after two by turns. In Chrome on a Mac such a game no longer stops for a picture about once a second.
- `rhi`: in a browser that waits for no screen, as in a benchmark, a game whose pictures took 5 to 7 ms could wait for every second beat of a screen that is not there, and drew half as many for seconds. On a screen nothing changes.
- A machine without a graphics card that needs a second for a picture draws fewer pixels after five pictures instead of eleven.
- `gfx`: a small mesh that is folded through itself, such as the coarsest level of a cloth, is not taken for a closed one any more, and where the processor draws a coarser mesh is asked for itself: both lost sides that one could see.
- `gfx`: the far pictures of a model that is hidden keep its shadow, as the model itself does, and those of a model with `casts: false` cast none. `Batch.add_levels` with far pictures as large as the model's own maps no longer fails with "conflicting usages".
- `phys`, `nav`, `ws`: what two threads write side by side now lies at least 128 bytes apart, as 0.7 did for `gfx` and `sprite`. No time was measured for it.
- A stone or plaster wall with a broken size no longer keeps a build running for ever.
- Model recipes: a material of your own keeps its name in files and for games (`wall` could come out as `plaster_wall`), and one that is made further down in the recipe is reported as that, with its line.
- Model recipes: `bevel=0` on a strap (`pipe … flat=(w,h)`) leaves its edges sharp. On an `edit` line, where it comes too late, `check` and `look` say where to write it.
- Model recipes: `uv=cylinder` goes straight round the axis the part is round about and meets itself at the seam; on a thin ring or a cone it was askew. `grain=y` still names another axis.
- `bones model export` says how many of its triangles are cuts for the baked shade, which `look` does not count, and that the top node is turned by 180 degrees.
- `bones model view RECIPE --save FILE.png` keeps a single picture, as it kept a sheet of many; `look`, `sheet` and `lods` too. It was passed over in silence.
- Pictures of round things from `bones model` no longer show a hard edge where the light ends.
- `gfx`: a material with `skin` keeps its colour texture and its normal map; a scanned head turned white. `gltf`: materials of FBX files keep their names.
- `cast`: a shirt no longer shows between the leather panels over it, the corners of a cloak no longer come out through the hood that lies on it, and a knife or a blade at a belt (`at=on_belt…`) hangs with its point down.
- `cast.described`: a shirt lies under the apron that was named with it, and no coat of the dice comes through it.
- `phys`: tall stacks stand. Towers of 20 and of 50 boxes leaned over and fell within a few seconds when their bodies were not allowed to sleep, and so did five light boxes under one that weighs 100 times as much.
- `World.joint_load`: a motor or spring that was switched off no longer counts with the push it had last.
- `net`: in the second match of a room whose host decides (`Server`, `Client`) guests could hardly steer. What they had said last in the match before was still there, and their first inputs of the new one passed for old: of about 200 the host heard 6. A match now begins without them.
- In a browser a guest who came into a match by the host's press got no mouse until they clicked. Any key but Escape asks for it again.
- **The report of the measuring panel (Ctrl+Alt+C) keeps the page's secrets to itself.** Where a script held the page up, the report told the script's whole address, and for the page's own script that is the page's, with a `BONES_TOKEN` or an invitation in it. What stands behind `?` is left out now. 0.7.0 had it, too: look through reports that you have shown to others.
- `gfx`: `Post.taa` softened and unsettled fine patterns of a single hue, such as gravel, grey cloth or a grating. Standing pictures are up to a third closer to one drawn at twice the size, and flicker less.
- `kit`: with `taa`, or with glass or water in view, outlines before an open sky with clouds are smoother by a hair.
- `bones playtest` said "nothing the player can press completes it" of levers, valves and people who need help. It now turns to the marker, and from other sides too, holds each action up to 4 s and remembers for the next goal what worked. When nothing helps it names what it tried and how to give it a hand. A key that only does something when held is no longer called dead.
- `bones screenshot` and `bones play`: a click, Enter or a gamepad button of your input now presses the buttons of pages that a game draws itself. If the round had ended before, where tools leave out the closing screen, the answer says so.
- A game that ends in `bounds_check in ui:ui.Ui.add` calls its interface in a picture that is not drawn: the tools now say so, and where the calls belong.
- `bones new GAME --idea "…"` names the words that it could not match and says that this is no fault.
- `bones playtest` calls a key dead only when nothing in the game asks for it. A key that works at certain places is a note: the tester did not come there, and a goal with a marker leads it there.
- `CAMERA JUMPS` speaks only of what a player sees and says what else changed in that frame. A hop of a few centimetres is a note.
- `bones check` knows every move of the engine: it called `nod`, `sit`, `sit_down`, `stand_up`, `crouch`, `kneel`, `guard`, `shiver`, `carry`, `pick_up` and `shake_head` missing in `learn_whole`, though they are there and play.
- The pages `guide third`, `first` and `side` name the verbs of a pose by the part that takes them, and the whole poses; `head back` and the like, which the old line seemed to allow, are no verbs.
- `bones test` of a game that has no tests yet says so and shows where a first one goes, instead of "does not compile"; for `--name` with a title that no test has, it lists those there are.
- `bones playtest`, `profile` and `screenshot --web` with a game that has `kit` or `agent` in its `package.blood` but never opens it waited up to ten minutes for an answer. They say at once what is missing; a picture is taken all the same.
- `bones screenshot --web` waits until the shaders on their way are made; `bones screenshot` no longer calls a picture in two colours flat, and says so when a program ends without a picture.
- `Level.open_with`: files that only its edits name are loaded, and so are those of an edit made while the game runs.
- Messages that did not name their cause do now: a box with a side of 0 m; `arm-tree` as a name in a model recipe, where `-` means minus (write `arm_tree`); `bones sound render door.wav`, where the file belongs behind `--save`; a shader file that is not there; a game without letters of its own.
- `app`: an app took every fault of the graphics card out of `rhi.take_error` as soon as its picture was shown, so a test that draws with an app or the kit never saw one. They stay there now.
- `BONES_DRAW=0`: a game that takes models away while it runs stopped with `integer_overflow` after some seconds.
- The measurements of a page (`BONES_PROFILE=1`, Ctrl+Alt+P) named the graphics card although WebGL2 drew. They say "no WebGPU" now.
- `tools/bones` hands `BONES_GPU` on to the game, as the line in the console advises; before, only `tools/shot.sh` did.
- `tools/bones guide` knows more words: `themes`, `menus`, `cloak`, `golem`, `cel`, `plants`, `night`, `endless` and others.
- `page.screenshot` of a page from `visit` or `launch` (`tools/browser.mjs`) shows the game on Linux without a window, too. It was black there, and only `shoot` gave the picture.
- `tools/bones test my_game` said "does not compile" when the compiler lost track of the game's tests while other games were built at the same moment. It asks a second time now.
- Two commands of `tools/bones` that build in one checkout at the same moment cancelled each other ("source was superseded by a newer owner"). The older one waits for the newer now and then has its turn.
- A game that was deleted or written at the moment another one was built stopped that build ("cannot read this file"). It is tried again now.
- A game that stops in a browser says only `unreachable` there. `bones playtest` and `screenshot --web` now add what that means, how to get the file and the line, and what to look at if only the browser stops.

### Known limits
- Most games in 3D are larger than with 0.7: 4 to 7 % more over the line. [Every starter](docs/PERFORMANCE.md#bytes-of-080).
- The first visit in Safari stays slow. In its engine on a Mac mini M4 `start_third` shows its first picture after 12 to 17 s, nearly all of it for making shaders ready, with 0.7.0 as with 0.8. Later visits take 1.0 s.
- `net`: a host who begins the next match in the very moment the last one ends, sooner than word of it reaches a guest, still misses most of what that guest does in it. Show a result or a countdown of a second between matches.
- On Apple's cards a picture of `gfx.parallel` that slides by whole pixels (`Camera.snapped`) is not quite the same picture moved: at the edges of what the view cuts off some points differ, 121 in the picture of the test. It was so in 0.7 too.

## [0.7.0] - 2026-12-26

0.7.0 makes games start sooner and draw faster without a change to them, puts Bones beside three.js scene by scene, and lets your agent find faults in models, cameras and files by itself. Build your game again and it has the first part:

* shaders compile in about half the time, so the first picture of a first visit comes sooner: `starter` after 1.26 instead of 1.49 s, `show_players` after 1.15 instead of 1.36 (Chromium, Linux, RTX 5090), and a plain page with one glTF helmet after 0.53 instead of 0.90;
* the graphics card draws solid things nearest first and leaves out the far sides of closed models: an NVIDIA GB10 has two fifths less work with `start_top`, a sixth less with `start_third`, an eighth less with `start_first`, and as much as before with `starter`;
* many copies of a fine model get their levels of detail by themselves: with 100,000 copies the card has 1.07 instead of 2.88 ms of work for a picture (Chromium, Linux, RTX 5090);
* what is new in the picture, such as a first effect, no longer costs a picture when its shader is ready in time;
* the camera of `kit` no longer jumps to the player's back at a wall: 3 jumps instead of 53 in twelve minutes of random walking through `start_third`;
* in the twelve games of `tools/bones new`, untouched, the card has 6 to 25 % less work in eight, the late picture in the first seconds is gone in four, and the first picture of a first visit comes 4 to 16 % sooner. The thread that draws has more to do in the first 4 seconds of `start_first` (1.53 instead of 1.00 ms), `start_coop` (1.43 instead of 1.07), `start_top` and `start_side` (DGX Spark, Chromium).

New to work with: a whole scene as one file for Blender or three.js (`bones scene export`), promises in model recipes that are measured (`must leg on ground`), models cut open and at any moment of a clip, a check of the shape of files from elsewhere, rock with flat faces, two looks for models that are no toys, a playtester that watches the camera, motion capture from `.bvh` files on every figure, and flat pictures that bend where pins move them.

What it costs:

* `game.wasm` grows, for the solid shapes of models can do more: packed 2 to 5 % in the starters (`start_third` 2.99 → 3.08 MB). `show_sprites` gets 13 % smaller, `show_isle` 2 %. A game that reads a `.bvh` gets 90 KB larger over the line, one with a bent picture 63 KB; one that uses neither 0.4 KB.
* Rounding an edge after a cut takes about 3.4 ms a part instead of 0.9, and hollowing a part with cuts about 21 instead of 0.8. Both used to spoil shapes: of 300 made-up parts with cuts, 15 had holes after rounding and 263 passed through themselves after hollowing; now none does.
* `bones model check` takes about a fifth longer, for it looks for more.
* What the levels of detail take off the card they ask in part of the thread that draws: with 40,000 large things that stand still it needs 0.69 instead of 0.44 ms a picture, the card 0.66 instead of 1.13.
* In a browser the ground turns wet, and a new kind of effect shows, a moment later when this first happens in play.

**Beside three.js** (r188, WebGPU, both drawing the same, three.js in its fastest way). The aim was 1.2 times as many pictures a second in every scene; **it is not reached everywhere**. three.js is ahead:

* on an RTX 5090 under Linux with 4,000 things that each have a material of their own (0.41 times), only in the first seconds; with panes that blend, from some sides (0.74); with 500 moving lamps (0.81); and at times with moving things sent in a plain loop (0.66, later level). Its own small examples are level there in pictures a second, but start sooner (0.19 against 0.28 s for `instance_mesh` and `mesh_batch`), are half as large (0.25 against 0.55 MB), and hold more things at 60 pictures a second: with `mat.Painter` Bones shows a twelfth of its batch, 0.75 times its heads and with `gfx.Batch` 0.86 times its skinned figures;
* on a Mac mini M4 with 200,000 sparks (0.65), with panes that blend (0.87 over a whole circle of the camera), in `show_players` in motion (0.89), and in seven of twelve of its own examples: `postprocessing_ao` smoothed over time (0.53), `meshlets_city` (0.67), `skinning_instancing` (0.67), `shadowmap_csm` (0.70), `loader_gltf` (0.77), `performance_renderbundle` with as many materials (0.89), `instance_mesh` (0.89);
* on an Apple M5 Max with the sparks (0.63), with panes that blend, from some sides (0.65), and in `show_players` (0.92);
* on an RTX 5080 under Windows with 4,000 things of their own in the first three seconds (0.40), with moving things sent in a plain loop (0.72), with panes that blend, from some sides (0.86), in the example `mesh_batch` (0.84), and in the first picture of that and of `shadowmap_csm`. The card has more work with Bones in `meshlets_city`, `postprocessing_ao`, `lights_clustered_city` and `shadowmap_csm`, too; that card hides it (1.04 to 1.39 times as many pictures), an M4 shows it;
* in the memory of the card in four of five games on an RTX 5080 (`show_players` 551 against 326 MB, `show_sprites` 129 against 75), in the start of `show_players` there (at rest after 2.69 against 1.90 s), at the second visit of `show_sprites` (0.27 against 0.20 s), which also sends more (1.28 against 0.90 MB), and in the longest gap of a first visit in three of four games on the M4 and two of five on the RTX 5080.

Bones is ahead, on the RTX 5090 at the moment 20 s after a scene is ready and on the M4 over the whole way of its camera, with 100,000 copies (1.32 and 2.71 times), 20,000 moving things with `Batch.push_all` (1.64, 1.88), 40,000 large things (1.94, 1.75; from some places on the M4 only 0.86), a crowd (1.44, 1.37), 50,000 2D pictures (2.32, 1.16). On the RTX 5080 it is so with the same five (1.23 to 2.43) and in four of three.js's examples (`ocean` 2.11, `lights_clustered_city` 1.31, `generator_city` 1.30, `meshlets_city` 1.23). It is ahead, too, in whole games in motion: in all five on the RTX 5090 (1.22 to 2.6) and on the RTX 5080 (1.47 to 2.96, both on the page), in four on the M4 (about 1.2 to 1.44) and in four on the M5 Max (1.12 to 1.97). We saw these scenes before we changed 0.7; the numbers of 0.6.0 are the untouched first try. `show_worlds`, `show_isle` and `dogfight` send a fourth to a fifth of what three.js sends, and `dogfight` never stands still for more than 0.02 s at a first visit, where three.js does for 0.57. [All of it, the losses first](docs/PERFORMANCE.md#beside-threejs).

[Before and after, with machine and browser](docs/PERFORMANCE.md#070-beside-060).

A game written for 0.6.0 needs no change to build. What may look or behave otherwise stands first.

### Changed
- **How to update your checkout**: `git pull`, then `tools/blood check`. The compiler stays Blood 0.0.23, and no library changed. Coming from an older version, read [how](README.md#updating) and what stands under 0.6.0 first. Then build your game again, for browsers too.
- **Friends who play together must have the same build.** Solids that are made from a model with cuts have other corners now, so a throw or a bump can end differently. If your game uses `rollback`, or bodies made from such models, raise `version` in its `net.RoomDesc` before you put the new build out, and record replays again.
- **Wide `water` in a scene is a sea.** It takes effect by the shorter of its two sides: below 60 m it looks as before; from there swell, breaking crests and surf along the shore come in, and are full from 160 m. From 300 m the water goes on for 3 km in every direction, to the horizon. If a lake of yours is that large and land lies behind it lower than its surface, make it narrower than 300 m on one side.
- Ground with `cover` and no `material` looks grown over between the blades and beyond them. A path stays bare earth. For the old look give the ground a `material`: yours counts as before.
- In a browser the ground turns wet, a roof keeps off the light of the sky, and an effect shows a look that no effect had before, a moment later when this first happens in a running game: the shaders for it are made then, and the picture goes on meanwhile. Natively only a new look makes the picture wait, once. To have it at once, say `rhi.part_gently("wet")` or `rhi.part_gently("roofs")` at the start, or define the effect there.
- **`bones model check` finds more, so a recipe of yours that was sound may now have a `!` line.** It always had the fault, and the model is built as before. `bones preflight` only warns of it.
- `bones assets check` ends with exit code 1 when the shape of a file has a fault, not only its format. If a script of yours counts on the old meaning, take `tools/assets.sh check --format`.
- `bones model look` draws 1120 x 868 pixels instead of 1680 x 1302, about 1,300 instead of 2,900 tokens for an agent that reads it, with as many rays a pixel as before. In 20 recipes, 16 of them with a planted fault, the large picture showed nothing that the small one hid. `--large` gives the old size.
- **13 models of the library look different**, listed under Fixed. A copy in your game stays as it is until you copy it again.
- **Moves from files hold the feet.** With `Cast.learn` and `bones character film WHO --move FILE` a foot that stands in the file stands still on the new body too; before, it slid with the difference between the two pairs of legs. Hips and knees of such a move are up to a few centimetres elsewhere than before, so look at moves that must reach something. `Anim.retargeted` is as it was.
- `gltf.read` gives the lights of a file in `Import.lights`, which was empty before. A game that lights those itself must not do it twice.
- What a game in a worker writes appears once on the console of its page, also for tools that listen over the browser's debugging protocol.
- Shaders of your own: `bones_lamps_crowded`, which no paper named, is gone; `bones_lamps` does its work.
- What an agent reads first comes back in one answer: `packages.md` has two pages of examples beside it, the README of `kit` a second one, [MORE.md](engine/kit/MORE.md). No page of the skill is over 20,000 characters; the suite `docs` sees to it.
- `web.md`, `AGENTS.md` and the skill name `bones playtest NAME --web`, which plays the browser build, and `app.log`, a line of the page's console.
- `gfx`: a frame of your own that ends with `skip_late` no longer copies its depth when nothing is known to read it, and on GPUs that draw tile by tile the depth then stays in the tile. Games of the kit keep the copy, for their particles fall on what the last picture showed. Whatever reads it is noticed by itself, from its first picture on. Only something that comes in the middle of a game and at once wants the depth of the picture before finds that of an older picture, once; set `Frame.keep_depth` for that.
- In a browser the first lamp with a shape, decal, contact shadow or mirror of a running game shows a moment later: its shaders are made while the picture goes on. Natively the picture waits once, as before. Whoever wants it at once has one in the first frame, or says `rhi.part("shaped")`, `"decals"`, `"contact"` or `"mirror"` while loading; `rhi.more()` still joins all of them.
- **For makers of shaders:** a shader of your own that calls `bones_shaped` between `//#more` and `//#end` should call it between `//#shaped` and `//#end` now. `gfx` no longer says `rhi.more()` when the first lamp with a shape comes, so without the change such lamps can be missing on what your shader draws. In the same way `bones_decals` belongs under `//#decals`, `bones_contact` under `//#contact`, and the mirror's functions under `//#mirror`. A shader that only calls `bones_light` needs no change.
- A spot with `inner` that throws no shadow is a plain lamp now. It also lights what only plain lamps light: fog, water, fluids and strands. On surfaces it looks as before but for the edge of its glint on polished metal (by at most 11 of 255 on some 20 pixels in the test).
- `gltf`: a solid material of a glTF file that does not say `doubleSided` is now drawn from the front only, as the format asks and other viewers do. A model with holes, through which one sees the inside of its far wall, loses that wall: set `doubleSided` for that material in the file ("Backface Culling" off in Blender), or write `for i in 0..m.materials.len() { m.materials[i].sides = .Any }` after loading. Packs made before keep both sides until they are made again.

### Added
- **Your scene in other programs**
  - `bones scene export GAME --save level.glb`: the whole scene as one file for Blender, three.js or another engine. Every entity is a node with its name, pivot and parent, in the places of the scene file; doors, cars, pickups, ground and paths are in it, lamps and the sun as lights (KHR_lights_punctual). A model that stands often is there once, and so are equal materials. `--light` takes fewer bytes. It is read back before it is saved, and says what it leaves out: sky, grass, water, people, effects, sounds. Khronos' validator finds no error in a village of 1,543 nodes.
  - In code: `kit.Level.hand_over` gives a game the same, `gltf.Stage` puts any models on a stage and writes them, `gltf.write_lit` writes lights, and `gltf.within_white` fits colours brighter than white into what a file can hold.
- **Models that do what you asked**
  - Promises in recipes: `must seat.top < 0.5`, `must leg on ground`, `must gap(lid,box) > 0.002`, `must open clear`. `bones model look` and `check` measure them on the finished model and say what is, what was wanted and by how much. The model stays the same to the bit, and a game does not judge them. `bones model guide promises` has them all.
  - `bones model check` runs every clip through its whole length and says which part goes into which, how deep and when; hinges, axles and sockets that are sunk into each other at rest are let be. It also names, each with its line or place: pieces that hang in the air while others are held, a bevel wider than its part allows, a cut that touches nothing, a missing height (1 m is taken), a part inside others where nobody sees it, one that lies twice in one place, and one that is folded over or lies inside out.
  - `bones model look --clip "open 0.8"` shows the model at that moment of a clip, `--clip open` twelve moments of it. `--cut x` (or `y`, `z`, `y=0.4`) shows it cut open: what is hollow, how thick walls are, what is inside. Both work with `view` too, and together.
  - One page that is enough to begin: `bones model guide` and `bones sprite guide` without a topic print it, with every word that most models of the library use. An agent reads about 2,300 tokens before its first model where it was 4,900. `guide shapes,changes` prints several topics. Over MCP the tools `model` and `sprite` carry the first half of their page.
  - An error in a recipe ends with a corrected line that was tried: `write: a: cylinder 0.1 2`. It knows slips of the pen, the words of other programs (`radius= fillet= rotate=`), `for` lines, parts used before they are made, and single lines of OpenSCAD, CadQuery, Blender and three.js. All mistakes come in one answer. Your file is never changed. In a tool of yours: `model.mended`.
- **New shapes and looks in recipes**
  - `chips=0.3` on a `blob` breaks flat faces out of it, so that rock looks like rock and not like dough, with fewer triangles; `chips=(0.3,20)` says how many faces. See `bones model guide blobs`. `boulders` of the library has it: 1,976 triangles instead of 3,368.
  - `round=(0.1,6,upright)`, and `bevel=` with the same word, take only the edges that go up, as at a table top, a phone or a tray; `top` and `bottom` take the rim of that side. Without a word it is every edge, as before.
  - Two art styles for models that shall not look like toys: `style art=used` (dark worn wood, dull metal, patchy colour) and `style art=real` (new things in quiet colours). Both take strong colours back and give round shapes their sides by size, with new settings that any style can use: `worn=(edges, patches)`, `tone=(colour, light)` and `within=` metres. They are chosen, not usual: a model without a style is the same byte for byte. A barrel takes 10,444 instead of 7,772 triangles with them.
- **Files from elsewhere**: `bones assets check` judges the shape of a finished file and not only its format, in every kind that comes in: glb, gltf, fbx, obj, stl and ply. It names holes that one looks into, bodies turned inside out, two colours in one plane and a size that is a unit off, each with its place, and notes what hangs in the air, lies twice in one place, is never seen or lies on its back.
- **Motion capture**
  - A `.bvh` file plays on every figure, built from a recipe or loaded from a `.glb`, like any other move. With `kit`: `hero.learn_file(mut k, "dance", "dance.bvh", kit.Take { looped: true })`, then `hero.act("dance")` and `hero.stop()`. Skeletons of the CMU collection, Mixamo and Blender are known; unit, way up, front and frame rate are found out, and a faulty file is told with its line ([how](docs/CHARACTERS.md#a-model-from-elsewhere)).
  - `Hero.learn_file` takes a clip of a `.glb` or `.fbx` as well; `Kit.recorded` and `Kit.take` give a recorded move for anybody else; `Hero.stop` ends a move softly.
  - Without the kit: `Anim.grounded` puts a recording on another body with its feet held, `Anim.part` cuts a stretch out of a clip, `Anim.looping` finds a loop in a recording; `gltf.read_bvh`, and `.bvh` in `read_any`; `cast.learn_on` for a body of which there is only the skeleton.
- **Flat pictures that bend**: `puppet.bent(art, PINS)` puts pins into a picture, a flag, a fish, a plant, one line each, and moves, springs or the game move them. `Player.put` holds a pin to a place, `art.Png` loads the picture, `bones puppet show flag.txt` paints its moves ([how](docs/RECIPES.md#a-picture-that-bends-where-its-pins-move-it)).
- **Playing and testing**
  - `bones playtest` watches the camera and names one that jumps, stands behind a wall or loses its player, each with a picture and a replay; a jump shows the frame before it and its own side by side. Games on `kit` need nothing for it. Others are watched through `agent.view` and `agent.player`, and may tell more with `agent.films`.
  - `bones play` and the link: `camera` in the state, where the camera is and how far from the player.
- **Endings and buttons**
  - `k.ended(title, sentence, won, rows)` closes a round with a sentence that says what happened, without stars; `ui.ending_screen` is the same without the kit.
  - The main button of the title, the pause and the last screen shows the key that takes it, Enter or the gamepad's sign. `Button.main` does it for a button of yours.
  - A table in the guide of [kit](engine/kit/README.md) says what a game has without a line of its own, and how to have it otherwise.
- `bones model export` needs no graphics driver any more: in a fresh checkout it works after `tools/blood pkg fetch`, as `look` and `check` did. What does need it says so, and names `sh tools/fetch-native.sh` instead of a C compiler's error.
- **For shaders and frames of your own**
  - `bones_fog_solid(light, world)` in the opaque pass: the picture of `bones_fog`, and quicker to compile. `bones_fog` stays as it is, and is the right one for glass, water and particles.
  - `bones_far_light`: a shader that lights what is far away in fewer steps shares lamps, rain and decals with `bones_light` ([how](engine/gfx/README.md)).
  - `Batch.expect` asks for the plain scene shader early, so that a browser makes it while the game builds its world. A game with `Kit` has it already.
  - `rhi`: a part of a shader between `//#if WORDS` and `//#end if` is in it only when the shader says one of the words elsewhere; `rhi.part_gently` joins a part while the game runs on. `PipelineDesc.until` names a pipeline that draws in the place of another while a browser still makes that one.
- `bones check NAME` reads the recipes of a game too, in its source and its assets: land, models, people, moves, sounds, effects, materials and scenes. A wrong word is told with file, line and the words that exist. Before, `noise kind=hills` gave flat land and no error.
- `app.mistake(text)`: a line of the log that begins with `mistake:`, for what the author has to mend. `bones screenshot`, `look`, `preflight` and `playtest` repeat such lines with their answers.
- `kit` tells once when a game plays a sound or an effect by a name that it has not given, and when nothing in the words of a sound was understood, which is then a wooden knock.
- `Kit.seed`: the seed for a game's chance, another one at every start and 1 for tools, so that two playtests are the same game. `SEED=4` before the command, or `?SEED=4` in a browser, asks for one.
- [How to drive the pieces](skills/bones/references/drive.md): one whole small game with a land, a hero on it, a page of its own, sky, chance, quality, a stored function and the console, in the order of its calls. The suite `docs` compiles it.
- [Light, water, mist, glow, and shaders of your own](skills/bones/references/pictures.md): the line for each, and two shaders that compile. `web.md` says what a page weighs, beside three.js, and what a browser without WebGPU does and does not draw.
- `rhi`: `Cmd.at_last` draws something behind everything at the end of a pass, and `Pipeline.solid` says what hides it.
- `gfx.Batch.push_all`: pushes thousands of copies that move, shared among the threads of the machine, in a browser as well with `provide { par.Web }`. The picture is that of a loop with `push_tinted`.
- `gfx.Frame.keep_depth`: `scene_depth` is there after every picture. `rhi.Caps.reads_depth` says whether a shader, group, view or copy is known that reads it.
- `gfx.Batch.apart`: natively, too, a shader of its own for what has no textures. It is off there, for the first picture then comes 0.1 to 0.45 s later until the driver has kept that shader.
- `sorting`: `sorting.by(mut list) { a, b => … }` puts a list in order as `sort_by` does, for a twentieth of the code in a browser game.
- `held.picture`: reads a picture with the formats a browser build has in it.
- `geo.Material.sides`: `.Front` draws only the front of a solid part's triangles, also of skinned and bent ones. `mat.Painter.set_sides(material, .Front)` is the same for things of a painter. Both are `.Any` unless somebody says otherwise.
- The suite `webgl2` translates every shader the engine makes in a browser without WebGPU, without a browser and without a graphics card, in half a minute. One that WebGL2 cannot draw is found before any game is built.
- `App.rehearse` and `App.making`: a game with a loading screen of its own draws its world unseen first, so that a browser makes the pipelines while the loading screen still moves.
- `gfx.DepthFirst`: draws with a dear shader of your own light every pixel once, however many walls stand behind each other. The picture is the same; in `show_worlds` the scene pass takes 1.1 instead of 1.5 ms at 3840 x 2160 (RTX 5090).
- `gfx.Frame.sun_casts`: a game without a sun that throws shadows sets it to false and keeps the 64 MB of its shadow maps.

### Faster
Nothing to do for any of it but to build again. Each was measured alone, on the machine named beside it, before all was joined; what is known of the joined version is in [docs/PERFORMANCE.md](docs/PERFORMANCE.md#070-beside-060).

- **Shaders compile in about half the time, in every game.** A lit material takes 25 instead of 66 ms when a browser makes 64 at once, and 0.11 instead of 0.27 s alone; ground, grass and trees 0.13 to 0.21 instead of 0.26 to 0.49 s, sprites of an effect 0.04 instead of 0.15 (Chromium, Linux, RTX 5090, nothing kept). A shader has the light of clear coats, cloth, leaves, skin, hair, rain and roofs only when its material or the scene has them, and nothing twice. The picture is the same.
- **Something new costs no picture any more when it is ready in time.** In a browser the frame after a new shader was left out although its picture had long been shown: 33 instead of 17 ms, right after the first picture and at every new effect or material in play.
- **Many copies of a fine still model** draw faster by themselves: `gfx.Batch` makes coarser meshes of it while the game runs, a little in each frame, and shows them, in the picture and in every shadow map, only where the difference is smaller than a pixel. Files from other programs and models made in play gain as well; `batch.thins = false` refuses it.
- **Solid models are drawn nearest first**, so that a card which paints as it goes lights fewer things that are hidden a moment later. With the next line an NVIDIA GB10 needs two fifths less for `start_top`, a sixth less for `start_third`, an eighth less for `start_first`, and for `starter` as much as before.
- **Models without a hole are drawn without the far sides of their triangles**, by themselves and without a trace in the picture. In `show_players` the card's frame takes a sixth less (NVIDIA GB10). What is open, folded through itself or a mirror image is drawn as before, and so is what the camera stands in.
- **Memory of the card**: the samples of a picture take none on a card that paints in tiles, such as Apple's, while no pass goes on with them: 66 MB less at 1920x1080 by reckoning, in every game in Chrome; nobody has measured it yet. Particles take what they need, not at once what `VfxDesc.particles` allows for: 31 MB less in a game with `kit` that has few of them.
- The blur behind frosted glass is computed in one pass instead of one for each of its up to ten steps. The picture is the same.
- **Models from recipes**
  - A `blob` (creatures, trees, rocks, clouds) is made 3 to 20 times as fast, natively and in browsers, and comes out the same to the bit. `dragon` in a browser's WebAssembly on one thread: 79 instead of 1,534 ms; `boulders`: 16 instead of 66. The thinning out that follows takes as long as before.
  - Cuts take a third to half of the time, and leave fewer triangles: a plate with 8 by 8 round holes has 8,460 instead of 2.8 million and is there in 0.3 s instead of 9.5.
  - Drawings with many corners or holes take a time that grows with their corners and no longer with the cube of them: an outline of 1,600 corners 1.2 ms instead of 1,400, a plate drawn with 100 round holes 3 ms instead of 7,400. Flat faces with holes get wider triangles, so they shade more evenly.
- **`bones model look` and `view`** draw in about half the time, and the picture is the same to the byte on any number of threads: `look chest` 130 instead of 242 ms, `lantern` 118 instead of 244, `robot` 175 instead of 299, `balloon` 230 instead of 332. (The program alone, middle of five, Intel Core Ultra 9 285K, 24 threads, other work beside it; the command `bones` adds 50 to 75 ms.)
- `sky`: the air volume keeps no account of fog until a game first has some. That is a third of its work: 0.16 ms a picture on a plain M4. The picture is the same but for rounding: at most 2 of 255 steps of colour in a clear sky, as an empty fog took a two thousandth of the light. Games need no change; fog that comes while a game runs in a browser may show a few pictures later, as rain does.
- `ui`: the blur behind glass works only where glass is, and a little around it. With the three panels of `show_players` it costs a seventh of what it did, 0.12 ms a picture less on a plain M4 in a browser. What the panels show is the same to the last bit. Games need no change.
- Chrome and Edge: very light pictures take 0.11 to 0.13 ms less, about a fifth: four of five scenes that took under 0.8 ms at 1920x1080 (RTX 5090, Chromium 148, Linux). Heavier ones gain nothing: those that take a millisecond or more, at 1920x1080 or 3840x2160, are as fast as before. One with 24,000 moving copies may take up to 0.1 ms more; that is likely, not proven. Bones asked for an opaque canvas, and there Chrome sets the alpha of every picture to 1 by itself, with a pass and a submit that no counter of a page shows. There the canvas is premultiplied now, with black behind it, and what is seen is the same to the last bit; Safari and Firefox keep the opaque one. Games need no change. Only where a pass of your own leaves alpha below 1 on the screen itself, a page that saves the canvas (`toBlob`) now saves that alpha too: write 1 there.
- Many people, animals or other things that joints bend get coarser meshes by themselves as well, in the picture and in every shadow map: `gfx.Batch.push_skinned` and `push_posed` do it, and a game changes nothing. A coarser mesh keeps the corners that a knee needs to bend.
- `anim.Crowd` ticked by a clock of short ticks, as on a fast screen, no longer poses everybody in every one: those near get at least 100 poses a second, those far away as many as at 60 ticks a second, and all move evenly in between. At 60 ticks a second everything is as it was.
- Every figure that joints bend costs the processor less: `gfx.Batch` writes joints into its buffer in place.
- People of an `anim.Crowd` who only play a clip share its poses. Each is worked out once, stays on the graphics card, and `b.push_skinned(model, place, crowd.skin(i))` finds it there by itself: a game changes nothing. It holds for people further away than half of `CrowdDesc.near` whose clip at least four play, at half its speed or faster. Those near, in a fade or in slow motion are worked out as before, and so is a pose that the game has changed. At most 8 MB of memory for a crowd, and 12 MB each in the batch and on the card; a crowd with one walk takes under 1 MB.
- Browsers: a first visit starts the game while the browser still opens the graphics card, as a second visit did already, and its shaders go to the card before everything else. In Chrome; elsewhere from the second visit on, as before. Games need no change. `BONES_EARLY=0` in the address switches it off.
- Browsers: of the shaders a picture waits for, Chrome gets the longest first.
- Browsers: behind the first picture a game no longer waits for a beat of the screen in Chrome. Its next frame comes about 17 ms earlier.
- `kit`: the shader of the plants of a `cover` takes half as long to make (215 ms and not 440 on an NVIDIA Blackwell card), with the same picture, and a level asks for it as soon as it has read its scene, not when the world stands. The first picture of `start_third` waited for it.
- `terrain`: the eight materials of the ground and its noise are painted by nine small shaders and not by one. A browser makes them side by side, in 0.17 s instead of 0.62 on an NVIDIA Blackwell card, and the first picture of `dogfight` no longer waits for them on a first visit. The materials are the same.
- `gfx`: a game pays only for what its look shows. What `Frame.post` has switched off is neither made nor drawn: no glow without `bloom`, no light meter with a fixed exposure, and without FXAA and sharpening the picture is developed straight into the window. A look with all of it off takes three passes instead of four and two that compute. The picture is the same. Games need no change; one that wants a plain look from the start sets `post` before `Frame.equip`.
- `gfx`: the plain sky is drawn last, only where nothing stands before it. The picture is the same.
- `mat`: `Painter` packs a thing once, when it is pushed, in 80 bytes instead of 112, and puts in order what was pushed together instead of every thing.
- `mat`: in a browser a shader of `Painter` is asked for at once, no longer after the browser has judged it. Until then the checker stood in, and the first picture waited for its shader as well.
- `gfx`: many different solid things that were placed one by one are drawn without their far sides even when one among them is open. Before, that one kept the far sides of all beside it, and nothing was left out until every mesh had been looked through.
- `gfx`: which meshes are closed is known sooner. Balls, boxes, rods and what is put together from them are known at once: six in ten of the closed meshes of the library's recipes, and nearly nine in ten of those of houses and castles. A small mesh among the others takes a third less time.
- Many different meshes in one `gfx.Batch`: meshes share large buffers, and things that stand still for a while are drawn together, so thousands of models with a material each need tens of draw calls and not thousands. Games need no change.
- Thousands of copies of one mesh that move: `gfx.Batch` hands each view a list of the copies in it, so there is one call for a mesh in place of one for each group. Games need no change.
- Games draw faster in a browser without WebGPU that has a graphics card: `start_top` 99 instead of 73 pictures a second, `start_third` 52 instead of 43, `start_side` 90 instead of 79 (Mac mini M4, Chromium 160, 1280x720 at High, without the screen's limit, against a state just after 0.6.0). `start_boat` is as fast as before. With WebGPU `start_third` shows 153 instead of 136 there and the other three as many as before.
- `gfx`: what has no textures is drawn by a shader that knows none; before, the graphics card paid for four pictures that nobody reads. Lighting 400 panes of glass takes 0.73 instead of 0.86 ms, 40000 solid things that stand still 0.19 instead of 0.22 (Chromium, 1920x1080, RTX 5090). The picture is the same. Games need no change: in a browser the shader of before draws until the new one is ready, so no first picture waits for it. Without WebGPU and natively all stays as it was.
- **A scene compiles only the light it has.** Lamps with a shape, decals, contact shadows and mirrors came together with the first of them; now each comes alone, and a soft-edged spot without a shadow needs none. A room with one such spot compiles its shader in 123 instead of 312 ms, and its first picture comes after 0.62 instead of 0.89 s (Chromium, Linux arm64, one NVIDIA GPU, nothing kept, middle of 7). Its picture is the same but for 2 of 255 in single pixels, that of a plain scene to the bit.
- Browsers: a second visit starts the game while the browser still opens the graphics card, which takes a sixth of a second. Pipelines, files and figures come during that wait and not after it. `BONES_EARLY=0` in the address switches it off.
- Browsers: a game carries only the readers of the picture and model formats it has. A small page with one JPEG gets 1.0 MB of `game.wasm` instead of 2.1, one with a plain `.glb` 1.3 instead of 2.3, and `show_sprites` 2.7 instead of 3.2.
- Every browser game is 130 to 300 kB smaller, for the engine sorts its lists with one copy of the code instead of two dozen.
- Imported figures and other fine models: the opaque pass takes a quarter to a third less where far sides are left out (400 skinned figures 1.82 to 1.23 ms, 300 dancers of 28,000 triangles 3.45 to 2.40 ms, 1,000 heads of a painter 0.56 to 0.37 ms; GB10, 1920x1080).
- `vfx`: effects that only add light, as fire, sparks and magic do (`cover 0`), are no longer sorted by distance: light adds up the same in any order. With 200,000 sparks that is 0.18 ms a picture less on a plain M4 in a browser. As soon as something plays that hides or bends what is behind it, everything is sorted again. Games need no change.
- `vfx`: sprites that only add light in one colour (`cover 0`, `ramp 0`) have a small shader of their own, which looks up colour and strength once for each sprite and not for every pixel. With the entry above, a picture with 200,000 sparks takes 3.75 ms on a plain M4 in a browser and not 5.70. The picture is the same, to within one of 255 steps of colour. It is one pipeline more, and only in games that define such an effect. Games need no change.
- `sprite`: many moving pictures cost the processor less by themselves, turned ones above all. The card turns them now, and pictures that differ only in place and angle share the rest of their numbers, so that a third as much goes to the card. 50,000 that fly and turn, all new in every picture, take 0.93 instead of 2.71 ms of the game's thread in a browser, and 841,000 instead of 356,000 fit into a sixtieth of a second (rented RTX 5090, for comparing the sides). Pictures and names stay the same; games need no change.
- `show_worlds` needs 13 % less of the graphics card at 3840 x 2160, 2.71 instead of 3.12 ms, and 67 MB less of its memory.
- `show_worlds` no longer stands still in a browser when the street appears: the longest wait in the first three seconds is 0.10 to 0.14 instead of 0.30 to 0.53 s on a first visit, 0.05 instead of 0.28 to 0.42 on the next (Chromium, Linux, RTX 5090).

### Fixed
- **The camera at walls** (`seq.Rig`, and with it every game on `kit`)
  - It no longer shoots in to the player's back when they run into a wall and along it. The point it looks at slipped into the wall, from where every ray ends at once. In twelve random walks of a minute through `start_third` it jumped 53 times, at worst from 3.5 to 1.9 m in one frame; now 3 times, by half a metre at most.
  - It sets out before a corner, a roof or an edge is in its way instead of when it is, and a post that passes between for a moment no longer jerks it in. It still never stands inside a wall. Games need no change; the rules of a game do not depend on it unless they read `k.view`.
- **Solid shapes in recipes**
  - `bevel=` and `round=` after a cut no longer tear or fold the surface. Where a hole leaves no room for the width it shrinks there and nowhere else. The advice to bevel before every cut is gone.
  - `shell=` after a cut has walls of the asked thickness that do not pass through each other. Where no room is left inside, or the walls cannot be made clean, the line is refused with the reason, instead of giving a solid turned inside out.
  - `cut`, `join` and `common` leave no edge that is used twice and hardly any needle-thin triangles, and no longer fall back to a coarse grid, which melted corners. A result of more than 400,000 faces is an error that says so.
  - A `cut` deep in a thick `blob` with small cells is no longer forgotten; the hole was missing without a word. All `blob` recipes of the library and the starters keep their shape to the bit.
  - Small letters and drawings with fine corners keep a clean rim: it narrows where it would fold over.
- **Library: 13 models look different**, because the new checks and a look at the clips found what their recipes said and nobody saw. `chest` opens its lid outwards, no longer into itself; `traffic_cone` and `buoy` have their white bands, `hammer` the slot in its claw, `ship` all its gun ports, `tree_stump` its mushrooms and moss, `car` its louvres, `shield` its small stars, `tower` its upper roof rings, `submarine` a seat and a wheel behind the glass. The sails of `windmill` are 0.4 m shorter and turn clear of porch and door. `biplane` and `sci_crate` lost what lay double or hidden. Smaller mends: `astronaut` no longer waves its arm through its own chest, and the rim of `bucket` no longer crosses its own wall.
- **People**
  - A figure from a `.glb` or `.fbx` file no longer spreads its chest like a hood when it lifts its arms. The skin under the arm draws in as on the people of Bones. Figures whose arms are pieces of their own stay as they were.
  - A skeleton with a joint `LHipJoint` or `LeftHip` between the hips and a leg of its own had its thighs taken for shins, and left and right swapped.
  - Browser builds keep the paint of people when only a text file of the game asks for it with `look painted`; they came out in one plain colour.
- **What was cut short, by a kill, a full disk or a power cut, can be repeated or taken back.** Thanks to drj613, who found the first five.
  - `realm`: a first start that was cut short left a `server.key` that was none, and every later start ended with "is not a key". Now the next start makes one and runs; the same goes for the copy in a zone's folder, also for one that an older version left there. And a power cut soon after the first start can no longer cost the key that players were already given. If an older version left you an empty `server.key` and no player ever got in, delete it ([#1](https://github.com/spacemandev-git/bones-games-engine/issues/1)).
  - `bones organ remove NAME` that was cut short right after it had moved the organ away: `bones organ undo` then deleted the only copy, with your own changes in it, and said nothing. Now it comes back, wherever `remove` stopped, and an `undo` that finds nothing to take back says so ([#2](https://github.com/spacemandev-git/bones-games-engine/issues/2)).
  - `bones organ undo` that was cut short could not be finished: the next one said that a file "was edited since", and every earlier command was stuck behind it. Now the next `undo` goes on where the first stopped. The same goes for an `add` that was cut short ([#3](https://github.com/spacemandev-git/bones-games-engine/issues/3)).
  - `realm-data export` and `import` say how many records there are only when the new file or folder would survive a power cut: its name was not on the disk yet ([#4](https://github.com/spacemandev-git/bones-games-engine/issues/4)).
  - `realm-data export` that failed left an empty file, and the next one refused because of it. Now the file gets its name when it is whole, and an `import` that failed takes its half folder away too ([#5](https://github.com/spacemandev-git/bones-games-engine/issues/5)).
  - `realm`: a world, a backup and a zone in folders that the server had to make first no longer depend on the disk to remember those folders after a power cut. `tools/realm-zones.sh` leaves no half `realm.key` or map.
  - `bones organ new`, `bones organ demo` and `bones graft new` leave no half organ, demo or graft that keeps the name.
  - `bones scene undo` and `redo` that were cut short after they had changed the file are finished by the next one, instead of saying that somebody else changed it.
- `bones screenshot` and its relatives show the lines that name the cause of a shader error, not only "Validation Error".
- `bones playtest` says when a goal cannot be reached because it lies under the ground, and which command lifts it.
- `bones assets check` no longer refuses every good .obj, .stl and .ply with "not a glTF".
- `bones model export`: a bright picture under dark vertex colours lost its light parts to white. The vertex colours take now what the picture has no room for.
- `mixer`: "fanfare", "victory", "click", "tick", "beep", "hover", "confirm", "error", "rumble" and "squish" gave a wooden knock. Five starters asked for a fanfare. "thud", "thump" and "bump" are understood as the knock that they are.
- Without WebGPU every game with a wide land (`kit.Country`, `terrain.View`) ended with "This game needs WebGPU", since its ground is painted by nine shaders. They are shaders that WebGL2 has a way for again.
- `launch(true)` of `tools/browser.mjs`, a browser with WebGL2 instead of WebGPU, asks for NVIDIA's own driver on Linux: Mesa's, which draws with the processor, was found first.
- Browsers on Linux with an NVIDIA card: a game no longer ends with "The GPU was reset" while it starts. Two shaders at once in a browser that had made none could crash the driver (620.85); it now gets one small one first, which takes about 10 ms. A card whose maker the browser does not name gets it, too.
- Browsers: a game that began before the graphics card was there, and then got none, plays through WebGL2 without errors.
- `seq`: a camera that saw a thin thing coming, such as a lamp post after a quick turn of the mouse, could hop almost a metre nearer in one frame. It keeps to its limit now.
- `bones playtest` came to grief at a place where one has to wait: it jumped too early for a ferry, went back and jumped too early again, without end. It now stands still a little longer each time. Nor does it follow the way to the goal before for a moment.
- `gfx`: windows, softboxes and tubes (`Light.form` other than `.Lamp`) no longer draw stripes into the soft edges of the shadows they throw. Each pixel searched for what stands in the way in a direction of its own, so neighbours found different things. The shadows lie where they did, their edges are even, and they cost no more. Games need no change.
- `bones profile GAME --web`: on Apple's cards the verdict named the pass that waited, mostly `final`, and not the one that took the time. It now names the pass by its own time. The rows of the report are as before.
- `gfx`: `Batch.push_all` with several threads could be a sixth of a millisecond slower for 20,000 copies in one build than in another with the same code: the counters of two threads lay in one line of memory, or did not, by where the list of them happened to begin. They are kept apart now, and it is as fast at each of five places tried, with 16,000, 20,480 and 24,000 copies (RTX 5090, Linux, four threads). Games need no change.
- `sprite`: the threads of `Batch.put_all` are kept apart in the same way, as a precaution: 50,000 pictures took 0.41 ms before and after.
- `nav`: walkable ground no longer runs straight through a wall. Where the outline of a piece of ground began in the middle of a side, that side could be drawn across whatever lay between, and `path` led walkers into a wall or a door post. Any mesh could have it; bake again.
- `nav`: some ways were many times too long: 1,100 m where 130 would do, on rough land about one way in eight. Where a way turned at a corner that two tiles share, the last bit of its place could differ, and from there on the search took every detour for a straight line. Flow fields use the same code and are mended too.
- `nav`: somebody who started exactly on the border of two tiles sometimes went to the end of it and back first: 27 m for 6. One start in fifty on such a border.
- In browsers that start a game before the graphics card is there, a shader that a game compiles itself (`rhi.try_shader`, and so every `mat.Painter` shader of a game's own) no longer brings `bad handle: shader … is gone, or never was`. The picture was right.
- `ui_demo`: a page of it opens by address in a browser again, `?UI_PAGE=pads`. The old name `BONES_PAGE` is what a page in a browser says its own address with.
- Tools: the check of gamepads in a browser, `tools/test/pads.mjs`, is a suite of its own now, `tools/test.sh pads`. It presses for some pictures and not for a time, so a busy machine no longer makes it fail.
- With `Environment.mirror` the picture went black on Medium and Low when nothing in view needed a second pass: the scene ended in the very picture its surfaces mirrored.
- `Batch.repaint` with corners that lie elsewhere: a closed thing that got a hole by it was still drawn without the far sides of its triangles.
- Browser builds: a parameter of a game's own shader (`mat.Painter`, `mat.Screen`) keeps the range, the default and the colour mark written behind it. Before, the build took them out with the other comments, and every value was held between 0 and 1 without a word: a sun stood elsewhere, and the ready looks drew other steps and lines than natively.
- `foliage` in browsers without WebGPU: a tree that changes over from one level of detail to the next no longer lets the sky through. Both levels filled the same samples of a pixel, and the others stayed empty; now each pixel belongs to one of the two.
- Pictures, sheets and recorded moves that are not there kept one of the 255 places for open files for ever: a game that asked for a missing one again and again could at last read nothing more, no sound and no level either.
- `water`: a sea with a seed above 33,554,431 stopped the game with `integer_overflow`. Every seed is a sea now; smaller ones give the same sea as before.
- `bones screenshot GAME --web` (and `--at` with several pictures) of a game without `engine/agent` no longer waits two minutes and fails. A page counts the pictures it has shown, and the first frames of a game run ahead of its picture: a game of 60 frames ended at 45 pictures, and the tool waited for the 61st.
- `town` in a browser without WebGPU: the game no longer ends with "This game needs WebGPU" when a house goes over from one level of detail to the next.
- `fluid.Coat` in a browser without WebGPU: it is left out, with a line in the log, as the rest of `fluid` is. Before, a game that drew one ended.
- A browser without WebGPU: the game no longer ends once 1023 shaders have been translated in one visit. `show_worlds` needs 148; a game that makes new shaders all the time could get there.

### Known limits
- A game that shows thousands of different models at once is slow for its first seconds, for Bones looks at each of them once. With 4,000 of them an RTX 5080 took 3.8 ms a picture for three seconds, where three.js took 1.5; after that 0.83 against 1.47 (Chromium, Windows). Many copies of a few models do not have this.
- Recorded runs and partners in `rollback` do not agree between a build of 0.5 and one of 0.6.0 or 0.7.0: since Blood 0.0.23 `math.Vec3.length` adds its squares more exactly, and the last digits differ. Record again, and let friends play with the same build. 0.6.0 and 0.7.0 work lengths out alike; what goes another way between those two are bodies made from models with cuts, see Changed.
- The camera of `kit` can still hop by up to half a metre where a thin post or a corner comes between it and the player.
- `bones scene export` leaves out sky, grass, water, people, effects and sounds.
- Motion capture: while somebody turns on one foot, that foot can slide for moments, by up to 20 cm a second. Fingers one by one, faces, two people who touch and stairs are left out; feet are held on level ground only.
- A picture with pins gets slimmer at the shoulders when arms are raised far.
- Recipes: an edge without any room for its `round=` or `bevel=` stays sharp without a word, and `round=` on a `rock` does nothing. Twelve recipes of the library have small folds that `bones model check` does not name. `shell=` refuses a part that it cannot make clean, one of 300 made-up ones.
- `start_third` is slower at the start on a computer without a graphics card: about 3 instead of 4 pictures a second in the first twelve seconds of play. After twenty it shows 4.3 instead of 4.7. Its first picture comes 2 to 3 s sooner there (Mac mini M4, Chromium 160, 1280x720, against a state just after 0.6.0). The cause is not known yet.

## [0.6.0] - 2026-12-25

0.6.0 makes games start sooner and run faster without a change to them, shows them in browsers without WebGPU too, and gives you more to make them with. Build your game again and it has the first part:

* in a browser the first picture comes sooner in eleven of the twelve games that `tools/bones new` makes for one machine, by 4 to 35 % at a second visit, and on a first visit in all twelve (Chromium, Linux). In Edge on Windows nine of ten games start as soon or sooner at a first visit, and at the second `start_side` takes 0.7 instead of 2.1 s, `start_race` 0.9 instead of 2.6;
* what a game works out at its start is kept in the browser for the next visit: with it `start_flight` shows its first picture after 0.95 instead of 2.6 s on one thread, and after 0.78 instead of 1.56 on several;
* eight of the twelve need less of the graphics card, by 3 to 17 %, and nine less of the thread that draws, by 2 to 40 %;
* people and models that come during play stop the game for a shorter time, or not at all;
* forests, seas, landscapes and voxels show without WebGPU, and even without a graphics card, slowly;
* a game that cannot draw every picture of a screen of 120 Hz or more shows each one equally long.

New to work with: a game of your own from an empty beginning (`bones new NAME --kind third --empty`), a plan from an idea in your own words (`bones guide "…"`), what a package offers in one page (`bones api kit`), ground that is not bare, letters with a character, models thought up while the game runs, cards and icons from text, art styles, and models whose parts keep their names in other programs.

What it costs:

* Of the fifteen starters, ten are 0.5 to 2.9 % larger over the line, `start_blocks` is as large as before, and `start_tiles`, `start_flight`, `start_boat` and `start_race` are 4 to 8 % smaller.
* The thread that draws needs 0.03 to 0.18 ms a frame more in `start_blocks`, `start_top` and `start_coop`, and the graphics card 0.03 to 0.12 ms more in `start_first`, `start_third` and `start_flight`: little enough to be chance in most of them.
* What is kept for the next visit brings `starter` its first picture about 0.06 s later there, though all of it stands 0.1 to 0.2 s sooner.
* `start_world` still stops for 0.15 s when its first people come; it was 0.28.
* On Windows `start_world` shows its first picture later at a first visit, after 3.8 instead of 3.4 s (Edge, RTX 5080); of ten games there it is the only one that does. Its scene has plants on the ground and paths of stones now; with the old scene it is 0.6 s sooner than 0.5.0, so a game that you have already does not pay for this.
* In Firefox 3D games show themselves 5 to 12 s sooner on Windows, but the shaders that are left are compiled while they run: `start_blocks`, `dogfight` and `show_players` halt there for up to 0.9 to 3.4 s once, where it was 0.1 to 0.4.
* Grass on the ground of new games is not free: `start_third` with it takes 4.5 instead of 4.2 ms of the graphics card. Games you have already get it only when you ask for it.

[All of it, before and after, with machine and browser](docs/PERFORMANCE.md#060-beside-050).

A game written for 0.5.0 needs no change, but for the rare cases that the new Blood refuses. They stand first, with how to update and what comes out differently.

### Changed
- **How to update your checkout**, in this order: `git pull`, `tools/blood pkg fetch`, `tools/blood check`. Coming from 0.4 or older, run `sh tools/fetch-native.sh` after the first. Then build your game again, for browsers too.
- This version is made for Blood 0.0.23, which comes by itself. A project in a folder of its own: `blood toolchain use 0.0.23` there, then `blood pkg lock` and `blood pkg fetch`.
  - ``no method `.look` on `art.Shelf` ``, or a function called ambiguous: your game uses a package that its `package.blood` does not name. Add it to `deps`, or to `test_deps` if only tests use it.
  - A `mut` argument must be a place now: give the result of a call a name with `let` first.
  - A file of a package needs its line `namespace NAME`.
  - `a.lerp(b, t)` still works, but takes many times as long as before, for a `math.Vec3` about 40 times, and its last bits are others. `a.mix(b, t)` of `geo` is quick and gives the bits of the old `lerp`, for `f32`, `Vec2`, `Vec3` and `Vec4`: write it where you blend thousands of values a frame.
  - Blood keeps its work in `~/.cache/blood` now, not in `.blood` of the checkout. The old `.blood` can go. If you set `BLOOD_DB`, let it point outside the checkout.
  - An error that leaves `main` prints only the name of its type. Print what you want to read yourself.
- **The same play no longer gives the same bits as in 0.5.0**: Blood works out lengths a little otherwise, walkers of `nav` take slightly other ways, broken bricks come to rest. A replay recorded with 0.5.0 can end differently: record it again. If friends play your game together, above all with `rollback`, raise `version` in its `net.RoomDesc` before you put the new build out. Then whoever still has the old one is told so and does not drift apart from the others.
- **Publish the folder `fonts/` with a browser game**, all that `tools/build-web.sh` writes, as `tools/pack.sh` does. The letters with serifs and the heavy ones, of the themes Parchment and Redline, lie there now unless your game names them, and are fetched when they are first drawn.
- **Comments leave the shaders of a browser build**, your own too. Lines and columns in messages stay. A comment that your code looks for, as in `wgsl.replace("// my glow", …)`, stays as well; `BONES_COMMENTS=1 tools/build-web.sh GAME` keeps all of them.
- **Pictures of models from above and below are turned by half.** `bones model view --view top`, `--view bottom` and the sheet of `bones model look` now show a model straight and without perspective, from above with north (-Z) up like a map. Sprites and icons that you made with `--view top` or `bottom` stay as they are until you make them again; then they come out turned. `--view "0 89.9"` gives the old top, `--view "0 -89.9"` the old bottom.
- **Flat clear glass** (`transmission` with `rough` up to 0.05, no normal or ORM map, thin for its width or hollow) shows what is behind it exactly, without the shift and the blur of a pixel or two that it had. For the old look give it a `rough` above 0.05.
- **Levels of detail of models made from parts look different**: rims, rings, bars and roof tiles stay whole where they used to break. A level has 1 to 2 % more triangles at a share of 0.4 to 0.32 and 8 to 10 % at 0.15 to 0.05, and `model.lods` takes 1.2 to 2 times as long. Full models and imported meshes are as before, and so are files that you exported, until you export them again. The old levels in code: `for g in mut m.meshes { g.pieces = [] }` before `model.lods(m, …)`.
- In recipes `#` and eight hexadecimal digits are a colour with its opacity, `#c0304080`; the rest of the line was dropped without a word before. `if` takes `no`, `off` and `false` as no; every word counted as yes.
- `bones model check` is short: one entry for a fault however many copies of it there are, with your line and what to add to it. `--long` has every copy, `--lods "0.3,0.1"` what each part costs.
- `bones model export` writes a node for each part and group instead of one mesh for each material. For fewer meshes to draw take `--joined`, or `--light` for a file that a game loads.
- `mixer`: `add_recipe`, `add_recipes` and `play_music` return at once, and the sounds are made behind the pictures. One that is played before it is made comes a moment later. Tests, films, `render` and `record` play everything on time, as before.
- `bones guide --idea` answers with a plan when the idea is about a game, and `bones new --idea` knows more words, so it may take another starter than before. `--kind` still wins.
- A build that fails takes the old program or `game.wasm` away, so that nobody plays the old one by mistake.
- `AGENTS.md` and the skill are short and for makers now. The rules for work on the engine are in `docs/ENGINE.md`: point your notes and prompts there if they name a section of `AGENTS.md`.

### Added
- **To begin and to look up**
  - `bones new NAME --kind KIND --empty`, for every kind: a player, a camera, menus, a counter, an ending, a sound and a test, and nothing of another game. The main file has 90 to 170 lines, and the first ten say where your rules go. Without `--empty` you get the whole small game, as before.
  - `bones guide "a game idea in your own words"`: a plan on one page, with the starter to take, the calls for each thing the idea asks for, what the engine has nothing ready for, and the order of work. It works offline, by lists of words, and names those it does not know. It also takes a question (`bones guide how do I make a door`) or the title of a recipe.
  - `bones api kit` lists what a package offers, with fields, defaults and a line on each. `bones api kit.KitDesc Ui.title_screen` tells some in full, `bones api --find save the game` finds a name by what it does.
  - `bones check GAME` checks one game with what it uses. `App.log`, as in `g.k.app.log("hit $n")`, writes a line from any function that has the game as `mut`, without `needs`.
  - Some 110 fields that had to be looked up in the source say what they mean and in which unit. The skill's page about Blood begins with what differs from Rust, Swift and TypeScript.
- **Levels and titles that look finished.** The starters and `bones new --empty` have these words. A game you have already looks as before until you write them.
  - `cover meadow` beside `terrain` in a scene grows grass that bends in the wind and round whoever walks through it, with flowers, ferns and small stones, in the colours of the ground; also `grass`, `lawn`, `dry`, `forest`, `sand`, `snow`, `stones`. Nothing grows on paths, in water, under things or on steep ground. It grows without WebGPU too.
  - `path points=… width=2 of=stones`, or `cobbles` or `planks`: a path one can see.
  - `vary` beside `terrain` gives every copy of a plant or rock its own size, turn, lean and tint, with its collision. Other models differ in tint only, for a fence has to fit.
  - `letters: "comic"` in `KitDesc` puts titles and counters in a display face. Eight come with the engine, one for each theme and art style: `comic`, `paper`, `block`, `stencil`, `carved`, `racing`, `bubble`, `future`; your own font works too. A build carries only the one it names (21 to 55 KB). Without the kit it is `u.wear("comic")`.
- **Models thought up while the game runs**
  - `k.model(RECIPE, "seed=7")`: a sword for every chest, a creature, a house, and no picture is late for it. Its number is there at once and can be shown and placed. The model is made over the next frames, in an eighth of each at most: seen as soon as its shape is there, shaded some frames later, and then the same to the bit as from `build_text` and `finish`. `k.batch.remove(id)` stops the work for one that nobody wants any more. With a last argument, such as 16 corners, `k.models.hulls(k.batch, id)` gives the solids for its body.
  - Without the kit: package `live`, or `model.Making` for one model step by step. `cast.Job.far_first`, `sketch` and `near` do it for people.
  - `par.Later` with `par.Share` spreads any long work of yours over frames, one share of a frame for all of it; in a kit that is `k.spare`. It works in a browser with one thread.
- **Without WebGPU**
  - Forests, seas, landscapes, voxels, clusters of triangles (`vgeo`) and materials from recipes (`mat`) show through WebGL2. All starters play there; `start_race`, `start_boat` and `start_flight` refused before. Grass of `foliage`, `fluid`, bounced light (`gi`) and particles are left out, and a line in the log that begins "without WebGPU" names each; a game that had them used to stop.
  - A computer without a graphics card, as in containers and test browsers, gets a smaller picture, plainer light and coarser distant models by itself: Bones measures how fast it draws. 3D starters show 3 to 14 pictures a second there instead of about 1, and the first after 8 to 22 seconds instead of 22 to 47 (Apple M4, Chromium).
  - `?gpu=webgl2` or `?gpu=software` in the address, `BONES_GPU=webgl2` or `software` natively: your game as such a machine shows it. `node tools/web-paths.mjs GAME` measures all three ways.
- **For the next visit**: `app.recall(key)` and `app.keep(key, x, ms)` keep in the browser what your game took long to make; `@derive(kept.Data)` turns a struct or enum into bytes and back. [How](engine/kept/README.md#the-next-visit). `cast.make_once` is `cast.make` with that. In files of your own: `kept.Shelf`, results under a key of all that they were made from.
- **Pictures from text**
  - `bones sprite draw RECIPE` makes cards, badges and icons, one transparent picture or a sheet of named frames. `bones sprite guide` teaches the language, with 52 playing cards as the example. In code: package `draw`, without a graphics card.
  - `bones sprite pack … --with static`: every picture is a still under its own name, so `ruby-1` and `ruby-3` are two cards and not a clip. `pack` makes a sheet wider before it is higher than 8192 pixels, and `check` names pages that some graphics cards refuse.
  - `ui.Painter.picture` gives a canvas as a picture with a clear ground.
- **One look for all of it**: art styles, a small text file for drawings and models alike. `low-poly`, `comic-ink` and `cut-paper` come with the engine; `bones style guide` shows how to write your own. `style art=comic-ink` in a recipe, `--style NAME` on the command line, or a line in `games/NAME/assets/styles.txt` for a whole game. Without a style everything looks as before.
- **Models**
  - `bones model export` keeps the names of parts, groups and materials, and the place where each part turns (`pivot=`), for Blender, three.js and other programs. `--list` prints them, `--light` makes a file about 40 % smaller for a game.
  - Recipes: `use parts/crest.txt` takes shapes, settings and materials from another file. `print=king.png face=front` puts a picture on a side. `stack` and `blocks` build in layers and in blocks. `keep` holds a part whole in levels of detail. Settings can be words and colours, not only numbers. `style curve=0.002` gives each round shape the sides that it needs. `bones model guide` teaches them.
  - Many from one recipe: `--variants LIST` on `bones model view`, `export`, `check` and `bones sprite draw`, one line for each colour, size or print.
  - `bones model view`: several views in one sheet, `--transparent`, `--size 38`, `--base 38` for pieces on a board, `--ink "steps=3 line=3"` for ink on flat colour. `--draft` gives a rougher picture in 0.2 to 0.4 s instead of 0.6 to 0.9.
  - In code: `model.read_recipe` and `build_files`, `model.View { flat: true }`, `Bake { apart: true }`, `model.cost`, `art.variants`; `bones api model` has the rest. `phys.World.grown` makes a convex hull larger without working it out again.
- **For games with a frame of their own**
  - `gfx.Frame.bare` and `equip`, also for `vfx.Vfx` and `kit.Pools`: `new` in two steps, for a game that brings its own sky or may never play an effect.
  - `gfx.Frame.seam`, `rejoins`, `rejoin` and `recalls`: a frame in which nothing reads the finished scene can end in one pass. `rhi.Caps.reads_scene` says whether one of your shaders does. In a kit, `Kit.sheer(c)` says that what you drew between `clear_things` and `close_scene` reads nothing of it; `voxel.View.looks_through(c)` tells whether water of a block world is in view, which does.
  - `geo.Mesh.heaps`, `geo.heaps` and `gfx.View.rows`: draw only the parts of a large mesh that a view sees. `gfx.View.holds` says whether it holds a ball wholly, partly or not at all.
  - `gfx.Batch.reserve` and `fill`: a number for a model that comes later. `gfx.Frame.shadow_mb`: how many MB the shadow maps hold now.

### Faster
Nothing to do for any of it but to build again. Times are of the machine named beside them; each was measured alone, before all was joined. What is known of the joined version is in [docs/PERFORMANCE.md](docs/PERFORMANCE.md#060-beside-050).

- **The second visit in a browser**
  - People, land (`kit.land_from`), models built from recipes, ground materials and walkable meshes of `kit` and `stage` are not made again, as far as making them takes longer than bringing them back. The picture is the same. On one thread `start_third` shows its first picture after 0.70 instead of 1.15 s, `start_world` after 0.64 instead of 1.10 (Linux, RTX 5090, Chromium 148). A new build of your game makes everything anew; a private window or a full disk only means that nothing is kept. `BONES_KEPT=0` in the address switches it off.
  - Chrome keeps the compiled game from one visit to the next, on the site and in every release that `tools/pack.sh` makes: `show_players` shows its first picture 0.1 s sooner (0.5.0, Linux, RTX 5090, Chrome 148).
- **Every start in a browser**
  - The page asks for the game's file at once, beside `host.js`: 0.08 s sooner on a first visit at 50 Mbit/s.
  - Firefox makes shaders one after the other, so there a game now makes first what it draws with. `start_blocks` shows its first picture after 5.0 instead of 6.8 s on a first visit, `starter` after 6.1 instead of 6.7, `dogfight` after 6.2 instead of 8.7 (Linux, RTX 5090, Firefox 162). The price: what appears for the first time in play holds up the picture while its shaders are made, in `dogfight` for up to 0.35 s.
  - A 2D game on the kit no longer compiles what draws 3D scenes, effects and ponds: 10 pipelines instead of 66 in `start_tiles`. It counts for games that open no scene in any of their files.
  - Each pipeline gets only the part of its shader that it needs, equal ones are made once, and the shaders of sky noises, effects, near rock and snow compile in 10 to 80 % less time.
  - Sounds are made after the first picture, not before it. A level with model recipes brings along what takes longest to work out: the build writes it beside the scene, and `BONES_BAKE=0` leaves it out.
  - The build writes addresses no longer than they have to be, which takes 3 to 4 % off the file, and leaves out comments of shaders, letters and art styles that no file of the game names.
- **People and models during play**
  - A character is made sooner, by `Kit.actor`, in `npc` blocks and wherever else, to the same last bit: what was worked out again for every point and every person is worked out once.
  - Somebody who comes while the game runs is there at once in the shape for the middle distance; the one for close up takes its place a moment later. The longest stop of `start_world` in play went from 283 to 150 ms, that of `start_party` from 117 to 83 (DGX Spark, Chrome). Without a window, in films and for tools everything is made at once, as before, and so are people in `look painted`.
  - `Stage.build` during play makes its model over several frames. In a game that thinks up swords and creatures the longest frame falls from about 175 ms to between 12 and 24 (one thread, Chromium, Linux, RTX 5090). A recipe that comes into a scene while you edit it stands there at once and gets its shade in the frames after.
  - The solids around models for physics are worked out sooner, to the same last bit.
- **Every frame**
  - Large models are drawn in parts, only those that the camera, the sun's shadows and the lamps see: a ground, a house, a level in one mesh. A game of small models gains little. While the camera turns in a browser, the thread that draws can need up to 0.14 ms more.
  - A picture without water, frosted or bent glass, heat, marks on the ground or clouds before things is drawn in one pass instead of two. Flat clear glass and glass blocks no longer stand in the way of that: `start_blocks` with glass blocks built takes 6.8 instead of 7.2 ms from picture to picture (Mac mini, M4, Chrome, 1920x1080).
  - Particles, clouds, the clear sky and lights cost nothing while there are none, nobody sees them or nothing about them changed.
  - Near ground (`ViewDesc.fine`) takes 14 to 19 % less of the graphics card in the opaque pass.
  - Before the first click, when a browser lets nobody hear, hardly any sound is mixed. After it a mix costs less, with the same bits.
- **`app.Quality`** no longer leaves cards that slow down when idle, as Apple's do, on Medium: after some calm seconds it tries a better picture, and goes back in one step if pictures come late. In the first seconds it climbs in fewer steps, and does not judge a game while its shaders are still being made.
- **Memory**: shadow maps and the 16 MB sheet for the interface's pictures are made when a game first needs them, so a 2D game holds none. A person of `kit` no longer carries a copy of their triangles and pictures, 2 MB each.
- **Tools**: `bones` builds nothing again after a checkout or merge that left the text as it was; a small game for the browser is ready in 0.1 instead of 2.2 s. The shade of recipes is worked out sooner, and exported files are smaller with nothing lost.

### Fixed
- Screens of 120 Hz and more: a game that cannot draw every picture there showed one for 8 ms and the next for 17. Now each stands equally long, 60 a second at 120 Hz, 72 at 144, 82 at 165, in browsers and in windows. A move to a slower screen no longer costs quality.
- `start_blocks`: on a screen of more than 60 Hz many presses of 1 to 9 and turns of the wheel went unheard. In a game you made from it, move the lines that read `g.k.app.input` out of `step` into a function that `frame` calls once, as `Game.choose` does now: `k.app.input` knows a press for one picture, and not every picture has a tick. `k.actions` was never concerned.
- `app.Quality` stayed for ever where a full card was late with one picture in twenty; now it draws fewer pixels there.
- Firefox now and then never comes back when a worker starts another. A game with several threads then stood still for 50 seconds at its start; now the page starts the game itself after five. A game that talks to others while nobody sees its page could stop for good; the page starts that small worker now.
- A web server that calls `game.wasm` something else than `application/wasm` no longer keeps the game from starting. One that has no such file is told by name.
- In a browser with a slow graphics card, a game ran up to 200 frames ahead of its first picture, and the picture stood still while the card drew them all. Now it is 20 at the most.
- `nav`: a walker of a `Crowd` could stand at a doorpost for ever. In 34 of 90 made-up yards with two doors at least one of 40 never came through; now all do.
- `cloth.Rubble`: in one of six broken walls a brick rocked for ever and kept being computed. Bricks lie still now. `Rubble.load` still takes snapshots of 0.5.0.
- Glass blocks show other glass blocks and water behind them, which vanished before. No bright outlines any more where a dark edge lies behind coloured flat glass.
- `gfx`: a shader in the scene without `bones_weigh` was too bright in the first picture that it came into. Smoke before leaves and hair is as bright as before a wall, where a scene has such a shader.
- `terrain`: in Firefox on Windows (seen with Firefox 150) a game that paints its ground when it starts, such as `dogfight`, had black land under a black sky. The shader that paints the materials compiles there now.
- `foliage`: a forest without plants, as on dunes or the moon, gives no errors of the graphics card.
- Recipes: a blob with small cells could come out too large, with surfaces inside that nobody sees. No recipe of the library or the starters changes. `tree_stump` in the library has its bark up the trunk, not sideways round it.
- `bones model export`: parts whose paint or wear is brighter than their finish came out too dark or washed out in the file.
- `bones model check` no longer calls a model sound when more parts hang in the air than stand, tells when two lines give a part the same name, and does not take a `card` for a car. `bones preflight` fails on a recipe that cannot be built. `bones assets use` copies what a model uses as well.
- `ui.Painter.draw`: a ground with alpha, such as `ui.CLEAR`, was painted opaque.
- `bones record` takes games that show several views in one picture (split screen, a mirror, a further camera), as `start_split` does: `rgb` as it stands on the screen, without the interface. Other layers are of one view, and are refused with the reason. Every such recording was thrown away before.
- `bones playtest` drives boats and other vehicles as a person would: it backs off a shore, keeps way on beside a marker and tries again when it lost at the wheel. In rounds of `start_boat` that began a little later it won 3 of 19 before and 35 of 38 now.
- `tools/bench-loading.mjs` sees a game that runs in its worker, and `--cpu` slows the game itself.
- `tools/blood` lets Blood's cache grow to 40 GB instead of 10 (`BLOOD_CACHE_MAX_GB` is yours to set). Above its limit Blood deletes libraries that a project still needs, and then nothing builds until `tools/blood pkg fetch`.
- Windows:
  - `BONES_BACKEND=dx12` no longer starts a game in which things are missing: where Direct3D 12 cannot make the engine's shaders, the game says so and uses Vulkan.
  - A game sees two edits of a file within one second as two.
  - A relay or another server made with `ws` hears the last words of a player who hangs up.
  - A server made with `ws` that lets the system pick its port finds one where Hyper-V or WSL keep hundreds of ports for themselves.
  - `bones sprite`, `bones model` and the other tools for assets save their files; every `--save` was refused.

### Known limits
- Without a graphics card only 2D games come near 30 pictures a second (`start_tiles`). The 3D starters do not, whatever is left out: houses, trees and people have too many small triangles for a processor.
- People who first come during play are not kept for the next visit: they are made again each time.
- `cover` and `vary` are for the ground of a scene's `terrain`. The land of a `Country` and planets have grass of their own.

## [0.5.0] - 2026-12-24

0.5 is for the browser: games start sooner there, stay smooth on weaker machines, and were tried in Safari on a Mac and in Edge and Firefox on Windows, not only in Chrome. A game now finds out by itself how much it can draw while it runs, and `tools/bones profile GAME --web` says what holds it up. Games that `tools/bones new` of 0.4 made compile as they are after an update; how to update, and what others have to change, stands first, in **bold**.

### Changed
- **How to update your checkout**, in this order: `git pull`, `sh tools/fetch-native.sh`, `blood pkg fetch`, `tools/blood check`.
  - `fetch-native.sh` is new in this list: the library SDL3 has moved to `engine/plat/third_party`. If you have it already, the command only moves it, in a moment. Without it a native build stops with `'SDL3/SDL.h' file not found`; browser builds do not need it.
- This version is made for Blood 0.0.22, which comes by itself. A project in a folder of its own: `blood toolchain use 0.0.22` there, then `blood pkg lock`.
  - This Blood refuses to read a `priv` field of another package (`sealed_field_read`): call the function that package has for it, or keep the value yourself.
- **Window, input, files, saves, sound output, clock and network have moved out of `rhi`** into a package of their own, `plat`; `rhi` is the graphics card alone. There is nothing to change in your game: `rhi.Plat` and `rhi.Net` are other names for `plat.Plat` and `plat.Net` now, and your `package.blood` stays as it is. In new code write `plat.Plat` and `plat.Net`, with `Dep { name: "plat", allow_ffi: true }`.
- **`k.settings.quality` counts otherwise.** It goes from 0 to 3 now, low to ultra, and is 4 (`ui.AUTOMATIC`) for a new player. Old code compiles and is wrong: a list of three that you index with it stops the game in its first frame, and `match … { 0 => …, 1 => …, _ => … }` draws its best on the weakest machine. Ask `k.quality.pick([low, medium, high, ultra])` for a number, or `k.quality.tier`, which is always 0 to 3.
- **`kit` sets the size of the picture itself.** `k.frame.post.scale` and `target_ms` are written over in every frame: take them out. For another beginning than Automatic set `k.settings.quality` between `Kit.open` and `ready`. `k.quality.fix(tier)` holds a tier whatever the settings say; `hold(tier)` lasts only until the next frame. `k.shadows` is the distance on High. Low and Medium no longer switch on antialiasing over time, which cost more than their smaller picture saved; `KitDesc.taa` still gives it on every quality. A picture without a window is drawn on High unless `BONES_QUALITY` says otherwise. What a player of 0.4 chose, Low or Medium, still counts.
- **`stage`: `world.quality` is an `app.Quality`**, no longer a number from 0 to 1, so the compiler stops there. Where you read it, write `world.quality.pick([low, medium, high, ultra])` for a number and `world.quality.tier` for a yes or no; where you set it, `world.quality.hold(tier)`. `world.shadows` is the distance on High.
- **Shaders and pipelines of your own that draw with a `gfx.Frame`.** The scene now holds light times a weight, and the weight in alpha. A pipeline whose first layout is `frame.layout`, with four samples and `RGBA16F`, counts as one that draws into it, and its blend is fitted to that by itself.
  - *Shaders in the scene:* return `bones_weigh(light)` instead of `vec4f(light, 1)`, and from what is see-through its light times its cover, with `.Premul`. With a shader that does not, the scene looks as before but takes longer on Apple GPUs and phones.
  - *Blended pipelines in the scene with another first layout:* `.Additive` makes the scene darker, or brighter than it should be where the shader returns alpha 0, and `.Premul` and `.Multiply` can be off as well. No error says so. Use `.WeighedAdd` in place of `.Additive` and `.WeighedOver` in place of `.Premul`, let what multiplies return alpha 1, or give the pipeline `frame.layout` as its first layout. `.Alpha` and solid things stay right.
  - *A multisampled `RGBA16F` target of your own, drawn with `frame.layout`* and cleared to alpha 0, such as a portrait: `.Premul` and `.Additive` draw nothing there, and solid things leave alpha 0. Use a `gfx.Eye` ([how](engine/gfx/eyes.blood)), or clear alpha to 1: then the colours are right, but alpha no longer tells what is empty. What a `gfx.Batch` or a shader with `bones_weigh` drew there holds its weight in alpha: divide the colour by it.
- **`rhi.Blend` has two new variants**, `.WeighedOver` and `.WeighedAdd`. A `match` over it without `_` no longer compiles: add both, and treat them as you treat `.Premul` and `.Additive`.
- **`Frame.scene_color` holds the opaque scene from `resolve_scene` or `begin_late` on**, no longer from the end of the opaque pass, and not at all after `skip_late`. A pass of your own that reads it: call `resolve_scene`, then your pass, then `resume_late`.
- **A match of `lobby` hears its keys in `while lobby.tick(mut k) { step() }`**, in a room and alone. A game that still has `for _ in 0..lobby.ticks(dt)`, as those of `--kind party` from 0.4 have, goes on as in 0.4: keys, buttons, sticks and touch buttons reach it only while it is played alone, and effects stand still in a room. Change it to the new loop, or call `k.step()` first in each tick.
- **A 2D game that goes back in time with `agent.rewind`** also takes the painter from the game as it was: `g.paint = now.paint`, beside `g.k.keep(now.k)`. Large layers that `Map.draw` of `art` or `Batch.tiles` puts stay on the graphics card now; without the line parts of the map are missing or wrong, and no error says so. What `--kind tiles` of 0.4 made puts every cell itself and is right without it.
- **A page of your own that reaches into the game.** In Chrome, Edge and Firefox a game runs in a worker of its own now and draws from there; in Safari, and in every browser on an iPhone or iPad, it stays on the page, since Safari gives a worker its frames less evenly. The game needs no change. A page that reads `window.bones.device` or replaces `requestAnimationFrame` for the game puts `BONES_WORKER=0` into the address, which keeps it on the page everywhere; `window.bones.worker` says where it runs ([docs/WEB_THREADS.md](docs/WEB_THREADS.md)).
- **A page of your own with a loading picture** takes it away when `bones.stands()` is true: at the eighth picture of a game, or at the second of one that calls `Kit.loading` while it loads. The pages of Bones and packed games do so. They used to go after the third picture, and a game that then built its world stood there black.
- **A browser build holds only what a file of the game names.** A level that names a castle, a car or an FBX model later needs a new build, and the log says so. A game that puts such words together while it runs is built with `BONES_WITHOUT= tools/build-web.sh GAME`, which leaves nothing out.
- **Programs that used the packages behind the tools**: `Spot`, `State`, `Player`, `Model` and what belongs to them moved from `record` to `pilot`; `Body`, `Role`, `Team`, `Finding` and what belongs to them from `players` to `tester`. They ask the game through a function now.
- **`cast.Drape.tick` can no longer be called from outside `cast`.** `Actor.tick` hangs the cloth of a character, as ever. For cloth of your own take `cloth.Body.woven` with `cloth.CAPE` ([cloth](engine/cloth/README.md)). Nothing takes its place for the `drapes` of a character that you pose without an `Actor`.
- **`cast.Actor.repaint`** no longer asks for `rhi.Host`, and the new colours come with the next `upload` of the batch: call it before that in a frame.
- **Code that reads `cast.models` of an actor**: when `cast.Actor.new` or `Kit.actor` makes several with the same name and wishes, only the first has them, for the triangles and pictures are no longer copied for each. Ask the first.
- `BONES_QUALITY=0` to `3` takes the place of `QUALITY`, `SCALE` and `TARGET_MS` in the games of this repository.
- `ui.Settings.text` writes the quality as `tier`; `load` still reads the `quality` of 0.4. A save of 0.5 read by 0.4 falls back to High.
- `tools/bones profile GAME --web` plays in real time instead of tick by tick, at 1280x720 unless told otherwise, so its numbers cannot be compared with older ones. It also works for games without `engine/agent`.
- Every game with `lobby` has "Invite a friend" in its pause menu, and in the title where the page lies on no server of its own.
- The web site shows five demos instead of twenty-one, one for each thing Bones is for: a game in 3D, one in 2D, one for many, worlds for models to learn from, and players that test.

### Removed
- **71 demos and older games**, among them `rally`, `flight`, `voyage`, `village`, `market`, `low_tide`, `show_cast`, `show_ruins`, `show_jungle`, `show_beacons` and most of `*_demo`. If your game was copied from one, or takes files from it, get them from [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games), which keeps them all. The packages, the 14 kinds of `tools/bones new` and the recipes stay.
- `show_neon` is now the street of `show_worlds` (`games/show_worlds/market`). To record it: `tools/bones record show_worlds`.
- `games/logic_demo_dev`: `engine/hotload/README.md` shows both files of such a package. `games/anim_demo/doll_phys.blood` is now `games/together/doll_phys.blood`.
- The tools that made the trailer (`tools/trailer.sh`, `tools/film.sh` and what they call), also in v0.4.0.

### Added
- `input` and `figure`: what `app` and `cast` have that needs no graphics card, under the same names, for packages that draw nothing. `geo.Crowd` is what draws a character: your own renderer can be one.
- **`app.Quality`** finds out how much a game can draw while it runs: low, medium, high or ultra, and the share of the pixels. In a browser it begins low and reaches a good picture within seconds. It tells a slow graphics card from slow code, knows screens of 90 to 240 Hz, does not take loading, hidden pages or a new window size for slowness, and begins the next visit one tier below the one it found ([how it decides](engine/app/README.md#quality)).
  - `kit` and `stage` have it built in (`k.quality`, `world.quality`), and the settings of `kit` offer Automatic, Low, Medium, High and Ultra. `quality.pick([low, medium, high, ultra])` is for what else your game can do with less of.
  - A game with a frame of its own calls `gfx.Frame.grade` and `sky.Sky.grade`, one with its own menus `ui.QUALITIES`, `ui.AUTOMATIC` and `Settings.steer`. `kit.Country.grades` says what land, trees, grass, sea and mirrors in the water do on each tier; its `view`, `forest` and `grass` are open.
  - In 2D, `Quality.flat()` sets it up, and `sprite.Camera.share` takes `quality.scale`: gliding pixel art is drawn with fewer pixels and stays as sharp.
  - On every frame of a loading screen of your own set `App.loading`, and the quality learns nothing from it. `agent.Agent.loading` and `Kit.loading` do that for you.
  - `BONES_QUALITY=0` to `3` holds a tier in every game that has it, `auto` finds one also without a window. `Quality.fix(tier)` is for films, bots and tests.
- **`tools/bones profile GAME --web`** plays a game in Chrome as a player does and says on one screen what held it up (the GPU, the page thread, loading or pacing) and what to try first. `node tools/profile-web.mjs` takes several games, finds regressions and writes traces for ui.perfetto.dev.
- Ctrl+Alt+P in any game in a browser, or `?BONES_PROFILE=1`: a panel with frames a second, the last gaps, the times of game, host and GPU, the dearest passes and the quality, and a button that copies a report for an issue. `window.bones.perf()` gives every frame in numbers ([docs/PERFORMANCE.md](docs/PERFORMANCE.md)).
- `tools/profile-cpu.mjs GAME`: what the wasm of a game does in a frame and while its world is built, function by function, how often it asks for memory, and the same on a slower processor. `BONES_KEEP_NAMES=1 tools/build-web.sh` keeps the names it needs.
- **"Invite a friend"** in `lobby`: a room without any server. The friend's answer is a link too: opened in another tab, it reaches the game by itself. With `least` 1 a round played alone goes on and becomes the room's: handle `.Hosting` ([how](engine/lobby/README.md#invite-a-friend)). `Lobby.invite`, `lobby.pass_on`.
- `games/dogfight`: propeller planes over an island, one press and you fight seven bots. Friends drop into the fight that is on, up to sixteen, by one link or by an invitation.
- `games/show_players`: four playtesters in one garden, in the browser. Plant a fault, watch them look for it, and see the find proven by a replay; or run along and find it first.
- `games/show_worlds`: what a world model learns from, to walk about in: the picture on one side of a line and depth, things, classes, normals or motion on the other, and “What if?”, four futures simulated from one moment.
- `pilot` and `tester`: the players of `tools/bones record` and `tools/bones players` without the processes around them. They learn the keys, find ways, look for faults and prove them in any game that answers a function, so also inside a page. `agent.Inside` is such a game: played by another part of the same program, natively and in a browser.
- `gfx.Frame.truth`: depth, things, classes, normals and motion of the running game as textures (`Frame.truth_maps`), live and in browsers too, for a pass of your own to show. Recording them stays with `Frame.labels`.
- `gfx.Post`, for a cheaper picture; `Frame.grade` sets all of these by the tier:
  - `quick` enlarges a smaller `scale` in 0.03 instead of 0.8 ms (1920x1080, NVIDIA GB10); every tier but Ultra has it. `scale` goes down to 0.15, and `sharpen` 0 is a plain stretch.
  - `soft_sun: false` leaves out the search for soft shadow edges, `shadow_rest` keeps the farther shadow maps for longer, `ao_step` says in how many pixels occlusion is looked for once, and `fine_edges: false` lets the GPU average the samples of a pixel.
  - `Frame.capture_every` sets how often a sky is captured.
- Shaders of your own: a line `//#later` marks what the first picture can do without, and `rhi.part(name)` leaves out code until a game asks for it ([engine/rhi/README.md](engine/rhi/README.md)). `rhi.Relay` hands numbers to a pass without holding up the next frame, and `gfx.shared_corners` finds the corners that the triangles of a shape share.
- `plat.Plat.canvas(lines)`: the page's canvas keeps to so many lines and the browser enlarges it.
- `sprite.Batch.begin_still` and `end_still` keep a large part of a picture on the graphics card until it changes. `Batch.put_all`: several threads make thousands of sprites at once, where the page may use threads. `sprite.View.grain` and `middle` are open for layers of your own.
- `Online.waits`: what a room is waiting for, as a sentence for the player: the relay does not answer yet, turned us away, or the line broke. The pages of `lobby` and `start_coop` show it.
- `kit`: `KitDesc.more_paused` and `Kit.picked_paused` add items to the pause menu, `Kit.lay_aside` puts a page of yours over a running round. `ui`: `Ui.pause_with`.
- `mixer.Mixer.add_recipes` renders many sounds at once, on all threads.
- `water`: `floats: false` leaves out the waves that the processor keeps for boats, for games that never ask how high the sea stands.
- `par.spread`: `par.chunks` for functions that have no `Tasks` to hand on. Several threads in a browser, one natively.
- `foliage.mask_room`, `mask_row` and `Turf.from_mask`: what grows where, asked by several threads. `Turf.new` asks as before, on one.
- `ui.Canvas.blank()`: holds the place of a canvas that a function has taken out of its struct. `Canvas.new()` there unpacks four fonts, in every frame.

### Faster
Numbers are times of one machine, named beside them; [docs/PERFORMANCE.md](docs/PERFORMANCE.md) has the rest, and [beside the same games in three.js](docs/PERFORMANCE.md#beside-threejs) where Bones is ahead and where it is behind.
- **Starting in a browser.** The page asks for the graphics card first, and the file and the helper threads load beside it. Shaders are compiled while the game still builds its world, and the first picture waits only for those it cannot do without: leaves, grass, rocks, glass and effects follow as soon as theirs are ready. The first visit to `games/show_players` shows its picture after 2.8 instead of 5.5 s, `games/dogfight` after 4.7 instead of 10.5 (Chromium, Linux, RTX 5090, from the moment the graphics card answers; without the smaller files below).
- **The page stays awake while a game starts.** That of the starter stood still for 0.04 instead of 0.9 s (Chromium, Linux arm64, 20 cores). On a Mac Chrome now gets at most ten shaders at a time: the page of `show_players` stood still for 0.4 to 1.1 s on a first visit, before for 3.2 to 3.6, that of `show_worlds` for 0.5 to 0.8, before for 0.7 to 2.5 (Mac mini, M4).
- **Smooth from the first seconds.** Games with `app.Quality` begin with a small picture and few details and climb as far as the machine has time to spare. A strong one has its best picture 0.6 to 4.6 s after the first, on a first visit too (the five demos in Chrome and Edge, Windows 10, RTX 5080). On fine displays such as a MacBook's the 3D demos of the web site draw at most the pixels of a full HD screen, less than half of what they drew before.
- **Browser builds are a tenth to a third smaller**: `start_third` has 7.5 MB of wasm instead of 11.3, the starter 5.3 instead of 6.2 ([how](docs/PERFORMANCE.md#size)).
- **Drawing in Chrome and Edge.** Passes that are the same from frame to frame, shadows and still scenery above all, are recorded once and then sent with a single call. The village of 0.4 sent 560 draws and 290 bind groups a frame instead of 1,950 and 2,500. A frame goes out in one or two submits instead of three, with two players on one screen in four instead of seven.
- A browser on a weak graphics card no longer piles up frames: at most three are on their way once the card falls behind. Before, there were a hundred, and a press showed on the screen seconds later.
- In a browser the picture is drawn into the canvas itself, not into a texture that is then copied, and passes that follow each other on the same picture are one for the graphics card. A game that draws without `gfx`, `sprite` or `kit` has the first of these if it begins a frame by clearing `rhi.SCREEN`.
- In a browser the page looks at gamepads only while there is one, the sound is counted without a message for each of its 375 blocks a second, and the GPU timers run once a second instead of in every frame.
- `gfx` on Apple GPUs: a frame no longer waits until the one before is quite finished, and the four samples of a pixel need not all be written to memory first. The second holds for scenes in which every shader weighs its light, as those of the engine do; for your own see Changed.
- `gfx`: shaders have the code for bounce light only once a game attaches a volume of `gi`. `start_third` takes 11.8 instead of 13.6 ms a frame, the starter 11.8 instead of 13.2 (M4, 1920x1080, Chrome).
- `gfx`: soft sun shadows leave out half of their search where the first looks agree (1 ms in a jungle), a `Post.scale` below 1 is enlarged in 0.48 instead of 1.94 ms, and occlusion is looked for once in 3 x 3 pixels instead of 2 x 2 in pictures of 1600 lines or more (1 to 2 ms at 3024x1964; M4, else 1920x1080).
- `gfx`: the light meter and the local exposure take 0.04 instead of 0.10 ms (1920x1080, RTX 5090) and run only while they have something to do, as does the sorting of lights into cells. Shadow maps draw corners that lie in one place once. The glow (`Post.bloom`) is worked out in compute passes; single pixels beside a bright lamp can differ by up to 24 of 255 steps.
- `gi`: surfaces find their bounce light with six reads of the screen instead of eight, 0.6 to 0.9 ms (M4, 1920x1080).
- `vfx`: particles are sorted in 1 or 10 steps instead of 20, by how many can be alive: 0.04 instead of 0.29 ms for 20,000, 0.10 instead of 0.35 for 300,000 (NVIDIA GB10). Only lamps that reach them are asked for light: 0.02 instead of 0.10 to 0.16 ms in a street with 144 lamps (RTX 5090). The passes get short again after a big effect, and a game without effects does not wait for the shaders of `vfx`.
- `water`: spray is moved and drawn only while something near the camera can throw it up: wind above 9 m/s, breakers, a moving hull or a fall. The processor works out the waves only while somebody asks for them, 0.35 ms a frame in `games/dogfight`. The pass that darkens wet sand is left out when no shore within 1 km is in view.
- `sky`: the colours of the clear sky are worked out again only when the sun, the haze or the height of the camera changed, and a sky that eases on spreads its reflections over three frames.
- `terrain` and `foliage`: materials and the relief of the ground take 0.1 and 0.3 ms less (M4, 1920x1080), land without `ViewDesc.fine` compiles about three times as fast, and trees leave out draws in shadow maps that can never hold a plant.
- `vgeo` with a queue of at most 65,536 `nodes` starts 12 dispatches a frame fewer in a browser.
- **2D**: the layers of a map are put once and stay on the graphics card until they change or the camera has gone a quarter of the view: 0.06 instead of 0.73 ms a frame for 16,000 tiles in view. 50,000 sprites, a few of them on another layer, are put in order in 0.10 instead of 0.67 ms, and an `Actor` with a dozen clips takes 16 instead of 38 ns for a tick and its sprite (Chromium, Linux). The glow of a 2D picture takes one pass instead of seven, half the time on an RTX 5090, and none where `Sky.bloom` is 0.
- `mixer`: rooms and buses in which nothing sounds rest. A song takes 0.04 instead of 0.24 ms a frame, eight engines 0.11 instead of 0.33 (native, Linux x86-64), with the same sound.
- `cast`, `anim`, `cloth`: cloth looks closely only at what it may touch, and a stride works out once what a step decides. The bits are the same.
- Servers and tools that need `net`, `realm` or `mixer` but no picture link no graphics library any more: `market_server` of v0.4.0 is 2.2 MB instead of 2.7 on Linux.
- **Building a world** takes less time for the same result, and in a browser its threads share more of it: `terrain` (noise, loose ground, rivers, rocks), `foliage`, `town`, `nav`, `mat` (a third less), sounds from recipes, the waves of `water`, and the baked shade and the levels of detail of `model`. A level of small things is built in two thirds of the time with four threads.

### Fixed
- In Firefox on Windows models stand in their right places. Every one stood where the first ones did, without any error, wherever a vertex shader hands on the struct that brings `instance_index`. The host mends the shaders on their way, yours too.
- Safari 26.2 stopped games on several threads with "Unreachable code" while a world was built. It has a fault with shared memory that grows; where a browser has it, the game now runs on one thread ([docs/WEB_THREADS.md](docs/WEB_THREADS.md)).
- Safari: what a game copies (`Host.clip_set`, the link in the lobby) reaches the clipboard, as the key or button is let go. It was refused before, without a word.
- Safari: a game in a hidden tab keeps up with the others in its room. Safari slows every clock there to four ticks a second; what the others send now gives the game its turn as well.
- Safari 27.3 crashed the page of a game on several threads now and then while it started, 16 times in 824 starts on a busy Mac. The cause is probably [a fault of Safari's own](https://bugs.webkit.org/show_bug.cgi?id=336143), which WebKit has mended since. Each helper thread now compiles the game's file for itself there, and none of 1109 starts crashed since. If a page does fail to start, load it again.
- A game in a tab that was opened hidden, as an invitation often is, starts there and does not wait until somebody looks.
- A new build at the same address starts for whoever played the old one. Browsers keep files for a while, so the new page could meet the old `host.js` and not start. `tools/build-web.sh` and `tools/pack.sh` now write a mark of the build into the page, and `host.js`, `game.wasm` and what they load are asked for with it (`?v=…`); files of your own, such as pictures, are asked for as before. A page that you made from `index.html` by hand gets the mark with `node tools/web-version.mjs DIR`.
- When the connection drops while a browser game loads, also halfway through a file, the page says so in plain words, and a packed game does so too when it cannot start. Before, it showed its loading picture for ever, or "Failed to fetch".
- A browser whose graphics card never answers no longer keeps a game from starting for ever: after forty seconds it is shown without WebGPU.
- Browsers without WebGPU: in Chrome on a Mac the page stayed black once its window changed its size.
- In a browser, a click was lost when the game had caught the mouse and the mouse lay still.
- Phones: the first tap on a game wakes its sound. Browsers count the lift of a finger, and only the touch was heard.
- In a browser, a game stopped by one of its helper threads names the reason in the console. Before, only `unreachable` came from the thread that waited for it.
- `Kit.loading` keeps a page's loading picture until the files are there. `start_top` and `start_coop` showed their menu before a black or empty world for a moment.
- `bones.busy()` of a page stays true while the first pictures of a game still lack something, such as trees whose shaders are not ready.
- `lobby`: with `lobby.tick`, one press is one dash, on fast screens too.
- Rooms: whoever cannot reach the next host goes on alone after a few seconds. A guest who had just come waited 20 seconds for each of them, and for ever on a machine whose pictures took longer than a second.
- Rooms in a browser: a game that was there before its relay comes into the room within seconds of it. Firefox holds back every WebSocket to an address that failed, for up to a minute, and the game hung up on each of them after ten seconds. A network that is lost in the middle of a round is not healed yet, see Known limits.
- `net`: a guest whose line broke for so long that the others went on without them, and whose host then left as well, no longer waits at the door for ever. After 8 to 16 s the match goes on where they left it, with them as the host (`.Hosting`). By a link it went on too, but back in the lobby, without the match.
- `start_party`: who came back to a room after the end of a match read a winner counted from the few beds that had reached them. The meadow is counted again until all of it is there.
- A packed game for Windows, Linux or macOS finds its assets: games made with `kit`, and others that name `games/NAME/assets`, started without their pictures, levels and sounds.
- `tools/pack.sh` makes releases for Linux on Debian and Ubuntu with their own Clang and GCC. It stopped with "unable to find libgcc_s.so.1"; only with the tools of conda-forge did it work.
- `tools/fetch-native.sh`: SDL3 is built with as many compilers as the processors it may use. In a container or a shell held to a few, it started one for every core of the machine.
- `gfx`: `Frame.scene_color` and `scene_depth` stay the same textures when `Post.taa` is switched. A game that held a group with them, as `vgeo` does, drew with a destroyed one.
- `sky`: clouds no longer come apart in teeth of 16 pixels while the camera turns fast.
- `vfx`: a trail begins where its particle is drawn, also between two ticks, and no longer creeps back and jumps forward every few ticks. Sprites with `ride` move evenly too.
- `vfx`: particles whose effect ended while nothing was drawn, or in a long pause of a match with others, no longer come back in the colours of the next effect that takes their place.
- `cast`: a lantern at the belt (`lantern at=belt`) moves aside with a skirt, robe or panels that a leg lifts, as a scabbard does. The cloth went up to 4 cm into it.
- `sprite`: a new `Actor` no longer drops the time of its first `tick`, so one made for a single picture shows its clip at that time.
- `show_isle`: the hints and the counter stay readable while the mods page is open, and after it is closed. If your game has two `ui.Canvas`, give each a `ui.Painter` of its own: with one for both, letters come out wrong.
- `ui.field`: the words that say what belongs into an empty field stay until the first letter is typed; they went as soon as the field was chosen.
- `ui`: the check of a screen (`Ui.check`, `preflight`) no longer says of an empty line of text that it has no room.
- `tools/bones record` and `players`: a key that jumps is learnt as one also where the try ends at a wall; it passed for a key that stops the game and was never pressed again. The players hop once at a thing in their way and then walk round it.
- `tools/bones players`: a fall that began in the middle of a long step is proven now; the replay used to throw it away. With `--replay FILE`, a finding that asks for more than ten hours of play is refused instead of playing on for ever.
- `tools/bones playtest` follows a marker that goes on to the next place while it tries the keys, as in a meadow to sow; it used to give the goal up as out of reach.
- `tools/bones model check` and `sheet` heed `--with`. They looked at the recipe with its own numbers and called it sound, whatever settings were asked for, even misspelt ones. The report names the settings, `sheet` fails when a recipe cannot be built, and `print`, which shows the recipe as it is written, refuses `--with`.
- On Windows the tools that open a browser no longer try the user's account with an empty password. Chrome and Edge do that once in every new profile, and ten starts within ten minutes locked the account for a while.

### Known limits
- Firefox on Windows compiles shaders one after another and keeps none for the next visit: 5 to 41 s before the five demos have all of theirs, where Chrome takes 1 to 7 ([measured](docs/perf/windows-browsers.md)).
- Rooms: whoever loses the network for more than three seconds in the middle of a round, or whose relay starts anew, plays on in a room of their own and has to join again. Whoever is silent for more than 20 s while they join, as on a very slow machine, can be dropped by the room.
- Nobody has tried 0.5 on a real phone.

## [0.4.0] - 2026-12-23

### Added
- `tools/bones share GAME`: a game with its page, files and rooms on one port of your machine. Put any tunnel or HTTPS proxy in front of it, and one link brings all your friends into the same room.
- `lobby`: the pages on which up to sixteen people meet before a match, with a link to copy, who is ready, a chat, and the host's switches.
- `tools/bones new NAME --kind party`: “Petal Rush”, a match for up to sixteen on the host's machine, with bots, latecomers and a new host when the old one goes.
- The relay gives out a game on its own port: `--serve FOLDER`, `--at ADDRESS`. `ws.Server` does the same with `ServerDesc.pages`.
- `BONES_NET=meet`, or `/#CODE` on a page that a relay gave out: whoever comes first is the host, everybody else joins.
- A game in a browser goes on, twenty times a second, while its page is hidden and it is in a room.
- `tools/net-share.mjs` fills a room with sixteen players by one link and tells what hosting costs.
- Direct lines between players (WebRTC), from browser to browser, native to native, or one of each: `RoomDesc.direct` or `BONES_DIRECT=1`. The relay introduces them and carries what finds no direct way; a match goes on when it is gone.
- Play with no server at all: `Online.invite`, `link`, `accept`, `letter` and `reply` make a link for any chat and an answer to it. `start_coop` has the pages for it.
- The relay tells players how the internet sees them (STUN), on its own port. `RoomDesc.stun` and `BONES_STUN` name another who does.
- `tools/net-direct.mjs` and `tools/net-invite.mjs` play whole matches over direct lines, with browsers and native games.
- `rtc`: a native game talks straight to a browser's `RTCDataChannel`, or to another native game, through home routers (`rtc.Peer`, `rtc.Card`); STUN alone with `stun_ask`, `stun_address`, `stun_answer`. Nobody has audited its encryption.
- `p256`: keys, shared secrets and signatures on the curve P-256, and the key of a certificate, without any `caps`. Nobody has audited it.
- `voxel`: worlds of cells. Land from a sentence that loads as one walks, sketches in words (`box`, `tube`, `roof`, `stairs`, `part`), `.vox` files, models turned into cells; daylight and lamps that spread, water that runs into what is dug, plants, 57 painted blocks without a picture file, saves that hold only what changed. Blocks crack before they break and heal; spans that are too long creak and come down; wood burns and powder goes off in chains, within limits a game sets.
- Cells break: `dig` and `blast` by hardness, what nothing holds comes loose, towers topple when their foot is shot away, pieces crack where they land, sand runs.
- `kit.Voxels` puts cells into a game: drawn, solid, struck, dug, blown up and burning, with chips, dust, flames and sound; rubble that lies straight is land again. `tools/bones new NAME --kind blocks` copies “Three Vaults”, a game of digging, building and blasting; `voxel_demo` has a land and a yard to shoot at.
- Recipes “A world of blocks to dig and blow up” and “A house of the town that comes down when I blow it up”.
- `phys.World.grid` is a shape of cells that `set_cells` changes in place; `drop_shape` gives back the memory of shapes no body uses.
- `ruin`: buildings from a short text (stone, brick, concrete, wood, half-timber, glass, tile, thatch) or from your own cut meshes that break where they are hit, carry their weight to the ground and collapse when it finds no way. Beams snap with splinters, stone, brick and concrete crack into chips, holes have ragged edges, rubble weighs on the floor it lies on. `ignite` sets wood and thatch on fire: it climbs, spreads, chars, leaves soot on walls, bursts panes and brings the roof down; `douse` puts it out. There are budgets for debris, events, snapshots, damage in a few bytes and repair.
- `kit.Wrecks` puts `ruin` into a game, with materials, dust, flames, and for each material the sounds of cracking, breaking and landing. `house` makes any house of `town` breakable, in its own colours; a castle comes as thirteen structures, so that a tower can fall for itself; `kit.blueprint` is the text of a house, with the roof's hips, the chimneys, and doors to break in. In a scene file `building kind=inn breaks=yes` is enough; `Level.blast`, `hit`, `ignite` and `douse` act on such houses, people find the holes in their walls, and `Level.reset` puts them up again. `wreck_demo` is a street of them. `before` and `after` are the halves of `step`, for games in which something else goes round the same step of the world; `ruin.Ruins` has them too.
- Houses on blocks: `Wrecks.step_on` and `blast_on` run `kit.Voxels` and `kit.Wrecks` in one world. Dig the ground from under a house and it cracks and tips into the hole; powder tears walls, rubble dents the land, fire crosses over. `SCENE=village` in `voxel_demo`.
- `ruin`: separate walls take turns at corners, stop at the side of others and carry a roof on their outer edge.
- Effects `masonry_puff`, `dust_billow`, `splinters`, `glass_shards` and `house_fire`.
- `ruin_demo`: a corner of a hamlet to shoot at, roll boulders into, blow up and build again.
- Recipes “A house that breaks where I hit it” and “Any model of mine that breaks and falls like a building”.
- `phys.World.recompound` gives a compound shape other parts in place, for walls that lose bricks and wrecks that lose panels.
- `phys.World.rehull` gives a hull other corners in place, for chips and splinters.
- `gfx.Batch.remesh` gives a mesh of a model other vertices and triangles while it is shown, and sends only what is new.
- `terrain.Recipe.describe` knows about 290 words instead of about a hundred: mesas, buttes, badlands, karst, sea stacks, atoll, archipelago, delta, meanders, waterfall, plateau, swamp, savanna, oasis, salt flat, tundra, seasons and trees.
- Terrain steps `towers` (mesas, buttes, karst, sea stacks), `scarp` (a cliff across the map) and `atoll`; `river meander=` winds and runs out in the sea.
- `pond=` in a terrain recipe is the smallest lake kept, in square metres. It changes the water, never the heights.
- `foliage.Wild.describe` picks species, season, rules and grass from the sentence that made the land. `Wild.water` with `terrain.Map.damp()` puts reeds on banks and keeps trees out of lakes and roads.
- Twelve plants: maple, acacia, baobab, cypress, kapok, banana, bamboo, cactus, agave, tussock, heather, mushroom.
- `foliage.Recipe.in_season`, `aged` and `sibling`: spring blossom, autumn colours, bare winter twigs with snow, saplings, ancient trees, others of a kind.
- `foliage.Rule.damp_min`, `damp_max`, `fade` and `only` plant by moisture, thin out towards a height, or keep to circles.
- `foliage.Recipe.bones` and `Scatter.boughs` give trunks and thick boughs as capsules. `Plant.fell` cuts a tree into a stump and a log with what each collides with.
- `terrain_demo` grows the plants of its `LAND` (`PLANTS=0` leaves them out); `foliage_demo` takes `SPECIES`, `SEASON`, `AGE`, `SIBLINGS` and `CHOP`.
- Recipe `wild`: a land and its plants from one sentence.
- `dungeon` builds levels under a roof from a recipe or a sentence: crypt, sewer, mine, bunker or space station, one to six storeys, locked doors whose keys can always be had, foes, chests, lamps and furniture. Plain data, with meshes and collision on request.
- `dungeon_demo` walks through one, keys and doors included, and shows each storey from above.
- `town` has three more styles: `nordic` (logs, steep roofs, crossed gable boards), `colonial` (painted boards, sash windows) and `brick` (stepped gables to the street).
- `ruined` 0 to 1 in a `town` recipe, for a village or one building: from missing tiles and doors to roofless walls with rubble and saplings. In a scene: `building kind=chapel ruined=0.6`. Rooms and doorways keep their places and colliders follow what stands.
- `building castle`: a furnished keep, a yard, six towers, a gate of two doors that open and a wall walk to go all the way round.
- `town.Kit.structure` gives walls, openings, floors, roofs and stairs of a house as plain numbers with thickness and material.
- `HOUSES="house style nordic; inn ruined 0.5"` shows single buildings side by side in `town_demo`.
- `city.City.solids` gives parked cars, posts, trunks, street furniture and roof plant as boxes to collide with.
- `cast.creature` makes animals from words: `beast form=canine|feline|bear|horse|deer|cattle|boar|hare|lizard|dragon|bird|wader|raptor|elephant` with lines for body, neck, head, ears, horns, legs, tail, wings, spikes, coat and mane. They walk, trot and gallop by their speed, and rest, eat, attack, roar, sit, rear, fly or die as fits their build.
- Eighteen ready animals: `wolf`, `fox`, `hound`, `cat`, `tiger`, `lion`, `bear`, `horse`, `stag`, `bull`, `boar`, `hare`, `elephant`, `caiman`, `dragon`, `songbird`, `heron` and `raptor`. Each comes low-poly, and with `look name=painted` or `look name=real` as one smooth skin with fur, manes and feathers.
- `anim.Treads.soft` sets how gently a foot leaves the ground and lands.
- `cast.described("old blacksmith with a grey beard and a limp", look, seed)` writes the recipe of a person or an animal from plain words, in every look. `tools/bones character describe "…"` draws it, shows the recipe and names the words it did not use.
- `gait limp=-1..1` and `anim.Style.limp` make somebody limp on the left or right leg.
- `tool`, `hold` and `stoop` work in every look: painted and real people can carry a bucket, a rake or a lantern as facet people do.
- `beard goatee` and `beard moustache` for painted and real people.
- Shirts and coats in painted and real looks take `collar=crew|collar|stand|lapels`, `front=buttons|zip`, `pockets=chest|hips|both|pouch`, `rib` for knitted ends, `hang` for cloth that falls straight and `tuck=yes`.
- `trousers leg= band=yes` are straight trousers with a waistband, and `boots laces= sole= thick=` are laced shoes and trainers, in `look real`.
- Painted people have five more cuts in broad locks: `hair bob`, `quiff`, `curls`, `back` and `tousled`; `hair style=bob|quiff|curls|back` with numbers of your own.
- `body slope` sets how much the shoulders rise to the neck.
- Sixteen moves for people, in `anim.move_names()`: `roll`, `dodge`, `push`, `carry`, `crawl`, `ride`, `kneel`, `point`, `clap`, `shrug`, `think`, `beckon`, `nod`, `shake_head`, `laugh` and `cower`. `play("carry", true)` keeps the legs walking.
- `anim.Feet.carry` takes planted feet along with a body that your own code moves.

### Changed
- This version is made for Blood 0.0.21. In your checkout: `git pull`, then `blood pkg fetch`; the compiler comes by itself. A project in a folder of its own: `blood toolchain use 0.0.21`, then `blood pkg lock`.
- Blood 0.0.21 refuses to change what `is` bound, which was a silent copy: write `let x = v` first, or take the value out with `std.mem.take` and put it back.
- Sentences with mesas, buttes, badlands, atoll, islands or archipelago, swamp, or a coast with cliffs now build those landforms, so their heights differ from 0.3.0. Print the old recipe with 0.3.0 and keep its text if you placed things on such a land.
- Lands from sentences lose their puddles: small lakes dry up and short streams are gone. Set `pond` to 0 for the old water. The heights stay.
- Snow on terrain holds by the slope of its wider surroundings, so it covers ribs of rock instead of striping them.
- Flat roofs in a `city` are gravel, pale sheet, felt, sedum, paving, painted concrete or metal, some with solar racks, roof lights or shrubs, so neighbours differ from the air. Positions stay. `city.MODELS` is 33, and `Look` has a `deck`.
- `town.Town.describe` answers "castle" with a castle, where it used to give a palace. Write "palace" for the old building.
- The arrow slits in rough stone towers of palaces are cut into the wall. Before, stones stuck out through them.
- Everyday clothes (`tshirt`, `longsleeve`, `sweatshirt`, `hoodie`, `jacket`, `coat`, `jeans`, `trousers`, `shoes`, `trainers`, `uniform_shirt`, `doctors_coat`, `tracksuit`, `overall`, `scrubs`, `tanktop`) have collars, buttons, pockets and seams and hang loose. `hang=0 collar=none front=none pockets=none` on the line takes that off.
- Shoulders of people in `look real` slope to the neck instead of lying level. `body slope=0` gives the old shape.
- `cast.random` and `seed` in `look real` deal wider differences in nose, jaw, chin, cheeks, eyes, lips and skin, so the same number gives another face than before.
- In `look painted`, `hair crop` is short, so its locks no longer hang over an eye, and `bob`, `quiff`, `curls`, `back` and `tousled` are broad locks instead of fine strands. `hair cut=bob` still gives the strands.

### Fixed
- When more than eight people came to a room at the same moment, some could stand at the door for ever, or end up in a room of their own. A whole party can now follow the link at once.
- A browser's match stood still while the graphics card was busy with something new, and for good if the page was hidden just then, so everybody else lost their host. Whoever is in a room now plays on meanwhile, 20 times a second.
- `phys`: rolling resistance grew with the size of a body's box, so tall things froze at a lean. A pole falls now, a ball rolls as before.
- `phys`: after `restore`, casts and characters saw bodies where they had been until the next step, so a rolled back game could play differently.
- `phys`: a character sees lifts and walls added since the last step, also in its first tick.
- `phys`: a character that brushed past a sharp corner at a shallow angle could hang there for as long as it kept walking. It slides past now.
- `kit.Hero.steps` is true once for every footfall. It was true in every tick on one foot, so steps sounded about fifty times a second.
- Chips in effects are splinters, no longer three round lobes.
- Round tower roofs in `town` are closed at the eaves. Their underside was inside out, so the sky showed between wall and roof.
- Painted people in a `gown`, or any top with a low neckline, have shoulders under their neck: there was a gap between them.
- A recipe with `hair` or `wear` but no `look` and no `face` line draws a person in `look real`; before, empty clothes stood there without a head.
- After a move that travels, such as `hit`, a person no longer sinks to the knees because the feet had stayed where the move began.
- A shirt under one that is tucked in goes into the trousers too.
- Painted trousers reach up to a tucked shirt: there was a gap without a belt. Painted shirts no longer bulge over the hips.

### Faster
- `phys`: boxes against meshes, height fields and grids find their contacts with fewer axes to try.

## [0.3.0] - 2026-12-23

### Added
- `rhi.Plat.asset_start` and `asset_time` check paths against the asset folder and any active file fence.
- `logic.HitStop`, `Strike`, `squash` and `Slicer` support short pauses, one hit per target, sprite deformation and a fixed work budget per tick.
- The `tiles` starter pauses for two ticks when a dash connects. Set `HIT_STOP` or `SHAKE` to zero to disable either effect.
- `phys.CharacterDesc.coyote` and `jump_buffer` set separate late and early jump windows. `Character.jumped` signals the actual takeoff tick.
- `seq.View.billboard` aligns a unit quad to the camera at a chosen world size.
- `rays.Rays.with_mode` selects maps, sun shadows, reflections or both. `tools/test/rays.mjs` compares timings and pictures on supported GPUs.
- The optional ray library can be probed, packed, installed with a checksum and restored with `tools/build-wgpu-rays.sh`.
- The Bones skill, CLI and MCP share 39 gameplay and rendering techniques. `guide --idea` finds relevant APIs and tests. `new --idea` selects a starter and tunes jump, impact and shake settings in `side` and `tiles`.
- `gfx.Baked` loads a saved probe volume once and lights static and moving objects. Brightness is adjustable and direct lights and shadows stay live.
- `gi.Gi.bake` saves one to four cascades after a native render. `gi_demo` can bake a room and play it back with or without the wandering lamp.
- Scenes can attach a baked volume with `sky bake=room.bgi`, tune its strength with `bounce`, and set sun width, roof darkening, ambient occlusion and its radius. The scene viewer can bake static geometry and lamps.
- `tools/bones scene bake` and MCP `scene` save a native probe bake for a chosen centre, spacing and number of cascades. A failed bake leaves the previous file intact.
- `bones guide lighting` and the Bones skill cover 14 lighting choices. `new --idea` adjusts shadows, occlusion, interior light and reflections in scene starters.

### Changed
- On the web, synchronous `rhi.read_now` and `read_pixels` return zero-filled buffers. Use `read_start` and `read_done` across frames to read GPU data.
- In Voyage, check the string returned by `Sim.thaw` and `Play.resume`. An empty string means success.
- Stop running games before upgrading. The agent tools leave older sessions without an ownership record alone.
- The render demo starts with shadow maps. Set `RAYS=1`, `2` or `3` to try hardware sun shadows, reflections or both.

### Fixed
- `Server.hurry` keeps a lone input even with zero spare inputs. The relay discards messages when nobody can receive them.
- Realm backups leave existing `.part` folders alone. `realm-data` reports a truncated export and zones stop on unreadable ownership records.
- Realm checks capacity when registration finishes and enforces the player limit when an account switches characters.
- Large character IDs work during saves and snapshots. Visitors wait between failed WebSocket connections.
- Repeated saves or deletions of the same record no longer grow the queue while the disk is busy.
- `Grafts.back` leaves all mods and queued events intact when a snapshot is incomplete, damaged or for a different set of mods.
- Building a graft with `BLOOD_DB` set gives the same file across checkouts. Parallel test builds use separate compiler stores.
- `Store.tick` signals failed reads. Cyclic lists can be evicted under memory pressure once all callers release them.
- Virtual geometry releases all outstanding readback tickets after a page table change or a failed read.
- Replacing a model with one that has more parts no longer stops the renderer. Repeated keys stay distinct beyond 4,096 instances.
- Removing a model or freeing a batch releases its GPU resources and clears stale placement labels.
- Scripted quit closes the game before another frame is drawn. Browsers ignore native film and screenshot settings.
- Physics rollback clears discarded shape IDs and geometry. Sleeping bodies wake when their support moves or stops colliding.
- Animation transitions that depend only on time work without parameters.
- Cancelling a scheduled stream frees its decoder. Ties at the voice limit no longer silence a higher-priority sound.
- Agents stop when they are already at the destination and choose the nearest goal when several share a polygon.
- Resident requests wait until their cost is saved. Voyage preserves the active game when a save or checkpoint fails to load and reuses cloth resources on reload.
- `tools/test.sh` includes tests under `grafts/` and checks full runs against the compiler’s list. Large test groups get separate logs and deadlines even with one worker.
- Spawning in midair gives no free jump. Teleporting clears queued jumps, and the `side` starter plays the sound at takeoff.
- Hardware rays decode packed texture layers correctly for cutouts and reflections, and release temporary shaders and layouts after setup.
- Levels now load IES lamp profiles from the asset folder. The weather sky respects scene contact shadows and screen reflections.

### Faster
- Realm handles a batch of WebSocket closures in one pass over connected players.
- Asset registration takes an available slot directly. Keep the whole handle when tracking an asset, since slots may be reused in any order.
- Motion tracking borrows the previous instance list and looks up placed groups by slot.
- Input replay sorts events once and advances a cursor. Events in the same frame keep their order, including after a rewind.
- Physics steps reuse storage for sleeping contacts and avoid copying the active pair list.
- Animation layers reuse morph buffers and preserve old weights only when a fade starts.
- The mixer reuses its voice score buffer.
- Crowds rebuild at most one shared route per tick. Agents wait for changed routes to refresh before following them.

### Security
- The native WebSocket client checks the upgrade headers and the answer to its key. It refuses extensions and subprotocols it did not request.
- Grafts now pay for host calls, faults and timeouts out of the shared work budget for the tick.
- The asset store checks packs, loose files and their dependencies against the asset folder. Use `StoreDesc.anywhere` only in trusted tools that need outside files.
- The agent tools verify run folders and process start times before cleanup. MCP reports side effects more accurately and accepts up to 4 MiB per line and 16 concurrent tool calls.
- The optional hardware ray-tracing build checks the wgpu-native revision and its submodules before applying the Bones patch.

## [0.2.1] - 2026-12-23

### Fixed
- Bones 0.2.0 stopped at the first step with Blood 0.0.20, for a compiler takes only a version of Bones that was locked with it. This version is made for Blood 0.0.20. In your checkout: `git pull`, then `blood pkg fetch`; `blood` 0.0.19 fetches 0.0.20 by itself. Games made by `tools/bones new` need nothing more. [Updating](README.md#updating-from-020) tells how to do it by hand, and what a project in a folder of its own needs.
- Two spellings that Blood 0.0.19 took and 0.0.20 refuses, should your own code have them: a `view Vec<T>`, such as `map.get_view(k)` gives, where a generic function takes `[T]` (pass `v.view_of()`), and returning a part of a text that `??`, `if` or `match` picked (take the part inside each branch).
- Beacons (`show_beacons`): the rocks in the sea and the boulders on the shore are there again.

## [0.2.0] - 2026-12-23

**In short**, for anyone who makes games and has two minutes:

- **Characters** in three styles (flat planes, painted, lifelike) from a few words of text, with clothes, hair, moves and faces; also creatures, and rigged models made elsewhere.
- **Many players**: a world on one server for a thousand and more, measured with simulated players on one machine, not yet over the internet. Worlds of several zones are experimental.
- **One screen, several players**: split screen for two to four, and further cameras for monitors, mirrors and maps.
- **Gamepads** reach everything in a game made with `kit`, and show the signs of the pad in the hand. Not tried with real pads yet.
- **2D**: `.aseprite` files, packed sheets and Tiled maps load straight from the file, also while the game runs, and puppets move on 2D skeletons. **3D**: FBX files load wherever models do.
- **Text** in every script, with right-to-left screens, plural forms and input methods.
- **Picture**: area lights, decals, antialiasing over time (TAA) and compressed textures. In `gfx` all of them are off until you ask for them.
- **For AI and testing**: `tools/bones record` makes training data for world models, `bench` measures how well somebody plays, `players` lets programs play and report faults. Residents, characters who live in a world for days, are experimental.
- **Extensions**: grafts are mods that players drop on a game, organs are modules that you add to your own.
- **Where it runs**: browsers use up to four threads; browsers without WebGPU are experimental, and not every game runs there. Windows is new and tried on one PC only.
- **Starting**: twelve small complete games to begin from, with `tools/bones new NAME --kind first`, and a library of models, materials, effects and sounds.

**What you have to do when you come from 0.1**: read **Changed** below; most of its lines that ask something of you say what to do. If you play over the network, build the relay again and give all players the new game.

### Added
- `tools/bones character` takes `.fbx`: `adopt hero.fbx` puts a rigged person on our skeleton, `film ranger --move dance.fbx` lets a character of ours do its moves. In code `cast.learn(gltf.read_any("dance.fbx", bytes, gltf.Options {})?.model, "")`.
- `ui`: `Area.yields`: a box that gives way to what others put on the screen; the plate of `Kit.invite` does, so it no longer covers a line of your game at the lower edge.
- **FBX:** versions 6000 to 7700, with skeletons and moves. `tools/bones assets info FILE` says what was left out. Ship .glb: it is smaller and loads faster. Such files load wherever models do: `gltf.read_any`, `asset` with hot reload, `model file=chair.fbx` in scenes of `kit`, `tools/assets.sh` and `tools/bones assets`. Bytes or text, with materials, pictures and blend shapes. `gltf.fbx.write` writes them. What is not read stands in [engine/gltf](engine/gltf/README.md).
- `games/fbx_demo`: a fox written as FBX, read back, from clay to colours to a walk in a meadow. A recipe puts a moving figure from an FBX file into a game, natively and in browsers, with what hangs on its bones, a thing in its hand and a tint of its own; `tools/bones screenshot` says why such a figure is white or missing.
- A model that cannot be read says why everywhere: in scenes (`level: chair.fbx cannot be read: …`), in `tools/bones screenshot`, `check` and `info`. Empty files and the notes that Git LFS leaves are named as such, files without polygons too (`gltf.unseen`); an FBX warns of subdivision, of moving materials and of old Blender files that are 100 times too small. `bones assets info` lists meshes, bones and nodes by name.
- `tools/bones bench run my_game` says how well somebody plays: tasks as short texts in `games/GAME/bench/`, played over many seeds by the players that come with Bones and by a program of yours (`--yours`), such as an agent with a language model. Every score comes from playing the inputs again in a clean build, and a lead that may be chance is called a tie. What it cannot find out stands in [docs/BENCH.md](docs/BENCH.md).
- `agent`: the full state lists under `may_vary` the values a tool may give a game, such as `sun` and `wind`; `tools/bones bench check` names them when a task asks for another.
- `kit`: the note `restarts` tells tools that the player began again in a menu. `tools/bones bench` ends the run there, so that nobody is paid twice for the same coins.
- `start_third`, `start_tiles` and `start_click` bring a task each, which `tools/bones new` puts into your game too. `BONES_VARIANT=7` starts another night in `start_tiles` and `start_click`: stars, glooms and husks stand elsewhere.
- `tools/bones players my_game`: up to five programs play your game with words such as `go`, `take`, `talk` and `explore`, and know only what their figure sees, hears, reads and remembers. A fault counts only when its inputs show it again in a fresh game. Four scripted players come with it; your own joins with `--yours`. [How](docs/PLAYERS.md), [what was measured](tools/players/README.md).
- `agent`: `promise("health is never below 0", hp >= 0)` tells tools of a rule of your game that was broken, `busy("scene")` that the game itself holds the figure for a while. `cue_at`, `says`, `secret`, `sight`, `eye`, `walls` and `screen` tell such players more; games on `kit` need none of them.
- `games/planted`: a small game with six bugs to choose from, to try testers on.
- `kit`: `Level.hides(name, from, to)` says whether something solid stands between two points. `ui`: `Ui.shows()` gives the words and choices on the screen.
- `cast`: words for clothes in a recipe: `ends=` for a scarf (0 for none), `turns=` for how often it goes round, `lining=` for the inside of wide sleeves; `Options.whole` keeps the skin that clothes cover, for measuring.
- `residents`, experimental: characters with a home, wishes, habits and memory who live in a world for days and wake only when something concerns them. Habits are rules in a text file and need no model; an outside program may think for them over stdin and stdout, within a daily budget. A scripted one comes with it.
- `start_world`: `serve --residents games/start_world/residents` lets three people live on the hill. Their names say that they are machines, a note on the screen says it again to whoever speaks to one, and `/mute oda` quiets one.
- `cast`: townspeople from one number: `cast.folk(7)`, `cast.folk_of("baker", 7)`, or `npc who=baker-7` in a scene. 18 trades, four ages, five builds, light enough for crowds. `cast.Throng` lets them walk through streets, talk in small circles and lean against walls; `Actor.stance` and `Actor.gesture` are ways to stand and to talk with the hands. `games/crowd_view` shows them.
- `geo.Material.skin`: skin with pores, blotches, stubble or freckles and soft edges of shadow, and eyeballs with an iris behind the cornea.
- `geo.Mesh.loose`: how far single vertices of a `firm` mesh follow mixed matrices after all, so that an armpit draws in and does not swing out.
- `cast`: people who stand are alive: they breathe, shift their weight from leg to leg with planted feet, and change between ways of resting their hands, each in an order of their own. Walking, no two people and no two steps are quite alike, and arms swing beside the body and its clothes.
- `cast`: the line `gait` in a recipe says how somebody walks and stands: `gait tempo=0.9 weight=1.4 age=70`. Without it the body decides.
- `cast`: `hero.hold("NAME", cast.Zone.ArmR, 0.9)` keeps a pose or a looping move over one part of the body until `release`, under whatever `play` brings.
- `anim`: a recipe may say `stay`: its last pose lasts until the next move. `death`, `death_front` and `sit_down` do, so the fallen lie where they fell until `get_up_back`, `get_up_front`, another move or `stop`.
- `cast.adopt`: a rigged model made elsewhere, on the skeleton of our people: it walks, looks, talks, holds things and plays its own clips. Joints are found by name, by place or by a small table; rest pose, units, axes and proportions may be anything, missing fingers, toes and spines are added. `Cast.export` writes a character with skeleton and moves. In the tool: `bones character adopt hero.glb`, `bones character export ranger`.
- [Characters](docs/CHARACTERS.md): a guide from the first figure to a finished hero in each look, with garments, haircuts, parts and creatures of your own, and [every word of a recipe](docs/CHARACTER_WORDS.md) with its range.
- `Cast.learn`: the moves of a file made for any other figure, with or without a skin, on one of ours. `bones character film archer --move dance.glb` shows them.
- `cast.unused(recipe)`, and `bones character check`: names every number of a recipe that its look does not draw. Lips take the colour of the skin in every look unless `colours lips=` names one.
- `tools/bones character`: people made of words without opening a game. `new` writes a recipe and a small viewer, `sheet` shows it from all sides in one picture, `film` a move, `check` names every fault with its place, `list` shows haircuts, clothes, gear and faces, `random` invents people. Also over MCP.
- `cast`: people in words. `look facet|painted|real`, `body age=34 sex=female build=athletic`, `hair bob`, `wear jeans`, `gear staff at=grip_r`, `pose relaxed`, `mood happy`, and `seed 12` for a believable person by chance; 22 cuts, 38 garments, 14 things and 27 sockets, listed by `cast.ready` and `cast.sockets`. A game adds its own cut, garment, mesh or whole part through `Options.own`, `Options.meshes` and `cast.build_with`.
- `anim.Talk`: who says a line nods on the words that matter, shifts the weight and speaks with the hands. For bodies a game moves itself; `cast.Actor.gesture` is for people of `cast`. In `games/village` lips follow the words on the screen; before, they read the name of the text.
- `anim.Brace`: people who push a crate or a barrel take hold of its edge, lean on it and walk with short steps. The hero of `games/village` does.
- A small game, [Crag](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/games/crag/README.md): fight the thornback in a ring of stones. It shows choreography written as text, with feet that stay where they stand and a blade that lands to the frame, and one walk by four characters whose recipes differ in a few words.
- `cast`: `Actor.wind`: wind in the world lifts cloaks, skirts and hair, also of somebody who stands still. `anim.Spring.push` does the same for a single chain.
- `cast`: faces as in life. `person:12` is a believable stranger for every number, `person:12:woman age=70 tone=0.8` narrows it down; `nora` and `tomas` are finished by hand. Recipes know `real`, `broad`, `hump`, `mouth`, `open`, `slant`, `wide`, `odd`, `corners`, `grin`, `curl`, `bare` on the `face` line and `crown` on the `body` line, see [the README](engine/cast/README.md).
- `anim`: `Face.named("happy+brow_up:0.4")` makes an expression from words, `Face.of_move` gives the one that goes with a move, and `FaceRig` moves any face that has joints with the usual names. Talking faces close their lips on m, b and p and raise their brows on stressed words.
- `games/cast_view`: `SHEET=build/faces.png VIEWS=looks` puts faces from all sides, in all lights and moods, into one picture.
- `cast`: creatures from recipes: `thornback`, an armoured beast whose tail strikes a given point at a given moment, `gustling`, a feathered young beast that beats its wings, and `ashwarden`, a hooded spirit that rises from a heap of cloth. A `cast.Being` walks on any ground, looks, blinks and plays moves; the game `creatures` shows them. See [the README](engine/cast/README.md).
- `cast`: two more creatures: `grumm`, a heavy brute that walks on its knuckles, roars and slams both fists on a given point, and `palemaw`, a plant that creeps on its roots, winds its stem back, bites and swallows. `games/brute_view` shows any creature in a studio, as a turntable, a strip or a film.
- `anim`: `Treads` keeps the feet of bodies with any number of legs planted on uneven ground, `Knobwork` reads moves for bodies that are not human from text, and `bend` is a quick two-bone reach for them.
- `geo.Mesh.firm`: a skinned mesh that keeps its thickness at bent elbows and twisted wrists. Characters of `cast` use it.
- `cast`: arms, sleeves and bare legs grow out of the trunk and fingers out of the palm in one surface, and the collar bone rises with the arm. `cast.folds` measures where skin and cloth fold sharply.
- `cast`: a recipe with a number out of range, with `nan`, or with a misspelt setting is answered with the part, the setting and what it should be. Recipes that hold a setting nothing reads now fail: take it out.
- `cast`: hands with five separate fingers and a jointed thumb, shaped by one word in a move (`hand_r fist`, `relaxed`, `point`, `spread`, `grasp`, `thumb_up`), and sockets with fixed names for gear (`Actor.joint("grip_r")`, `"on_back"`). Old joint names, moves and recipes keep working; whoever turned `fingers_l`, `curl_l` and `thumb_l` by hand calls `anim.shape_hand` instead.
- `cast`: hair looks like hair: it covers the whole head at every distance, falls in fine strands from a parting and shines along them; beards, fur and plumes are made the same way. `hair cut=NAME` in a recipe picks one of 22 haircuts, from `curtain` and `crop` to `curls`, `coils`, `buzz` and `shaved`, and its numbers make new ones.
- `cast`: tied hair: `hair cut=ponytail`, `bun`, `braid` or `braids`. Tails, braids and hair that reaches the shoulders swing on joints of their own.
- `geo.Material.strands` lights any surface as hair.
- `cast.Options`: a part left out with `without` can be put back in another form with `extra`; until now `without` removed the added line as well.
- `cast`: five low-poly heroes, `fighter`, `archer`, `mender`, `veteran` and `smith`, and recipe words for their gear: belts with buckles, pouches, harness, shoulder plates, quilted panels, cloak, hood, scarf, apron, braid, scabbard, quiver and more
- `cast`: `Fighter` moves a character with sword, axe, hammer, bow or staff: it draws and stows, stands ready, strikes, blocks, leaps, looses arrows that fly, casts, and tells the game when a blow lands. [`games/heroes`](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/games/heroes/README.md) shows all of it.
- `cast`: people in clear flat planes. The line `look facet` in a recipe builds them on the same skeleton with the same moves; `wayfarer` and `wanderer` are two to start from, and [the README](engine/cast/README.md) lists the functions for gear and haircuts of your own.
- `cast`: packs, rope, scabbards and lanterns have joints and lag behind the body; the arm that carries a lantern keeps it clear of coat and leg. `anim.refresh` places the joints below one that you moved yourself.
- `cast`: people that look painted by hand. The line `look painted` in a recipe gives smooth, strong shapes, big sculpted locks, cloth with thick edges and folds, and brushed light; `courier`, `falconer` and `ferryman` are three to start from, and [the README](engine/cast/README.md) lists the words.
- `geo.Material.paint` shades any solid surface as if by hand, and `contour` gives it a thin dark outline.
- `tools/bones record my_game --hours 2` turns any game that has `agent` into training data for world models: many games at once, with pictures, actions, exact depth, objects, classes, normals and motion, sound, state and rewards in plain tar, PNG and NumPy files. `--again` makes the same episodes once more in another size, `--check` looks for faults. A program can also [step many games live](engine/episode/README.md#live).
- `tools/bones bench models` checks a model that predicts how a game goes on, against what the game really did: other actions, things out of sight, the camera, rewards, long runs and unseen worlds. You run the model and hand in its pictures. A check for your own model, not a ranking; no learned model has been measured with it yet.
- `kit`: a recorded game varies its sun, clouds, haze, fog, wind and exposure from the number of the variant without your doing; the lens and the height of the eye with `--camera`.
- `agent`: five optional calls for games that are recorded as training data. `variant()` gives a number to build another world from, `varied`, `reward` and `done` say what was chosen, what was earned and why the run ended, `recording()` is true while a recorder is at work. `BONES_VARIANT=7` tries a variant without one.
- `kit`: `Level.open_with` opens a scene with edits made before it is first built. The game `start_third` uses it to make another village from every number: houses, hills, season, weather, sun, people and camera.
- [docs/WORLD_DATA.md](docs/WORLD_DATA.md): how to make training data for world models out of a game, what every file holds, and what to rely on. `docs/world_data.py` reads it with Python alone; `tools/record_check` checks a set, writes a small exact one to try a loader on, and lays all layers of many moments side by side in one picture.
- `games/rally`: `BONES_VARIANT=7` starts another drive from every number: place on the road, season, hour, car, rivals, weather, time, sun and seat. A tool may hold any of them still: `episode 1 7 car=0 season=2`. While recorded, the car steers only as told and the instruments are off.
- `games/show_isle`, `games/show_ruins` and `games/show_jungle` answer `tools/bones` and can be recorded. `BONES_VARIANT=7` begins elsewhere for every number, at another hour or with another light.
- `show_isle` takes grafts, with two to try: `frost_night` lets winter fall on the isles in one breath, `sky_whales` brings whales up out of the sea of clouds. Tab opens the page Mods while you play.
- `start_coop`: `BONES_SEED=n` picks the match, so that a script can play the same one again.
- `games/show_neon`: `BONES_VARIANT=7` builds another street from every number: houses, shops, signs, doors, rain, dark signs, passers, train, start and lens. The game answers `tools/bones` now.
- `kit`: labels name what a level shows without your doing: the ground, houses (one thing with its doors), models by their file name, characters by theirs, cars. Models whose name begins with a plant's are plants.
- Browsers without WebGPU, experimental: games run on WebGL2 there, with no change to the game. 2D ones look the same; 3D ones lack grass, fire, smoke, dust and sparks from the GPU, and bounced light, and eight of the eleven 3D starters run. A game that needs more tells its player so. Build again and publish the whole folder: it holds two more files. See [rhi](engine/rhi/README.md#browsers-without-webgpu).
- `gfx`: area lights (rectangle, disc, tube) with soft shadows and right highlights, light profiles and IES files, pictures thrown by a spot, inner cones, lumen, candela, lux and kelvin, light groups, contact shadows, and reflections from the picture on wet and polished floors. All off by default. Scene files have them too: `light rect size=1.4,1.8 lumen=260 kelvin=4300`. See `games/light_demo`.
- `gfx`: decals, pictures laid onto what is there before it is lit: `Frame.decals` lays cracks, moss, puddles, posters, footprints and hits on models and land, with fading rings for marks made in play. 23 recipes in `library/decals`, `decal` and `building worn=` in scene files, `Kit.mark`, `Hero.track`, `Ride.track`, `vehicle.Tread`, `Town.wear`, `mat.Baker.decal`. Off unless asked.
- `gfx`: `post.taa`, antialiasing over time. Railings, cables, leaves, hair and highlights hold still in motion, and a `post.scale` below 1 is filled up instead of blurred. Off by default in `gfx`. Games made with `kit` have it by themselves on the Low and Medium quality levels, which draw a smaller picture, and on all with `KitDesc.taa: true`. Call `Frame.cut` where the picture jumps to another place.
- `gfx`: labels for training data. `frame.labels(gfx.Layers.ALL, w, h, tick)` before `begin` and `frame.take_labels(false)` after the submit give the picture with exact depth, thing numbers, classes, normals and flow of the same moment; `batch.name(model, "wolf", "animal")` says what a model is. `frame.motion` gives the former place of everything in view alone.
- Even motion on every screen: `App.dt` and `App.time` follow the beat of the screen, and `app.Ticks` draws between the last two ticks on screens that are not 60 Hz, at most one tick later than before. `stage`, `kit` and all starters do it by themselves; a loop of your own takes `ticks.due(app)` in place of adding up `app.dt` ([how](skills/bones/references/frame.md#the-order)).
- The 2D demo `games/sprite_demo` has three more games, one file each: a plane over a summer sea with wasps, mines and an airship, a mage in a crypt lit by fire, and a click game with jewels. Its village has something to do as well: nine dark lamps to light. Tab goes on to the next, or start with `BONES_SCENE=flight`, `crypt` or `jewels`.
- `sprite`: `Camera.glide` lets pixel art move by single pixels of the screen, as sharp as before. Far layers and a hero under a soft camera no longer tremble by one art pixel. Off by default, as it draws at the full size of the screen.
- Grafts: mods for Bones games. Players drop a `.graft` file on a game and switch it in the menu; it brings files, rules, or a whole new way to play. Its code is written in Blood and runs in a closed box, natively and in browsers with the same results.
  `tools/bones graft new my_first start_top` begins one ([docs/GRAFTS.md](docs/GRAFTS.md)); `build`, `play`, `test`, `pack` and `list` do the rest, and `tools/dev.sh GAME GRAFT` loads it again whenever you save.
- `graft` and `nerve`: what a game needs to take grafts, and what they are written with. `start_top` takes them, with three to try: `frost_garden`, `ghost_wolf` and `moon_harvest`; so does `start_coop`, a game for two, with `gusty_night`: who lacks it gets it from the host after a question.
- `net`: `RoomDesc.extras` names the grafts of a room. Whoever comes with others is turned away and told what differs; `Online.lend`, `Room.offer` and `Online.answer` hand the host's to those who agree.
- `rhi`: `Plat.file_fence` keeps a game to the files of one folder, whatever names stand in files that others wrote. Games with grafts do it by themselves, so a graft can neither read a player's files nor call a server.
- `kit`: a page of switches in the title menu (`Kit.page`, `switched`), for grafts and other extras.
- `rhi`: `Plat.dropped` gives files that were dropped on the game, `file_put` lays a file over another, `dir_list` lists a folder.
- [`wasm`](engine/wasm/README.md): a small, closed machine that runs WebAssembly inside a game, natively and in browsers with the same bits: a budget of instructions, calls into the game as answers, marks to go back to, states to save and hash. It is what grafts (mods) run on.
- The game `games/market`, [Lampwick](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/games/market/README.md): a market town for everybody at once, over the network, in the browser, or alone. Carry crates, trade with other players, talk, and let the lanterns rise together. It shows `realm` with accounts and a store, one set of rules for server and client, and hundreds of clothed people on the screen. `tools/market-crowd.sh 1020 FILE` fills its square with real connections.
- `town`: `Recipe.keep` lists ground that no house or street may take, such as a quay; streets end at its edge. `Pen.paving` lays a level pavement of worn setts.
- `kit`: while a tool plays, `Kit.over` leaves the note `last round`, so that the playtester knows when it has lost.
- `tools/bones run GAME --draw=false`: a game that runs without a graphics card, for `play`, `state`, `set`, `call` and `time`. `look` says that there is no picture.
- Windows, new and tried on one PC only (Windows 10, an RTX 5080, Vulkan): games run there, and `tools/pack.sh GAME "Title" windows` makes a zip for players. Games are built for it on Linux; Bones itself is not made for Windows yet. [docs/WINDOWS.md](docs/WINDOWS.md) says what was tried and what was not.
- `games/residents_demo`: a mill for one player and no server. Mara lives there, remembers what you ask for and does it in the evening; `MILL_RECORD` and `MILL_REPLAY` repeat a day without the thinker.
- Native games run without a graphics card or driver when nothing is drawn: `BONES_HEADLESS=1 BONES_DRAW=0`, for tests of the game itself on a server. So does `tools/bones playtest --draw=false`.
- `ui`: text by finger. `Ui.code_field` takes the code of a room and opens a pad with just its letters under a finger or a gamepad (`net.CODE_LETTERS`, `net.CODE_LEN`); for a `Ui.field` phones show their own keyboard, once a game without `kit` calls `app.keyboard(ui.wants_keyboard())` after `finish`. A phone can join a friend's room in `start_coop` and `flight`.
- `kit`: items of your own in the title (`KitDesc.more`, `Kit.picked`, `Kit.aside`). The `coop` starter has "Play together" there: open a room, or type a friend's code; a host stands alone in the garden until the friend arrives.
- `ui.Pause`: a pause menu for games without `kit` in one call. Escape, Start, another window or a button on touch screens opens it. The starter and First Game (and its guide) use it.
- Hints name what the player holds: `Kit.keys` answers the key, the gamepad's button or the label on the touch button, whichever was used last; `Kit.controls` is the line of the title; `Ui.control` and `Ui.pad` do the same without the kit. `Kit.rumble` shakes the gamepad, and voices follow their own volume.
- Organs: modules that extend the engine. A package with one shape (`engine/organ`) that a game takes in with one line; the build calls all of them in an order that follows from what they declare.
- `kit.Body` hosts the organs of a game: their controls and settings in the menus, their blocks in scenes, their goals before the playtester, their state in saves. `games/start_third` shows it.
- The organ [`weather`](organs/weather): rain, storm, mist and snow that come and go by themselves, wet ground, wind, thunder, and a report for other organs.
- The organ [`fishing`](organs/fishing): rods at the water, seven fish, a line that can break, and a book of catches that is saved. A game can put the rod into the hero's hands (`Fishing.fist`). With `weather` in the game, rain brings the fish up.
- The game [`lakeside`](games/lakeside): both organs together, a soup of three kinds of fish and a stone that calls the rain.
- `tools/bones organ`: `new` makes an organ with tests, a demo and a workflow that tests it; `add` takes one from a Git repository into your game. It shows first what the organ, its tests and its demo bring and may touch, changes nothing before you have seen that and say `--yes`, refuses what it cannot read for certain, leaves behind files that steer editors and agents, and never runs its code. `remove`, `list`, `demo` and `undo` do the rest.
- `tools/bones scene` and `preflight` know the blocks that the organs of a game bring; `scene blocks GAME` prints them too.
- [docs/ORGANS.md](docs/ORGANS.md): what organs are, your first one in ten minutes from `new` to published, how they meet, and what they may touch. An organ's own repository tests itself inside the engine with one step, `.github/actions/organ`.
- `ui`: `Settings.extras`, lines that a game adds to the settings. With any, the screen has a tab "More".
- `kit`: `Kit.air_now` sets weather and wet ground for one picture, `Kit.words` holds more blocks for scenes, `Kit.rebind` gives an action another key.
- `tools/bones playtest GAME --paths` also writes where the player went in every run, with goals and findings, as a text file to draw or measure.
- A small game, [Low Tide](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/games/low_tide/README.md): carry five bells home over the sand before the sea returns. It shows a tide that rises over a beach, wet sand as a surface shader, and a start behind a picture.
- Plants for close 4K pictures, off by default: `ForestDesc.picture`, `TurfDesc.floor`, `GrassDesc.fine`, `bark_pictures` and `fallen_leaf`.
- `terrain.ViewDesc.fine`: snow drifts, glitter and cracked rock close to the lens. Off by default.
- `water.WaterDesc.shore_detail` draws a beach down to bubbles and wet ripples, `fine_drops` in `fluid` drops that fill the picture. Off by default.
- `kit`: games can be played on a touch screen to the end: a pause button and one for every `bind` appear once a finger is used (`KitDesc.touch_controls: false` leaves only the pause button). A game pauses when the player goes to another window, unless `KitDesc.pause_away` is false.
- `ui`: `touch_word`, a touch button with words inside, and `Ui.grabbed`, the fingers that hold something of the interface.
- `logic`: `Actions.hold` lets a button on the screen press an action, and `Actions.taken` keeps the fingers on such buttons (`Ui.grabbed`) away from the touch sticks.
- `net`: `Field.soon` marks a number that others must see at once, like the number of a blow: a change of it goes with the next snapshot of everyone near, also from far away.
- [`ws`](engine/ws/README.md): WebSockets (RFC 6455) and UDP for servers with thousands of connections and for native clients, written in Blood, with a limit on everything that strangers can make grow. `tools/relay` runs on it and closes connections that break the rules of WebSockets, or that greet without the headers the standard asks for.
- `realm`, experimental: a world larger than one process: `serve_zone` runs one part of it, and players walk from one part into the next, on one machine or several. If a zone is killed, even in the middle of a crossing, nobody is lost or doubled. `tools/realm-zones.sh` starts four; [how to write one, and what does not work across a border](engine/realm/README.md). When a busy machine gives a zone no time for a moment, up to a second, its players are not put back for it.
- `realm`: worlds that a thousand and more players share. `serve` runs your `World` on a server without a window: UDP and WebSocket on one port, everything encrypted, limits against strangers, a status line, a clean end. `Visit` is the player's side, native and in browsers. New and measured over loopback only; [how, and what it does not do](engine/realm/README.md).
- `tools/bones new NAME --kind world`: a starter for a world that hundreds share, [standing stones to raise together](games/start_world/README.md): names, talking, accounts or guests, server and player in one program. `tools/bones run` starts its server and a player, once more another player, and `--crowd 100` simulated ones; `stop` saves the world. The first 28 are finished characters, each in clothes of their own; they pull in line, and dance and drink around the fire.
- The `world` starter: a stone tips over on the last bit and lands with weight, dust and a shake of the ground; three ropes with room for twelve who heave together, cheers when the ring is whole, grass that bends underfoot, and woods on the hills.
- `ui`: `Ui.secret`, a field for passwords.
- `realm`: a `Store` that keeps a server's world through crashes and power cuts: records in memory, saved every second by a thread of their own, everything a tick changes together or not at all. `tools/realm-data` lists, shows, copies a running world, checks, compacts, exports and imports it.
- `realm`: accounts: guests, names with passwords (Argon2id), keys (Ed25519), tickets for coming back, roles and bans. Passwords are worked out by threads of their own, every kind of flood and guessing has a limit, and names that look alike are one name. `RealmDesc.accounts` and `World.wishes` on the server's side, `Visit.open_as` on the player's.
- `net`: `Session` and `Porter`, an encrypted connection between a player and a dedicated server that thousands share: a server only your game knows, reliable and unreliable messages, and players who come back after a break or from another address. Early and unaudited; [what it protects against and what not](engine/net/README.md#sessions-one-player-one-dedicated-server-encrypted).
- Compressed textures: `Frame.pack_textures()`, or `BONES_PACK=1` in the demos, keeps textures in a quarter of the memory, as BC7 on desktops and ASTC on phones and Apple devices; off unless you call it. `tools/assets.sh texture` makes KTX2 files, and `gltf`, `asset` and `gfx` take them. New packages: [press](engine/press/README.md) packs on the graphics card, [blocks](engine/blocks/README.md) on the processor.
- The game `games/flight`: fly a small plane and a helicopter from a mountain airfield. Mail drops, a canyon run, a rescue above the clouds, short strips, and a formation race for two over the network. It uses 21 engine packages at once.
- `gfx`: `Post.least_scale` sets how far dynamic resolution may go down.
- `terrain`: `canyon x= z= reach=` keeps a canyon in one part of a large map, a `road` with `grade=0` is one level strip, for a runway, and levelled or painted ground stays so in fine tiles (`Map.calm`, `Map.painted`).
- `terrain.Builder` and `foliage.Planter` make a land and its woods in many short steps, with the same bits as `build` and `Scatter.new`, so that a loading picture can move meanwhile.
- `ui`: `Ui.offer_last` makes Enter and gamepad A press a button of your own at once, as they press the main item of the ready screens.
- `net`: `Online.enter` opens or joins a room from inside a game, not only from the settings at its start.
- `vehicle`: `Plane.state`, `Plane.set_state`, `Copter.state` and `Copter.set_state` give and take everything about a craft, for rollback and replays.
- `games/rally`, Tarn Valley: a hill rally over 4.3 km with three cars, three kinds of weather, rivals, ghosts, pace notes, medals and replays. It puts terrain, foliage, town, sky, vehicle, phys, vfx, mixer, ui, seq, logic and agent to work together.
- `phys`: `World.ballast` puts a shape's centre of mass where you want it, as a low car or a keel needs, with an inertia of your own or one that is worked out.
- `foliage`: `ForestDesc.shade` lowers the detail of tree shadows alone; 0.4 is hard to tell from 1 and costs about half.
- `foliage`: `Forest.refine` changes both kinds of detail while the game runs, for quality settings that act at once.
- `tools/bones playtest` drives: it holds the throttle and steers after a marker that keeps ahead of a vehicle.
- `anim.Walker.steady()`: where a walker is, without the bumps of the ground. Let a camera follow this instead of `at`, or it shakes on rough ground and stairs.
- Threads in the browser: `par.chunks` runs on up to four threads there, with no change to your game and with the same bits. Build again with `tools/build-web.sh` or `tools/pack.sh` and publish the whole folder: it holds a second game file and `isolate.js`. A static host needs no settings, and threads start with a player's second visit; on itch.io switch on "SharedArrayBuffer support". Without them the game runs on one thread as before. [How it works](docs/WEB_THREADS.md).

  What it gives, in Chromium on an M4 Mac at 960x540:

  | Scene | Frames per second, 1 thread | 4 threads | Game code per frame, 1 thread | 4 threads |
  | --- | --- | --- | --- | --- |
  | 25,000 walkers finding their way | 18 | 60 | 53.3 ms | 7.7 ms |
  | 6,000 falling bodies | 10 | 48 | 95.4 ms | 13.8 ms |
  | 3,000 falling bodies | 55 | 60 | 12.6 ms | 7.0 ms |
  | 10,000 walkers | 59 | 60 | 6.5 ms | 2.8 ms |
  | A cloth curtain; 4,000 dancers | 56 to 60 | 54 to 56 | 3 to 4 ms | no gain |

  Big crowds, much physics and the making of large worlds gain. Light scenes do not, nor do those that wait for the graphics card.
- A check for flicker: faces of one model with different colours in the same plane are found by `model check`, by `bones preflight` and, with `BONES_MODELS=1`, in any running game.
- `foliage.grow_in` grows a plant in a bark that you made yourself, and `geo.Steps` is an exact, quick table for a rising function from 0..1 to a byte, such as a colour curve.
- `swift tools/test/safari.swift build/web/GAME` runs a web build, or every scene of a built site, in Safari's engine on a Mac: first picture, frame rate, GPU errors, a screenshot.
- When a browser game needs more than ten seconds to start, one line on the console says when each step was done: graphics card, helpers, game file, shaders, pictures.
- READMEs for [`app`](engine/app/README.md), [`geo`](engine/geo/README.md) and [`par`](engine/par/README.md).
- `tools/test.sh`: every test side by side; `--changed` runs only those your changes touch.
- Twelve small complete games to start from: `tools/bones new NAME --kind first`, or `third`, `side`, `top`, `boat`, `flight`, `race`, `tiles`, `click`, `coop`, `world`, `split`. Eight of them keep their world in a scene file that the running game follows.
- [`kit`](engine/kit/README.md): the wiring every game shares, so that a small game fits in 200 lines: window, sky, camera, keys and gamepad, menus, settings, heroes, vehicles, creatures that chase, levels with pickups, goals, gates and people, films, and `kit.Country` for landscapes.
- `kit`: people and heroes are finished characters of `cast`: `npc who=witch` in a scene file, `Hero.cast` and `Kit.actor` in code; the starter games show them, on greener ground and in better light.
- A shared library in `library/`: 87 models, 70 materials, 46 effects and 124 sounds. `tools/bones assets search "something to sit on"` finds them by words.
- `tools/bones` makes content as well: `model`, `mat`, `sound`, `vfx`, `terrain`, `town`, `scene` and `seq` describe, change, draw and check without a game. `preflight` checks a whole game before you show it, `guide` explains one topic.
- `tools/bones playtest`: goes back in time instead of starting anew, leaps gaps, fights what takes many blows, checks the gamepad, and with `--web` repeats its best run in the browser.
- Input scripts and tools can press and move a gamepad, natively and in browsers.
- [`theatre`](engine/theatre/README.md) plays a film's sounds, effects, clips and voices by name; actors speak their subtitles with moving lips.
- `seq`: recorded films hold stereo sound; accents, folded subtitles, and framing for narrow pictures.
- `mixer`: babble voices from text, sound that comes round corners and through doorways, hearing by direction for headphones, Ogg Vorbis files, more musical styles, stingers and changes of song in time.
- `anim`: faces in clips, from recipes, speech and glTF; people who stagger, fall and get up (`Walker.shove`, `Doll`); dogs, horses and cats steered live (`BeastWalker`); two moves for getting up.
- `gfx`: `Post.lens`, a depth of field that keeps sharp edges clean; `Frame.blur_from` chooses the camera that motion blur starts at.
- `sky`: looks, a whole mood under one name (`sky.Look.named("rainy_dusk")`) or in a few lines of text.
- `vfx`: smoke goes behind glass and under water. Call `fx.draw_behind(mut frame, batch, mut cmd)` just before `batch.draw_late`.
- `vfx`: the look `dust`, for haze behind wheels, hooves and falling walls: no outline, bright at the rim against the sun, thin close to the camera.
- `vfx`: `fit` takes a reference film apart into layers, reads AVI, and says how far off the effect was and is.
- [`floorplan`](engine/floorplan/README.md) and `plans`: a drawing of a floor plan, or a plan written in letters, becomes a house with doors, stairs, windows, roofs and furniture.
- `water`: any number of rivers and lakes, as long as they share 32 styles; the rivers of `terrain` flow in it.
- `puppet`: figures of bones for 2D games. A few lines of text make a knight, a fox, a dragon, a spider with their pictures, a walk whose feet do not slide, run, jump, hit and idle; clothes and weapons change while it runs, tails and cloaks swing, meshes bend. Also reads DragonBones JSON with its atlas and says what it leaves out. `tools/bones puppet show knight` makes a picture of all its clips, `check FILE` says what to mend.
- The game `games/puppet_demo`: a hero to steer who changes clothes, a dragon who rears up, thirty small runners, in evening light.
- `sprite`: `Batch.lean` and `Batch.net` draw pictures that lean and nets of triangles among the other sprites, in the same draw, on all three ways of drawing.
- `gltf`: levels of detail in one file, export of models with a texture atlas. `sprite`: isometric pictures from solids (`Lump`).
- `phys`: `World.drive_to` turns a joint towards a rotation; a `World` can be cloned.
- `net`: up to 1,024 viewers watch a match through the relay with a watch code that does not lead back to the room (`Online.present`, `net.Watch`). The [README](engine/net/README.md) tells how to run a relay.
- [37 short recipes](docs/RECIPES.md) for common wishes, each taken from code that is built and tested.
- Experimental, native only: sun shadows and reflections traced by the graphics card, with [`rays`](engine/rays/README.md) and a wgpu-native you build yourself: [docs/RAY_TRACING.md](docs/RAY_TRACING.md).
- Lantern Eve (`games/village`): a village game with a story, dialogue in two languages, lamps to light and a finale.
- The Last Lamps (`games/voyage`): a sailing game with cargo, islands, two lighthouses and a storm.
- Levels of detail in `gfx.Batch`: `add_levels` takes models from fine to coarse, picks one per copy and pass, and can end in pictures.
- `gfx.Batch.push_posed` draws whole animated models: moving nodes, several skeletons and morph targets at once, glass included.
- `gfx.Environment.roofs` keeps the light of the sky out of rooms, and a point light can be kept inside one room.
- `geo.Material.casts`: a material may throw no shadow, so a lamp shines out of its shade. The `glow` material does so by itself.
- Falling rain and snow (`Sky.draw_rain`, `Weather.SNOW`) and lightning with a visible bolt.
- `town` buildings have three levels of detail and a `town.View` that draws them; attics, stairs in towers and a great tower to climb.
- `city` cars drive to places you name and obey turn restrictions; courtyards, and shops you can walk into.
- `water`: breakers throw a lip that curls over, wakes reach 256 m, and `Water.spray` lists where water flies for effects of your own.
- `fluid`: `Liquid.mesh` turns the particles into a mesh.
- `anim.Walker.follow` animates a person that physics or navigation moves, stairs included; `nav.Crowd.place` sets one down elsewhere.
- `terrain.over` makes a map from heights made elsewhere; islands can join; `View.floor` leaves out ground deep under water.
- `vgeo` copies can be stretched along each axis, and meshes can be dropped again.
- `BONES_TIMES=1` prints what every GPU pass of a native game cost.
- [`globe`](engine/globe/README.md): a whole planet, from orbit down to the grass, from a seed or from map data in files.
- Worlds without a border: `Frame.rebase` and `sky.View.east`/`south` let a game move its origin while light, shadows and clouds stay where they are.
- `gi`: light settles in about 8 frames after a start or a cut; `Gi.stir` says that much has changed at once.
- For films: movement between ticks (`Batch.between`, `Drape.between`, `Vfx.look_back`), sharper shadow maps (`set_shadow_size`, `set_lamp_size`), pictures drawn up to twice as large (`Post.scale`), and `Stage.steady`, which keeps the quality. `BONES_ANISO=16` sharpens slanted textures.
- `stage`: `exposure`, `shadows` and your own `lights`.
- Films of a running game with real motion blur, camera keys and colour: `games/film` for any demo, `tools/film.sh` to run it, and [the trailer](https://github.com/spacemandev-git/bones-games-engine/blob/v0.4.0/docs/trailer.md) as an example.
- `tools/bones playtest` tells what it is doing without a terminal too, and what it has found when it is interrupted.
- `kit.Reel`: whoever films a kit game sets `Kit.reel` before each frame and gives it the clock, the input and the camera; the interface stays away, unless `interface` is set, and `finger` draws a dot where one rests.
- `kit`: ponds mirror lamps. A lamp near the water of a scene lays a path of light on it that the ripples break up. `Pools` also works without `Kit`.
- `agent.rewind`: tools go back to an earlier moment of a game instead of starting it anew. Write `if agent.rewind(g.k.agent.wish(), mut g, mut saves) is .Some(now) { g.k.keep(now.k) }` in `main`, and take over yourself what else of yours lies on the graphics card.
- Games made by `tools/bones new` pass `tools/bones playtest` as they are, the kinds `race`, `top`, `tiles`, `click`, `boat` and `flight` too.
- Gamepads, all in [docs/CONTROLLERS.md](docs/CONTROLLERS.md): hints, menus and settings show the signs of the pad in the hand (Xbox, PlayStation, Nintendo, Steam Deck, others), and yes and no sit where its family has them. Not tried with real pads yet.
- A gamepad alone reaches everything in a `kit` game: a keyboard on the screen for names, tabs, sliders, scrolling, and a pointer on the stick for games played by mouse (`KitDesc.stick_points`).
- Any device can play: *Set up the buttons* in the settings asks for each button of a pad, stick or wheel that nobody knows, and keeps the answer.
- `app`: `Pads` reads eight gamepads with name, family and abilities, and gives a pad that comes back its number again; `Look` turns a stick into a camera's movement, `Gyro` a turned pad, `Shaker` shakes by name, `Feel` holds dead zones, curve and speed.
- `kit`: `k.shake("hit", 1.0)`, `k.mine` for one pad of several, `k.pads_page()` for the gamepad's page of the settings in browsers, 15 KB that all starters with settings have. The game pauses with a sentence when the pad in use disappears.
- `rhi`: `Plat.pad_info`, `pad_raw`, `pad_map`, `pad_motion`, `pad_rumble` (motors in the triggers too) and `pad_light`. `logic`: `PadL2` and `PadR2`, the triggers pressed.
- `tools/bones playtest my_game --pad` plays to the goals on a gamepad instead of the keys.
- `kit`: two to four players at one screen, natively and in browsers. `KitDesc { players: 4 }` shares the window, each with a camera, exposure, controls and display of their own; others join with A on a gamepad or Enter, leave with Back held, and an unplugged gamepad pauses for all. `Kit.turn_to(p)` makes `actions`, `follow`, `keys` and `rumble` those of a player.
- `kit`: with several players at one screen, whoever plays on the left half of the keyboard leaves by holding Tab, and whoever has all of it by holding Backspace. The texts for joining and for a gamepad that is gone are `ui.join…` and `ui.seat_gone` in `ui.WORDS_EN`: translate them, or leave `ui.join` empty. `ui.Pause`, for games without the kit, takes its texts from there too.
- [docs/CONTROLLERS.md](docs/CONTROLLERS.md) and the help of `tools/bones play` list the numbers of all buttons and axes for input files, and `pad3`, `pad4`, `stick3` and the like for further gamepads.
- `tools/bones new NAME --kind split` copies Crown Hill, a cheerful game for two to four at one screen, with a monitor, a mirror and a map in it.
- `kit`: further cameras. `Kit.add_camera` with `aim` or `mirror` draws the world once more into a small picture, for a monitor or a mirror (`camera_mesh`), or for a map, a scope or a portrait in the interface (`camera_image`). One of 480x270 in every frame costs 0.16 ms on an RTX 5090.
- `gfx`: `Eye`, what a frame remembers of a camera, for games with passes of their own: `Frame.trade`, `expect` and `again`, `Wall` for pictures side by side, `Batch.add_live` for one on a model, `mirrored`. `sky.Eye` and `Water.look` do it for the sky and the sea. Games of one camera draw the same picture as before, to the bit.
- `mixer`: `Mixer.others`, more ears for several players: each sound is heard by the nearest.
- `rhi`: `BONES_TIMES=1` measures with `BONES_GPU=low` too, and up to 320 passes without a name.
- [`letters`](engine/letters/README.md): text shaping in every script, without a graphics card: Arabic joins, Devanagari and its sisters reorder, Thai, Hebrew, Khmer, Myanmar and Tibetan place their signs. On 100,000 real words it gives what HarfBuzz gives, but for one in one font; the README names what differs. A browser game grows by 70 KB (brotli) when it uses it.
- `tools/bones font cut IN.ttf OUT.ttf --text FILE…` leaves in a font only what the texts of a game can need: Noto Sans goes from 607 to 136 KB. `font show` tells what a font holds; both say what its licence asks. In code it is `letters.cut`. `tools/pack.sh` copies the licence beside a font into `licences/`, and names fonts that have none.
- A recipe for a line in any script with a caret that never cuts a letter.
- `ui`: text in every language. One call, `k.speak()` before `k.show()` (`u.canvas.speak()` without kit), and Arabic joins, Hindi reorders, Hebrew runs from the right, Thai and Japanese find their line ends, emoji have colours, and whole screens turn round for languages read from the right. Fonts for 20 scripts come with Bones and are only added when the words of a game need them; the others are the system's or the browser's. Games that do not call it look as before.
- `ui`: fields select, copy, cut and paste, move by whole letters of any script, also through lines with both directions, and take input methods in browsers. Backspace takes the last sign of a Hindi or Thai syllable, Delete all of it.
- `ui`: coloured emoji on Linux from an installed `NotoColorEmoji.ttf` (CBDT), flags, families, skin colours and key caps too. They were boxes. Emoji fonts of coloured outlines (COLR) are not read in colour.
- `ui.Strings`: plural forms of all languages of Unicode's list, `number` (`1.234.567`, `12,34,567`), `choose(app.languages())` for the language of the player, `pseudo_rtl`. `ui.check_languages` tries a screen in all languages of a game and names letters without a font and texts too long.
- `lines`: Unicode's rules for direction, letters and line ends as a package of its own. `app.languages()` tells what the player's system or browser prefers.
- `ui`: `Painter.draw_into` paints an interface into a texture, for a sign or a screen in the world; the board in `games/market` does so.
- The demo `games/languages`: 51 languages on one page, a dialogue in six, settings in Arabic, and a chat.
- `kit`: `k.texts(TABLE)` takes the texts of a game in all its languages and starts in the player's; with several, the settings offer a choice that is remembered. `Strings.language()` says which one is in use, `Strings.names()` what each calls itself.
- `tools/bones words my_game --lang ar` lists the texts that a language of a game lacks, those of the ready menus too. The menus come in English only; a game's own table brings the rest and may change the English.
- [`art`](engine/art/README.md), new: 2D games from the files a painter saves. Pictures and sheets, `.aseprite` files with layers, tags, slices and events, packed sheets (`.json`, `.atlas`), and Tiled maps with solid tiles, planks, lights and objects by plain words. `art.Shelf` loads them and follows every save while the game runs; a broken file keeps the last good picture and says what is wrong.
- `tools/bones sprite show FILE` pictures every clip of a file, or a map with what is solid; `check` says what is wrong with a file or with all art of a game; `pack` makes one sheet of many. `tools/bones new` says for games made of sprites where to put your own.
- `sprite`: the sheet grows by itself to 8 pages of 2048 x 2048, so games are no longer held to one. `Actor` plays clips by name with events on their frames, `Batch.nine` draws frames of any size, `Sheet.add_all` takes many pictures at once. `Camera.fill` comes closer where a level is smaller than the window, so nothing outside shows.
- The game `games/show_sprites`, Last Post: a courier gathers letters in a village at dusk. No picture, clip or level is in its code; `games/show_sprites_art` paints the files. A recipe, "A hero and a level from your own files".
- `Kit.corner` says where the upper corners of the screen begin beside the pause button, `Kit.writing` whether somebody is writing into a text field: for games that place their own numbers or read keys themselves.
- `App.veiled` keeps the loading picture of a page until the world stands. Games made with `kit` do it by themselves; `bones.frames` in the page counts only frames that were shown.
- `cast`: `face long=0.8` to `1.3` sets the length of the jaw. `anim.Rig.set_pads` says how thick the trunk and head of a rig of your own are, for whoever falls.

### Changed
- `cast`, `anim`: every ready character looks and moves better, and your recipes stay as they are. Bodies, sleeves and hands are one surface that bends without folds; armour is made of plates that slide over each other; clothes, straps and bags lie on the body and stay outside it in every move; hair, faces and skin have finer detail; walks, falls and blows have weight. What you have to do: take still pictures of your game again, and if you replay recorded input, record it anew, for a hit now moves whoever is hit by a step.
- Guides: turning a game of kind `third` into one for two at one screen, with what `variant.blood` needs; code in the README of `kit` compiles when copied.
- Models: names of pictures and parts that count from the root, name a drive or another machine, or go more than two folders up are not opened; put the files beside the model. `gltf.read_any` puts a "?" for control characters in names and messages.
- `ui`: `scene_text` keeps off the edges of a narrow screen, and in a column in the middle of the screen its lines are centred.
- `cast`: a recipe with a key nobody reads, or a number nobody can use (`face lenght=3`, `body height=0`, `hair locks=100000`), is refused with its line, what is allowed and the nearest word. They were taken in silence before.
- `cast`, `anim`: gestures and moves take the whole person: weight, chest and head go first, the hand comes last, wrists follow late, and each move brings its face. `hit`, `get_up_back` and `get_up_front` now travel (a step back, a step forward): a game that places the body itself reads the way from the clip's root.
- `kit.Hero`: jumps crouch, push off and give on landing, and sharp turns at a run lean in with the head first. The buttons and the body answer in the same tick as before. What a game hangs on its hero by hand goes by the new `Hero.stand(alpha)`, where the hero is drawn.
- `tools/bones playtest` notices lost rounds: it goes back and tries again, plays once more with `CALM=1` when your game reads that setting, and otherwise tells you to add it. It waits for the countdown of a race, gives each checkpoint the full time, and leaves the driving to an autopilot that is switched on.
- `gfx`: `Frame.finish` takes the frame as `mut` and needs `rhi.Host`. A function of yours that calls it without `needs { rhi.Host }` has to say so now.
- `cast`: the struct `cast.Cut` is gone from what games can use. Choose a haircut with `hair cut=NAME` in the recipe and change its numbers there (`length=`, `volume=`, `part=`), or give one of your own a name through `Options.own` ([how](docs/CHARACTERS.md#your-own-garment-haircut-pose-part)).
- `anim`: `Face.w` holds 22 numbers instead of 13, `Controls.c` 69 instead of 63, and `anim.MOVES` 32 moves instead of 30. If you write such an array or its length out, start from `Face {}` and set shapes with `Face.with`, and use `anim.SHAPES` and `anim.CHANNELS` for the lengths.
- `mixer.Mood` has eleven new moods and `vfx.Look` has `Dust`. A `match` of yours that names every one of them needs a `_ =>` arm.
- `agent`: `Agent.view` changes the agent. A function of yours that takes the agent and calls it says `mut a: agent.Agent` now.
- Browser: a phone or tablet is known as one from the first frame, so the title is large and names no keys before the first touch (`Ui.touch`).
- The settings screen shows "Voices", "Subtitles" and "Vibration" only in games that say they use them: set `speaks`, `subtitled` or `shakes` of `ui.Settings` (`k.settings` in kit games).
- `cast`: every ready character has a face of its own, with features, ears, teeth, lids and brows that hold up in a close picture. Old recipes go on working; heads have 16 more joints and cost 6,500 to 10,200 more triangles near by, fewer than before further away. `face joints=few` saves seven of the joints.
- `net`: one `Server` serves thousands: snapshots look only at what is near, can be written on many threads (`ask`, `prepare`, `write_all`, `take`), and send each thing as the difference from what the player surely has. A snapshot may be several packets, each readable alone. `Shape`, `Place`, `Kind`, `tell`, `publish`, `Client.show` are new.
- `net` speaks protocol 3: old and new games cannot play together, and an old relay does not fit. Build the relay again, put it up, and give all players the new game.
- `net`: room codes that the game makes have 16 letters instead of 6, so that nobody can guess them. Make room for them on your screens. Codes you choose yourself still work; under 13 letters the log warns.
- `tools/relay` allows 32 connections from one address. Behind a proxy start it with `--proxy X-Forwarded-For`, for a school or an event raise `--per-address`.
- Linux releases from `tools/pack.sh` start on every system with glibc 2.31 or newer, not only on ones as new as yours. Run `tools/fetch-native.sh` once more before you pack: it fetches what this needs.
- `vfx`: smoke throws a soft shadow of the sun on the scene and is lit by the glow of other effects. Look at your effects again: scenes with much smoke become darker below it.
- Errors about a wrong buffer, texture or pipeline name the kind of thing that was expected.
- GPU timer slots: no two systems share one any more, so every time is the time of one pass. 4 to 12 are yours. `gfx` has 1 to 3, 16, 18, 24 to 46, 59 and 60, `vfx` 13 to 15, `gi` 47 to 51, `vgeo` 52 to 55, `water` 56, `foliage` 57 and 58, `ui` 61 and 62, `sprite` 63 and 64. If you read a slot by its number, use the name instead, such as `gfx.TIMER_FINAL` or `water.TIMER`.
- Glass whose material has `alpha: .Blend` is drawn as a thin wall. Leave `alpha` as it is for solid glass that acts as a lens.
- `gfx`: lamps cast shadows in every demo now. If your game loops over `0..gfx.CASCADES`, loop over `frame.shadows()` instead to get them; give lamps that only tint `shadow: false`.
- Model recipes: a `loft` with a negative size, or with an empty section in the middle, is refused; it used to give a wrong shape. For a line of points use `pipe`.
- Five Beacons: the mountains behind the coast have gullies, ledges and scree, where one smooth orange wall stood.
- Five Beacons: the five dots that count the beacons can be seen, and the touch hint fits on a phone.
- The ruins: the two switches say what they show, candles wake ahead of the ranger, and the end names what still sleeps.
- The cast: faces keep a little light away from the fire, and the words say how to light the lanterns.
- The isles: the help stands on a dark plate and is larger; the camera goes round houses and under trees instead of into them.
- `tools/bones playtest` no longer fails a game for slow frames while other programs use the GPU, or for one lone slow frame while the machine is overloaded: it notes them. On Linux with an NVIDIA card it can now tell, and so can `profile`.
- `tools/bones playtest` looks for one goal by random moves for a minute at most, and says when a slow start of the game makes the test long.
- `ui`: the buttons of a running game's display are out of a gamepad's way, so that nobody presses one while walking; View (Create, Minus, Select) takes them. Panels and dialogs take the pad by themselves, as before.
- Windmill Village: the child you play is low-poly, `rambler` of `cast`: a face you can read from afar, and a scarf that flies.

### Fixed
- `cast`: a tank top, or a closed `vest` that reaches up to the neck, lies on the shoulders and closes at neck and armholes. It stood off like a board.
- `fluid`: no more fine stripes in liquids along the edges of the picture.
- `tools/bones`: `type` reaches a field of the running game, and two runs of the same game at once no longer share their input.
- `sprite`: the first lamp of a 2D game that goes on in the middle of play no longer holds the picture in a browser for a moment.
- `show_cast`: on upright phones the line about a character no longer runs into the hint below it.
- `ui`: a pause menu opened with a gamepad shows the focus on Resume at once, so the first Down goes to the next button; before, it only brought the focus up.
- Web: pictures and text are sharp on screens scaled to 125 or 150 %.
- `anim`, `cast`: a frame of no length, of a negative or unknown one, or of many seconds no longer breaks a figure: walkers, springs, cloaks, crowds and creatures stay as they were or go on calmly.
- `cast`: a cloak of the common width no longer stands out in spikes behind the upper arm nor lets a coat through in a run, and a cape over a painted shirt hangs behind its skirt.
- `cast`: clothes can be mixed freely: what lies fully under a closed garment or a breastplate is not built, in every look, so no shirt shows through a hoodie and no fur, belt or strap through steel. A longer shirt begins its folds at the hem of the jumper over it, a jumper over a tunic is not tucked in, and a belt or strap written before a closer garment lies on it.
- `anim`: a knee folds early and evenly before its foot lifts, uphill and on uneven ground too, where it used to stay straight and then jump.
- `anim`: when a sprint stops the arms come down with elbows bent instead of pointing ahead.
- `cast`: hair no longer comes through hats, caps, hoods and helmets, whatever the cut; the end of a scarf grows out of the ring round the neck, and a braid lies over it.
- `cast`: in low sun the shine of parted hair turns away from the parting slowly, so no hard dark line runs along it.
- `cast`: the cloak of somebody who sets off to run opens over several pictures instead of slamming open in one or two.
- `cast`: no level line from cheek to cheek under the eyes in a low sun: cheekbones climb towards the ears, and the blood in the cheeks goes with them.
- `cast`: upper teeth end in a level edge, a little lower in the middle, and go back into shadow at the sides: seen from below, a laugh no longer shows fangs.
- `cast`: clothes fit closer and keep apart in motion. Belts sit at the crest of the hips, pouches, swords and plates ride on the skirt below them, a lap rises over a lifted thigh without lifting the belt, sleeves close at the shoulder, and arms and calves give way instead of passing through. In the lap of who sits, crouches or gets up a skirt lies on the thighs and falls between them. Leather is dull, no longer as if wet. A hood thrown back starts at the nape, and the cloth round the neck is whole on all sides.
- `cast`: skirts, kilts and cloaks of somebody who lies, sits on the ground or gets up fall to the ground or lie on the thighs, instead of standing off like a barrel, and stay above the ground.
- `cast`: knee caps bend with the knee, greaves go over boots, a lap rounds over both thighs, and the folds of wide skirts no longer show dark patches like slits. Thick thighs stay under a kilt when a giant sits down or runs. A cloak keeps clear of the plates of a breastplate.
- `cast`: a breastplate is cut out round the arms, so a raised arm keeps its armpit, and neither trousers nor tunic come through knee caps and hoops when somebody in armour bends.
- `cast`: the neckline of shirts, tunics and coats lies on the neck. Trousers no longer show through a shirt worn over them or end above the boots, and belts stay whole far away.
- `anim`: `punch` and `jab` land in front of the chest. They went 42 and 34 cm past it, across the body.
- `ui`: a line no longer ends behind a slash or a minus that begins a word, such as `/mute` or `-5`.
- `model_demo` and the windmill of the library: whoever jumped onto the gallery of the mill could hang between the rail and the wall, where no key moved the figure. The rail is one ring now, which closes that gap.
- `tools/bones playtest` drives on winding roads, brakes before a bend when the game shows it the road with `agent.way`, sails to crates that lie still, and flies: up, down, with more power for climbing, and slow enough to land. It answers people who talk to the player.
- `town`: the upper bowl of a fountain is full of water; from above it was dry stone.
- `games/show_neon`: in a small window the rain was dark dashes; now it is light at every size.
- `agent`: a game that a program steps through its link ends with that program, by a crash too, when it was started with `BONES_LINK_ONCE=1`; before, it stayed for 15 minutes.
- `sprite`: lights in a game without a tile map (no `Painter.set_field`) are round and fade out. They were squares of even light.
- `sprite`: a light with a cone may turn on and on: past half a turn its `aim` lit the wrong places.
- `fluid`: no more black specks and broken dark lines along the edges of liquids, lava, mud and other matter, nor on things in front of them.
- A Mac game whose window can get no layer for Metal says so and ends, instead of crashing.
- Browser games that need more than a minute to start on a slow or busy machine: `tools/bones … --web` waits up to four minutes while the page lives, gives up at once when it reports an error or dies, and says how busy the machine was.
- `tools/play.sh` and `tools/dev.sh` end with an error and say what is missing when there is no screen or graphics card. A game that finds none leaves with status 69, and `dev.sh` no longer says that it has started.
- Browser: games in which the mouse looks around can be played by finger. The first touch caught the mouse, and every later touch then counted in one place.
- Touch screens on Linux and Windows: a finger no longer arrives as a mouse too, which clicked twice and hid the buttons for fingers, and a touch that the system cancels is lifted.
- First Game can be played by touch and by gamepad.
- `net`: a guest whose game stops for more than 3 s while it comes into a room, to load or on a slow machine, still gets in; it stayed at the door for good. Whoever needs up to 20 s for the first pictures of a match is no longer let go after 3.
- `net`: a player who stays connected and sends no inputs no longer stops a match for good, nor does one who never agrees that another player is gone: after 20 s it goes on without them (`RoomDesc.patience`; 0 waits for ever). If guests of your game stop calling `step` for longer, to load or to pause, set more.
- `net`: `Room.kick` keeps out the player's token and address for the life of the room, under a new host too, and another player can no longer close the room for others with one forged word. `Room.locked` lets nobody new in, also under a new host.
- `net`: reliable messages are no longer dropped in silence when a game leaves more than 4,096 or 32 MB unread: they wait with their sender. `Room.tell` returns false when 20 MB wait for a member, and the host drops who confirms nothing for a minute, so its memory has a limit.
- `sky`: after a cut, or when the camera turns very fast, the clouds are whole at once. For one picture every second block still showed what had been in front of the camera before.
- `cast`: the fox has a muzzle's mouth, back to below the eye, and a nose with nostrils; its tail swings from side to side with its steps; eyelids close behind the corner of the eye, so no white shows from the side.
- `cast`: in moves too the arms keep clear of the body, its coat and its skirt: broad people sit, crouch, bow and pick up with their hands beside or on their thighs, not in them. `sit_down` stays seated until the next move; play `stand_up` or call `stop`.
- `anim`, `cast`: feet roll over the joint of the toes, which stay where they are and no longer dip a centimetre into the floor. Who lies face down rests on instep, toes and hands, whatever the shoes; hands rest on a hip only where nothing hangs, and before a quiver or a pouch.
- `cast`: run, stop, turn and curves with less knee: legs swing low as people's do, feet land where they stay, and heavy bodies walk upright.
- `anim`: falling, getting up, jumping, punching and kicking without feet that flip or hands and boots that sink into the floor, and guarding fists stay out of the face.
- `town`: where a wing meets a higher house, its eaves no longer hang through the ceiling of the room behind the wall.
- `water`: the shadow of a mountain on a lake or the sea fades out with distance as it does on the ground; it ended in a straight line across the water.
- `tools/dev.sh`: on Linux the game no longer stays behind when the script is stopped from outside, and a game that finds no window or graphics card ends instead of running unseen.
- `tools/shot.sh` fails when no picture came out, instead of ending as if all were well.
- `ui`: a tap shorter than one frame counts, for buttons of the interface and touch buttons alike; the first tap on a phone hits what it aimed at even then.
- `ui`: the Escape that opens `pause_screen` no longer closes it in the same frame. Games that set their pause from `Ui.back` could not be paused by keyboard at all.
- Browsers: Escape in a game that has caught the mouse opens its menu at once. The browser kept that key for itself, gave the mouse back, and the game ran on.
- `ui`: the first tap on a touch screen no longer misses its button; the larger layout for fingers waits until the finger has lifted.
- `ui`: Enter or gamepad A takes the main item of the title, pause and results screens at once; before, nothing happened until an arrow was pressed. The results screen takes no answer for its first 0.6 s, so the last jump of a game no longer closes it unread.
- `logic`: a finger lifted while a menu was open, or while the window was away, no longer leaves a touch stick pushed for good. `Actions.after_menu` keeps the key that chose "Resume" from also jumping; call it instead of `reset` when a menu of your own closes.
- `terrain`: tiles change their level of detail without a visible jump, steep slopes show no saw teeth, and far mountains keep their shadows.
- `foliage`: distant trees no longer flash or get holes when they turn into images, and their shadows fade instead of jumping.
- `vgeo`: no cracks where simplified vertices left the packing grid.
- `sky`: clouds stand in front of water where they are nearer, and the light of the sky follows the hour smoothly instead of in steps.
- `gfx`: the last shadow cascade fades out at its end.
- `vehicle`: replacing skid marks while a `MarksView` draws them no longer stops the game.
- `gfx`: rain leaves soil and turf rough, puddles have ragged edges and stand on level ground only.
- `terrain`: a moving sun no longer costs one slow frame in eight; far shadows follow it over eight frames.
- Isles: the underside of a coat no longer flickers, best seen from below while gliding.
- `anim`: people walk and run without jitter. Hips and head rise and fall as measured on real walkers, glide over slopes, stairs and rough ground instead of jumping at every step, and planted feet stay put when starting, stopping and turning. No change to your game; every generated walk looks a little different. A walk now lasts up to about 2.1 m/s, and from there to 4 m/s people jog with low feet instead of lifting their knees as in a full run. On slopes and stones feet clear the ground by a few centimetres and no more.
- The Beacons: the keeper, left alone, walks at 1.5 m/s instead of running at 2.4; a gently pushed stick walks, a full one jogs at 3.2.
- `cast`: boots and thighs no longer poke through robes and kilts.
- `sky`: with the camera just inside the edge of a cloud, its haze over the land no longer ends in steps and holes.
- The agent tools (`tools/bones` and its MCP server) refuse a setting that names a file outside your project inside a list too, such as `VFX=fire,../../other/file.vfx`.
- `net`: a room or watch code typed with letters outside ASCII is refused; it used to stop the game. A match message of one byte cannot stop a guest any more.
- `anim`: held feet roll over heel and ball instead of sliding (5 mm a step, was 56), feet no longer jump between walk and run, paws no longer drag in fast gaits, and distant people in crowds move evenly.
- `sky`: far clouds no longer flicker in front of trees at dusk, and puddles mirror whole clouds.
- `seq`: a `Group` shot no longer drifts to its default distance.
- Native games: writing a file makes its missing folders.
- Clouds of `sky` hide glass, smoke and other see-through things behind them.
- No tiles show where more than 128 lamps light one place.
- Light things leaning on a heavy body no longer slow its spin.
- `logic`: a button on the screen no longer blocks the key for the same action. Press it with `Actions.tap`.
- A refused mouse capture in a browser is no error.
- Model recipes: `ground=no` means no. A `param` or loop variable that hides a material (`param paint=0.3`, then `mat=paint`) is named in the error, as is a length given beside `from` and `to`.
- `mixer`: the report on a sound names only tones that are really in it.
- `foliage`: flowers keep their shape further away on large pictures.
- Demos: no slit of sky under the islands of Isle, no holes in the mist of Jungle, no sky in the puddles beside the walls of Ruins.
- Five Beacons: the keeper's thighs no longer come through the tunic; the cloak makes room for the swinging hem.
- The ruins: nobody runs on the spot against a wall, a pillar or the altar.
- The cast: one sound button instead of two; on a phone the buttons make room for the walking thumb; neighbours no longer stand before the lens.
- The jungle: beside a cliff the camera changes shoulders and goes round; it no longer looks at rock, into the explorer or down on her from above.
- Meadow: a phone sees the whole word BONES, and the first step glides into the view behind the walker instead of cutting away from the word.
- Neon: the courier stops at walls and at the ends of the street instead of running on the spot, and the hint is large enough to read.
- The cast: neighbours who stand between the camera and the chosen character step out of the picture.
- The jungle: the edge of the ledge holds; nobody walks up, down or along a cliff any more, and whoever gets onto one slides down to where feet hold.
- The isle: the camera stays out of tree crowns, house corners, market awnings and the washing on the line.
- The ruins: when only the guardian behind the start still sleeps, the hint says where that one stands.
- `rays`: things that cast no shadow, such as a lamp's shade with `casts: false`, no longer block the traced sun.
- `gfx`: corners no longer flash bright for a frame, up to twice a second, when a busy GPU makes the engine change its render scale: the shading in corners is kept over the change.
- Surfaces that flickered as the camera moved: the kerb and shop fronts of Neon Rain, gables, thresholds and timber of generated houses, and the well of the Isle.
- `cloth`: sails, tents and leather (`SAIL`, `CANVAS`, `LEATHER`) no longer tremble between their pins.
- The Ruins: the picture no longer shakes when a pillar, a guardian or the oak stands between the camera and the hero.
- Five Beacons: the keeper's hood closes above the forehead and frames the face, and the neck is shorter.
- The isle: people have whites round their eyes, lids, solid brows, elbows and five fingers, and a beard no longer hides the mouth.
- `gfx`: with `post.target_ms` the picture no longer changes its resolution up to three times a second: a change needs more than one slow frame, and a resolution that was too slow is not tried again soon. The Isle changed 76 times a minute on a fast 16-core Mac; now it keeps its resolution there, and changes a few times a minute while other programs use the GPU.
- Screenshots of the Cast, the Beacons and the Jungle are always drawn at full resolution, however busy the machine.
- `gfx`: the edges of models came out a little different in every run, at a few pixels: `Batch` worked out derivatives from values that are undefined just outside a triangle. Without a window, the same frame now is the same picture in every run of the Isle and City Demo. Games with many trees, grass or spray (the Jungle, and the starters `race`, `boat` and `flight`) may still differ by a few pixels, and so may the first pictures of the neon street, which had the same mistake in its own shader.
- `net`: a headless game that `Online` starts without a network uses the same seed every time, so its pictures can be compared. With a network, and in a window, every match keeps a seed of its own.
- Headless, the Jungle builds its whole world before the first picture, so frame 90 shows the same moment on every machine.
- `sky`: every new window size left one object on the graphics card behind.
- Web: after Ctrl or Command A with Caps Lock or a Russian or Arabic keyboard, text from an emoji picker or another helper of the browser no longer deletes what stands in the field.

### Faster
- `anim`: turning a joint moves only what hangs from it, not the whole rest of the skeleton. People of `cast` take 5 to 15 % less time a tick, with the same poses to the last bit.
- `cast`: the grain of cloth, leather, steel and hair is worked out two to six times faster, with the same pictures.
- `cast`: characters are made in half to two thirds of the time: the grain of cloth and skin is worked out only for what is worn.
- `water`: a tick of the `Sea` that boats float on takes about a third less time on the processor, with the same waves to the last bit.
- `foliage`: a dense wood takes about 1 ms less of 20 on an M4 at 1080p: leaves beyond 25 m fill whole pixels, and only leaves within 8 m get the finest light.
- `vgeo.build` takes about half the time for models of many small loose pieces, such as a village.
- `net`: snapshots for players in a crowd take less than half the time.
- Pictures and tests of native games compile only the shaders they use, and keep them between runs on macOS.
- Light, shadows and cut-out leaves cost a quarter to a third less on the GPU, and far shadows of the sun are redrawn less often.
- Cities take about half the GPU time, towns about two thirds: far shapes for everything, cheaper lamps, cars and shadows culled in blocks.
- `vgeo` scenes take about a third less GPU time. Call `v.light(frame, mut cmd)` after the shadow passes and before `begin_opaque` to get all of it.
- Water takes about a sixth less GPU time; particle fluids skip empty blocks and hidden drops.
- Scattering plants takes half the time in browsers.
- Loading: models are shaded in half the time, plants are painted faster, and a browser game with sound no longer stands still for up to a second while the sound starts. On a first visit in Chromium the meadow is ready in 5.7 s instead of 10.0, the Jungle in 3.4 instead of 6.7.
- A first visit in Safari, which prepares every shader then, is shorter in large scenes: on a fast 16-core Mac the starter stands complete after 9 seconds instead of 12, the beacons after 11 instead of 12.6. The shaders needed first are prepared first, a game goes on loading meanwhile, and grass and ground take three pipelines instead of eight. Small scenes gain nothing.

### Known limits
- Not tried yet: real gamepads (only virtual ones made of software), real phones and tablets, Firefox, and Windows 11.
- Browsers without WebGPU: WebGL2 has not been tried on weak graphics cards.
- The encryption of `net` and `realm` has been examined by nobody independent.
- Grafts run in a closed box that nobody independent has checked yet. Switch on only grafts from authors you trust. A graft can slow a game down or disturb another graft's things; switching it off ends that.
- `cast`: in the look `real` the collar of a tank top lies on an open coat worn over it.

## [0.1.0] - 2026-12-22

The first complete version, kept private: 0.2.0 is the first public one. Needs the Blood compiler 0.0.19.

### Added
- 35 engine packages in Blood: rendering and light, worlds, physics and vehicles, animation and characters, gameplay, effects and fluids, sound, interface and 2D, 3D models from text, multiplayer, films, assets. The [README](README.md#features) lists them.
- Native games for macOS (Metal) and Linux x86-64 and arm64 (Vulkan), and browser games (WebGPU) from the same source.
- `tools/bones`, on the command line and as an MCP server: agents make a game, build it, look at it, play it, test it and pack it.
- A skill that teaches coding agents to make games with Bones: `skills/bones`.
- 38 demos and small games. Eight scenes to play in the browser at [bloodandbones.dev](https://bloodandbones.dev/), with films for browsers without WebGPU.

### Known limits
- No Windows build. Browser games run on one thread. No hardware ray tracing.
- In Safari the first visit to a large scene can take a minute, while Safari prepares the shaders.

[Unreleased]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.11.0...main
[0.11.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/spacemandev-git/bones-games-engine/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/spacemandev-git/bones-games-engine/releases/tag/v0.1.0
