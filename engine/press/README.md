# press

Compressed textures on the graphics card: an encoder in WGSL that packs textures while a game starts, and KTX2 files made ahead, sent as they are.
Blocks take a quarter of the memory of RGBA8 (BC4: an eighth of its own, half of one plain channel), and the card reads them at full speed.

```blood
let f = gfx.Frame.new()
f.pack_textures()                        // right after: batches, trees, towns and ground now keep their textures in blocks
```

That is all a game needs, and in builds that can read models maps of 1024 and more are packed without it. Desktops get BC7, phones and Apple devices ASTC 4x4; on older phones, which have neither, the call does nothing. `app.packs()` is true with `BONES_PACK=1`, and the demos ask it. Alone:

```blood
let p = press.Press.new([rhi.Format.BC7])                                              // what to compile now; others compile when first used
let small = p.swap(press.Load { from: tex, srgb: true, w, h, mips }, .Colour)          // the packed twin; `tex` is gone. `twin` keeps both
let after = press.Scraps {}
p.record(mut c, mut after, load, .Data, rhi.Format.BC7, to, layer)                     // among other commands; `after.destroy()` after the submit
let (tex, k) = press.open_ktx2(bytes)?                                                 // a file with its mips, layers or cube sides
press.family(rhi.caps())                                                               // "bc", "astc", "etc2" or "": which files to load
```

## Which format

By what a texture holds, never picture by picture.

| Kind | Desktops, made at the start | Desktops, from files | Phones, made at the start | Phones, from files | Why |
| --- | --- | --- | --- | --- | --- |
| `Colour`, `Cutout` | BC7 | BC7 | ASTC 4x4 | ASTC 4x4, else ETC2 | BC1 shows bands on slopes and loses 11 dB |
| `Data`: occlusion, roughness, metal | BC7 | BC7 | ASTC 4x4 | ASTC 4x4, else ETC2 | in BC1 the channels pull at each other |
| `Normal` | BC7 in batches, BC5 alone | BC7 in models, BC5 alone | ASTC 4x4 | ASTC 4x4, else EAC RG11 | see below |
| `Mask` | BC4 | BC4 | plain R8, as small | ASTC 4x4, else EAC R11 | |
| `Light`, for skies | BC6H | BC6H, by `blocks.encode_bc6h` | plain | plain | |
| Letters and pictures of `ui`, relief, height and lookup tables | plain | plain | plain | plain | small letters and exact numbers do not bear blocks |

BC5 is closer for normals, but the shader then works out z, and with it goes the shortened length of a mean normal, by which far bumpy surfaces look
rough. So batches keep all three numbers. BC5 needs `z = sqrt(1 - x * x - y * y)`, and so does ASTC that the card makes of `Kind.Normal`; ASTC as `blocks` makes it of `Kind.Normal` keeps y in opacity, and the file says so (`Ktx.y_in_alpha`).
ASTC 6x6 is smaller still, but WebGPU wants sides that are multiples of 6, which 256, 512 and 1024 are not.

## Numbers

Measured on an integrated graphics card with 20 processor cores, both busy with other work (load 20 to 105), so times are the least of 2 to 13 runs, with the
median behind it. "Before" is the engine without this package. ASTC saves the same as BC7, to the byte. Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games).

| Demo | Texture memory at 1920x1080 before, off, on | First frame before, off, on, in s | Scene on the card at 960x540, in ms | Picture on against off |
| --- | --- | --- | --- | --- |
| `show_neon` | 325, 325, 325 MB | 8.2 (8.5), 5.8 (8.9), 8.6 (9.7) | 1.15, 1.27, 1.21 | the same |
| `show_ruins` | 444, 444, 371 MB | 3.3 (12.5), 6.2 (8.5), 2.7 (9.4) | 1.33, 1.33, 1.34 | 51.7 dB, ASTC 51.4 |
| `show_jungle` | 756, 756, 404 MB | 2.8 (4.2), 1.7 (3.0), 1.6 (4.4) until built | 0.79, 0.79, 0.73 | 36 to 38 dB, ASTC 35 to 37 |
| `town_demo` | 308, 308, 288 MB | 1.3 (4.9), 3.0 (4.5), 1.6 (3.5) | 0.98, 0.99, 0.97 | 50.9 dB, ASTC 50.3 |
| `mat_demo` | 735, 735, 395 MB | 1.0 (7.2), 1.1 (7.0), 1.2 (7.5) | 1.31, 1.31, 1.29 | 43.3 dB, ASTC 41.7 |
| `start_third` | 406, 406, 406 MB | 7.6 (8.9), 9.8 (11.7), 11.5 (13.7) | 1.64, 1.64, 1.65 | the same |

Off, all six draw the same picture as before, bit for bit. In `show_neon` and `start_third` nearly all of the memory is shadow maps and the picture itself.
What goes from the processor to the card stays the same, 0 to 98 MB: textures are made or sent plain and packed there. Files made ahead send a quarter.

Closeness over the 66 materials of `mat` at 256 texels a side, in decibels, `Effort.Quick`:

| | BC7 | ASTC 4x4 | BC1 | BC5 |
| --- | --- | --- | --- | --- |
| Colour | 50.2 | 51.5 | 39.2 | |
| Occlusion, roughness, metal | 47.7 | 49.7 | 39.6 | |
| Normals | 43.6 | 43.3 | | 50.7 |

Eight squares of 1024 with all mips take 30 ms or less in BC7, 80 in ASTC, 5 in BC5 or BC1. Compiling the encoder takes 0.1 s, on a busy computer up to 0.7.

**It is off by default**, because of that compiling and because a start then waits for the card: the jungle's own steps take as long as
before, but its loading screen stood 0.2 to 0.5 s longer on a card that was busy with other work. Turn it on wherever textures count, on phones above all:
no difference was found by eye, and a frame costs the same.

## How it is known to be right

`games/press_test` unpacks random bits and pictures with the decoders of `engine/blocks` and on the card. BC7 and BC6H agree exactly, BC1 and BC3 to 2 of
255, BC4 and BC5 to 1.3, ASTC to 1, ETC2 and EAC to 0.5: cards may round.
[`press_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/press_demo) of v0.4.0 shows every kind in every format, enlarged, and prints the table of the 66 materials.

## Limits

- The encoder on the card writes BC and ASTC 4x4, not ETC2: on phones without ASTC, textures made at the start (`mat`, trees, towns) stay plain. No phone was at hand; ASTC was tried on a card that has it, natively and in Chromium.
- `gfx.Batch` keeps the blocks of a model as they are when all maps of a material are square, 128 to 2048 a side, equal in size and complete with mips, in BC7 or ASTC 4x4. Others,
  and ETC2 always, unfold into plain layers and save no memory; where rays are traced in hardware, that goes for all unless `pack_textures` is on.
- BC7 uses modes 1 and 6 for colour, mode 5 besides them where opacity or one channel goes its own way. ASTC has a weight for each texel, and one line, two lines, or a line and a channel apart. Grass, lava and granite come out worst (35 to 41 dB), and among normals rock, bark and moss.
- Nothing streams, and nothing made at the start is kept on disk. The slow part of a start is baking, not packing; a cache would have to hold the baked texture.

Written from the Khronos Data Format Specification 1.3 and the KTX 2.0 specification.
