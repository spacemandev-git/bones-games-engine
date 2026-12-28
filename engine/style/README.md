# style

Art styles as text, the same for 2D and 3D. A style is a file, `library/styles/NAME.style`, or `games/GAME/assets/styles/NAME.style` for your own. [draw](../draw/README.md) and [model](../model/README.md) follow it; this package reads it and settles whose word counts. It opens no files itself.

```
style comic-ink version=1
about Bold ink lines round flat, loud colours; shadows in one step, with dots of print in them.
for 2d 3d
needs shader                         # shape: draw the things themselves differently; shader: only our pictures show all of it

ground=#ffcf33 paper=#fffdf4 ink=#16131c main=#e5383b second=#1f6fd6 accent=#ffcf33 light=#ffffff dark=#2a2350
contour=1.3 shadow=hard shadow_at=(1.2,1.4)          # 2D, in hundredths of the view's shorter side
normals=smooth rough=(0.8,1) steps=3 line=3          # 3D, lines in pixels, thinner in small pictures
```

- **Use it**: `style art=comic-ink` in a recipe, or `--style comic-ink` with `bones model` and `bones sprite draw`. Own settings stand behind the name: `style art=comic-ink@1 main=#bc3541 contour=2`. `@1` asks for that version; without it you get the newest.
- **In a scene** a recipe finds the style by its name in the same two places, and a finished game brings it along. Scenes do not read `styles.txt`: write `style art=NAME` into the recipe.
- **Models that are no toys**: `used` for worn things, `real` for new ones. They take strong colours back (`tone=`), also those that a recipe names, wear edges (`worn=`) and keep round shapes near the true curve (`within=`, in metres), so they need more triangles: a barrel 10,444 instead of 7,772. Greys, whites, lamps and colours by role stay.
- **Letters**: `KitDesc.letters: "comic-ink"` gives titles and counters the display face of the style (`paper` for cut-paper, `block` for low-poly).
- **Colours have roles**: `ground paper ink main second accent light dark`. A recipe that writes `fill=main` changes with the style. A colour of its own, such as a ruby suit, stays.
- **Order**, the later counts, for the name and for each setting by itself: the style, the project, the collection, the recipe, the command line. `none` as the name means no style.
- **A project's file**, `games/GAME/assets/styles.txt`:
```
default low-poly
cards/* cut-paper
units/red/* comic-ink main=#bc3541
```
  Each pattern stands for files inside of `assets`, by the name they are saved under; `*` stands for any letters. The last line that fits counts.
- **Versions**: a changed look gets a higher `version`. To keep the old one, leave it beside the new as `NAME@1.style`.
- **What is where**: the data beside a sheet and the `extras` of a .glb name the style, its version, your own settings, what is in the file, and what needs a shader. A .glb cannot hold contours.

```blood
let c = style.Choice {}
c.add(style.parse(text)?)                        // fails { style.Bad }: every mistake with its line
c.command = style.pick("comic-ink line=2")?
if c.settle(style.Pick {})? is .Some(a) { … a.v.main, a.v.contour, a.says(.Drawing), a.worries() }
```
`style.settings()` lists every setting with what it takes.

**What a name saves**, measured on a map, a deck and a figure that change to `cut-paper` (pieces are words, numbers and signs; both ways give the same pixels):

| | pieces of text |
| --- | --- |
| all settings written into the three recipes | 325 |
| `style art=cut-paper` in each | 18 |
| one line in `styles.txt` | 6 |
| read once before: `bones style list` and `bones style guide use` | 597 |
| a new style: its file, and the guides `make` and `settings` | 210 to write, 778 to read |

So for three recipes, once, a name does not pay for its reading; from about six recipes on, or when the look changes a second time, it does.

## A running game in a style

