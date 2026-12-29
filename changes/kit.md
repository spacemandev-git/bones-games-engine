### Added
- `KitDesc.pause`: `.Runs` lets a world that is shared with others go on behind the pause page and the settings; with `.Own` Escape, Start and the pause button press the action `pause`, and the page is the game's (`lay_aside`). `Kit.show_settings` opens the kit's settings from there. Without it all stays as it was.
- `KitDesc.right_button` and `Kit.right_clicked`: the right mouse button, and for fingers one that rests for half a second. A tap is then `clicked` when it lifts.
- `Kit.spot` and `Kit.under`: what lies under the mouse or the finger. A finger may miss a thing by its own width.
- `Kit.offer` and `Kit.offered`: a menu beside the pointer with what can be done with a thing, for mouse, finger, keys and gamepad. The world goes on behind it.
- `kit.arm`: the ray of the hero's camera, for a camera of your own: what is thinner than a hand does not stop it.
- `KitDesc.ears`: `.Subject` hears from where the camera looks instead of from the camera, for a game seen from above. New games of the kinds `top` and `click` have it; yours stays as it was until you say so.
- `kit.Screens.choose`, `write`, `over` and `sheet`: what `ui.Screens` has under these names, for a game with the kit.

### Fixed
- `kit`: a key, button, wheel or finger is heard in a picture that a tool leaves out, also where a game asks behind `drawing`. That picture is drawn now; before, only games with screens from files had this.
- `kit`: the hero's camera looks past a lamp post, a rail or a rope instead of jumping close to the player.
- `Kit.bind` says so when it is given a key that no action can have. The control was dead without a word.
- `kit`: clothes and armour from a file with levels of detail are whole from far away too when its levels number their joints differently. They were torn before. A level without joints is told by name; it stopped the game.
