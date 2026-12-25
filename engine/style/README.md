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