One line, and the whole game is drawn so: people, houses, ground, grass, water and sky, natively, with WebGPU and with WebGL2.
```
style art=cel line=3 cool=#7f86c8                // in a scene, inside an entity such as `air`
KitDesc { style: "cel line=3", … }               // or in code; a scene's word counts first
k.draw_as("cel")   k.draw_as("")                 // while it runs; "" is the light of the engine
BONES_STYLE="cel line=3" build/my_game           // for a picture; in a browser ?BONES_STYLE=…
```
Behind the name stand settings: the colours by role, those of `style.game_settings()`, and the style's own. A game that names no style draws the same to the bit and holds none of this.

`games/show_styles` has a yard, a valley and a hall to try a look in: `BONES_STYLE=NAME SHOW_PLACE=0 tools/shot.sh show_styles build/a.png 200 1920x1080`, places 0 to 2.

### The drawn looks

| Name | What it does | Its own settings |
| --- | --- | --- |
| `cel` | two tones with one hard border, clean lines, a band of light in hair | `hair` |
| `comic-ink` | shade is solid ink with feathered edges, light in flat colour | `cold wedge` |
| `halftone` | four inks as dots of print that lie on the things | `shadow loud slip` |
| `clear-line` | one even line, one flat colour and a second for shade | `distance lift` |
| `pencil` | up to three layers of strokes, harder where it is darker, on rough paper; `beat=8` | `tint sharp` |
| `ink-wash` | two tones of wash with a pooled edge, distance thins into the paper | `hue mist dry` |
| `one-bit` | two colours, big pixels, light as a pattern of dots | `bright` |
| `woodcut` | cuts across every plane, opened by light; in the black a line is a cut | `cuts` |
| `two-tints` | no lines: near things in one tint, far ones in another | `near far high depth tint` |
| `folded-paper` | each face one tone, bright cut edges, a shade on what lies behind | `fibre layer fold` |
| `flow-bands` | bands of loud colour that flow over everything | `one two three four size flow keep` |
| `glow-grid` | night, shining edges, a grid on all that is level, a striped sun | `lines edge field sunset body` |
| `old-rpg` | few colours, coarse points, a veil of fog | `levels veil flat` |

Each `library/styles/NAME.style` has all its settings with their bounds. `//@with strokes.wgsl` behind `//@light` gives your own look the marks they share: strokes, dots, flat skies, waves.

**Faces of planes** (`look facet`) say `SKIN` for lips and nose too, so a look that lifts skin to white loses the mouth and makes everybody pale. `strokes.wgsl` brings `faces.wgsl`, which others name themselves: `look_mark_planes(q)` tells these people from painted and lifelike ones, for whom the rest does nothing, `look_mark_lips(q)` finds lips by their colour (1 above, 0.5 below), `look_mark_under(q)` what faces the ground (under nose, brow and jaw), `look_mark_lock(q)` their hair and beards, where a gleam would fill a whole plane with grey, `look_mark_skin(q, own, least)` how much paper a skin leaves open. For lines set `bones_line = 0.9` on skin, name `//@with folds.wgsl` behind `//@page` and use `look_fold(q)` for `q.inner`: only true corners of a face then get one (`look_turn(q, low, high)` with borders of your own). A pattern with a step from the tilt of each plane flickers when a head turns: take the step from `q.foot`. Marks on a face stay smaller than a third of an eye. `node notes/next/faces/styles.mjs` draws eight people in every look.

**What looks poor**: `one-bit` changes about twice as much from picture to picture as the game without a look, for its big pixels jump; small figures far away are hard to read in it, but for heads, which get whole pixels for eyes and mouth. `woodcut` changes as much, but its cuts stay on the things. `folded-paper` is close to plain low-poly. People in the dark stay dark in `ink-wash` and `comic-ink`. Lamps have hard circles in `cel`. Small red flowers are dark blobs in `cel`, `halftone` and `clear-line` in a picture 720 high: their lines leave little of the petals. Loud colours of `flow-bands` hide what a player should see. Heads 40 pixels high have hardly a face in `woodcut` and `pencil`, and two dots and a dash in `one-bit`. In `woodcut` a dark face is still the most restless when a head turns.

