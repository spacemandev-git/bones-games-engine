# What a web game carries

Baseline at `7c29b83ab`, Blood 0.0.24. WebGPU in Chromium on Linux arm64 at a 1920 × 1080 viewport with the games’ own resolution scaling, one Wasm thread, the game on the page, early picture off. For the empty kit, `tools/bones new wempty --empty --kind third` still makes a hero and a world. The gfx game opens an app and a default frame, draws empty shadow, opaque and late passes and finishes the frame. It has no kit, UI or game assets.

## First minute

Bytes on disk and after compressing each response separately with gzip 9 or Brotli 11. The page total counts each requested file once including HTML. It leaves out response headers, source maps, a missing favicon and files the browser did not request. Compression is reproducible offline, and the server decides which encoding travels. The script pressed Enter and held W after the first ten pictures. An instrumented copy of each Wasm function marked its first entry. The sizes below come from the original binaries.

| Page | Plain | gzip | Brotli | Frames | Functions entered | Bytes of functions entered | Bytes of all functions |
|---|---|---|---|---|---|---|---|
| Empty third-person kit | 6024965 | 2398843 | 1784753 | 2934 | 1537 | 1870082 | 5001371 |
| start_third | 8227180 | 3286400 | 2428107 | 3396 | 3273 | 4328854 | 6977595 |
| start_tiles | 2188882 | 852828 | 663732 | 3454 | 709 | 831155 | 1476420 |
| gfx only | 735616 | 265832 | 219807 | 3517 | 211 | 217315 | 417500 |

### What the host ran

A second pass used Chromium precise block coverage on the original pages. The positions count UTF-16 code units. The shader column sums source lengths handed to WebGPU, including generated variants and reused fragments. A module reaching the device need not draw. The pages kept the default sans and bold faces for UI and player text. The file list distinguishes which extra faces were requested.

| Page | Host length | Host covered | Shader modules | Shader source length |
|---|---|---|---|---|
| Empty third-person kit | 125071 | 62456 | 86 | 1073491 |
| start_third | 125070 | 63797 | 87 | 1070367 |
| start_tiles | 125070 | 55843 | 11 | 24020 |
| gfx only | 125058 | 54260 | 23 | 55766 |

### Files actually requested

| Page | File | Plain | gzip | Brotli |
|---|---|---|---|---|
| Empty third-person kit | game.wasm | 5852616 | 2330012 | 1724411 |
| Empty third-person kit | host.js | 125078 | 43700 | 38223 |
| Empty third-person kit | index.html | 5544 | 2936 | 2355 |
| Empty third-person kit | world.scene | 1111 | 614 | 524 |
| Empty third-person kit | fonts/bubble.ttf | 40616 | 21581 | 19240 |
| start_third | barrel.txt | 1016 | 522 | 481 |
| start_third | crate.txt | 541 | 307 | 299 |
| start_third | flowers.txt | 435 | 268 | 245 |
| start_third | game.wasm | 7996283 | 3184869 | 2338414 |
| start_third | grass.txt | 266 | 210 | 191 |
| start_third | host.js | 125077 | 43701 | 38190 |
| start_third | index.html | 5544 | 2936 | 2358 |
| start_third | tree.txt | 436 | 276 | 260 |
| start_third | village.scene | 3934 | 1632 | 1388 |
| start_third | village.scene.baked | 62992 | 35633 | 31083 |
| start_third | well.txt | 2621 | 1108 | 1033 |
| start_third | windmill.txt | 3283 | 1377 | 1248 |
| start_third | fonts/paper.ttf | 24752 | 13561 | 12917 |
| start_tiles | game.wasm | 2016645 | 783654 | 603110 |
| start_tiles | host.js | 125077 | 43700 | 38213 |
| start_tiles | index.html | 5544 | 2935 | 2354 |
| start_tiles | fonts/comic.ttf | 41616 | 22539 | 20055 |
| gfx only | game.wasm | 605007 | 219202 | 179243 |
| gfx only | host.js | 125065 | 43695 | 38206 |
| gfx only | index.html | 5544 | 2935 | 2358 |

There were no separate pictures in these four downloads. The extra fonts left in the folder cost nothing until requested. Shader text and the two default faces below are in the Wasm bytes above. A WebGL2 fallback would also fetch its adapter and shader translator.

### Inside game.wasm

Each cell gives plain / gzip bytes for the named data alone. Compressed parts do not add up to the whole. The linker map locates read-only data, and the same classifier as `tools/wasm/lean.mjs` separates WGSL strings from other text. Face totals include eight bytes of framing per embedded font. Tables include other binary constants. Section headers, alignment and linker bookkeeping stay in the file totals.

| Page | WGSL | Faces | Tables | Other strings |
|---|---|---|---|---|
| Empty third-person kit | 427146 / 110793 | 129752 / 64944 | 91824 / 45861 | 188058 / 65219 |
| start_third | 427146 / 110793 | 129752 / 64944 | 174164 / 61850 | 267843 / 92790 |
| start_tiles | 306816 / 78630 | 129752 / 64944 | 56965 / 33808 | 39891 / 13910 |
| gfx only | 157570 / 35771 | 0 / 0 | 24981 / 17274 | 1655 / 1054 |

### Functions by package

Each cell gives plain bytes / gzip bytes / plain bytes in functions entered. It counts a whole function once even if only one branch ran. The package is that of the function left after inlining. Runtime includes unnamed helpers. Missing packages have no functions of their own in the binary.

