# Bones on iPhone and iPad

`tools/bones phone` makes an app of any game, from the same source as on a PC and in browsers. This page is about iOS; [PHONES_ANDROID.md](PHONES_ANDROID.md) is about Android. Both read the same few lines
of a game and know the same commands.

**How far it is.** Tried on one real phone, an iPhone 15 Pro Max with iOS 26.5, and in the simulator of an iPhone 17, with Xcode 26.6 on a Mac mini M4. On the phone: `start_third`, `start_tiles` and `ui_demo`, with real fingers, the keyboard, turning, leaving and coming back, and the link of the tools through the cable: [what it showed](#on-a-real-iphone).
In the simulator also `start_side`, `start_tiles`, `start_coop`, `ui_demo` and `show_isle` with real touches and the system's keyboard, turning, leaving and coming back, saves after the system ended the game, a room with a Mac, and an iPad mini. The archive for the App Store was made without a signature, and nothing was sent to Apple's store. No real iPad has run it yet.

## In short
```sh
tools/bones phone check my_game --system ios       # what is missing: on this Mac, and for the App Store
tools/bones phone start my_game --system ios       # builds it, puts it on a simulator and starts it there
tools/bones phone play my_game --system ios --play "tap 320 180, wait 1s"
tools/bones phone picture my_game --system ios     # what the screen shows, notch and all
tools/bones phone stop my_game --system ios
tools/bones phone store my_game --system ios       # the .ipa for the App Store; nothing is uploaded
```
`start` and `play` make a quick build, `--full` makes the one that players get: measure with that. Under each answer stands what each step took. `start my_game --web --system ios` opens the game in the phone's browser instead, and `--follow` brings every save there ([the guide](GUIDES.md#phones)). A game that runs there also answers `bones state`, `look`, `play`, `set`, `call`, `time` and `log`, as one on the PC does: simulator and Mac share their files. `--device "iPhone 16e"` names a simulator, and `--device phone` the real one on the cable; with several each has a short name such as `phone-3f2a`. C code of your own comes from what `package.blood` names for `macos`, on Android from what it names for `linux`.

## What you need
A Mac with an Apple chip and Xcode 26 or newer. The Command Line Tools alone have no iOS.

1. Xcode from the App Store, or for an older macOS the version that fits it from <https://developer.apple.com/download/all> (Xcode 26.6 runs on macOS 26.2, Xcode 27 from 26.6 on).
2. `sudo xcodebuild -license` shows Apple's licence to accept, `sudo xcodebuild -runFirstLaunch` finishes the installation.
3. `xcodebuild -downloadPlatform iOS` brings a simulator, several GB.
4. `sh tools/fetch-native.sh ios`, once for a checkout: SDL and wgpu for phone and simulator, some minutes.

If the Command Line Tools stay chosen (`xcode-select -p`), our tools find an Xcode in `/Applications` by themselves.

Players need iOS 17.4 or newer: Blood's threads wait with a call that came with it. Every iPhone from the XS on runs it.

## What a game says about itself
`games/my_game/phone.txt`, for iOS and Android. Every line is optional while you try things; a store asks for the first five.
```text
name Lantern Walk            # under the icon
id com.example.lantern       # yours for ever: letters, digits and dots, with a domain of yours in front
version 1.0
build 1                      # one more for every upload
icon icon.png                # 1024x1024; without the line icon.png beside it, else a picture of the game
orientation landscape        # or portrait, or any
start #0b0b10                # the colour of the screen while the game loads
start_picture start.png      # in the middle of it; without the line the icon
encryption none              # only for games with rooms or servers, see below
```

## What is different on a phone
- **The start:** the first one after an install compiles the shaders: 11 s for `start_third` in the simulator, later starts 0.8 s. Until the game's first whole picture its icon or `start_picture` stands there, from the
  second second on with a ring that turns. The log says `[bones] first picture after N s`. On an iPhone 15 Pro Max the first start after an install takes 18.3 s for `start_third` and 10.0 s for `start_tiles`, later ones 0.9 and 0.1 s.
- **The keyboard** comes when a text field waits and goes after it, and the picture moves up so that the field stays above it. `kit` does that; a game without it calls `app.App.keyboard(ui.wants_keyboard())` after `Ui.finish`.
  Return ends the line, once, and the keyboard goes; a finger on the field brings it back. All fields of `ui` have one line.
  Autocorrection works as in any app; with a real keyboard at the phone it is off, because SDL could not take the old word away. Emoji and Chinese are drawn by iOS itself where a game asks for text in every language (`speak`).
- **Another app, a call, the home button:** `EV_BLUR` comes, the sound stops, and the game has that one frame to save in. Then it stands still until the player is back. The system may end it meanwhile without another word,
  so save then, or as you always do at every step that counts. `kit` opens its pause menu, and saves settings that are just being changed.
- **Turning:** with `orientation any` the picture follows the phone. A game for one way up fills an iPad only when that is held so; since iPadOS 26 it stands smaller in the middle otherwise.
- **The edges:** `kit` keeps its interface clear of notch, round corners and home bar. A game with `ui` alone says `g.ui.keep_clear(g.app.edges)` before `begin`, and one that paints its signs itself adds the pixels of `app.App.edges`.
- **Fingers:** `KitDesc.touch_controls` has a stick on the left, the camera on the right and a button for each action, from the first picture on.
- **Sound** opens beside the game, a moment after the first picture. It is silenced by the switch or button on the side of the phone, and music that plays goes on beside the game.
- **Films** play with what iOS has ([video](../engine/video/README.md#what-plays-where)): `.mp4` with H.264 or H.265, no `.webm`. Tried in the simulator only.
- **Gamepads** come through Apple's GameController: those that iOS knows, without their gyro. Not tried yet.
- **Saves** are in the app's own folder. iCloud keeps a copy, and they go with the app when it is deleted.
- **Threads** are real where `main` of the game provides `PoolTasks`.

## A simulator is not a phone
The graphics card of the simulator draws nothing whose count the card wrote itself. Bones notices and draws as in a browser without WebGPU, with a few lines in the log: fewer particles where there are many, plainer light. **So a picture from the simulator is not what a phone shows.** For that look at the native build on the Mac; `BONES_GPU=small` shows on any machine what the simulator will.

The simulator also hides the keyboard of the Mac from a game, for a phone in the hand has none; `SIMCTL_CHILD_BONES_KEYS=1` leaves it.

Only a real phone can prove: speed, heat and battery, the switch for silence, headphones, a call that comes in between, the rumble of a gamepad, and that the system
ends the game in the background and nothing is lost. The weakest one that counts is an iPhone 12.

## On your own iPhone, and signing
Bones never signs in anywhere and touches no certificate. This is done once, by you, in Xcode:

1. **Xcode, Settings, Accounts**, the **+** at the bottom, **Apple Account**: sign in with the account of your developer membership.
2. Beside your team choose **Manage Certificates**, the **+**: **Apple Development**, then again **Apple Distribution**.
3. Put the ten signs of your team (<https://developer.apple.com/account>, "Membership details", "Team ID") into a file outside the repository:
   `mkdir -p ~/.config/bones && echo ABCDE12345 > ~/.config/bones/apple-team`. For a single command `BONES_APPLE_TEAM` does the same.
4. `tools/bones phone build my_game --system ios`, then open `build/phone/ios/my_game/my_game.xcodeproj`. Choose the target, **Signing & Capabilities**, and look that **Automatically manage signing** is on and shows no
   fault: Xcode then registers the id of the game. A red line there means a step before this one: no account is step 1, no certificate step 2, a team that is not yours step 3. The project is written anew by every build, so change nothing in it by hand.
5. **To try it on your phone:** plug it in, unlock it, choose **Trust**, and switch on **Developer Mode** (Settings, Privacy & Security, Developer Mode; the phone starts anew and asks once more). Then, the first time:
   `tools/bones phone start my_game --system ios --device phone --register`. `--register` lets Xcode enter this phone in your developer account, which takes one of the places for phones that a membership has in a year, and make the profile that signs apps to try. Later starts do without the word, and without it nothing in your account changes.
6. iOS starts no app of a developer it does not know. Once: Settings, General, **VPN & Device Management**, your name under Developer App, **Trust**. The phone needs the internet for that.
7. Real fingers and pictures of the screen come from a test of Apple's kind, which our tool puts on the phone as a small app `Touch`. Once: Settings, Developer, **Enable UI Automation**; the phone asks for its passcode.

Whatever is missing, the command says which of these comes next. A phone on the cable is only used when you name it: without `--device` a game starts in the simulator.

## On a real iPhone
```sh
tools/bones phone start my_game --system ios --device phone      # --env NAME=value gives it a setting
tools/bones phone play my_game --system ios --play "finger 1 down 350 900, finger 1 to 350 650 0.3s, wait 2s, finger 1 up"
tools/bones phone picture my_game --system ios                   # once it runs there, --device may be left out
tools/bones state my_game                                        # and look, play, set, call, time, log
tools/bones phone stop my_game --system ios
```
- **Asleep or locked.** A phone without a passcode may sleep between two tests: `start`, `play` and `picture` wake it and go past its lock screen, with nobody near. With a passcode iOS starts no app until somebody has unlocked it, and the command says so; between two starts it locks itself again.
  While a game is in front the screen stays on, as with every game of Bones. Nothing is touched or filmed while the lock screen is up. Taking the passcode off is only for a phone that holds nothing private: whoever picks it up is in. After that change the phone asked once more whether to **Trust** this computer; Developer Mode and the trust in the developer stayed.
- **`phone play`** touches the glass, in pixels of the screen as it lies: `tap`, `swipe`, `finger 1` to `10`, `type`, `Enter` for the Return of the keyboard, `away 3s`, `turn left`. Each call takes some ten seconds more than its steps, for iOS starts the test anew. Nothing is touched or filmed while another app is in front.
  Words with keys or a gamepad go through the link, and a game without one refuses them.
- **`bones play`** goes through the link: keys, a look, a tap in the game's own numbers, two seconds for all. A picture from `bones look` is the game's own, without notch and keyboard.
- **The link** is no network. The game listens on the phone's own 127.0.0.1, macOS's service for the cable (`usbmuxd`) opens that port, and the first line has to be the secret of this run. It is compiled only into an app that `phone start` makes to try (`BONES_CABLE`), never into one for the store.
- **How fast it was with 0.9**, 2796x1290, one run each, 28 December 2026. `start_tiles`: 118 pictures a second. `start_third`: 22 at quality 2 (High, all pixels), 43 at quality 0 (Low, 0.66 of the width); its graphics card needs 46 and 23 ms for a picture, on the full path, not the one of small cards.
  Left to itself the quality falls to Low with a third of the width: then it is 51 to 55, on the title and in play, and soft to look at. The app of 0.10 was not measured again, only its [browser](GUIDES.md#phones). What makes a game light enough for a phone: [the guide](GUIDES.md#phones).
- **What was tried there:** taps on small buttons with the phone on either side, walking and turning the view with two fingers at once, the keyboard (the field stays in sight, Return hands the line over and closes it), another app in front for four seconds (the game waits in its pause menu, where it was), turning to both sides.
  Not tried: sound with somebody listening, the switch for silence, headphones, a call, gamepads, rooms, heat over a long time, a game that the system ended in the background.
- Right after a `stop` the phone may answer Xcode only after half a minute. The command waits up to a minute and says so; if it gives up, wait and run it again before you look at the cable.
- `bones state` counts one tick for each picture while nobody steps the game, so its seconds are right only at 60 pictures a second. The game itself keeps the time of the clock.

## For the App Store
`tools/bones phone check` says what a game still lacks, and `phone store` refuses until that is mended. When Xcode cannot sign, it names the step above that comes next. Then it makes `build/phone/ios/my_game/store/my_game.ipa`. The first time, before Apple's profile for the store exists, let Xcode make it:
**Window, Organizer**, choose the archive, **Distribute App, App Store Connect, Export**, "Automatically manage signing". From then on the command does it alone.

You upload it: with Apple's app **Transporter** (drag the `.ipa` into it, **Deliver**), or in the Organizer with **Distribute App, App Store Connect, Upload**. In App Store Connect the game needs pictures (6.9 inch iPhone, 13 inch iPad),
a text, addresses for support and privacy, the age rating, and the answers about data.

What Apple asks for, as of December 2026, and who sees to it:

| Demand | Who |
| --- | --- |
| Made with Xcode 26 and the SDK of iOS 26 or newer (since 28 April 2026) | `phone check` |
| A scene in the Info.plist: apps made with a newer SDK than that of iOS 26 do not start without | Bones, with SDL's |
| One icon of 1024 pixels, square, letting nothing through | you draw it, Bones cuts and fills it |
| A start screen, and all four turns on an iPad or the word that the game wants the whole screen | Bones |
| The privacy manifest | Bones, see below |
| The answer about encryption | you, see below |

### The privacy manifest
Some calls could also tell one phone from another, so Apple wants a reason for each. Bones, SDL and wgpu look at the game's own files (`C617.1`) and count time while it runs (`35F9.1`); they track nobody. Bones sends nothing unless you give an address and the player says yes; then the manifest names what may be sent ([telemetry](TELEMETRY.md)).
Every build looks through the finished program for other such calls, and for guarded parts of a phone such as Bluetooth, camera or position, and says so. SDL is built without the parts that name them. A game that sends
something of its players to a server of yours has to say that in App Store Connect; Bones cannot know it.

### Encryption
A game without the network needs nothing: the app says so by itself. Rooms and servers (package `net`) are encrypted with ChaCha20-Poly1305 and X25519. These are standard, but they are ours and not Apple's, so the
answer is `encryption standard`. By [Apple's table](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption) that takes a French declaration if the game is sold in France, and no other paper. This is no legal advice.

### Friends in the same network
iOS asks the player before a game may look for others in the same network; the app says what for. Sending to everybody at once, as rooms without a server do, may need a permission that Apple gives on request
(`com.apple.developer.networking.multicast`). Not tried. Rooms with a code over a relay do not need it.

## Where things are
`tools/agent/phone.mjs` reads `phone.txt` and knows the commands, `tools/agent/ios.mjs` writes the project and drives Xcode and simulator, `tools/agent/iphone.mjs` a real phone, with `cable.mjs` for its console and link and `tools/ios/touch.m` for its glass. `tools/ios/main.c` is the way into the game. Phones share the C of `engine/plat/native` and
`engine/rhi/native` with all other machines; what is theirs stands behind `PHONE` in `platform.c`, and `tools/test-host.sh` plays a phone on a PC. Everything that is made lies in `build/phone/ios/my_game`.