### The painted looks

| Name | What it does | Its own settings |
| --- | --- | --- |
| `watercolour` | washes on white paper that pool, dry to dark rims and run into each other; strong colours stay firm, so a figure does not fade | `pools firm bleed edge wander` |
| `oil` | strokes on the things, warm in the light and cold in the shade, with ridges of paint; along edges the brush drags | `stroke mix thick smear` |
| `gouache` | few matt tones with one crisp border, dry brush over them | `dry wander` |
| `haze` | quiet planes that sink into bright air, a rim of light against the sun | `clear veil shine planes frame` |
| `cut-paper` | dyed sheets with fibres, a white cut edge, a shadow on the sheet below | `core lift drop dyes` |
| `clay` | thumb dents, rounded rims, a dull shine; `beat=12` for a film made by hand | `thumb dents prints rounded boil frame` |
| `yarn` | stitches as wide as `stitch`, sewn where sides meet, fuzz round the rims | `stitch fuzz seams` |
| `leaded-glass` | panes of deep colour in lead | `lead pane unlike ripple` |
| `silhouette` | black figures before pale mist, without colour, with the grain of film | `clear floor blur film frame` |
| `vaporwave` | pink marble, sea green, tiles with light in the joints, a striped sun | `tiles veins sun tape neon` |

`library/styles/NAME.style` has each setting with its lowest and highest number and what it is. Marks lie on the things and walk along with a figure; far away they grow by twos, so that they keep their size on the screen. Paper, film grain and tape stay on the screen. Faces and hands get few marks.

**Effects follow the look by themselves** (`engine/vfx`): fire, smoke, sparks and magic become flat shapes that shrink instead of fading, in three tones beside lines and big pixels and four with a brushed rim where `sheet` shows; `line` runs once round all that hangs together; `beat`, `cell` or `line` say how many pictures a second they get. `tones=` and `pulse=` say otherwise, `tones=1 pulse=60` keeps them soft and smooth.

**What looks poor, or does not follow**: glass keeps its own drawing. Fire in `flow-bands`, `glow-grid`, `leaded-glass` and `two-tints` keeps its natural colours. Rain that falls before smoke or fire is hidden by it. A faint haze has no shape and is left out beside lines. Two alike, such as two barrels, have the same marks. Marks jump to twice their size on the way, each patch at its own moment in `oil` and all at once in the others. The painted edge of `watercolour`, `gouache` and `oil` is made on the picture, so it slides a little under a thing that moves. Leaves and grass are too thin for stitches, panes or dents and only take the colours. In `leaded-glass` panes lie by chance and not along the shape of a thing. On arms its lead breaks into bits, and flowers turn dark in it. Falling rain is hard to see in most of them.

`//@with hand.wgsl` behind `//@light` gives your own look the same hand: `hand_on(q)` where a mark lies, `hand_grow` how large it is here, `hand_sheet` a flat sheet to draw on, `hand_bump` a dent, `hand_key` how much light, `hand_kept` how many marks a thing bears.

### Making a look

Two files in `library/styles/`: `NAME.style`, as above, with a line `game`, and `NAME.wgsl`, named by it. Nothing is registered: the name in a game is enough, `tools/build-web.sh` and `tools/pack.sh` take both files along, and in a checkout a game finds them without a build. So **edit the .wgsl and start the game again: nothing is compiled but the shader.**
`bones style list` is kept under 900 characters and stands at 889: whoever adds a look first groups the names there (`games/style_tool`), as the cameras already have a list of their own.
```
game shader=NAME steps=2 cool=#a2a4d2 line=2.4 inner=1.2 beat=0      # may be several lines; what is left out has the value of `style.game_settings()`
own hair=0.6 0 1 how bright the band of light in hair is            # a number of your own: value, lowest, highest, what it is
own bark=#6b4a30 colour of trunks                                   # a colour of your own
```
Every setting is a constant in the shader: `LOOK_LINE`, `LOOK_COOL` (linear), `LOOK_HAIR`. So a number costs nothing, but another one means new pipelines: a hitch, never every frame.