| Package | Empty third-person kit | start_third | start_tiles | gfx only |
|---|---|---|---|---|
| figure | 122768 / 51904 / 0 | 1495843 / 610567 / 823408 | – | – |
| model | 806265 / 345273 / 0 | 808731 / 346699 / 475692 | – | – |
| std | 396454 / 134665 / 153434 | 420572 / 140042 / 206344 | 202840 / 75126 / 94501 | 127884 / 45332 / 43379 |
| gfx | 449566 / 193825 / 220826 | 449467 / 193908 / 255511 | 54354 / 21963 / 25675 | 191235 / 79388 / 110780 |
| ui | 335957 / 144403 / 160074 | 337199 / 144968 / 174867 | 339303 / 145107 / 198107 | – |
| mixer | 281980 / 120999 / 136677 | 282226 / 121160 / 214692 | 280635 / 119739 / 203565 | – |
| kit | 340012 / 147013 / 230669 | 378263 / 164188 / 299999 | 71378 / 31453 / 51135 | – |
| runtime | 265443 / 50820 / 40217 | 327761 / 67388 / 106246 | 118895 / 24794 / 18868 | 18629 / 5628 / 6504 |
| scene | 311853 / 129068 / 129337 | 311924 / 129251 / 195825 | – | – |
| phys | 289381 / 127631 / 136394 | 289566 / 127715 / 228145 | – | – |
| anim | 225845 / 95737 / 165409 | 332538 / 139120 / 234651 | – | – |
| vfx | 210214 / 83205 / 47965 | 212018 / 84210 / 190035 | 38514 / 16888 / 18435 | – |
| town | 772 / 553 / 0 | 351255 / 142658 / 300251 | – | – |
| mat | 173368 / 67327 / 100758 | 173352 / 67405 / 100746 | – | – |
| nav | 117340 / 49379 / 88633 | 162670 / 70046 / 138766 | – | – |
| agent | 88565 / 33540 / 15306 | 90190 / 34134 / 16175 | 87901 / 33025 / 15106 | – |
| geo | 98212 / 39934 / 21644 | 98376 / 40056 / 58891 | 3117 / 1499 / 3117 | – |
| app | 53076 / 20548 / 43530 | 54439 / 20772 / 42598 | 49072 / 19547 / 37234 | 19186 / 8121 / 13022 |
| sky | 71634 / 27778 / 67147 | 71785 / 27834 / 67298 | 31016 / 11670 / 0 | – |
| math | 41744 / 15933 / 16640 | 40833 / 15573 / 28023 | 2198 / 1152 / 1604 | 25816 / 9746 / 13500 |
| fewer | 52379 / 20245 / 0 | 52379 / 20252 / 50435 | – | – |
| rhi | 26587 / 11918 / 22363 | 26601 / 11923 / 22647 | 22719 / 10078 / 19960 | 24665 / 10898 / 23566 |
| seq | 41269 / 19036 / 25711 | 41656 / 19214 / 25709 | 10776 / 5179 / 7613 | – |
| input | 29048 / 12406 / 9981 | 29048 / 12424 / 9981 | 28895 / 12334 / 9305 | 5334 / 1801 / 5121 |
| vehicle | 76903 / 29247 / 0 | – | – | – |
| logic | 21734 / 9180 / 16337 | 22491 / 9283 / 16661 | 21759 / 9143 / 17708 | – |
| sprite | – | – | 60438 / 26669 / 58256 | – |
| kept | 19104 / 6109 / 8015 | 27576 / 7623 / 17969 | – | – |
| start_tiles | – | – | 46375 / 19868 / 46375 | – |
| sorting | 14840 / 3246 / 6300 | 17153 / 3664 / 11656 | 5040 / 2149 / 4152 | 3961 / 1718 / 653 |
| press | 13789 / 6324 / 226 | 13665 / 5985 / 226 | – | – |
| start_third | – | 26938 / 10433 / 6314 | – | – |
| style | 9054 / 3601 / 0 | 9054 / 3604 / 722 | – | – |
| par | 6208 / 1155 / 2683 | 7583 / 1361 / 5788 | 434 / 224 / 434 | – |
| gltf | 3467 / 1802 / 0 | 3467 / 1800 / 0 | – | – |
| organ | – | 5659 / 2796 / 0 | – | – |
| live | 2527 / 1501 / 793 | 2531 / 1507 / 797 | – | – |
| wempty | 2958 / 1644 / 2958 | – | – | – |
| cast | – | 1709 / 1028 / 1709 | – | – |
| episode | 567 / 384 / 0 | 567 / 385 / 0 | 567 / 384 / 0 | – |
| wgfx | – | – | – | 790 / 562 / 790 |
| held | 304 / 234 / 55 | 326 / 234 / 77 | 10 / 27 / 5 | – |
| lines | 184 / 160 / 0 | 184 / 160 / 0 | 184 / 160 / 0 | – |

### Largest functions and data

#### Empty third-person kit

| Function | Plain | gzip | Entered |
|---|---|---|---|
| model.Builder.make | 33611 | 12685 | no |
| anim.HumanDesc.make | 32539 | 13480 | yes |
| figure_cast.Actor.finish | 22130 | 9122 | no |
| figure_cast.Drape.tick | 21601 | 9223 | no |
| scene.Doc.apply_one | 21174 | 9076 | no |
| gfx.Frame.begin | 21147 | 9057 | yes |
| kit.Level.spawn | 17926 | 7643 | yes |
| model.Builder.copies | 16975 | 7298 | no |
| sky.Sky.prepare | 16748 | 5895 | yes |
| scene.parse_rule | 16399 | 6747 | no |

| Constant or start of text | Plain | gzip |
|---|---|---|
| WGSL · scene prelude | 80482 | 17829 |
| Bold face | 65020 | 32576 |
| Sans face | 64732 | 32604 |
| Material names and descriptions | 34188 | 11622 |
| WGSL · `@group(0) @binding(0) var<uniform> U: array<vec4u` | 25735 | 7470 |
| WGSL · batch materials | 20375 | 5841 |
| WGSL · `@group(1) @binding(1) var trans: texture_2d<f32>;` | 14650 | 4735 |
| WGSL · `const LIGHT_LOW = 0.35; const LIGHT_HIGH = 0.8; c` | 12939 | 3505 |
| `.u_69fdded3b2485fd` | 12296 | 5501 |
| WGSL · particle definitions | 12028 | 3573 |

