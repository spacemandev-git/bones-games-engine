# Bones on Android

`tools/bones phone` makes an Android app of any game: an `.apk` to try at once and an `.aab` for Google Play. What both kinds of phones share, above all the lines of `phone.txt`, is in [PHONES.md](PHONES.md).

**How far it is.** Everything below was tried in Google's emulator with Android 16 on a Mac, with memory pages of 4 KB and of 16 KB. One real phone has run it so far, a Solana Seeker (Dimensity 7300, Mali-G615 MC2, Android 16): the commands work as in the emulator, a flat game is fast, and **a 3D starter is far too slow there**, [see below](#an-emulator-is-not-a-phone).

## In short
```sh
tools/bones phone check my_game --system android       # what is missing: on this machine, and for Google Play
tools/bones phone start my_game --system android       # builds it, puts it on the phone or emulator and starts it there
tools/bones phone play my_game --system android --play "finger 1 down 300 800, finger 1 to 300 600, wait 1s, finger 1 up"
tools/bones phone picture my_game --system android     # what the screen shows, keyboard and all
tools/bones phone log my_game --system android         # what the game and the system said
tools/bones phone stop my_game --system android
tools/bones phone store my_game --system android       # the .aab for Google Play; nothing is uploaded
```
Everything lands in `build/phone/android/my_game`. A game that runs there also answers `bones state`, `look`, `play` and `log`, as one on the PC does. `--env NAME=value` gives it a setting that it reads with `app.env`;
only an `.apk` to try listens to that. A game started this way gives its sound to the tool and not to the loudspeaker: to hear it, tap its icon.

A phone with **USB debugging** on is taken as it is. Without one the tool makes an emulator called `bones` and starts it without a window; `adb emu kill` ends it. With several, `--device` names one.

**More words for `--play`** than on the PC: `swipe 300 800 900 800 0.5s` · `finger 1 down 300 800` … `finger 1 to 300 600 0.5s` … `finger 1 up`, up to ten at once · `back` · `away 5s` (another app in front, then back) ·
`turn left`, `turn right`, `turn upright`. `pad A` and `stick left 0,1 2s` come from an Xbox gamepad that the system believes in.

## What you need
macOS on an Apple chip was tried. On Linux and Windows nobody has tried it.

1. **A Java development kit**, 17 or newer: `brew install openjdk@17`.
2. **Google's command line tools** from <https://developer.android.com/studio#command-tools>, unpacked to `ANDROID_HOME/cmdline-tools/latest`. Android Studio brings the same and is not needed.
3. The packages. `sdkmanager` shows the licence of each for you to accept:
   ```sh
   sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0" "ndk;29.0.14206865" "emulator" "system-images;android-36;default;arm64-v8a"
   ```
   About 7 GB unpacked, 3 of them the emulator and its image, which a real phone replaces. For memory pages of 16 KB there is `system-images;android-36;google_apis_ps16k;arm64-v8a`, with a licence of its own.
4. `export ANDROID_HOME=…`, unless it lies in `~/Library/Android/sdk` or `~/Android/Sdk`. Emulators live in `ANDROID_AVD_HOME` if that is set, else in `build/phone/android/avd`.
5. `sh tools/fetch-native.sh android`, once for a checkout: SDL 3.4.14 and wgpu-native 29.0.1.1, checked by their sums.

