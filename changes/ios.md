### Added
- `app.App.edges`: in an app made for a phone, how many pixels the notch, the round corners and the home bar cover. `kit` keeps its interface clear of them by itself.

- `tools/bones phone`: a game as an app for iPhone and iPad. It checks what is missing, builds, starts it in a simulator, films it, plays input and makes the file for the App Store; nothing is uploaded ([docs/PHONES.md](docs/PHONES.md)).
- `phone.txt` in the folder of a game: its name, id, version, icon and orientation as an app, for iOS and Android.

### Fixed
- A graphics card that lacks indirect draws or gives a shader fewer than eight storage buffers, as in the simulator of iOS and in some old phones, gets the picture of a browser without WebGPU by itself, with one line in the log. Before, the screen stayed black. `BONES_GPU=small` tries it on any machine.
- `kit`: a setting that was just changed is kept when the player goes to another app and the system ends the game there.
- `vfx` makes nothing for particles where they are left out: such a start has some 20 pipelines less.
- The keyboard of a phone no longer comes up as soon as a game opens: natively, text input begins there only when a field waits (`app.App.keyboard`, which `kit` calls). Desktops are as before. A finger on the field brings the keyboard back after the player put it away.
- `ui`: the keyboard of a phone takes an emoji of several code points away whole and leaves the letters before it alone.
- A native game on a phone hears that another app comes in front (`EV_BLUR`), has one frame to save in, and then stands still, without sound and without drawing, until it is back.