#### start_third

| Function | Plain | gzip | Entered |
|---|---|---|---|
| town.part_pen | 52683 | 16985 | yes |
| figure_cast.Job.build | 45111 | 15251 | yes |
| figure_cast.Job.build_folk | 35652 | 12695 | yes |
| model.Builder.make | 33959 | 12883 | yes |
| anim.HumanDesc.make | 32539 | 13490 | no |
| figure_cast.Sculpt.folk_tool | 24850 | 10655 | yes |
| figure_cast.Job.build_gear | 23121 | 8120 | yes |
| figure_cast.Job.build_facet | 22359 | 7774 | yes |
| figure_cast.Actor.finish | 22155 | 9101 | yes |
| figure_cast.Drape.tick | 21601 | 9224 | yes |

| Constant or start of text | Plain | gzip |
|---|---|---|
| WGSL · scene prelude | 80482 | 17829 |
| Bold face | 65020 | 32576 |
| Sans face | 64732 | 32604 |
| Material names and descriptions | 34188 | 11622 |
| WGSL · `@group(0) @binding(0) var<uniform> U: array<vec4u` | 25735 | 7470 |
| WGSL · batch materials | 20375 | 5841 |
| WGSL · `@group(1) @binding(1) var trans: texture_2d<f32>;` | 14650 | 4735 |
| WGSL · `const LIGHT_LOW = 0.35; const LIGHT_HIGH = 0.8; c` | 12939 | 3505 |
| `qconst_val_38abca5` | 12816 | 1672 |
| `.u_69fdded3b2485fd` | 12296 | 5501 |

#### start_tiles

| Function | Plain | gzip | Entered |
|---|---|---|---|
| mixer.Mixer.block | 28075 | 9810 | yes |
| agent.Agent.request | 15716 | 5850 | no |
| std.json.push_str_bytes_with | 14026 | 3930 | no |
| ui.Ui.check | 13896 | 5670 | no |
| kit.Kit.begin | 13007 | 5726 | yes |
| gfx.Frame.bare | 12717 | 4518 | yes |
| ui.Canvas.icon | 12230 | 4477 | yes |
| sprite.Painter.draw | 11738 | 4985 | yes |
| mixer.Verb.turn | 11692 | 3171 | yes |
| sky.Sky.new | 10976 | 4409 | no |

| Constant or start of text | Plain | gzip |
|---|---|---|
| WGSL · scene prelude | 80482 | 17829 |
| Bold face | 65020 | 32576 |
| Sans face | 64732 | 32604 |
| WGSL · batch materials | 20375 | 5841 |
| WGSL · `@group(1) @binding(1) var trans: texture_2d<f32>;` | 14650 | 4735 |
| WGSL · particle definitions | 12028 | 3573 |
| WGSL · `@group(1) @binding(1) var trans: texture_2d<f32>;` | 11484 | 3646 |
| WGSL · post-processing copies | 11342 | 3314 |
| `qconst_val_3cd0454` | 9920 | 9627 |
| WGSL · UI items | 9579 | 3289 |

#### gfx only

| Function | Plain | gzip | Entered |
|---|---|---|---|
| gfx.Frame.begin | 15867 | 6558 | yes |
| gfx.Frame.bare | 12716 | 4512 | yes |
| math.Mat4.try_inverse | 9579 | 3808 | yes |
| gfx.Frame.finish | 7216 | 3262 | yes |
| gfx.Frame.know | 7070 | 3149 | no |
| rhi.wanted | 6160 | 2908 | yes |
| std.num.parse_f64 | 5500 | 2085 | no |
| std.text.split | 5224 | 1910 | yes |
| app.scripted | 5029 | 1663 | no |
| gfx.Chain.resize | 4927 | 2167 | yes |

| Constant or start of text | Plain | gzip |
|---|---|---|
| WGSL · scene prelude | 80482 | 17829 |
| WGSL · `const LIGHT_LOW = 0.35; const LIGHT_HIGH = 0.8; c` | 12939 | 3505 |
| `.u_69fdded3b2485fd` | 12296 | 5501 |
| WGSL · post-processing copies | 11342 | 3314 |
| WGSL · `struct Ask { now: mat4x4f, back: mat4x4f, before:` | 9194 | 2735 |
| WGSL · post-processing look | 5905 | 1823 |
| `qconst_val_3caa2a6` | 5352 | 5140 |
| `qconst_val_3cfc2f9` | 5352 | 5358 |

## Page and card at 1080p

A separate trace logged WebGPU allocations and explicit destruction for a minute from navigation, without input. The last two scenes use `stress` at `c8b8e59dbc` with `N=1000`. MB means 1,000,000 bytes. The card total uses buffer sizes and texture dimensions, samples, layers, format widths and mip levels, including small allocations. It excludes driver padding, the presentation chain and browser internals. Peak is the highest live sum. Wasm is the linear memory size. JS and embedder are the used heaps reported by Chromium. None is a process memory reading. The probes themselves use some JS memory.

| Scene | Frames | Card MB | Peak MB | Wasm MB | JS MB | Embedder MB |
|---|---|---|---|---|---|---|
| show_isle | 3459 | 289.61 | 316.97 | 46.07 | 7.03 | 8.31 |
| show_players | 2916 | 349.87 | 456.21 | 44.11 | 14.70 | 2.39 |
| show_worlds | 3446 | 463.72 | 530.53 | 78.84 | 13.84 | 4.28 |
| kinds | 3498 | 253.71 | 253.71 | 32.11 | 4.88 | 1.90 |
| glass | 3516 | 238.80 | 238.81 | 2.16 | 5.79 | 4.27 |

## Player builds after the changes

The table compares `7c29b83ab` with the one-thread player builds from `c3aac73ab`, in bytes of `game.wasm`. The latter includes `exchange/join/0.8` at `8b60a16b9`. Files sent alongside the Wasm are counted separately.

