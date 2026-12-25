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

## 4. The interface's blur

- `Canvas` keeps the box round all shapes that ask for blur, stretch by stretch, and the painter cuts every step to what the next one reads (`blur_parts`). The picture is the same to the bit (`games/gputest/blur_tests.blood`).
- Not done: keeping the blurred picture while nothing moves. Only a paused game has such frames, no picture is late there, and grass, water and particles go on moving behind most menus. The whole blur is 0.14 ms by the audit.

## 5. The sun's shadow

`bones_cascade_tap` takes 4 looks for what casts, then 4 taps, and 4 + 12 more at an edge. Tried: one filtered tap in place of the second four where the first four agree with it; fewer taps beyond the
second map. The README says fewer taps won 0.1 ms once, the audit measured 0.7 for the whole lookup. It goes in only if a measurement on 0.5.1 shows a gain and the pictures hold.

## How packages work together

- `gfx.Batch.looks_through(c)` answers false for panes; nothing else changes for `kit` and `stage`.
- `voxel.View.looks_through(c)` is true while its water is in view; else `kit.Voxels` calls `Kit.sheer`, and its glass goes along into the one pass.
- No public name goes away. What a game does with `begin_late`, `scene_color` and `scene_depth` by itself stays as documented; `scene_color`'s smaller levels are made whenever something of the game may read them.

## Found in the base, not mine

- `tools/test/webgl-starters.mjs` fails on `origin/v051/all` for `start_boat`, `start_flight` and `start_race`: they now draw through WebGL2, and the list `NEED` still says that they must refuse. The test is out of date, not the games.