**Why there is no Gradle.** An app of ours is one library, a small file of classes (SDL's and two of ours), a manifest, an icon and the assets. Four programs of the SDK (`aapt2`, `d8`, `zipalign`, `apksigner`) and the JDK's `javac` and `jarsigner` make that
in seconds. Gradle would add a second build system, a daemon and downloads from three more places, for nothing in the app. Google's `bundletool` is not needed either: it was used to check our `.aab` and the packages it makes of it.

## What is different on Android
- **Vulkan 1.1 is needed**, and Android 9. Google Play does not offer the game to other phones. Where it is missing all the same, a message says so and the game ends.
- **Older graphics cards** that lack indirect draws or eight storage buffers for a shader get the picture of a browser without WebGPU, with a line in the log. `--env BONES_GPU=small` shows what they will see.
- **The start picture** (`start_picture`, else the icon, on the colour `start`) stays until the game's own first picture is finished, and after 1.5 s a ring turns below it. In the emulator on a Mac mini M4 it stands 0.2 s after
  the tap. The first picture of `start_third` comes after 14.6 s when every shader is new, that of `start_tiles` after 8.0 s; with shaders the Mac knows already, after 1.9 s and 0.7 s.
- **Compiled shaders are not kept by the game.** What makes a second start quick in the emulator is the Mac's own memory: with that empty, the same installed game was as slow as the first time. On a phone it hangs on its driver
  whether the second start is quicker; see [what is missing](#what-is-missing-for-a-quick-second-start).
- **Back**, key or gesture, is Escape: it opens and leaves menus. On the title of `kit` it puts the game behind the other apps, as the home gesture does; `KitDesc.back_leaves: false` keeps it for the game. A game
  without `kit` calls `app.App.leave` where nothing is left to go back to.
- **Turning.** `orientation landscape` follows the phone to both sides, `any` to all four. The game gets the whole screen, below the camera too; `kit` keeps its interface clear of it, and `app.App.edges` tells how wide that is.
- **Another app in front:** as in [PHONES.md](PHONES.md). The system takes the window away and gives another later; Bones moves its picture over. When the system ended the game meanwhile it starts from the beginning, so save at every step that counts.
- **The keyboard** comes when a field asks and never covers it: the system moves the picture up. Suggestions, corrections and emoji work, Return puts it away, and a finger on the field brings it back. One class of ours, `engine/plat/native/SDLInputConnection.java`, stands in for SDL's, which loses the text there.
- **Emoji** and scripts that no font of the game has come from the system, for games that call `Canvas.speak` or `k.speak()`.
- **Films** play with what Android has ([video](../engine/video/README.md#what-plays-where)): `.mp4` with H.264 and `.webm`, straight from the package. Tried in the emulator only.
- **Saves** are in the app's own folder. Google keeps a copy with the player's account, and they go with the app when it is deleted.
- **Network:** a game built on `net`, or with an address in its [TELLS](TELEMETRY.md), asks for `INTERNET`, others for nothing. To find a room in the same network a phone must hear a call to all, and some switch that off to save power: then let a PC open the room, or use a relay.

## Seen on a real phone
A Solana Seeker (Android 16, Mali-G615 MC2), 28 December 2026, each tried once with `ui_demo`:
- **Keyboard:** it comes with a finger on the field, the picture moves up and the field stays in sight, the letters arrive, Return hands over the line and puts the keyboard away.
- **Another app in front** for four seconds, then back: the same process goes on where it was, with the page and the text.
- **Turning** to both sides: the picture fills the screen both ways.
- **Several fingers** from `finger 1` and `finger 2` walk and turn the view at the same time.
- **Sound:** the system lists the game as playing (`dumpsys audio`), through its fast way (AAudio). Nobody listened.
- **Starts:** a new install starts no slower than the starts after it, three each: `start_third` 7.3 s to the first picture every time, `start_tiles` 2.6 to 2.7 s, `ui_demo` 1.5 to 1.7 s. The very first `ui_demo` on this phone took 7.3 s, once and unexplained: something may be remembered beyond an install.
- A phone goes dark after its own time, and the tool can wake it but not unlock it.

Not tried there: a call, headphones, a gamepad, rooms, heat over a long time.

## For Google Play
`tools/bones phone check` says what a game still lacks, and `phone store` makes the file all the same, so that you can look at it. It says which of the points stands in the way.

What Google asks today, and where it is done:

| | |
| --- | --- |
| Target Android 16 (API 36), since [31 August 2026](https://developer.android.com/google/play/requirements/target-sdk) | the manifest |
| 64 bit | arm64 only. Chromebooks and PCs with an Intel chip are left out |
| [Memory pages of 16 KB](https://developer.android.com/guide/practices/page-sizes) | every library, SDL and wgpu too; a build that breaks this is refused |
| An `.aab`, signed with your upload key | [below](#your-key) |
| A version code that grows | `build` in `phone.txt`, one more for every upload |
| No permission that is not used | none, or `INTERNET` |
| An icon of 512x512 for the page | `store-icon-512.png` beside the `.aab` |

**You do by hand**, in the [Play Console](https://play.google.com/console): the developer account, the app and its page (a text, two or more pictures, a banner of 1024x500), the address of a privacy policy, the age rating, the target
audience, and the upload. New personal accounts must first run a closed test with a dozen people for two weeks; the console tells what holds for yours.

**Data safety.** Bones sends nothing unless you give an address and the player says yes: no advertising, no foreign service. Without `net` and without
[telemetry](TELEMETRY.md) answer that no data is collected or shared. With telemetry declare *Crash logs*, *Diagnostics* and *App interactions*: collected, not shared, optional, for analytics. With rooms or
servers it is yours to say what they hold: names, texts that players write, addresses while they play, and whether an account can be deleted.

### Your key
Google knows a game by the key that signs what you upload. It is yours: Bones makes none for you and writes it nowhere. Make it once, outside every repository:
```sh
mkdir -p ~/keys && keytool -genkeypair -keystore ~/keys/upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
```
It asks for a password and a name. **Keep the file and the password in two safe places.** Let Google Play keep the app signing key, which it offers with the first upload: then a lost upload key can be replaced. For the store:
```sh
read -s BONES_UPLOAD_PASSWORD && export BONES_UPLOAD_PASSWORD
BONES_UPLOAD_KEY=~/keys/upload.jks tools/bones phone store my_game --system android
```
`BONES_UPLOAD_ALIAS` names the key if it is not called `upload`. Without these a key made on the spot signs the file, its name ends in `-debugkey.aab`, and the store refuses it. That key also signs every `.apk` to try.

## An emulator is not a phone
It draws with the graphics card of the Mac and sends every call through a narrow pipe. So it does **not** show how fast a game is: the starters reach 18 to 60 pictures a second there, at almost no work of their own. 

**On the Solana Seeker**, a phone of the middle class, 28 December 2026:

| Game | First picture | At the second start | Pictures a second |
| --- | --- | --- | --- |
| `start_tiles`, flat | 2.6 s | 2.7 s | 107 to 120 |
| `start_third`, 3D, at the lowest quality | 7.6 s | 7.3 s | 5 in play, 12 on the title |

The solid things of `start_third` take 54 ms of a picture there, the sky 10. That was 0.9, before the step below Low and its short light. In its browser the same phone shows `start_third` at 21 pictures a second now: [what a game must do for a phone](GUIDES.md#phones). Make a flat game for phones like this one, or try yours on one early.

Only a real phone can prove:
the speed, heat and battery; the drivers of Adreno, Mali and Xclipse; fingers instead of their imitation; how sound reacts and what a call or headphones do to it; the rumble of a gamepad; rooms in a wireless network; and the first start.
Try one phone with a Snapdragon and one with a Mali before you sell anything. In the emulator no loudspeaker was heard either: that sound plays, stops and comes back was read from the system's own table of what is playing.

## What is missing for a quick second start
Vulkan can hand a program all it has compiled as one file (`VkPipelineCache`) and take it back at the next start. wgpu knows that in Rust, but wgpu-native 29.0.1.1 has no function for it in C, only the name of the feature. Two ways:
- **In wgpu-native:** three functions in its C API, to make a cache from bytes, to name it in a pipeline and to read its bytes. The clean way, and it waits for a release of theirs.
- **Here:** `libmain.so` puts itself between wgpu and `libvulkan.so` (the linker's `--wrap=dlsym`), gives every `vkCreate…Pipelines` one cache, and writes that into the app's folder after the first whole picture. Some eighty lines in a
  file for Android only. The cache holds for one driver and one build of the game, and is dropped when either changes.

Neither can be proved in the emulator, whose driver leaves the compiling to the Mac: so it was measured on a real phone. On the Solana Seeker `start_third` took as long at its second start as at its first (7.3 and 7.6 s), while a game of buttons, `ui_demo`, took 7.3 s once and about 1.5 s ever since. Why is not known yet.

## What Blood lacks
For its makers, found with 0.0.26. `--target android-arm64` compiles and links well; `tools/android-cc.sh` does the rest:

1. **`Ffi` has no link for Android.** With
   ```blood
   ffi: Ffi {
       symbols: ["probe_*"]
       macos: Link { c_sources: ["native/a.c"] }
       linux: Link { c_sources: ["native/a.c"] }
   }
   ```
   the C file is left out without a word, and the end is `ld.lld: error: undefined symbol: probe_which`. `android: Link { … }` gives `Ffi has no field 'android'`. Only `common` counts, and what stands there is linked everywhere.
   Wanted: `android`, and an error when a target has no link while others do.
2. **No library as the result.** Android loads a library and calls a function in it. `main` with its `provide { … PoolTasks }` cannot be called by another package or exported, and a function under `@export` cannot give a game its threads.
   Wanted: a way to build `main` as a shared library under a name of one's choice.

Until then only the C files of `plat` and `rhi` come into an app. A game with C of its own does not link for Android.