| Page | Wasm | gzip 9 | Brotli 11 | Brotli saved |
|---|---|---|---|---|
| starter | 5653231 → 5654531 | 2226518 → 2226969 | 1661260 → 1662238 | -978 |
| start_blocks | 5092344 → 4980850 | 2021139 → 1974742 | 1492322 → 1462510 | 29812 |
| start_boat | 3873224 → 3761691 | 1472600 → 1425289 | 1106637 → 1076833 | 29804 |
| start_click | 7578626 → 7469476 | 3016582 → 2968941 | 2215409 → 2185100 | 30309 |
| start_coop | 12112046 → 12025474 | 4774762 → 4743309 | 3458980 → 3436227 | 22753 |
| start_first | 7198503 → 7089320 | 2866823 → 2821460 | 2106964 → 2077236 | 29728 |
| start_flight | 3874054 → 3762550 | 1474519 → 1427072 | 1108260 → 1077962 | 30298 |
| start_party | 8773804 → 8664569 | 3474470 → 3427681 | 2539592 → 2513674 | 25918 |
| start_platform | 2494007 → 2014530 | 985576 → 831689 | 758855 → 642245 | 116610 |
| start_race | 3956976 → 3845440 | 1504365 → 1458888 | 1131757 → 1100744 | 31013 |
| start_rogue | 2422313 → 2112383 | 970531 → 871083 | 749405 → 671952 | 77453 |
| start_side | 7173485 → 7064319 | 2862265 → 2816109 | 2102585 → 2073764 | 28821 |
| start_split | 7907189 → 7797998 | 3148218 → 3103631 | 2312295 → 2281984 | 30311 |
| start_third | 7996283 → 7887130 | 3184869 → 3138442 | 2338414 → 2308514 | 29900 |
| start_tiles | 2016645 → 1537338 | 783654 → 630779 | 603110 → 487067 | 116043 |
| start_top | 11326411 → 11222410 | 4503003 → 4468424 | 3270974 → 3248205 | 22769 |
| start_world | 11379521 → 11276823 | 4519467 → 4486260 | 3287310 → 3264744 | 22566 |

### Other games and probes

| Page | Wasm | gzip 9 | Brotli 11 | Brotli saved |
|---|---|---|---|---|
| Empty third-person kit | 5852616 → 5743477 | 2330012 → 2283784 | 1724411 → 1694485 | 29926 |
| gfx only | 605007 → 605417 | 219202 → 219401 | 179243 → 179620 | -377 |
| show_isle | 2540596 → 2426335 | 957549 → 910793 | 732338 → 702071 | 30267 |
| show_players | 7468661 → 7425741 | 2958633 → 2941834 | 2171531 → 2160442 | 11089 |
| show_worlds | 3188294 → 3076207 | 1237056 → 1190313 | 939001 → 908105 | 30896 |
| stress | 1867942 → 1869208 | 714075 → 714818 | 556814 → 557595 | -781 |

### Cost of the same set of first-minute files

| Page | All files | gzip 9 | Brotli 11 |
|---|---|---|---|
| Empty third-person kit | 6024965 → 5917161 | 2398843 → 2353080 | 1784753 → 1755216 |
| start_third | 8227180 → 8119367 | 3286400 → 3240437 | 2428107 → 2398695 |
| start_tiles | 2188882 → 1710915 | 852828 → 700419 | 663732 → 548158 |
| gfx only | 735616 → 737359 | 265832 → 266494 | 219807 → 220585 |

### Holding resolution still

During the first run, automatic quality drew `show_players` at 1344 × 756 inside the 1080p page. On the repeat it chose 1920 × 1080. For a comparison at the same resolution the three shows ran again with `BONES_QUALITY=2`. The two stress scenes already draw at 1920 × 1080. These are MB at 60 seconds, before → after. The peak includes the time before the game starts.

| Scene | Live card | Peak card | Wasm | JS | Embedder | Card saved |
|---|---|---|---|---|---|---|
| show_isle | 289.61 → 260.99 | 289.61 → 260.99 | 46.60 → 46.79 | 7.33 → 6.66 | 6.75 → 4.67 | 28.62 |
| show_players | 440.80 → 414.95 | 440.80 → 414.95 | 44.76 → 44.76 | 19.73 → 14.30 | 11.24 → 2.83 | 25.86 |
| show_worlds | 463.72 → 460.96 | 504.17 → 501.41 | 78.84 → 78.84 | 14.25 → 17.06 | 1.46 → 13.59 | 2.76 |
| kinds | 253.71 → 223.70 | 253.71 → 223.70 | 32.11 → 32.11 | 4.88 → 5.50 | 1.90 → 1.85 | 30.00 |
| glass | 238.80 → 208.79 | 238.81 → 208.80 | 2.16 → 2.16 | 5.79 → 6.23 | 4.27 → 4.54 | 30.00 |

The unused opaque copy costs 22,096,320 bytes. A grid for lights costs 3,760,128. Two half-size targets for occlusion cost 4,147,200 together. The blur pyramid under a frosted panel costs 2,762,400. The panes of `glass` use alpha blending and never ask for the opaque copy. The buffers that `show_worlds` prepares for the next view stay available. A minute with no consumer does not guarantee the next view will skip them.

In the smaller flat build the GPU allocations for `start_tiles` fell from 68.48 MB to 34.63 MB before the separate change to the UI blur. The first minute included the title and a game in motion. It used the blur, so the UI change targets other pages. JS and embedder memory are single snapshots, sensitive to garbage collection. For instance, both readings went up in `show_worlds`. They do not establish a change in retained memory.

### What stays

