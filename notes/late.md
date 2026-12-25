# late: water, glass and blur without a second pass

Branch `r2/late`, on `join/0.5.1` with `v051/anywhere` merged. Written before building; what was measured since stands at the end.

## What a second pass over the scene costs, and who asks for it

After the opaque pass a frame of 0.5.1 goes on in the same pass when nothing reads the finished scene (`Kit.whole`, `Frame.rejoin`). Glass, water, block glass and block water, heat and
drops, and clouds before things still ask for a late pass. That is: the samples written out and read back (0.55 ms at 1080p on an M4, by the audit), the scene averaged and made plain, its depth copied, and four smaller pictures for what is blurred.

## The last picture cannot stand in for the scene

The audit proposed that glass and water read the scene of the frame before. In one pass that picture is the *finished* one: the glass and the water are in it already. Then
glass tints its own tint again in every frame, and a sea looks for its bed and finds its own surface. A clean picture of what is behind exists only where a late pass makes it. Making one
every second frame would halve the mean, but leave the longest frame as it is, and what moves under water would move at half the pace. So: not done.

## 1. Glass that does not bend needs nothing from the scene

Light through a flat pane is `what is there * tint + the pane's own light`. What is there lies in the tile. So the pane is drawn with two blends, `Multiply` and `Additive`, at the end of the
opaque pass, and each sample of a pixel keeps its own background: outlines behind glass are right, where the late way had to guess.

- `gfx.Batch`: a part of glass is a *pane* when it is smooth (`rough` up to 0.05), has no normal or ORM map, and is no thicker than 3 % of its width, or hollow (`alpha: .Blend`): then what is behind it shifts by at most 1 % of
  its width. Decided once, when the model is added, so that nothing changes while one walks. A pane is drawn by shaders that never name the scene (`fs_pane_tint`, `fs_pane_add`), in frames of one pass and of two alike.
- Frosted glass, lenses and thick or bumpy glass read the scene as before and keep the late pass while they are in view.
- `engine/voxel`: block glass looks straight through, so the same split is exact there. Its hard clear faces have runs of their own beside those of water. Block water keeps the late pass.
- `Kit.sheer`: tells that a game's own late things read nothing of the scene. `kit.Voxels` uses it when no water is in view.

## 2. The copies of a late pass: left as they are

At 1080p on an M4 a late pass gets a plain picture of the scene (0.13 ms), its depth (0.21) and four smaller pictures (0.12). Looked into, and left out:

- Depth is needed whole in every frame, late pass or not: occlusion, clouds and effects read it afterwards.
- Water mirrors what stands anywhere on the screen, and reads the smaller pictures for it (`log2(wide)` in `surface_wgsl.blood`). A copy of only the part it covers would leave holes in its reflections; frosted glass and lenses look
  beside themselves in the same way. `show_worlds` reads the smaller ones for its puddles too.
- What is left are frames whose late pass is there for clouds, heat or drops alone: 0.12 to 0.25 ms for a rare frame, and `rhi` would have to know of every pipeline which level it reads.

## 3. Water that shows its bed keeps the late pass

It needs the depth of what lies behind it *in this frame*, at every pixel: for the colour of the depth, the soft edge at the shore and foam. In one pass a WebGPU shader cannot read the depth it draws over. The depth of the frame before
(`Frame.recalls`) is there, but has the water's own surface in it, or, kept without it, trails behind hulls and shores by a frame, just where the edge is softest. Blending alone would lose what the water bends. Water known to be deep everywhere in
view needs none of that, but a hull or a beach in view does, and those are what games put there. So no gain for water in this version; the cost of its own shading is far above that of the pass.

## 4. The interface's blur: built, measured, left out

Every step of the blur was cut to the box round the panels that ask for it, the same picture to the bit (commit 478773b2, taken back after it). On an M4 it wins nothing: the nine passes cost what they cost for being passes. Keeping the
blurred picture while nothing moves was not built: only a paused game has such frames, and no picture is late there.

## 5. The sun's shadow: tried, left out

Where the first four looks for what casts agree, one tap in the middle in place of four. It wins nothing, as the README said of fewer taps before.

## Measured

Chrome, 1920x1080, Mac mini M4, tier High, ms from frame to frame with at most three on their way to the card; the middle of five turns, least and most in brackets, sides in turn, the machine 90 to 98 % idle. Before: `origin/v051/all`.

| | before | after |
| --- | --- | --- |
| a scene of five clear panes, a bottle, smoke | 4.74 [4.72..4.74] | **4.15** [4.14..4.18] |
| `start_blocks`, untouched, with glass blocks built | 7.23 [7.07..7.34] | **6.77** [6.57..6.85] |
| `start_split`: only the box of the blur | 8.53 [8.47..8.71] | 8.46 [8.43..8.55] |
| `show_players`: only the box of the blur | 5.80 [5.72..5.81] | 5.81 [5.80..5.82] |
| `start_split`: and one tap of the sun's shadow first | 8.53 | 8.57 [8.42..8.69] |
| `show_players`: and one tap of the sun's shadow first | 5.80 | 5.82 [5.79..5.87] |

`start_blocks` is the only starter that has clear glass at all. `show_worlds` and `dogfight` have water, puddles or frames of their own that read the scene, and gain nothing.

## How packages work together

- `gfx.Batch.looks_through(c)` answers false for panes; nothing else changes for `kit` and `stage`.
- `voxel.View.looks_through(c)` is true while its water is in view; else `kit.Voxels` calls `Kit.sheer`, and its glass goes along into the one pass.
- No public name goes away. What a game does with `begin_late`, `scene_color` and `scene_depth` by itself stays as documented; `scene_color`'s smaller levels are made whenever something of the game may read them.

## Found in the base, not mine

- `tools/test/webgl-starters.mjs` fails on `origin/v051/all` for `start_boat`, `start_flight` and `start_race`: they now draw through WebGL2, and the list `NEED` still says that they must refuse. The test is out of date, not the games.
- `games/gputest`, "a covered field has grass, and none on its path" (piece `looks`) fails on this Mac on `origin/join/0.5.1` (c9a39a81) alone: 86 to 100 pixels of the field change where more than 5000 should, after 4 pictures and after 90.
  So the ground cover does not show here at all, and that is not a matter of time. Not looked into further.