`NAME.wgsl` has up to three parts. What stands before `//@light` belongs to both halves, then comes the light of all things, and behind `//@page` the finished picture. **Leave out what you do not need**: a plain one stands in.

| Function | Gets | Gives |
| --- | --- | --- |
| `look_light(q: Ink) -> vec3f` | a point of anything solid: models, people, ground, grass, leaves, cloth, voxels | its colour |
| `look_water(q: InkWater) -> vec3f` | water: pools of a scene, sea, lakes and rivers, with depth, foam and what lies under it | its colour |
| `look_sky(c: vec3f, d: vec3f) -> vec3f` | the colour of the game's own sky, clouds, moon and stars in it, and the direction | the sky, so day and weather stay the game's |
| `look_other(c: vec3f) -> vec3f` | what brings its own light: glass, clouds, effects | its colour |
| `look_effect(q: InkEffect) -> vec4f` | a point of an effect: `glow` and `body` as light of the world, `cover`, `a` of at most `peak`, `halo`, `uv`, `w`, `foot`, `seed`, `wide` | its colour and how much it hides. Start from `ink_effect(q)`, which the plain one hands to `look_other`; `one-bit` and `woodcut` have their own |
| `look_air(c: vec3f, w: vec3f, haze: vec4f) -> vec3f` | a finished colour, its place, the haze before it (`a`: how much) | the colour in the distance |
| `look_page(q: Page) -> vec3f` | a pixel of the picture: `c`, `far` in metres, `n`, `line`, `inner`, `effect` (how much an effect covers, elsewhere `page_effect(uv)`), `place` seen from the eye; `page_c(uv)` and `page_near(uv)` read others (`page_near` is one over the distance; under a camera without perspective it only falls like it, so compare it as a share: `a > b * 1.05`, and turn it into metres with `page_far`) | what the screen shows: lines, paper, dots |