- `starter`, the bare gfx page and the two stress scenes already had no tool imports. In these builds the new checks and delayed allocations cost a little code. The host script is about 450 bytes larger with gzip.
- The comparison keeps the sky, particle and glass pipelines ready in any game that can open a scene. This costs more upfront but avoids making a player wait for a shader the first time the camera turns. A texture can wait until the first command that uses it. Even the engine cannot always predict that command when it prepares the view. A later decision to combine two passes can remove the copy.
- Light lists, procedural shapes and model readers that a scene can request later stay. So do the default text faces. The title alone cannot predict player names, translations or the contents of text fields. The two default faces together cost about 65 kB with gzip. Cutting either to the literal text of the game would need a fallback ready for the very first new character.
- Much of the empty kit is model and scene code. An unentered function in this trace may still handle a restart or a different level. The map gives the package to inspect next. The binary tables and repeated specializations are smaller opportunities than the 3D shaders in a flat game. There is no new startup table generator or change to the compiler.

## Allocation inventory

### Every allocation of at least one MB

The inventory below uses the original binaries. The three shows use the fixed quality described in the comparison so their internal resolution also stays at 1080p.

Texture columns give format, width, height, layers, samples and mip levels. The first named function made the request. A second gives the caller. The screen belongs to the host. “Read” means a copy source, attachment load, vertex, index or indirect use. “Bound” means available to a shader, which may skip it or write through it. “Target” means a render attachment or resolve destination seen only as output. A multisample colour target can feed a resolve in the same pass. “None” means no recorded consumer. Writes by the queue alone do not count as reads. Freed objects are included. IDs are local to each run.

#### show_isle

| ID | Bytes | Resource | Requested by | Use | End |
|---|---|---|---|---|---|
| 0 | 8294400 | rgba8unorm 1920 1080 1 1 1 | host screen | Read (copied, load) | live |
| 7 | 4194240 | rgba16float 256 256 6 1 8 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 8 | 4193280 | rgba16float 256 256 6 1 6 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 11 | 3760128 | rgba32uint 544 432 1 1 1 | gfx.Frame.bare ← show_isle.init | Bound | live |
| 40 | 4194304 | r8unorm 2048 2048 1 1 1 | ui.Painter.new ← show_isle.init | Bound | live |
| 45 | 67108864 | depth32float 2048 2048 4 1 1 | gfx.Frame.make_sun ← gfx.Frame.begin | Bound | live |
| 46 | 66355200 | rgba16float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Target | live |
| 47 | 33177600 | depth32float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 48 | 22096320 | rgba16float 1920 1080 1 1 5 | gfx.Frame.resize ← gfx.Frame.begin | None | live |
| 49 | 8294400 | r32float 1920 1080 1 1 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 50 | 16588800 | rgba16float 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 51 | 8294400 | rgba8unorm 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 52 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.resize ← gfx.Frame.resize | Bound | live |
| 53 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 54 | 5527200 | rgba16float 960 540 1 1 6 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 55 | 5523360 | rgba16float 960 540 1 1 5 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 56 | 8294400 | rgba8unorm 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.pair | Bound | live |
| 57 | 2073600 | rgba8unorm 960 540 1 1 1 | ui.Painter.draw ← show_isle.frame | None | live |
| 66 | 2171808 | buffer | show_isle.corners_of ← show_isle.Paint.add | Read (vertex) | live |
| 198 | 1305864 | buffer | show_isle.corners_of ← show_isle.Paint.add | Read (vertex) | live |
| 206 | 1357488 | buffer | show_isle.corners_of ← show_isle.Paint.add | Read (vertex) | live |

#### show_players

| ID | Bytes | Resource | Requested by | Use | End |
|---|---|---|---|---|---|
| 0 | 8294400 | rgba8unorm 1920 1080 1 1 1 | host screen | Read (copied, load) | live |
| 7 | 4194240 | rgba16float 256 256 6 1 8 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 8 | 4193280 | rgba16float 256 256 6 1 6 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 11 | 3760128 | rgba32uint 544 432 1 1 1 | gfx.Frame.bare ← kit.Kit.open | Bound | live |
| 33 | 9586688 | rgba8unorm 128 128 128 1 5 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 34 | 1198080 | rgba8unorm 64 64 64 1 4 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 35 | 4194304 | rgba8unorm 1024 1024 1 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 36 | 8388608 | rgba8unorm 128 128 128 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 37 | 2097152 | rgba8unorm 1024 512 1 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 40 | 1179648 | rgba16float 384 384 1 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 43 | 8294400 | rgba16float 160 90 72 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 44 | 8294400 | rgba16float 160 90 72 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 45 | 8294400 | rgba16float 160 90 72 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 46 | 8294400 | rgba16float 160 90 72 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 47 | 8294400 | rgba16float 160 90 72 1 1 | sky.Sky.new ← kit.Kit.open | Bound | live |
| 51 | 2097152 | rgba16float 64 64 64 1 1 | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 53 | 4194304 | rgba8unorm 128 128 64 1 1 | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 54 | 4194304 | rgba8unorm 128 128 64 1 1 | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 55 | 2097152 | rgba16float 16 16 1024 1 1 | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 57 | 1048576 | buffer | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 64 | 1048576 | buffer | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 65 | 1835008 | buffer | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 67 | 1572864 | buffer | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 71 | 1048576 | buffer | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 92 | 4194304 | r8unorm 2048 2048 1 1 1 | ui.Painter.new ← kit.Kit.open | Bound | live |
| 96 | 1398096 | rgba8unorm 256 256 4 1 9 | gfx.Shelf.reserve ← gfx.Shelf.add | Read (copied) | freed |
| 99 | 2796192 | rgba8unorm 256 256 8 1 9 | gfx.Shelf.reserve ← gfx.Shelf.add | Bound | live |
| 111 | 2796200 | rgba8unorm-srgb 512 512 2 1 10 | gfx.Shelf.reserve ← gfx.Shelf.add | Bound | live |
| 113 | 2796200 | rgba8unorm 512 512 2 1 10 | gfx.Shelf.reserve ← gfx.Shelf.add | Bound | live |
| 619 | 1036800 | rgba16float 480 270 1 1 1 | sky.Sky.prepare ← kit.Kit.weather_for | Bound | live |
| 620 | 1036800 | rgba16float 480 270 1 1 1 | sky.Sky.prepare ← kit.Kit.weather_for | Bound | live |
| 621 | 8294400 | rgba16float 960 540 2 1 1 | sky.Sky.prepare ← kit.Kit.weather_for | Bound | live |
| 622 | 8294400 | rgba16float 960 540 2 1 1 | sky.Sky.prepare ← kit.Kit.weather_for | Bound | live |
| 624 | 67108864 | depth32float 2048 2048 4 1 1 | gfx.Frame.make_sun ← gfx.Frame.begin | Bound | live |
| 625 | 66355200 | rgba16float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Target | live |
| 626 | 33177600 | depth32float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 627 | 22096320 | rgba16float 1920 1080 1 1 5 | gfx.Frame.resize ← gfx.Frame.begin | None | live |
| 628 | 8294400 | r32float 1920 1080 1 1 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 629 | 16588800 | rgba16float 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 630 | 8294400 | rgba8unorm 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 631 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.resize ← gfx.Frame.resize | Bound | live |
| 632 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 633 | 5527200 | rgba16float 960 540 1 1 6 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 634 | 5523360 | rgba16float 960 540 1 1 5 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 635 | 8294400 | rgba8unorm 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.pair | Bound | live |
| 636 | 2073600 | rgba8unorm 960 540 1 1 1 | ui.Painter.resize ← ui.Painter.upload | Bound | live |
| 646 | 1398080 | rgba8unorm 128 128 16 1 8 | gfx.Shelf.reserve ← gfx.Shelf.add | Read (copied) | freed |
| 690 | 2796160 | rgba8unorm 128 128 32 1 8 | gfx.Shelf.reserve ← gfx.Shelf.add | Bound | live |
| 751 | 26214400 | depth32float 512 512 25 1 1 | gfx.Frame.begin ← kit.Kit.open_view | Bound | live |

