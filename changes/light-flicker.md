### Added
- `geo.Faces.near`: how far apart two planes may lie and still count as one, for `clashes`.
- `town.House.footing()`: the ground a building stands on, and its rooms there. `scene.Block.text()`: a block as a line of its file. `kit.extents` gives both to `scene.Doc.resolve`.

### Faster
- Shadow maps in which nothing moves rest in more scenes: up to 512 pushed things in view of a map are looked at one by one, 64 before, and what physics has laid down counts as standing still.

### Fixed
- Whoever walks near a lamp no longer flickers, and the shadow that they throw no longer moves in jerks. Lamp shadow maps were drawn four views a picture in turn, so a figure stood in the shadow of where it had been one or two pictures before. Now every view of a lamp that lights something on screen is drawn in each picture in which something moves in it.
- On Low the shadow that somebody throws in the sun five to twenty metres away moves evenly. It moved in every other picture only.
- Where many lamps stand, shadows no longer jump from one to another as you walk past: the old one fades out, then the new one in. A lamp that is brighter for a moment only takes no shadow away.
- A night no longer begins too bright and then darkens in steps. After a leap of the hour or the weather the light that the sky gives was that of before, and followed in jerks of up to 4 of 255 levels over the whole picture, for five seconds and longer on Low. In a browser every scene whose hour is not that of `KitDesc` began so, natively each cut from day to night. Now the first picture has its own light; after a leap of the weather alone the sixth.
- The shadow of a car or a plane keeps up with it far away too. It fell behind in every other picture, on every quality.
- Surfaces that lay in one plane and flickered as the camera moved: on castles the copings of flat roofs and the walks at square towers, on palaces the porch, in stone villages the stones that came through dormer windows, and shutters against the lintel over them.
- In mines the sleepers of a bend lie under the bend, not across the straight track before it.
- The floor of a house on level ground, `building` in a scene, no longer lies in one plane with the ground: grass flickered through the boards and grew in the rooms, in the village of `start_third` too. Whole houses stand 4 cm higher, like a door sill; those with `breaks` have no floor of their own and stand as before.
- More surfaces that lay in one plane: pillars of crypts whose heads ran into each other, the lowest step of stairs in dungeons, the rock over landings in mines, the window sills of towers and pagodas against the stone foot of the wall, corner posts of temples, the round pavement of a village square against its straight rows, the layers of a rug, the walls of the chamber in `start_first`.
- `place scatter ... avoiding inn` keeps out of a house: a `building` had no size there, so tufts and stones came to lie in its rooms.
- What stands in a house at the height of the house, or has no height of its own, stands on its floor and no longer 4 cm in it.
- Baked light has no bright scalloped rims any more where walls, floor and ceiling of a dark room meet. In corners the shader dropped every probe that counted little, and where no other was left it took the light of the open sky.
