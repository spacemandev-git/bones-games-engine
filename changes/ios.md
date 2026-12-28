### Added
- `app.App.edges`: in an app made for a phone, how many pixels the notch, the round corners and the home bar cover. `kit` keeps its interface clear of them by itself.
- `tools/bones phone`: a game as an app for iPhone and iPad. It checks what is missing, builds, starts it in a simulator, films it, plays input and makes the file for the App Store; nothing is uploaded ([docs/PHONES.md](docs/PHONES.md)).
- `phone.txt` in the folder of a game: its name, id, version, icon and orientation as an app, for iOS and Android.
- `ui.Ui.keep_clear`: one line keeps the interface of a game without `kit` clear of a phone's notch and home bar.

### Fixed
- A sound device that never answers, such as that of a remote desktop without its visitor, froze a native game for ever at its first sound. The game now goes on in silence after a second, says so in the log, and has sound when the device comes later. In a browser, a device that fails no longer holds up the sounds of a game.
- `show_isle`, `show_worlds`, `starter` and `first_game` keep their signs and buttons out from under a phone's notch.
- A graphics card that lacks indirect draws or gives a shader fewer than eight storage buffers, as in the simulator of iOS and in some old phones, gets the picture of a browser without WebGPU by itself, with one line in the log. Before, the screen stayed black. `BONES_GPU=small` tries it on any machine.
- `kit`: a setting that was just changed is kept when the player goes to another app and the system ends the game there.
- `vfx` makes nothing for particles where they are left out: such a start has some 20 pipelines less.
- The keyboard of a phone no longer comes up as soon as a game opens: natively, text input begins there only when a field waits (`app.App.keyboard`, which `kit` calls). Desktops are as before. A finger on the field brings the keyboard back after the player put it away. Found by Caelum (caelum0x), issue 8, who also had Bones running in the simulator first, issue 9.
- `ui`: the keyboard of a phone takes an emoji of several code points away whole and leaves the letters before it alone.
- A native game on a phone hears that another app comes in front (`EV_BLUR`), has one frame to save in, and then stands still, without sound and without drawing, until it is back.
- `tools/bones phone play` and `tools/bones play` in Apple's simulator give their picture; they ended with "Maximum call stack size exceeded".