#### show_worlds

| ID | Bytes | Resource | Requested by | Use | End |
|---|---|---|---|---|---|
| 0 | 8294400 | rgba8unorm 1920 1080 1 1 1 | host screen | Read (copied, load) | live |
| 7 | 4194240 | rgba16float 256 256 6 1 8 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 8 | 4193280 | rgba16float 256 256 6 1 6 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 11 | 3760128 | rgba32uint 544 432 1 1 1 | gfx.Frame.bare ← kit.Kit.open | Bound | live |
| 29 | 2097152 | rgba16float 64 64 64 1 1 | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 31 | 4194304 | rgba8unorm 128 128 64 1 1 | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 32 | 4194304 | rgba8unorm 128 128 64 1 1 | vfx.Vfx.bare ← kit.Kit.open | Bound | live |
| 33 | 2097152 | rgba16float 16 16 1024 1 1 | vfx.Vfx.bare ← kit.Kit.open | None | live |
| 35 | 1048576 | buffer | vfx.Vfx.bare ← kit.Kit.open | None | live |
| 42 | 1048576 | buffer | vfx.Vfx.bare ← kit.Kit.open | None | live |
| 43 | 1835008 | buffer | vfx.Vfx.bare ← kit.Kit.open | None | live |
| 45 | 1572864 | buffer | vfx.Vfx.bare ← kit.Kit.open | None | live |
| 49 | 1048576 | buffer | vfx.Vfx.bare ← kit.Kit.open | None | live |
| 70 | 4194304 | r8unorm 2048 2048 1 1 1 | ui.Painter.new ← kit.Kit.open | Bound | live |
| 74 | 1327104 | rgba16float 96 54 32 1 1 | show_worlds.market.Night.new ← show_worlds.init | Read (copied) | live |
| 77 | 1327104 | rgba16float 96 54 32 1 1 | show_worlds.market.Night.new ← show_worlds.init | Bound | live |
| 83 | 3072000 | rgba8unorm 3840 200 1 1 1 | show_worlds.Glass.new ← show_worlds.init | Read (load) | live |
| 87 | 2073600 | rgba8unorm 960 540 1 1 1 | ui.Painter.draw ← kit.Kit.show_flat | None | live |
| 92 | 21437024 | buffer | show_worlds.Next.work ← show_worlds.build | Read (vertex) | live |
| 93 | 8205960 | buffer | show_worlds.Next.work ← show_worlds.build | Read (index) | live |
| 238 | 2097152 | rgba16float 64 64 64 1 1 | vfx.Vfx.bare ← show_worlds.market.Play.new | Bound | live |
| 240 | 4194304 | rgba8unorm 128 128 64 1 1 | vfx.Vfx.bare ← show_worlds.market.Play.new | Bound | live |
| 241 | 4194304 | rgba8unorm 128 128 64 1 1 | vfx.Vfx.bare ← show_worlds.market.Play.new | Bound | live |
| 242 | 2097152 | rgba16float 16 16 1024 1 1 | vfx.Vfx.bare ← show_worlds.market.Play.new | Bound | live |
| 244 | 1048576 | buffer | vfx.Vfx.bare ← show_worlds.market.Play.new | Bound | live |
| 251 | 1048576 | buffer | vfx.Vfx.bare ← show_worlds.market.Play.new | Bound | live |
| 252 | 1835008 | buffer | vfx.Vfx.bare ← show_worlds.market.Play.new | Bound | live |
| 258 | 1048576 | buffer | vfx.Vfx.bare ← show_worlds.market.Play.new | None | live |
| 286 | 8294400 | rgba8unorm 1920 1080 1 1 1 | show_worlds.Glass.fit ← show_worlds.draw | Bound | live |
| 291 | 66355200 | rgba16float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | None | freed |
| 292 | 33177600 | depth32float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Read (load) | live |
| 293 | 22096320 | rgba16float 1920 1080 1 1 5 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 294 | 8294400 | r32float 1920 1080 1 1 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 295 | 16588800 | rgba16float 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 296 | 8294400 | rgba8unorm 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 297 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.resize ← gfx.Frame.resize | Bound | live |
| 298 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 299 | 5527200 | rgba16float 960 540 1 1 6 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 300 | 5523360 | rgba16float 960 540 1 1 5 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 302 | 33177600 | rgba32uint 1920 1080 1 1 1 | gfx.Frame.begin ← show_worlds.market.Night.picture | Bound | live |
| 303 | 33177600 | rgba32uint 1920 1080 1 1 1 | gfx.Frame.begin ← show_worlds.market.Night.picture | Bound | live |
| 304 | 33177600 | rgba32float 1920 1080 1 1 1 | gfx.Frame.begin ← show_worlds.market.Night.picture | Bound | live |
| 305 | 8294400 | depth32float 1920 1080 1 1 1 | gfx.Frame.begin ← show_worlds.market.Night.picture | Target | live |
| 306 | 4147200 | rgba16float 960 540 1 1 1 | show_worlds.market.Night.picture ← show_worlds.one | Bound | live |
| 307 | 2073600 | depth32float 960 540 1 1 1 | show_worlds.market.Night.picture ← show_worlds.one | Target | live |
| 312 | 8294400 | rgba8unorm 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.pair | Bound | live |
| 313 | 66355200 | rgba16float 1920 1080 1 4 1 | rhi.Cmd.submit ← kit.Kit.show_flat | Read (load) | live |
| 314 | 26214400 | depth32float 512 512 25 1 1 | gfx.Frame.begin ← show_worlds.market.Night.picture | Bound | live |
| 317 | 18742656 | buffer | show_worlds.Next.work ← show_worlds.prepare | None | live |
| 318 | 7128432 | buffer | show_worlds.Next.work ← show_worlds.prepare | None | live |

