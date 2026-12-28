### Added
- `app.App.edges`: in an app made for a phone, how many pixels the notch, the round corners and the home bar cover. `kit` keeps its interface clear of them by itself.

### Fixed
- The keyboard of a phone no longer comes up as soon as a game opens: natively, text input begins there only when a field waits (`app.App.keyboard`, which `kit` calls). Desktops are as before. A finger on the field brings the keyboard back after the player put it away.
- `ui`: the keyboard of a phone takes an emoji of several code points away whole and leaves the letters before it alone.
- A native game on a phone hears that another app comes in front (`EV_BLUR`), has one frame to save in, and then stands still, without sound and without drawing, until it is back.
