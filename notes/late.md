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

- `gfx.Batch`: a part of glass is a *pane* when it is no lens (`glass_bits`), smooth, has no normal map, and is so thin and so far away that the shift of what is behind it is below what an
  eye can find; the shift is known on the processor from thickness, distance and field of view. A pane is drawn by shaders that never name the scene (`fs_pane_tint`, `fs_pane_add`), in frames of
  one pass and of two, so a second glass coming into view changes nothing on the first.
- Frosted glass, lenses, bottles and thick or bumpy glass read the scene as before and keep the late pass while they are in view.
- `engine/voxel`: block glass looks straight through (`bend` 0), so the same split is exact there. Block water keeps the late pass.

## 2. A late pass gets the copies it reads, no more

Which pipelines the late pass uses stands in its commands, and `rhi` already looks through every shader's text. From that: the four smaller pictures of the scene are left out when no pipeline of
that pass reads a level but the first. That works for every game, its own shaders included; a text that is not understood counts as reading them all. Whether the plain copy is worth cutting down to the part that
water or glass covers is for a measurement to say.

## 3. Water that shows its bed keeps the late pass

It needs the depth of what lies behind it *in this frame*, at every pixel: for the colour of the depth, the soft edge at the shore and foam. In one pass a shader cannot read depth in WebGPU. Water known to be deep everywhere
in view would not need it, but a hull or a beach in view does, and those are what games put there.

## 4. The interface's blur

- `Canvas` keeps the box round all shapes that ask for blur, and the painter cuts every step of the blur to it, wider by what the steps look around themselves.
- While camera, canvas and world stand still, as behind a menu of a paused game, the blurred picture stays. Only `kit` can know that the world rests; whoever draws by themselves blurs in every frame as now.

## 5. The sun's shadow

`bones_cascade_tap` takes 4 looks for what casts, then 4 taps, and 4 + 12 more at an edge. Tried: one filtered tap in place of the second four where the first four agree with it; fewer taps beyond the
second map. The README says fewer taps won 0.1 ms once, the audit measured 0.7 for the whole lookup. It goes in only if a measurement on 0.5.1 shows a gain and the pictures hold.

## How packages work together

- `gfx.Batch.looks_through(c)` answers false for panes; nothing else changes for `kit` and `stage`.
- `voxel.View.draw_panes(c)` in the opaque pass or the late one; `draw_late` calls it when nobody did.
- No public name goes away. What a game does with `begin_late`, `scene_color` and `scene_depth` by itself stays as documented; `scene_color`'s smaller levels are made whenever something of the game may read them.