#### kinds

| ID | Bytes | Resource | Requested by | Use | End |
|---|---|---|---|---|---|
| 0 | 8294400 | rgba8unorm 1920 1080 1 1 1 | host screen | Read (copied) | live |
| 7 | 4194240 | rgba16float 256 256 6 1 8 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 8 | 4193280 | rgba16float 256 256 6 1 6 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 11 | 3760128 | rgba32uint 544 432 1 1 1 | gfx.Frame.bare ← stress.init | Bound | live |
| 200 | 1048576 | buffer | gfx.Batch.settle ← gfx.Batch.part | Read (vertex) | live |
| 350 | 2096896 | buffer | gfx.Batch.settle ← gfx.Batch.part | Read (vertex) | live |
| 646 | 2096896 | buffer | gfx.Batch.settle ← gfx.Batch.part | Read (vertex) | live |
| 941 | 2096896 | buffer | gfx.Batch.settle ← gfx.Batch.part | Read (vertex) | live |
| 1072 | 67108864 | depth32float 2048 2048 4 1 1 | gfx.Frame.make_sun ← gfx.Frame.begin | Bound | live |
| 1073 | 66355200 | rgba16float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Target | live |
| 1074 | 33177600 | depth32float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 1075 | 22096320 | rgba16float 1920 1080 1 1 5 | gfx.Frame.resize ← gfx.Frame.begin | None | live |
| 1076 | 8294400 | r32float 1920 1080 1 1 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 1077 | 16588800 | rgba16float 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 1078 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.resize ← gfx.Frame.resize | Bound | live |
| 1079 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | None | live |

#### glass

| ID | Bytes | Resource | Requested by | Use | End |
|---|---|---|---|---|---|
| 0 | 8294400 | rgba8unorm 1920 1080 1 1 1 | host screen | Read (copied) | live |
| 7 | 4194240 | rgba16float 256 256 6 1 8 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 8 | 4193280 | rgba16float 256 256 6 1 6 | gfx.SkyMap.new ← gfx.Frame.bare | Bound | live |
| 11 | 3760128 | rgba32uint 544 432 1 1 1 | gfx.Frame.bare ← stress.init | Bound | live |
| 65 | 67108864 | depth32float 2048 2048 4 1 1 | gfx.Frame.make_sun ← gfx.Frame.begin | Bound | live |
| 66 | 66355200 | rgba16float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Target | live |
| 67 | 33177600 | depth32float 1920 1080 1 4 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 68 | 22096320 | rgba16float 1920 1080 1 1 5 | gfx.Frame.resize ← gfx.Frame.begin | None | live |
| 69 | 8294400 | r32float 1920 1080 1 1 1 | gfx.Frame.resize ← gfx.Frame.begin | Bound | live |
| 70 | 16588800 | rgba16float 1920 1080 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | Bound | live |
| 71 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.resize ← gfx.Frame.resize | Bound | live |
| 72 | 2073600 | rg16float 960 540 1 1 1 | gfx.Chain.picture ← gfx.Chain.resize | None | live |

## Room for 0.9 in the starters

Measured on 28 December 2026 on a Mac mini M4 with LLD 23.1.2, one-thread builds, from `9f436f2b0` to `1696b2253` (which also has the last mends of the physics). Another LLD gives sizes up to 13 kB apart. Sizes in kB of `game.wasm`; the limit is a tenth over 0.6.0.

