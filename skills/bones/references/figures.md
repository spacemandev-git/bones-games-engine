# Figures for 2D games, from text

`puppet.figure(TEXT)` makes a figure of bones with painted pictures, a walk and clips. Code for games: [engine/puppet](../../../engine/puppet/README.md). A whole small example: "A 2D figure that walks and changes clothes" in `docs/RECIPES.md`.

Write the text in a file, then go round this circle until it looks right:

```sh
tools/bones puppet check keeper.txt                                      # what is wrong, by line; where every bone lies
tools/bones puppet show keeper.txt walk salute skins=guard out=build/keeper.png     # strips of clips as one picture: open it
```

```text
figure keeper
plan person tall=120 skin=#e9b18a
colours coat=#7a3b2e steel=#a9b8cc gold=#e0b050
hair tail colour=#3a2418
face eyes=#2c5a4a
tunic colour=coat trim=gold
trousers colour=#3c4458
boots colour=#4a3024
belt colour=#4a3024 trim=gold
bone feather head at=-12,-104 angle=-130 len=22 stiff=0.2     # it swings
shape feather blob at=-12,-104;-26,-114;-31,-126;-19,-118 colour=gold on=feather
skin guard
armour colour=steel trim=gold
cloak colour=#2c5a6c
sword colour=#d4deea trim=gold
skin night
lantern colour=#ffd070
move salute 1.4: 0 rest; 0.15 arm_n back 12; 0.4 over arm_n forward 60 elbow_n bend 70 say salute; 1.0 hold; 1.4 rest
```

Begin from a ready one when it is near: `puppet.recipe("fox")` gives its text (`knight fox dragon spider imp wolf`), all in `engine/puppet/figures.blood`.

## The language

One part on a line: `part [style] key=value …`. ` # ` begins a remark. Colours are `#rrggbb` or a name from `colours`. Sizes are shares: 1 is usual, 1.2 a fifth more. `tall` is the height in units of the world. The first style is taken when none stands there.

| First | What it takes |
|---|---|
| `figure NAME` | |
| `colours a=#… b=#…` | names for colours |
| `finish smooth\|pixel` | `detail` pixels of the picture for one unit (more is finer and larger), `line` width of the outline, `ink` its colour, `seed` |
| `gait` | `walk` `run` speeds in leg lengths a second, `tempo` below 1 is heavier, `bounce`, `swing`, `lean` in degrees |
| `plan person` | `tall head legs wide arms skin` |
| `plan beast` (four legs) | `tall long girth neck necks neck_up head snout legs tail tails tail_up`; `necks`, `tails` count bones, `…_up` are degrees |
| `plan bug` | `tall legs wide fat head knees`; `legs` is an even number from 4 to 12 |
| `skin NAME` | what follows is worn only with this skin; what stands before the first skin is always there |

| Person | Styles and own keys (besides `colour`, `trim`) |
|---|---|
| `hair` | `short long tail bun wild` |
| `face` `beard` | `eyes=` `brows=` |
| `shirt` `tunic` | `plain long`, `sleeves=` 0 to 1 |
| `trousers` `skirt` `belt` `boots` `gloves` `sleeves` `scarf` `pack` `hood` `crown` | |
| `cloak` | `long=` |
| `armour` | `full chest` |
| `helmet` | `open closed horned`, `plume=` a colour |
| `hat` | `wide point cap` |
| `sword` `axe` `spear` `staff` `bow` `lantern` | `long=`, `grip=` a colour |
| `shield` | `kite round`, `size=`, `letters=` up to three, which never stand mirrored |

| Beast and bug | Styles and own keys (besides `colour`) |
|---|---|
| `coat` | `belly socks back nose claws face` are colours, `stuff=fur` or `scales`; bug: `belly legs stuff` |
| `ears` | `pointed round long small`, `inner=` `tip=` |
| `tail` | `bushy tuft thin spade`, `tip=` a colour, `thick=` |
| `mane` `spikes` `beak` | `thick=`; `size=`; - |
| `horns` | `back straight ram`, `size=` |
| `wings` | `skin=` a colour, `size=` |
| `eyes` | `round slit`, `light=`; bug: `n=` how many |
| `pattern` | `stripes spots patches`; bug: `stripes spots cross` |

**Your own parts.** Places are `x,y` in units, 0,0 on the ground between the feet, y **down**, so a head lies at a negative y; the figure looks to the right. `check` lists where each bone is.

| Line | |
|---|---|
| `shape SLOT line\|stick\|oval\|blob\|plate at=x,y;x,y;…` | paints into a slot, or into a new one with `on=BONE[,BONE]`. `line`, `stick` take `x,y,r` with a radius, `oval` one point and `size=w,h angle=`. Also `colour to stuff melt round blur glow show`, and the words `mark` (no outline) and `letters` |
| `bone NAME PARENT at=x,y angle= len=` | a bone more; with `stiff=0.2` it swings, `weight=` pulls it down |
| `point NAME BONE x= y= angle=`, `hit NAME BONE r=` | for the game: a place, a hit shape |
| `bare SLOT …` | this skin takes away what lies there |

## Moves

`move NAME SECONDS [loop]: 0 rest; 0.3 head forward 18; 0.8 rest`. Each key is a second, then `PART WORD NUMBER`. What a key does not name stays as it was; `rest` lets go of everything. A move called `idle` or `attack` takes the place of the ready one.

- **Parts**: `hips chest neck head jaw arm_n arm_f arms elbow_n elbow_f elbows hand_n foot_n feet tail wings all`, or any bone. `_n` is near to us, `_f` far.
- **Words**: `forward back up down` (degrees, towards where its end goes; for `hips`, `feet`, `all` a way in hundredths of the leg), `bend turn lean stretch grow tip`.
- **Between keys**: soft by itself; `snap` hits the key at full speed (a blow), `over` shoots past and comes back (a halt), `line`.
- **Also**: `say WORD` (an event for the game), `show SLOT PICTURE`, `hold`.

**What makes a move good**: first a small movement the other way (0.1 to 0.2 s), then the blow with `snap` in 0.05 to 0.1 s, then `hold` for a moment, then a slow way back. Hips go first, then chest and arm; hands, heads and tails come a little late by themselves. Bend the knees with `hips down`: the feet stay by themselves. Tails, hair and cloaks need no keys.
