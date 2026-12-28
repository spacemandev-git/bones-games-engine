# Finely detailed models: what is left after 0.9

Three pieces that did not fit into 0.9, with what is known about each. The first results are in [detailed-first-0.9.md](detailed-first-0.9.md), the relief in [detailed-relief-0.9.md](detailed-relief-0.9.md).

**1. The body.**
- *Feet of creatures that stand on their toes.* A file whose rest pose has the toes pointing down keeps that pitch on our skeleton, so the figure stands on tiptoe; by its own clips it stands flat. `Taking.stand` in `engine/figure/adopt.blood` turns a foot only about the vertical. Way: find the pitch at which most of the sole's skin lies flat, and use it only where the rest pose plainly is not flat. Not yet read closely enough: whether clips of the file still fit afterwards (`anim.retarget` goes by `stand` of both skeletons).
- *Both hands on a long weapon while aiming.* A weapon in the file stays in the hand that holds it, the other hand does not reach for it. `find_held` knows the weapon; the place for the second hand has to be found on it.
- *More than four joints a corner.* Four are kept. Of the files tried only one, a free octopus, used more: 1,552 of its 48,222 corners, off by 2 mm on average on a grown person and 2 cm at worst with every joint bent by up to 20 degrees. Worth a line in the report, not a wider vertex.
- *Small.* Arms that a file holds up at rest may stay up; leaves and hair that are blended throw no shadow.

**2. The look, judged.** Ours was laid beside three.js for single pictures only, by numbers. Missing: pairs for judges who do not know which is which, near, at play distance and moving, with glow, cut-out and two-sided cloth, and skin; old games beside new, pixel for pixel. ASTC as `blocks` packs it loses more than BC7 where thin seams cross (6.3 against 1.6 of 1,000 texels plainly off): three colour lines in a block would help.

**3. From fine to light.** Bake the relief and shade of a sculpt of millions of triangles onto a light mesh. There already: tangents as all programs have them (`geo.Mesh.tangents`, `split_mirrored`), rays on the processor (`model`'s shade), coarser meshes (`engine/gfx/levels.blood`), `model.atlas` for the maps. Missing: rays from the light surface to the fine one with a cage that does not reach the next finger, a margin round each island, and a reader for files of that size. A guess: a week, with a proof on forms whose right relief is known by calculation. First ask whether the ways of `sculpt` already give what makers need.