| Starter | Before | Now | Saved | gzip 9 | Brotli 11 | Against 0.6.0 | Room |
|---|---|---|---|---|---|---|---|
| start_race | 4039 | 3851 | 188 | 1532 → 1478 | 1153 → 1115 | 4.3 % | 209 |
| start_third | 8401 | 8040 | 361 | 3349 → 3253 | 2460 → 2400 | 5.5 % | 345 |
| start_first | 7117 | 6793 | 324 | 2833 → 2743 | 2087 → 2030 | -0.1 % | 689 |
| start_side | 7089 | 6764 | 326 | 2825 → 2734 | 2079 → 2022 | -0.2 % | 691 |
| start_top | 11838 | 11386 | 452 | 4726 → 4619 | 3436 → 3368 | 5.8 % | 455 |
| start_party | 8684 | 8350 | 334 | 3435 → 3355 | 2516 → 2465 | -0.8 % | 908 |
| starter | 5483 | 5297 | 185 | 2161 → 2115 | 1614 → 1582 | -0.6 % | 567 |
| show_players | 7422 | 7134 | 288 | 2942 → 2866 | 2156 → 2110 | 0.4 % | 682 |
| start_tiles | 1686 | 1590 | 96 | 687 → 657 | 528 → 506 | 3.4 % | 100 |
| start_boat | 3953 | 3767 | 186 | 1498 → 1445 | 1127 → 1089 | 4.2 % | 209 |
| start_rogue | 2275 | 2162 | 113 | 931 → 900 | 717 → 694 | 2.4 % | 161 |
| start_platform | 2188 | 2075 | 113 | 895 → 861 | 689 → 666 | 3.0 % | 141 |

### Where the bytes had come from

`start_third` against 0.6.0, by package: `model` +250, `figure` +151, `gfx` +144, `kit` +109, `ui` +82, `fewer` +53 (new), `geo` +46, `phys` +24, `nav` +23, texts and tables +82. The runtime lost 211 and `agent` 66. `start_top` has `foliage` with 204 on top, for mods may name `plants`.
In 900 frames without input 3.2 of the 7.4 MB of code in `start_third` were never entered, and 7.1 of 10.6 in `start_top`. Nearly all of that is there because a scene, a recipe or a mod may name it.

### What was done

| Step | start_third | start_top | start_tiles | With gzip | Costs |
|---|---|---|---|---|---|
| Link with `-O2`, not `-O3` | 154 | 207 | 22 | 38, 51, 6 | nothing, once three places were mended |
| Fold equal functions, `tools/wasm/fold.mjs` | 79 | 129 | 19 | 7, 15, 0 | 0.1 to 0.4 s a build |
| A dropped graft is kept as it came, so no compressor | – | 79 | – | 28 for start_top | nothing |
| `held.streams` | 38 | – | 38 | | nothing |
| What cannot run in a browser, or has nothing to read | 111 | 59 | 17 | | nothing |

- **`-O3` writes out more loops.** LLVM lets a loop grow to 300 there and to 150 at `-O2`; that is 90 of the 154 kB. Three places had lived on it: `voxel.Column.is` (28 % slower without), `terrain.Range.at` (3 %) and `mat`'s `scatter`, which only Safari's engine showed: 3 % of the longest frame of `start_third`. The first two say `@inline(always)`, the third works out once a row what the row has in common.
- **Folding saves compiling, not sending.** Equal functions pack well, so gzip had them already. A pointer is a place in the call table and every place keeps its number.
- **To find what nobody calls**, take the tree of calls from the wasm, ask which function alone keeps which others, and mark in a run what is entered. Whole branches without one entry, sorted by weight, name the candidates at once.

### How the times were measured

The 34 systems of `games/same`, eight scenes of the physics comparison and `start_third` without a card (`tools/bench-start.mjs`, with buffers that keep what is written: thinning reads corners back, and zeros trap). Old and new side by side or in turns, the best of all rounds. V8 by node, Safari's engine by `jsc`, which macOS brings (`JavaScriptCore.framework/Versions/A/Helpers/jsc`): no window needed. Results are the same to the bit everywhere.
Physics within 1.4 %, mostly 0.5, with one thread and with four. The rest within 1 %, except `cloth` +1.3 % in V8 (+0.4 % in Safari's engine) and `levels`, which reads anything from -2.2 to +1.5 % and takes 6 ms. In Firefox, measured on another machine for `-O2` alone, `town` is 3.8 % and `net` 3.2 % slower, the other systems within 2 %, and `cells` 9 to 11 % faster; that was accepted.
Pictures: `start_third` is the same to the pixel where both builds catch the same frame, `start_top` differs from before no more than from itself.

### What could still be won

| What | About | Price |
|---|---|---|
| Copy functions of 25 instructions between modules, not 40 | 200 in `start_third` at `-O2`; 550 at 15 | 5 % slower on average and up to 20 % in places, until every hot small function says `@inline(always)`: days of measuring |
| Looks of the sky by name in flat games | 17 in `start_tiles` | a flat game with `look:` has to be told from one without |
| `anim.HumanDesc.make` | 57 in games with people | it is the plain person who comes when a name is wrong; another would have to stand in |
| `wasm-opt` | 3.6 % of what is sent | a new dependency for everybody who builds |

**The next step**, if room is short again: the first line of the table, one package at a time. Lower the limit, let `games/same` name the system that suffers, take the profile of that one, and mark the one or two functions it shows. The three mends above were found that way, each in minutes; what takes long is to be sure in three browsers.
`held.streams` counts on this: only a game's own code calls `add_stream`. An engine package that calls it one day has to ask for the part in `tools/wasm/held.mjs`, or its sound stays silent in browsers.

### Tried and left

| What | Brought | Why not |
|---|---|---|
| LLVM's own merging, `-enable-merge-functions` | 7 kB | it looks inside one module only; `fold.mjs` finds eleven times as much |
| Lower limits for copying inside a module (`-inline-threshold` 60 to 150) | 24 to 27 kB at `-O2` | little, and it would touch every loop |
| Unrolling to 60 instead of 150 | 8 kB | the same |
| `-O3` with unrolling at 150 | 90 kB | `-O2` brings 154 at the same speed |
| Wrapped columns and row hashes of `mat`'s `worley` worked out once | 20 % of that function natively | no game measured here felt it, and it cost 3 kB. The bits were equal, so it is there for whoever needs it |
| A track that brings its own decoder as a function | would need no list of words | Blood refuses functions in what a game keeps between frames |
