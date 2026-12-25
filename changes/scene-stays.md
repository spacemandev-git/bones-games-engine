### Fixed
- `gfx`: when the quality changes how finely occlusion is looked for, or `Post.taa` is switched, `Frame.scene_color` and `scene_depth` stay the same textures. A game that held a group with them, as `show_ruins` and `vgeo` do, drew with a destroyed one.