- **Colours are linear, and 1 is the white of the screen.** What `look_page` returns is what one sees: exposure, tone curve and grade do nothing under a look. A colour `#bc3541` comes out as `#bc3541`.
- **`Ink`** (engine/gfx/ink.blood has it with a remark on each field): `albedo`, `n`, `v`, `w`, `facing` (cosine to the sun), `shadow` (1 in the open), `cloud`, `warm` and `cool` (white in the sun and in the shade, as bright as the day), `lamps` (on white), `glow`, `rough`, `metal`, `ao`, `foot` (metres a pixel), `px`, `day`, `time`, `beat`, `turn` (from the resting thing to the world, for marks with a direction: `q.turn[1]` is where its up points now), `unit` (metres to one unit of `at`, for models that are not in metres).
- **Marks stick to things**: draw strokes and dots by `q.at`. That is the place on the *resting* thing where `q.sticks` is true, before bones move it, so they walk along with a figure; else the place in the world. `q.mark` is a number for its material, `ink_origin(q)` the middle of a rigid thing in the world, so that two alike need not have the same marks. Divide `q.at` by a power of two near `q.foot` times the distance you want, and mix two of them, so that strokes keep their distance on the screen when the camera comes near.
- **`q.what`** says what it is: `BONES_THING HAIR SKIN FACE EYE GRASS LEAF GROUND WATER SKY`. People of planes (`look facet`) say `SKIN`, `HAIR` and `EYE` too, their face is `SKIN`. The ground of a scene is `GROUND`, the stones of a path on it are things; ground of your own says so by `Batch.is_ground(model)`. `q.living` is true for all that has a skeleton, with what it wears.
- **Two numbers are rough**: `q.unit` differs a little from triangle to triangle on bent limbs, so round it before a mark takes its size from it; `ink_origin(q)` is a little noisy from pixel to pixel on large things such as houses, so round it too, to a tenth of a metre, before you make a number for a thing of it.
- **Lines** come from depth (`q.line`, round things) and from normals (`q.inner`, where a side bends), as wide as `line=` and `inner=` say, thinner far away. `thin=` says how much is left of the line of what is hardly wider than it, such as stalks. Set `bones_line = 0.0` in `look_light` for what shall have none; grass, leaves and near ground have none. Just `0.5` means a line only before what is a third of a metre behind: strands of hair with holes have that by themselves.
- **`calm=60`** averages the pictures on materials over sixty times a pixel, and photographs become even colours; 6 only takes the grain out of ground. Houses (`town`) keep their stones, which are built and not pictures.
- **`beat=12`** draws by hand twelve times a second: figures hold their pose for that long (`gfx.Batch.hold`), and `q.beat` is the time held, for strokes and lines that breathe. Where a figure stands goes on, or it would shake before a camera that follows it; so at a low beat its feet slide a little.
- **A text for several looks**: a line `//@with strokes.wgsl` is replaced by that file of `library/styles/` or of the game's own `styles/`, which may name others. Before `//@light` it is there for both halves.
- **The old light** is still there: every function that a look replaces goes on under its name with `_true`, such as `bones_light_true(s, w, px)`. `bones_shadow`, `bones_irradiance(n, w)`, `bones_reflection(d, rough, w)` and the rest of `gfx.PRELUDE` may be used in the light, not in the page.
- **Helpers for both halves**: `ink_cut(x, at, soft)` (a border as sharp as a pixel), `ink_noise(vec2f)`, `ink_noise3(vec3f)` (exact at the borders of its cells, so slopes may be made from it), `ink_hash`, `ink_grey`. In the light also `ink_day()`, `ink_shown(c)` (light of the world as the screen would show it).
- **Brackets round `a && b` beside `||`**: Chrome refuses the shader without them and the page stays black, while the native game draws. `tools/build-web.sh` stops at such a line and names it.
- **Names of your own begin with `look_`**: the text stands in every shader of a game, and a plain name such as `noise` may be there already.
- `fwidth` and `dpdx` behind an `if` need `@diagnostic(off, derivative_uniformity)` before `fn`, or Chrome refuses the shader.

**How it gets everywhere.** `gfx.Frame.wear` hands the text to `rhi.dress`, which puts it into every shader that has the light of `gfx.PRELUDE`, those of packages and games too, and makes their pipelines anew when they are next used. What does not go through that light says what it is between `//#ink` and `//#end` (grass, water, sky, painted people): such parts are there only while a look is on.

### Cameras: a second half that joins

A line `camera` in place of `game` makes a style that films the finished picture and leaves the light of the game alone. Its shader is `NAME.wgsl` with one function behind `//@shot`.
```
own slip=0.45 0 1 how far lines jump to the side
own strength=1 0 1 all of it at once
camera shader=tape bend=0 rate=0           # what is left out has the value of `style.camera_settings()`
still slip roll                            # settings that become 0 for players who want less motion (`ui.Access.reduced_motion`); a drawn look may say it too
strength slip bleed                        # what `strength` multiplies; without this line all settings that run from 0 to 1. At strength=0 the style is not put on at all
```
- **Several at once**, with a plus: `style: "cel line=3 + tape slip=0.3"`, in a scene one line `style art=…` below the other. First the drawn look, one at most, then the cameras in the order in which light meets them: lens (`fish-eye`), chip or tube, tape or film.
- `look_shot(q: Shot) -> vec3f` gets `uv`, `px`, `size`, `scale` (pixels for one of a picture 1080 high), `r` (0 in the middle, 1 in the corners) and `time`; `shot_c(uv)`, `shot_hard(uv)` and `shot_fine(uv)` read the picture, already bent. Colours are those **sent to the screen**, not light. `shot_grey`, `shot_dice`, `shot_drift` and `shot_bayer` help, and the `ink_…` helpers for both halves.
- `bend`, `rate`, `expose`, `follow`, `pace`, `most`, `glow`, `lamp`, `menus` are done by the engine. What the game writes on the screen lies over the cameras; `menus=1` in one of them films it too, but only by the cameras behind the last bent lens, for that would cut it off at the sides. So `fish-eye + tape menus=1` puts it on the tape, and `fish-eye menus=1` changes nothing.
- Through a bent lens `Kit.pointer`, `Kit.towards(x, y)` (pixel to direction) and `Kit.pixel_of(point)` (point of the world to pixel, for names over heads) still meet. `ray_at` and `View.project` know no lens. A camera with a low `rate` shows its last picture, so marks run ahead of it by up to one of those.
- A style may have both lines: then what stands before `//@shot` is the look and the rest its camera.
- **`grid=`, `swim=`, `texels=`** in a line `game` are for early consoles: corners jump on a raster of so many rows, patterns run without perspective, pictures on things show hard points. Things drawn by `gfx.Batch` follow: models, people, the ground of a scene. Grass, plants, houses of `town`, water and particles stand still.

