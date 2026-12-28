# blocks

Compressed textures on the processor: encoders and decoders for BC1, 3, 4, 5, 6H and 7 (desktops), ETC2, EAC and ASTC 4x4, 6x6 and 8x8 (phones and
Apple devices), and KTX2 files with all of them. [press](../press/README.md) packs on the graphics card and shows such files. No graphics card here, no services but `Tasks`. The same bytes natively, in wasm, and for any number of threads.

```
let c = blocks.cook(rgba, w, h, blocks.Family.Bc.format(.Color), .Color, .Fine)?   // with all mips, made right for the kind
let file = c.texture.write()?; c.closeness                     // a KTX2 file, and how many dB it is from the picture
let b = blocks.encode_astc(rgba, w, h, 6, .Color, .Quick)?     // blocks of 4, 6 or 8 pixels a side
let e = blocks.encode_etc2(rgba, w, h, .Normal, .Fine)?        // the kind picks ETC2 RGB, RGBA, EAC R11 or RG11
let d = blocks.encode_bc7(rgba, w, h, .Data, .Fine)?           // bc1, bc3, bc4, bc5 alike; encode_bc6h takes light as floats
b.format; b.srgb; b.data                                       // what a texture upload wants
let rgba = b.decode_strict()?                                  // fails with the block and the reason; decode() makes it magenta
let file = blocks.Ktx.new([b, half, quarter])?.write()?        // levels, the largest first
let k = blocks.read_ktx2(file)?                                // arrays and cubes too: k.picture(level, layer, side)
```

`Family` (`Bc`, `Astc`, `Etc2`) names what a card has and picks the format for a kind; `press.family(rhi.caps())` says which one is at hand.
From a terminal: `tools/assets.sh texture IN OUT bc|astc|etc2` packs a picture, or every texture of a model. A model's blocks are made to pack well (`cook(…, thrift: 8.0)`): a quarter to a third less to download, at 41 to 46 decibels.

| Kind | For | ETC2/EAC | In the shader |
| --- | --- | --- | --- |
| `Color` | sRGB colour | ETC2 RGB, 4 bits a pixel | red, green, blue |
| `ColorAlpha` | sRGB colour with opacity | ETC2 RGBA, 8 bits | alpha is linear |
| `Data` | occlusion, roughness, metal | ETC2 RGB, 4 bits | linear |
| `Normal` | x and y in red and green | EAC RG11, 8 bits | EAC: `.rg`; BC5 too; **ASTC: `.ra`**, see `Format.normal_y_in_alpha` |
| `Mask` | one channel, from red | EAC R11, 4 bits | red |

ASTC takes 8, 3.6 or 2 bits a pixel for every kind. Pixels are RGBA, 8 bits each; blocks that hang over a border repeat its last pixels.

## Numbers

PSNR in dB, quick / fine, 512 x 512, made by `mat` or drawn. `build/blocks_test quality DIR` prints them all and puts enlarged pieces side by side.

| Picture | ETC2, EAC | ASTC 4x4 | ASTC 6x6 | ASTC 8x8 |
| --- | --- | --- | --- | --- |
| brick | 39.1 / 40.1 | 49.3 / 50.5 | 42.7 / 43.9 | 39.1 / 40.2 |
| skin | 46.5 / 46.9 | 56.6 / 58.2 | 51.7 / 53.8 | 50.1 / 51.2 |
| neon letters | 32.1 / 33.2 | 43.3 / 45.9 | 34.8 / 38.2 | 31.5 / 34.6 |
| neon letters, opacity | 33.2 / 34.3 | 39.7 / 41.3 | 32.8 / 34.5 | 29.7 / 31.7 |
| sky | 49.9 / 50.2 | 62.5 / 68.2 | 60.7 / 64.9 | 59.2 / 63.6 |
| brick, data | 33.8 / 34.3 | 48.1 / 48.7 | 38.8 / 39.7 | 33.1 / 34.8 |
| brick, normals | 41.2 / 42.0 | 40.1 / 40.6 | 32.6 / 33.3 | 29.1 / 29.8 |
| brick, roughness | 53.1 / 59.9 | 99 / 99 | 60.8 / 62.0 | 54.8 / 55.1 |

Processor time on one thread of a cloud x86 server, 1024 x 1024, quick: ETC2 and EAC 20 to 54 ms, ASTC 18 to 192 ms (smooth pictures are cheap).
Rows of blocks are shared out over all threads, so six cores should need 3 to 9 and 3 to 32 ms. That is reckoned, one thread divided by six, not timed.
Fine takes 0.1 to 1 s on one thread for ETC2 and EAC, 0.2 to 4 s for ASTC, reckoned from 512 x 512.
A call costs little beside its pixels: a picture of 4 x 4 in ASTC takes under 0.01, 0.05 and 0.11 ms quick with blocks of 4, 6 and 8, and up to 0.6 ms fine.

- Normals: take EAC RG11 where there is a choice. ASTC 4x4 is 1 dB behind at the same size.
- ASTC 8x8 quick breaks up the ends of thin bright lines; use fine, or 6x6. ETC2 leaves dark specks beside them at both levels.
- Smooth slopes: no block edges seen with ASTC. ETC2 has faint patches one level apart, also at fine: its colours have 6 or 7 bits.

BC, on the processor, 240 x 240, fine: BC7 bark 52.2, skin 52.9, neon letters 51.3, rust data 46.7, brick normals 36.9; BC5 brick normals 41.4;
BC1 bark 41.0, skin 43.8, neon letters 36.8 (its slopes show bands).

## How it is known to be right

`games/press_test` compares every decoder with a graphics card, on pictures and on random bits: ASTC at most 1 of 255 apart, ETC2 and EAC 0.5,
BC1 and BC3 2, BC4 and BC5 1.3, BC7 and BC6H exact.
The tests hold blocks made for them, in every mode of ETC2, with pixels worked out apart from this code. The examples of the specification were tried
too and came out right, as did the descriptions in KTX2 files of Khronos' tools. `node games/blocks_test/against.mjs` fetches the ASTC test pictures of
Arm and Google (Apache-2.0, not kept here) and compares: Arm's exactly, Google's nine with no value more than 1 off. Those use every grid of weights
from 2x3 to 8x8, all twelve ranges, one to four parts and two planes. `games/fuzz` breaks files and blocks; `node games/blocks_test/same.mjs` compares threads and wasm.

## Limits

- The ASTC encoder uses one or two parts, not three or four, and stores ends directly. The decoder knows all of LDR.
- HDR ASTC, signed EAC and ETC2 with one bit of alpha are refused, as are blocks of other sizes and volumes.
- BC7 is made in modes 1, 5 and 6, BC6H in one part and without sign; the decoder knows all modes. BC2 is not known.
- No supercompression (Zstandard, BasisLZ, Basis Universal): such files are refused, with what to do instead.

Written from the Khronos Data Format Specification 1.3 and the KTX 2.0 specification.