| Camera | What it does | Worth trying |
| --- | --- | --- |
| `fish-eye` | a round, short lens with coloured rims | `bend=0.4`, `wide=1` keeps the middle as large as without it |
| `body-camera` | wide and bent, blown out, blocks and grain | `bend`, `burn`, `blocks` |
| `night-vision` | green tube with noise, rings round lamps and a lamp of its own on the camera | `hue=#ffffff`, `lamp=0`, `tube=0` |
| `tape` | slipping lines, bleeding colour, head noise at the lower edge; the date is for the game to write | `slip`, `roll`, `bleed`, `menus=1` |
| `old-phone` | light that blows out and settles late, stripes over lamps, mush in the dark | `pace`, `burn`, `rows=240` |
| `security-camera` | six pictures a second, few rows, nearly no colour | `rate=2`, `rows`, `pale` |
| `old-film` | dust, scratches, flicker, a picture that wanders in the gate | `flicker`, `weave`, `pale=0` for a film in colour |
| `early-console` | a drawn look with a camera of its own: takes the place of `cel`, and other cameras film it | `rows=360 grid=360`, `short=90`, `dither=0` |

**Light that wavers** stays under three flashes a second in all of them with every setting at its most (counted over ten seconds of `show_styles`: at most 1 over the whole picture and 2.5 in a sixteenth of it). In a camera of your own let brightness follow `shot_drift` with a pace of 5 or less, and name it in `still`.

**What cameras cost** at 1920x1080, GPU milliseconds a frame more than without a style (3.1 in the yard and 2.2 to 2.5 in the hall of `show_styles`), on the NVIDIA GB10:

| | yard | hall |
| --- | --- | --- |
| `fish-eye`, `security-camera` | 0.0 to 0.1 | 0.0 to 0.1 |
| `old-phone`, `old-film` | 0.1 to 0.2 | 0.0 to 0.2 |
| `tape`, `body-camera` | 0.2 | 0.2 |
| `night-vision`, its lamp too | 0.6 | 0.5 |
| `fish-eye + tape` | 0.2 to 0.3 | 0.3 |
| `early-console`, whose light is simpler | 0.7 less | 0.7 to 0.8 less |

The fastest of three turns in each of two runs, for other programs used the card too; middle values moved by up to 1.2 ms in the yard. `SHOW_TIMES` in `games/show_styles` measures it; without `BONES_TIMES=1` the cameras are left out of the sum. A slow camera is cheap because it films only now and then.

**Limits of cameras**: several players at one screen see without them. A strong lens makes the middle of the picture softer, for it is filmed smaller and made larger again. `expose`, `follow`, `pace`, `most` and `glow` change nothing over a drawn look, which has no exposure.

**What does not follow yet**: mirrors, the world seen from under water, held poses for what moves as whole parts (doors, wheels) and for `cloth.Drape`.
