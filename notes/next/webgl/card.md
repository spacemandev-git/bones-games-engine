# What the graphics card does on the WebGL2 way that it need not do

Piece `v09/gl-card` of [webgl-0.9.md](../webgl-0.9.md). Research. The clock is built in; two small trials are on the branch and say so in their comments. Tools and raw rows: [card/](card/).
SpaceTower: RTX 5090, Linux x86-64, Chromium of Playwright 1223 without a window. WebGL2 there is ANGLE on OpenGL (`ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2)`), WebGPU is Dawn on Vulkan (`nvidia blackwell`); every row names which of the two drew it.

## In short

- **Where the time goes.** On this card WebGL2 takes 1.6 to 3.9 times the card time of WebGPU for the same picture (`starter` at 1080p: 2.08 ms against 0.89; `start_third` at 4K: 5.90 against 2.29). The gap is nearly the same number of milliseconds at every size, so it is not the pixels. It is, first, **compute shaders drawn as pictures**: 1.0 to 1.3 ms a picture in every game (1.8 to 2.5 with a sea or four views) against 0.13 to 0.69 with WebGPU, spent on 127 to 206 passes and on one texel with a loop of 2,304 turns; and second, **the lit pixel's looks into shadow maps**, which one line of the translator sends the card's slow way.
- **Three things pay and are measured**, in this order: shadow comparisons as `texture` (8 to 37 %, half a day, the same picture to the bit); exposure in short steps (0.37 ms a picture, 11 to 17 % at 1080p, one day, on the branch); several layers a pass (11 to 14 %, three to five days, on the branch behind a switch). Together: `starter` at 1080p 2.09 to 1.32 ms, `start_third` 3.55 to 1.88 at 1080p and 5.85 to 3.05 at 4K.
- **What only WebGL2 has by its nature** (blits of samples, of layers and of the picture, the `resolve` pass) is 3 to 8 % on this card. It is what weak cards and cards that draw in tiles pay for: about 185 bytes moved for each pixel where WebGPU moves about 80. That part is counted, not measured: no weak card was here.
- **The page waits for the card** whenever the sky's light is read back: 3 to 5 ms every few pictures at the screen's pace.
- **Which way drew, and on which card**: every row names it. WebGL2 here is `ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5090/PCIe/SSE2, OpenGL ES 3.2)`, WebGPU is Dawn on Vulkan.

## 1. Where the time goes

Card time of one picture in milliseconds, the middle of three visits; "spread" is the widest minus the narrowest of the three, of the middle. Free frame rate, so "pictures/s" says how fast the whole chain is, not what a player sees. Sorted tables of every step: `node notes/next/webgl/card/table.mjs notes/next/webgl/card/rows/census.jsonl.gz --steps --game=GAME`.

| Game | Size | WebGL2 ms (spread) | WebGPU ms (spread) | times | WebGL2: opaque | shadows | compute drawn | copies | resolve | rest | WebGPU: opaque | shadows | compute | rest | pictures/s free | page ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| starter | 1280x720 | 1.767 (3 %) | 0.671 (1 %) | 2.6 | 0.314 | 0.196 | 1.167 | 0.063 | 0.010 | 0.134 | 0.202 | 0.129 | 0.311 | 0.051 | 404 / 328 | 0.94 / 0.27 |
| start_third | 1280x720 | 2.475 (2 %) | 0.798 (1 %) | 3.1 | 0.926 | 0.292 | 1.127 | 0.044 | 0.009 | 0.137 | 0.302 | 0.180 | 0.281 | 0.059 | 306 / 443 | 2.08 / 0.54 |
| start_first | 1280x720 | 1.797 (14 %) | 0.478 (1 %) | 3.8 | 0.412 | 0.150 | 1.002 | 0.075 | 0.010 | 0.242 | 0.151 | 0.117 | 0.137 | 0.093 | 420 / 465 | 0.99 / 0.30 |
| start_blocks | 1280x720 | 1.590 (3 %) | 0.410 (1 %) | 3.9 | 0.345 | 0.138 | 0.971 | 0.058 | 0.009 | 0.180 | 0.111 | 0.086 | 0.133 | 0.091 | 443 / 449 | 0.70 / 0.23 |
| start_boat | 1280x720 | 2.460 (3 %) | 0.938 (2 %) | 2.6 | 0.325 | 0.085 | 1.779 | 0.057 | 0.010 | 0.366 | 0.177 | 0.059 | 0.480 | 0.252 | 281 / 392 | 1.34 / 0.36 |
| start_race | 1280x720 | 1.721 (1 %) | 0.639 (4 %) | 2.7 | 0.345 | 0.170 | 1.080 | 0.049 | 0.010 | 0.133 | 0.170 | 0.115 | 0.343 | 0.055 | 391 / 374 | 1.53 / 0.49 |
| start_split | 1280x720 | 3.892 (5 %) | 1.119 (9 %) | 3.5 | 0.620 | 0.245 | 2.363 | 0.071 | 0.009 | 0.526 | 0.238 | 0.147 | 0.552 | 0.160 | 199 / 445 | 3.25 / 0.69 |
| starter | 1920x1080 | 2.081 (0 %) | 0.892 (2 %) | 2.3 | 0.463 | 0.198 | 1.229 | 0.063 | 0.015 | 0.174 | 0.336 | 0.132 | 0.355 | 0.094 | 356 / 394 | 1.23 / 0.31 |
| start_third | 1920x1080 | 3.158 (4 %) | 1.066 (1 %) | 3.0 | 1.426 | 0.307 | 1.255 | 0.061 | 0.015 | 0.194 | 0.488 | 0.181 | 0.310 | 0.106 | 240 / 461 | 2.21 / 0.61 |
| start_first | 1920x1080 | 2.290 (1 %) | 0.659 (1 %) | 3.5 | 0.626 | 0.160 | 1.226 | 0.090 | 0.015 | 0.279 | 0.235 | 0.117 | 0.171 | 0.152 | 314 / 445 | 1.41 / 0.38 |
| start_blocks | 1920x1080 | 2.050 (3 %) | 0.611 (1 %) | 3.4 | 0.596 | 0.138 | 1.079 | 0.077 | 0.015 | 0.242 | 0.217 | 0.085 | 0.172 | 0.151 | 337 / 456 | 0.97 / 0.23 |
| start_boat | 1920x1080 | 3.114 (6 %) | 1.243 (2 %) | 2.5 | 0.527 | 0.100 | 2.008 | 0.083 | 0.015 | 0.523 | 0.295 | 0.059 | 0.505 | 0.415 | 215 / 379 | 2.29 / 0.40 |
| start_race | 1920x1080 | 2.248 (7 %) | 0.857 (2 %) | 2.6 | 0.729 | 0.202 | 1.263 | 0.109 | 0.015 | 0.202 | 0.309 | 0.133 | 0.351 | 0.095 | 280 / 381 | 1.74 / 0.51 |
| start_split | 1920x1080 | 4.418 (6 %) | 1.412 (4 %) | 3.1 | 1.002 | 0.250 | 2.537 | 0.087 | 0.016 | 0.560 | 0.400 | 0.150 | 0.603 | 0.209 | 160 / 333 | 3.65 / 0.76 |
| starter | 3840x2160 | 3.480 (1 %) | 2.142 (0 %) | 1.6 | 1.420 | 0.268 | 1.271 | 0.193 | 0.042 | 0.353 | 1.195 | 0.202 | 0.464 | 0.298 | 208 / 404 | 1.48 / 0.33 |
| start_third | 3840x2160 | 5.902 (2 %) | 2.288 (0 %) | 2.6 | 3.715 | 0.350 | 1.258 | 0.188 | 0.043 | 0.392 | 1.425 | 0.180 | 0.398 | 0.299 | 132 / 382 | 3.29 / 0.65 |
| start_first | 3840x2160 | 3.392 (1 %) | 1.435 (1 %) | 2.4 | 1.377 | 0.151 | 1.147 | 0.237 | 0.043 | 0.515 | 0.631 | 0.128 | 0.240 | 0.455 | 200 / 436 | 1.73 / 0.38 |
| start_blocks | 3840x2160 | 3.468 (1 %) | 1.452 (0 %) | 2.4 | 1.645 | 0.121 | 1.065 | 0.265 | 0.043 | 0.477 | 0.670 | 0.091 | 0.247 | 0.458 | 200 / 412 | 1.09 / 0.24 |
| start_boat | 3840x2160 | 4.874 (0 %) | 2.805 (6 %) | 1.7 | 1.443 | 0.071 | 1.957 | 0.241 | 0.044 | 1.289 | 0.874 | 0.065 | 0.606 | 1.241 | 137 / 337 | 2.42 / 0.45 |
| start_race | 3840x2160 | 3.732 (0 %) | 2.059 (0 %) | 1.8 | 1.779 | 0.198 | 1.203 | 0.192 | 0.044 | 0.374 | 1.200 | 0.152 | 0.433 | 0.291 | 190 / 412 | 2.25 / 0.49 |
| start_split | 3840x2160 | 6.251 (1 %) | 2.311 (5 %) | 2.7 | 2.548 | 0.253 | 2.399 | 0.205 | 0.043 | 0.759 | 1.085 | 0.144 | 0.691 | 0.408 | 109 / 374 | 5.22 / 0.71 |

"compute drawn": compute shaders that WebGL2 draws as whole-screen triangles, a pass a layer. "copies": blits that only WebGL2 makes (samples read, a layer read, the picture turned). "resolve": the pass of that name. With WebGPU "compute" is its compute passes and "rest" all other render passes.

What the table says:

1. **WebGL2 takes 1.6 to 3.9 times the card time of WebGPU, and the gap is nearly the same number of milliseconds at every size**: `starter` 1.10 ms more at 720p, 1.19 at 1080p, 1.34 at 4K. So most of it is work that does not grow with the picture.
2. **That work is the compute shaders drawn as pictures: 1.0 to 1.3 ms a picture in every game, 1.8 to 2.5 where there is a sea or four views**, against 0.13 to 0.69 ms for the same results with WebGPU. At 1080p it is 59 % of `starter`'s card time. It is spent on few texels (1.9 million samples of 43 million a picture): the cost is the 127 to 206 passes (more with four views), and a few loops that are long (section 4).
3. **The opaque pass is the second gap, and it grows with the picture**: 1.2 to 3.1 times WebGPU's, in `start_third` 3.72 ms against 1.43 at 4K. Section 2 finds where: one line of the translator.
4. **What only WebGL2 has by its nature is small on this card**: the copies are 0.06 to 0.11 ms at 1080p and 0.19 to 0.27 at 4K (3 to 8 %), `resolve` 0.015 and 0.043. They count on weak cards (section 5).
5. Shadow passes cost 0.03 to 0.17 ms more, 1 to 2 µs a draw: the page's calls, not the card's work (the probe).

The steps of `starter`, dearest first at 1280x720 (WebGPU has one number for a whole timer, WebGL2 one for each entry point it draws):

| Step of starter | 1280x720: WebGL2 | WebGPU | 1920x1080: WebGL2 | WebGPU | 3840x2160: WebGL2 | WebGPU | steps a picture, WebGL2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| exposure / expose | 0.349 | – | 0.408 | – | 0.358 | – | 1.0 |
| opaque | 0.314 | 0.202 | 0.463 | 0.336 | 1.420 | 1.195 | 1.0 |
| sky fog / sum | 0.223 | – | 0.217 | – | 0.242 | – | 56.0 |
| sky fog / light | 0.213 | – | 0.212 | – | 0.215 | – | 56.0 |
| exposure / spread | 0.126 | – | 0.109 | – | 0.110 | – | 16.0 |
| sun shadow 1 | 0.117 | 0.064 | 0.118 | 0.062 | 0.105 | 0.072 | 1.0 |
| sky clouds / screen | 0.104 | – | 0.108 | – | 0.136 | – | 1.0 |
| pass rgba16float, smaller | 0.065 | – | 0.070 | – | 0.081 | – | 10.0 |
| sun shadow 2 | 0.048 | 0.040 | 0.050 | 0.045 | 0.134 | 0.104 | 1.0 |
| sky capture / blur | 0.043 | – | 0.040 | – | 0.032 | – | 3.1 |
| exposure / splat | 0.025 | – | 0.046 | – | 0.047 | – | 1.0 |
| sky capture / harmonics | 0.022 | – | 0.022 | – | 0.023 | – | 0.1 |
| sun shadow 3 | 0.021 | 0.018 | 0.022 | 0.018 | 0.022 | 0.019 | 0.5 |
| copy: samples read depth32float | 0.018 | – | 0.018 | – | 0.041 | – | 1.0 |
| sky cube / cube_face | 0.018 | – | 0.018 | – | 0.017 | – | 1.5 |
| ambient occlusion | 0.017 | 0.018 | 0.036 | 0.039 | 0.085 | 0.093 | 1.0 |
| copy: turned to the screen | 0.016 | – | 0.012 | – | 0.026 | – | 1.0 |
| copy: samples read rgba16float | 0.014 | – | 0.017 | – | 0.077 | – | 1.0 |
| sky clouds / resolve | 0.013 | – | 0.018 | – | 0.052 | – | 1.0 |
| sky capture / shrink | 0.012 | – | 0.012 | – | 0.012 | – | 3.5 |
| post | 0.012 | 0.009 | 0.019 | 0.016 | 0.057 | 0.058 | 1.0 |
| copy: layer read rgba16float | 0.011 | – | 0.016 | – | 0.047 | – | 2.0 |
| resolve | 0.010 | – | 0.015 | – | 0.042 | – | 1.0 |
| sky clouds / tiles | 0.010 | – | 0.010 | – | 0.016 | – | 1.0 |
| pass r32float, whole | 0.008 | 0.005 | 0.010 | 0.009 | 0.025 | 0.058 | 1.0 |
| sun shadow 4 | 0.008 | 0.007 | 0.008 | 0.007 | 0.008 | 0.008 | 0.3 |
| pass rgba8unorm, whole | 0.008 | 0.007 | 0.013 | 0.011 | 0.043 | 0.041 | 1.0 |
| sky fog / whole | 0.007 | – | 0.007 | – | 0.007 | – | 1.0 |
| final | 0.007 | 0.006 | 0.012 | 0.011 | 0.040 | 0.036 | 1.0 |
| pass rg16float, smaller | 0.006 | 0.005 | 0.006 | 0.006 | 0.009 | 0.009 | 1.0 |
| bloom | 0.006 | – | 0.007 | – | 0.013 | – | 1.0 |
| sky shadow / shadow_map | 0.003 | – | 0.003 | – | 0.003 | – | 0.3 |
| sky capture / ease | 0.002 | – | 0.003 | – | 0.002 | – | 0.5 |
| ui | 0.000 | 0.001 | 0.000 | 0.002 | 0.000 | 0.002 | 1.0 |
| forest / compute | – | 0.021 | – | 0.025 | – | 0.029 | 0.0 |
| grass / compute | – | 0.017 | – | 0.021 | – | 0.020 | 0.0 |
| effect light / compute | – | 0.005 | – | 0.006 | – | 0.007 | 0.0 |
| no timer / compute | – | 0.029 | – | 0.036 | – | 0.053 | 0.0 |
| sky clouds / compute | – | 0.106 | – | 0.114 | – | 0.163 | 0.0 |
| sky fog / compute | – | 0.050 | – | 0.054 | – | 0.058 | 0.0 |
| bloom / compute | – | 0.014 | – | 0.017 | – | 0.055 | 0.0 |
| exposure / compute | – | 0.028 | – | 0.037 | – | 0.034 | 0.0 |
| sky shadow / compute | – | 0.002 | – | 0.003 | – | 0.003 | 0.0 |
| sky cube / compute | – | 0.016 | – | 0.016 | – | 0.017 | 0.0 |
| sky capture / compute | – | 0.023 | – | 0.024 | – | 0.024 | 0.0 |
| effects / compute | – | 0.000 | – | 0.000 | – | 0.000 | 0.0 |

- `exposure / expose` is one texel: 0.35 to 0.41 ms. With WebGPU the whole exposure takes 0.03.
- `sky fog`: 113 passes for 0.43 ms, 3.8 µs each; the probe says a change of target alone is 3.0. With WebGPU 0.05.
- `exposure / spread`: 16 passes, 0.11 ms.
- `sky clouds / screen`, the march itself, costs what it costs with WebGPU (0.10 to 0.14 against 0.11 to 0.16 for all of the clouds there). Nothing to gain.
- The ten small `rgba16float` passes are bloom going down and up: 0.07 ms where WebGPU's compute takes 0.017 to 0.055.
- In `start_boat` the sea adds `water / main` (35 passes, 0.26 to 0.32 ms) and `water / both` (14 passes, 0.16 to 0.21) against 0.11 for all of the water with WebGPU; in `start_split` every view has its own fog, exposure and sky.

## 2. The translated shaders

All 71 programs of `start_third` as WebGL2 gets them were written out (`census.mjs --texts=DIR`) and read beside what a person would write. Each suspicion is a changed copy of the GLSL (or of the WGSL, for both ways) in [card/suspects.mjs](card/suspects.mjs), measured by turns with the unchanged page, and its picture compared with [card/pictures.mjs](card/pictures.mjs).

**First, where the opaque pass differs.** Parts of the lit pixel taken out of the WGSL, so that both ways lose the same; `start_third` at 3840x2160, opaque pass, ms:

| What is left out | WebGL2 | costs there | WebGPU | costs there |
| --- | --- | --- | --- | --- |
| nothing | 3.69 | | 1.42 | |
| everything: one flat colour | 0.52 to 0.65 | 3.1 | 0.45 | 0.97 |
| the sun's shadow | 1.73 | **1.96** | 1.13 | 0.29 |
| lamps | 2.25 | 1.43 | 0.88 | 0.54 |
| of which the lamps' shadows | 2.90 to 2.93 | **0.77** | 1.41 | 0.01 |
| the occlusion read | 3.30 to 3.45 | 0.24 to 0.39 | 1.35 | 0.07 |
| fog and air | 3.63 to 3.73 | 0 | 1.38 to 1.46 | 0 |

Filling, corners and four samples cost the same both ways (the flat colour). Lamps without their shadows cost 0.66 against 0.53. **What is dear with WebGL2 is looking into shadow maps**: 2.7 ms of the 3.2 the lit pixel costs.

**The cause is one line of the translator.** `textureSampleCompareLevel` on an array of shadow maps becomes `textureGrad(map, …, vec2(0.0), vec2(0.0))` (`engine/wgsl/calls.blood:267`), since GLSL ES 3.00 has no `textureLod` for `sampler2DArrayShadow`. A look-up with slopes given takes the card's slow way, though the slopes are nothing. The sun takes up to 16 such looks a pixel and a lamp 8.

**Measured with a changed copy** (`plain_taps`: every such `textureGrad` rewritten as `texture`), by turns with the unchanged page, WebGL2, card ms a picture:

| Game, size | as it is (visits) | with `texture` (visits) | gain | opaque pass, before to after |
| --- | --- | --- | --- | --- |
| `start_third` 3840x2160 | 5.82 (seven: 5.76 to 6.03) | 3.65 (3.67, 3.65, 3.64) | **-37 %** | 3.69 to 1.55 (WebGPU 1.43) |
| `start_third` 1920x1080 | 3.30 (3.28, 3.50, 3.30) | 2.59 (2.46, 2.59, 2.59) | **-22 %** | 1.43 to 0.68 (WebGPU 0.49) |
| `start_third` 1280x720 | 2.63 (2.63, 2.56, 2.67) | 2.12 (2.10, 2.12, 2.16) | **-19 %** | 0.93 to 0.51 (WebGPU 0.30) |
| `start_split` 1920x1080 | 4.59 (4.59, 4.61, 4.30) | 3.66 (4.05, 3.66, 3.64) | **-20 %** | 1.01 to 0.46 |
| `start_first` 1920x1080 | 2.18 (2.18, 2.25, 2.17) | 1.86 (1.98, 1.86, 1.82) | **-15 %** | 0.63 to 0.33 |
| `start_blocks` 1920x1080 | 2.02 (2.07, 2.01, 2.02) | 1.72 (1.74, 1.68, 1.72) | **-14 %** | 0.61 to 0.24 |
| `start_boat` 1920x1080 | 3.24 (2.98, 3.24, 3.49) | 2.80 (2.80, 2.99, 2.74) | -13 %, but the visits scatter by 16 % | 0.55 to 0.36 |
| `start_race` 1920x1080 | 2.16 (2.15, 2.16, 2.21) | 1.96 (2.05, 1.96, 1.96) | **-9 %** | 0.58 to 0.42 |
| `starter` 1920x1080 | 2.11 (2.11, 2.09, 2.12) | 1.94 (1.94, 1.93, 1.94) | **-8 %** | 0.46 to 0.31 |

The gain grows with the picture and with the lamps: it is the lit pixels that pay. At 4K the opaque pass of `start_third` then is within 9 % of WebGPU's.

The same picture: a shadow map has one level, so `texture` reads what `textureGrad` with slopes of nothing reads (0 of 921,600 pixels differ in `start_third` and `start_boat`, frame 90 at 1280x720). To make it whole: `calls.blood:267` writes `texture(map, vec4(uv, layer, ref))`; `write.blood:304` and `LESS` (`h_less`, the stand-in where a stage runs out of textures) follow; the two lines of `tests.blood` that expect the old text; and `webgl.js` binds a texture that is read through a comparison with its first level alone (`range(x, v.mip, v.mip)`) and without anisotropy, so that a map of several levels, which no package of the engine has, still reads level 0 as WGSL says. A sampler of comparison whose two filters differ would read with one or the other where the slopes are undefined (inside a branch); the engine's are linear both ways.

**The other suspicions**, `start_third`, WebGL2, whole picture:

| Suspicion | What a person would write | 3840x2160 | 1920x1080 | Picture |
| --- | --- | --- | --- | --- |
| A lamp's three texels are fetched field by field, `kind` three times (`lamp_once`) | three fetches, then the fields | 5.80 (0 %) | 3.23 (-2 %) | the same: 0 pixels differ |
| `invariant gl_Position` in six vertex shaders (`no_invariant`) | nothing, where no second pass must agree | 5.79 (-1 %) | 3.21 (-3 %) | not the same: 18,559 pixels differ, 100 by more than 3. It is needed |
| Five of nine values from corner to pixel are `centroid` (`one_place`) | at the pixel's middle | 5.88 (+1 %) | 3.34 (+1 %) | not the same: 317,504 pixels differ, 50,137 by more than 3, at edges |
| The places of the shadow looks stand in a constant array asked by a number (`disc_switch`) | a `switch` | 5.67 against 5.87 beside it (-3 %) | not measured | not compared |

Unchanged beside them: 5.82 ms at 3840x2160 (seven visits, 5.76 to 6.03), 3.30 at 1920x1080 (3.28, 3.50, 3.30). Under 8 % is no difference: none of the four is one.

One more part was left out to see what it costs, not as a rewrite: the search for what stands in the sun's way (`no_blocker`; eight plain fetches that say how wide the sixteen looks spread). Without it 5.26 ms against 5.87 beside it (-11 %, 0.62 ms at 4K): the looks then lie close together. It was not measured again with the looks as `texture`; the opaque pass as a whole is then within 9 % of WebGPU's, so little of it can be left.

What the reading found beyond that:
- **Precision.** Every program says `highp` for floats, integers and all thirteen kinds of sampler; nothing is `mediump`. On this card they are the same thing, so nothing could be measured. On a phone `mediump` is 16 bits and saves time and power in pixels, but places in the world, depths and the texel numbers of data textures need `highp`, and the translator cannot know which value is which: a rule by hand in the WGSL (`@mediump`?) would have to say. Not a card question for desktops; a question for `v09/android`.
- **Storage buffers as textures.** The lit pixel fetches 25 texels of data textures in its text (`d_4`, `d_1`, `d_2`): 5 for the material, and for each lamp 2 to 6. Fields of one texel are fetched one by one (`pos` and `range` are one texel and two fetches; `kind` is read three times, `cone` twice). The probe says a material of five values costs the same from a data texture, from a uniform block or not read at all (0.068 ms for eight whole pictures each), and lamps without shadows cost 0.66 ms where WebGPU's cost 0.53: the bound for everything that reading twice could cost is 0.13 ms of 5.8 at 4K, 2 %.
- **Early depth test.** Kept. No lit program of a solid thing has `discard` or `gl_FragDepth`; `discard` stands in 37 of 71 programs, the cut-out materials and every drawn compute shader, and `gl_FragDepth` in one.
- **Branches.** As in the WGSL; the early ways out of the taps (`if (j == 3u && …) return`) are there.
- **Values from corner to pixel.** Five of nine are `centroid`. All at the pixel's middle is no faster (the table).
- **`invariant gl_Position`** in 6 of 71 vertex shaders. Free (the table).
- **The tone shader** reads the exposure from a data texture in every pixel: one texel, always the same; nothing to gain by the probe's measure.

## 3. What of 0.8's gains reaches WebGL2

Read from the code, and each stop named by its line. "Reaches" means the same code runs on both ways.

| Gain of 0.8 | With WebGL2 | What stops it |
| --- | --- | --- |
| The lit pixel is weighed in the opaque pass, so the samples join there (`resolveTarget`) and no pass of its own joins them | No, while the exposure is metered (every starter): `Frame.weighs` gives 0 without compute shaders (`engine/gfx/frame.blood:1166`), so `end_on_tile` is not `quick` and `Chain.finish` draws `resolve` | The lit shader reads the exposure from a buffer a compute shader wrote in the same frame. WebGL2 has it too, a texel drawn by `expose` and copied on the card into the data texture of that buffer (`copyTexSubImage2D`), and `resolve` reads it there. Nothing but that line stops it: see proposal 6 |
| Passes left out (`drop_deep`, `end_on_tile`, one pass where no late thing is) | Yes for depth and the late pass; the join in the pass no, see above | |
| The depth copy (one `r32float` pass for all who read depth) | Yes, but WebGL2 pays a blit of all four depth samples before it (`fit`), since no shader there reads a texture of samples | WebGL2 itself; `WEBGL_multisampled_render_to_texture` would remove it where a browser has it (not on desktop Chromium) |
| Parts of the lit shader left out when the start is over (`Frame.settles`) | No, and the card would not notice (section 8): `settles` wants compute shaders (`frame.blood:1007`), and the host's `likely(name, false)` returns once a game is going unless it is Chrome with WebGPU (`host.js:543`) | A shader made anew holds the page with WebGL2 where the browser has no `KHR_parallel_shader_compile`. Chromium has it, and `webgl.js` asks for it already |
| Parts left out from the first picture on (what the first picture does without) | Yes | |
| One lit shader for solid things (no second one for those that cannot drop a pixel) | Yes, it is in the WGSL | |
| Draws kept in bundles from picture to picture | No | WebGL2 has no such thing; the nearest are vertex array objects kept for each mesh and pipeline (three.js keeps one in `WebGLBindingStates`), which is the page's side and `v09/gl-thread`'s question |
| Memory of the card that only lives inside a pass (`TRANSIENT_ATTACHMENT`) | No | Not in WebGL2; `invalidateFramebuffer` says the same to a card that draws in tiles, and `webgl.js` never calls it: proposal 7 |
| Shadow maps not drawn again, one cascade for blended things, solid surfaces that cannot drop a pixel, shared buffers | Yes, all in the engine or the WGSL | |

## 4. The twins: do they do too much?

A twin is the second text of a compute shader for a device without compute shaders (`engine/gfx/twins.blood`, `engine/sky/twins.blood`, `FOG_TWIN`, `FOG_SUMS`): each invocation may write only the texel with its own number, and `webgl.js` draws it as a whole-screen triangle, **one pass for each layer** of what it fills. Times at 1920x1080 in `starter`, WebGPU's whole timer beside them.

| Twin | What it does for a card without compute shaders | WebGL2 ms | WebGPU ms | Too much? |
| --- | --- | --- | --- | --- |
| exposure, `expose` | **one texel** reads 2,304 samples of the picture, sorts them into 128 steps of brightness in a list of its own, then walks the list | 0.41 | 0.037 for all of exposure | **Yes.** A loop of 2,304 turns that read costs about 0.1 µs a turn, however few texels run it. Trial 1 cuts it into four steps of at most 129 turns |
| exposure, `splat` | 9,216 texels (32x18 cells, 16 depths side by side), each looks at up to 144 samples of its cell and keeps those of its depth | 0.046 | | 16 times the samples, since each depth looks again. Cheap here; leave |
| exposure, `spread` | 16 layers of 32x18, each texel 125 loads | 0.11 in 16 passes | | The passes, not the loads. Trial 2 |
| fog, `light` | 56 layers of 128x72, two outputs each | 0.21 in 56 passes | 0.054 for all of fog | The passes. Trial 2 |
| fog, `sum` | 56 layers; the texel of layer z adds up the z + 1 cells before it, with an `exp` each: 1,596 cells a column where the compute shader walks 56 | 0.22 in 56 passes | | **Yes, twice**: the passes, and work that grows with the square of the layers (14.7 million loads a picture). Trial 2 and proposal 5 |
| clouds, `screen` | the march, a ray for each texel of a sixteenth of the picture | 0.11 | 0.114 for all of clouds | No: the same work |
| clouds, `resolve`, `tiles` | a half-size picture and a small one | 0.028, and 0.016 for two copies of layers | | The copies: WebGL2 cannot bind one layer of a texture as a flat one, so `webgl.js` blits it first |
| bloom | five passes down, five up | 0.07 | 0.017 | No: a pass a level is what it is |
| sky capture: `blur`, `shrink`, `cube_face`, `ease` | about 8 passes a picture on small faces | 0.075 | 0.040 | The passes |
| sky capture, `harmonics` | 9 texels, each 1,536 loads; then **the page reads them back** | 0.22 when it runs, every twelfth picture | | The read-back (proposal 4), and nine long loops of the same kind as `expose` |
| lamps in cells, `cluster` | one pass; each texel of a cell searches all lamps for the eight it lists. Only while the camera moves or a lamp does | 0.053 (`start_third`, walking) | 0.012 | No |
| sea (`start_boat`): `main`, `both`, `one` | 57 passes | 0.57 | 0.11 for all of the water | The passes; they fill flat pictures, so trial 2 does not reach them |

**Would half size, fewer steps or a pass in between give the same picture for less?** On this card the texels are not the cost, so smaller pictures or fewer steps would buy nothing and show: 1.9 million samples of 43 million a picture go to all twins together. The cost is the passes, and the loops that are long: `expose` (2,304 turns), `harmonics` (1,536), the fog's sum (up to 56 in 56 passes). For a long loop a pass in between is the cure, and trial 1 shows how much: the exposure's long step falls from 0.41 ms to 0.04 in four steps, with every sample still read. Both trials keep every texel and every number.

## 5. Weak cards: counted, not timed

No weak card was here. What follows is counted from the census of `starter` at 1920x1080, quality High: for every step the bytes of its targets, and for a copy what it reads and writes, for each pixel of the picture. Shadow maps left out (the same both ways).

| Step | WebGL2, bytes a pixel | WebGPU, bytes a pixel |
| --- | --- | --- |
| opaque pass, four samples of `rgba16float` and `depth32float` | 48 | 48 |
| the colour samples joined: read 32, written 8 | 40, a blit of its own | in the opaque pass (`resolveTarget`); a card that draws in tiles never writes the samples to memory at all |
| the depth samples made one: read 16, written 4 | 20, a blit of its own | 0: the depth pass reads a sample itself |
| `resolve`: read 8, written 8 | 16 | none |
| clouds: two layers copied before they are read | 8 | none |
| the picture turned to the screen | 8 | none |
| small passes without a timer (depth, occlusion, bloom, the last three) | 12 + 12 | 9 + 12 |
| compute shaders drawn into pictures | 11, in 143 passes | in compute passes, about the same bytes, 10 passes |
| **together** | **about 185** | **about 80** |

- **Memory traffic.** WebGL2 moves a good twice the bytes of WebGPU for the same picture, and 92 of the 105 more are copies and one pass that nobody looks at: the two blits of samples (60), `resolve` (16), the cloud layers (8), the turn (8). On a card with its own fast memory that is 0.07 ms of 2.08 at 1080p (census). On a card that shares the processor's memory the picture costs what the bytes cost, so the share is nearer 105 of 185 than 3 of 100.
- **Four samples.** 48 bytes a pixel are written in the opaque pass whatever the way, and with WebGL2 another 60 are moved to make one sample of four. A card that draws in tiles (every phone, Apple's) joins samples inside the tile for nothing with WebGPU; with WebGL2 it does so only if the page asks in the right way: `invalidateFramebuffer` for the samples once they are joined (three.js: `WebGLTextures.updateMultisampleRenderTarget`), or `WEBGL_multisampled_render_to_texture` (three.js: `useMultisampledRTT`), which Chromium has on Android. `webgl.js` does neither: it never calls `invalidateFramebuffer`, and `storeOp: 'discard'`, which the engine sends, is dropped. On such a card every pass that ends must then write all it holds back to memory, 48 bytes a pixel for the opaque pass alone, and read it again when the next pass loads it.
- **Passes.** 171 changes of target a picture where WebGPU has 21 passes. 3 µs each on this card (probe); a driver that is slow at it (ANGLE on Direct3D 11, any tiler, where each change flushes the tiles) pays it 150 times more often.
- **Blending in `rgba16float` with four samples** (water, glass, smoke in the late pass): 32 bytes read and 32 written for each covered pixel and layer, the same both ways. `start_boat`'s late pass is 0.32 ms of 3.11 at 1080p with WebGL2 and 0.31 with WebGPU. Not a matter of this way.
- **The page waits for the card** when the sky's light is read back (proposal 4): on a fast card some milliseconds every few pictures, on a slow one as long as the card is behind.
- **One sample where four are**, measured here for what it is worth (`one_sample`, `start_third`): 3.16 to 3.03 ms at 1080p (-4 %) and 5.86 to 5.40 at 4K (-8 %). Four samples are nearly free on this card. On a weak one the count says otherwise: 108 of about 185 bytes a pixel are the four samples and their two blits. The quality steps choose one sample already (`MANY`), so this is a matter of when `app.Quality` steps down, not of a new switch.

## 6. Compute work that could come back

Sketches from the code, nothing built. Texel counts are from `engine/vfx/sim_wgsl.blood` and `engine/foliage/grass.blood`.

**Particles of `vfx`.** A particle is three `vec4` (48 bytes: place and age, speed and life, seed and flags). `sim` writes only the slot with its own number and reads its own old state and, for a trail, its parent's: that is a compute shader "each invocation writes one texel", the kind WebGL2 draws already, with three outputs a pixel into three `rgba32f`/`rgba32ui` textures and a second set to read from (ping-pong, since a pass may not read what it writes). 16,384 particles (`FEW`) are a 128x128 picture: 49 thousand texels written a picture, 0.8 MB read and written, one pass. By the pass prices measured here that is 0.01 to 0.02 ms on this card and, at 100 times slower, under 2 ms on a weak one.
What does not come back that way: `count` and `write` pack the living into a list and sort it (atomics, prefix sums in shared workgroup memory). Without them every slot is drawn as an instance and a dead one collapses to nothing in the vertex shader: 16,384 instances of 4 corners, of which the card throws most away early. Blended smoke then is drawn unsorted, which shows; additive kinds (sparks, fire, glow) need no order. `splat`/`resolve`/`volume` (light of effects into a volume) are scatter writes: they stay out. Trails (`hist`) need a second small pass. So: sparks, fire, dust that glows, rain and snow, for one or two passes and 2.4 MB of textures; smoke only with a depth-weighted blend that is another picture.
Work: about a week (twin of `sim`, a draw path that reads state from textures by `gl_InstanceID`, the tests of `vfx` against the WebGPU pictures). Transform feedback would do the same step and give the draw plain vertex attributes, but it clashes with how storage buffers are kept here (as textures the shaders fetch from), needs a path of its own in `webgl.js`, and gives no packing either: no gain over drawing into textures.

**Grass of `foliage`.** `cs` decides for each cell of a tile whether a blade stands there and what it is (32 bytes: place, kind, facing, height, width, lean, push, tint), appends it to a list by an atomic counter and leaves the count for an indirect draw. Appending and indirect draws are what WebGL2 has not. A twin would draw, for every tile in view, its 256 cells into a picture two texels a cell, a blade or "none", and draw 256 instances a tile that fetch their cell; "none" collapses. The cost is not the picture (16,384 tiles x 256 cells would be 4.2 million cells; near rings in view are some hundred tiles, 50 to 100 thousand cells, one pass) but the draw: every cell is an instance whether it holds a blade or not, and the far rings thin blades out to a few in a hundred, so most corners are wasted, where the list of WebGPU holds only the living. Estimate: two to four times the corners of WebGPU for the same meadow, on cards where corners are cheap and fill is dear, so a meadow of the near rings (to 13 m, the two dense buckets) is within reach and the far ones are not. And the blades tread on (`tread`, `tick`) write buffers: left out, grass would not bend under feet.
Work: two weeks with the tests, and the picture is not the same (no far grass, no treading). Worth it only if a game without grass reads as broken to its players; today it says "without WebGPU no grass grows" in the log and the ground cover of the land stays.

Neither is worth it before the proposals of section 7: they add work to a way that today spends most of its card time on passes it could drop.

## 7. Proposals, in order

Ordered by what players gain against work and risk. "Measured" is on this machine (RTX 5090, Chromium, ANGLE on OpenGL); "counted" is from samples, texels and bytes. None changes WebGPU or native unless it says so. `game.wasm` grows by nothing where only the web scripts or the translator change.

**The first three at once**, measured (`together` in `suspects.mjs` with the build of trial 1; by turns with the unchanged page, three visits each, card ms a picture; the machine was busy with other agents' work during this turn):

| Game, size | as it is (visits) | the three at once (visits) | gain | WebGPU | pictures a second, free |
| --- | --- | --- | --- | --- | --- |
| `starter` 1920x1080 | 2.09 (2.09, 2.10, 2.09) | 1.32 (1.31, 1.32, 1.34) | **-37 %** | 0.88 | 335 to 509 (WebGPU 402) |
| `start_third` 1920x1080 | 3.55 (3.55, 3.72, 3.20) | 1.88 (1.93, 1.88, 1.73) | **-47 %** | 1.05 | 209 to 287 (WebGPU 421) |
| `start_third` 3840x2160 | 5.85 (5.85, 5.76, 5.86) | 3.05 (3.03, 3.09, 3.05) | **-48 %** | 2.29 | 131 to 216 (WebGPU 383) |

WebGL2 then takes 1.3 to 1.8 times the card time of WebGPU where it took 2.4 to 3.4 times in the same turn. The picture of the first and third at once is the same to the last bit (0 of 921,600 pixels in `start_third`). What is left in `starter` at 1080p: the drawn compute steps take 0.49 ms in 35 passes where they took 1.19 in 143 (WebGPU's compute passes: 0.36), the render passes 0.71 (WebGPU 0.56), the copies 0.07.

### 1. Shadow comparisons as `texture`, not `textureGrad` (measured: 8 to 37 % of the card's time)

- **What.** `engine/wgsl/calls.blood:267`: `textureSampleCompareLevel` on an array of shadow maps is written `textureGrad(map, vec4(uv, layer, ref), vec2(0.0), vec2(0.0))`. Write `texture(map, vec4(uv, layer, ref))`, and let `webgl.js` bind a texture that is read through a comparison with its first level alone and without anisotropy (section 2 has the lines).
- **Gain, measured** (WebGL2, whole picture, changed copy against unchanged by turns, three visits each; section 2 has the visits):

  | Game | 1280x720 | 1920x1080 | 3840x2160 |
  | --- | --- | --- | --- |
  | `start_third` | 2.63 to 2.12 ms (-19 %) | 3.30 to 2.59 (-22 %) | 5.82 to 3.65 (**-37 %**) |
  | `start_split` | | 4.59 to 3.66 (-20 %) | |
  | `start_first` | | 2.18 to 1.86 (-15 %) | |
  | `start_blocks` | | 2.02 to 1.72 (-14 %) | |
  | `start_boat` | | 3.24 to 2.80 (-13 %; visits scatter by 16 %) | |
  | `start_race` | | 2.16 to 1.96 (-9 %) | |
  | `starter` | | 2.11 to 1.94 (-8 %) | |

  After it the opaque pass of `start_third` at 4K is within 9 % of WebGPU's (1.55 against 1.43 ms), where it took 2.6 times as long.
- **Games and browsers.** Every game with a sun or lamps that cast shadows: all 3D starters. Measured on NVIDIA through OpenGL. On Direct3D 11 (Windows) ANGLE writes `textureGrad` its own way, so the gain there has to be measured (`v09/gl-measure` has the machine); it cannot lose, for `texture` is the plain look-up everywhere.
- **Work.** Half a day: one line, the stand-in `h_less`, two lines of tests, one line in `webgl.js`.
- **Risk.** Low. A comparison sampler whose two filters differ would read with either inside a branch; none in the engine does.
- **Picture.** The same to the last bit: 0 of 921,600 pixels differ in `start_third` and in `start_boat` (frame 90, 1280x720).
- **WebGPU, native.** Not touched: the WGSL stays.
- **Test.** `engine/wgsl/tests.blood` expects the new text; `tools/test.sh webgl2`; `node tools/test/webgl.mjs start_third` stays within its limit; `node notes/next/webgl/card/census.mjs start_third --size=3840x2160 --paths=webgl2` reads an opaque pass under 1.7 ms.

### 2. Exposure in short steps (trial 1, on the branch; measured: 0.37 ms a picture, 11 to 17 % at 1080p)

- **What.** `expose` read 2,304 samples of the picture in one texel and sorted them into a list: 0.41 ms, a fifth of `starter`'s card time at 1080p, for one texel. The first form of the trial gave each of the 128 steps of brightness a texel of its own that went through all samples: 0.54 ms, slower. The second read each sample once, side by side, into a small picture and let 129 texels go through that: 0.27 ms. So what costs is neither the one texel nor the far samples but the length of the loop: about 0.1 µs for each turn that reads, however many texels do the same beside it. The form on the branch has four steps of at most 129 turns: `tally` (a texel a sample), `rows` (a row of samples for each step of brightness), `heaps` (the rows added up), `expose`.
- **Gain, measured** at 1920x1080, in both `start_third` and `starter`, three visits each by turns with the unchanged build: `expose` alone 0.405 to 0.415 ms; the four steps 0.012 + 0.016 + 0.004 + 0.008 = 0.040 ms. That is 0.37 ms a picture less, 17 % of `starter`'s 2.08 ms and 11 % of `start_third`'s 3.16. With WebGPU all of the exposure takes 0.037. Whole pictures in that turn: `start_third` 3.75 (3.75, 3.69, 3.96) to 3.44 (3.44, 3.46, 3.39), `starter` 2.33 (2.12, 2.40, 2.33) to 2.10 (1.86, 2.10, 2.26): other agents had the machine busy (load 30), the visits scatter by up to 19 %, so the steps are the evidence and the whole pictures only agree.
- **Games and browsers.** Every game with metered exposure: all 3D starters, at every size alike. Any WebGL2.
- **Work.** One day: it is whole but for a test of its own that the four steps give the list `METER_WGSL` gives, and the same cure for `harmonics` (9 texels of 1,536 turns, 0.22 ms every twelfth picture).
- **Risk.** Low. The sums are added row by row, so the exposure differs from before in its last bits.
- **Picture.** Within the limit of `tools/test/webgl.mjs` (more than 3 of 255 in at most one pixel of a thousand): 4 % of the pixels differ by one step of 255, spread evenly, 154 of 921,600 (`start_third`) and 177 (`starter`) by more than 3, single pixels at edges; mean 0.019 of 255.
- **Bytes.** `game.wasm` of `starter` 5,826,259 to 5,829,862 (+0.06 %), of `start_third` +0.04 %; 0.2 MB more memory of the card (two small pictures).
- **WebGPU, native.** Not touched: they run the compute shader.
- **Test.** `tools/test.sh webgl2` translates the new entries (passes); the census reads `exposure` under 0.2 ms.

### 3. Compute shaders that fill layers: several layers a pass (trial 2, on the branch behind a switch; measured: 11 to 14 %)

- **What.** A drawn compute shader that fills a texture of many layers gets a pass for each layer today: 56 for the fog's light, 56 for its sums, 16 for the local exposure, 6 for a face size of the sky. WebGL2 can paint eight targets in one pass. `webgl.js` (with `BONES_LAYERS=1`) rewrites the translator's GLSL so that the entry runs once for each of up to eight layers and each paint goes to a target of its own.
- **Gain, measured** at 1920x1080 on a quiet machine: `start_third` 3.32 to 2.93 ms (-12 %; visits 3.13, 3.34, 3.32 against 2.93, 2.95, 2.93), `starter` 2.12 to 1.83 ms (-14 %; 2.12, 2.15, 2.11 against 1.83, 1.84, 1.82). By step: fog sums 0.22 to 0.29 ms down to 0.08 (56 passes to 7), fog light 0.22 to 0.10 to 0.12 (56 to 14: it has two outputs), local exposure 0.11 to 0.07 (16 to 2). Pictures a second, free: 318 to 383 in `starter`, since the page makes 100 passes fewer.
  **A fault found by the pictures and mended:** that first form also drew the six faces of the sky at once, and `cube_face` paints only one face a picture; the other five were painted over, and the picture came out with harder shadows (mean 9 of 255 apart). Now an entry is drawn at once only if its text shows that every layer paints or none (`even` in `webgl.js`); `cube_face` keeps its six passes (0.005 ms). Measured again after that, with other agents busy on the machine (load 20 to 44): the steps read the same (fog sums 0.076 and 0.079, light 0.100 and 0.122, local exposure 0.071), the whole picture 1.84 ms in `starter` (1.84, 1.82, 1.84) and 3.06 in `start_third` (3.44, 2.99, 3.06); the unchanged page read 2.22 (2.62, 2.22, 2.19) and 4.09 (4.09, 4.24, 3.94) beside it, more than on a quiet machine, because a change of target is page work too and waits when the processor is busy. Those rows of the unchanged page count as disturbed; that the page with fewer passes held its time under load is a gain of its own.
- **Games and browsers.** Every game with `sky` or metered exposure: all 3D starters. Any WebGL2 (`webgl.js` asks how many targets a pass may have and takes up to eight).
- **Work.** Three to five days. The translator should write the stacked text itself and know from the WGSL which entries paint every layer alike (the trial patches GLSL with regular expressions when the pass first runs, in the middle of a frame, and reads the rule off the text); tests in `engine/wgsl` and the host.
- **Risk.** Medium: a program with eight outputs and eight times the entry compiles longer; an entry that the rule reads wrongly paints layers it should have left, as the trial did at first. The picture test finds it at once.
- **Picture.** The same to the last bit after the mending: 0 of 921,600 pixels differ in `start_third`, `starter` and `start_boat`.
- **WebGPU, native.** Not touched.
- **Test.** The census counts the passes: `sky fog` in 22 steps where it had 113; `node notes/next/webgl/card/pictures.mjs GAME 90 --swap=notes/next/webgl/card/suspects.mjs --only=base,layers` says 0 pixels.

### 4. The sky's light without waiting for the card (measured: the page stands 3 to 5 ms for each read at the screen's pace, 7 to 15 ms at a free one)

- **What.** The nine numbers of the sky's light are drawn into a row of texels, copied into a buffer on the card, and then `c.copy_buffer(m.sh, 0, uni, sh_at, 144)` (`engine/gfx/sky.blood:334` and `:364`) wants them in the frame's uniforms. `webgl.js` can only do that through memory: `near()` calls `readPixels`, and the page stands still until the card has done everything it was given. It happens whenever the sky is captured: every twelfth picture in `starter`, `start_third` and `start_race`, every fourth in `start_boat`, every third in `start_split`.
- **Gain, measured** as the time the page stood in `readPixels`. At a free frame rate: 1.2 ms a picture in `start_third` (0.083 reads a picture, so 15 ms a read), 1.8 in `start_boat` (7 ms a read), 1.1 in `start_race` (13 ms), 2.5 in `start_split` (7 ms); at 4K 1.8 to 3.4 in `start_third`. A read costs about what the card still has to do, which at a free rate is several pictures. At the screen's pace (60 pictures a second): 0.28 ms a picture in `starter` (3.3 ms for each read) and 1.67 in `start_boat` (5.2 ms a read, every third or fourth picture). On this card that is a third of a frame's time and no picture is lost; a card that needs 12 ms for its picture loses one at each read, since the page then waits for all of it.
- **How.** `readPixels` into a pixel-pack buffer and a fence, both of WebGL2 itself; when the fence is through, a picture or two later, `getBufferSubData` and the copy. The sky's light eases from one capture to the next anyway. The first capture stays as it is, for the first picture needs it.
- **Games and browsers.** Every game with `sky`. Any WebGL2; weak cards gain most.
- **Work.** Two days with the test (a later read of the same buffer must wait for the one on its way).
- **Risk.** Medium: the light of the sky arrives one or two pictures late; pictures compared frame by frame must be taken after the sky has settled.
- **Picture.** The same once settled.
- **WebGPU, native.** Not touched.
- **Test.** The census counts `read back times`: 0 after the first capture.

### 5. Fog sums by columns (counted: 7 times fewer loads; needs 3)

- **What.** `sum` of `FOG_SUMS` adds, for the texel of layer z, the z + 1 cells before it: 1,596 cells a column of 56 layers, 14.7 million loads and as many `exp` a picture, where the compute shader walks each column once (56). With proposal 3 one invocation paints eight layers: let it walk on from layer to layer inside the pass and start with the sum up to its first layer: 8 + 16 + … + 56 = 224 cells a column.
- **Gain.** Nothing on this card, where the passes are the cost (0.08 ms are left after trial 2). On a card a hundred times slower at loads, 14.7 million of them are milliseconds; counted, not measured.
- **Work.** One day after 3: a twin text written for eight layers.
- **Picture.** The same numbers added in another order.

### 6. The lit pixel weighed with WebGL2 too (counted: one pass and 16 bytes a pixel less; the picture gains)

- **What.** With metered exposure `Frame.weighs` gives 0 without compute shaders (`engine/gfx/frame.blood:1166`), because the weight comes to the uniforms by a copy of buffers that WebGL2 can only make through memory (as in 4). So the samples are joined plainly by a blit, and then `resolve` runs over the joined picture: its shader fetches the same texel four times and its weights cancel. It costs a whole-size `rgba16float` pass and does nothing; and edges against very bright things are rough, which `engine/rhi/README.md` lists as missing. The lit shader can read the exposure where `resolve` reads it today, from the data texture of the meter (one texel, the same for every pixel), and weigh as with WebGPU: then the blit joins weighed samples, `resolve` is not drawn, and the edges are those of WebGPU.
- **Gain.** Measured cost of `resolve`: 0.010, 0.015, 0.043 ms at 720p, 1080p, 4K (under 1 %). Counted: 16 of about 185 bytes a pixel. The picture: fine edges at bright things.
- **Work.** Two days: a second way for `bones_weigh` to its number, pictures compared with WebGPU at bright edges.
- **Risk.** Low to medium: one fetch more in every lit pixel (the probe says free here).

### 7. Tell the card what it need not keep (`invalidateFramebuffer`) (not measurable here)

- **What.** `storeOp: 'discard'` and `depthStoreOp: 'discard'`, which the engine sends, are dropped in `webgl.js`, and the samples stay valid after they were joined. Call `gl.invalidateFramebuffer` at the end of a pass for what is discarded, and for the samples after the blit that joins them (the idea is three.js's, `WebGLTextures.updateMultisampleRenderTarget`); where the browser has `WEBGL_multisampled_render_to_texture` (Chromium on Android), draw into the texture with samples that never leave the tile (three.js: `useMultisampledRTT`).
- **Gain.** None on a desktop card. On a card that draws in tiles the 48 bytes a pixel of the opaque pass are then not written to memory and read back, of about 185 moved a picture; counted.
- **Work.** One day for `invalidateFramebuffer`, three for the extension (a second way through `frame()` and `fit()`).
- **Risk.** Low for the first: a wrong invalidate shows as rubbish at once, in every picture test.
- **Test.** On a phone, by `v09/android`: the census there.

### 8. Small, each under 1 % here and 8 bytes a pixel on weak cards

- **The last pass into the canvas.** With WebGL2 the picture is drawn into a texture and turned over by a blit (0.012 ms at 1080p, 0.026 at 4K; 8 bytes a pixel). With WebGPU the last pass draws into the canvas. The same could hold here with the picture drawn upside down in that pass (the sign of y and the winding, in the vertex text of passes that draw to the screen). Two days; every picture test proves it.
- **Cloud layers as flat pictures.** Two blits a picture (0.016 ms at 1080p, 0.047 at 4K; 8 bytes a pixel) because a layer of a texture cannot be bound as a flat one. `sky` could keep the two pictures that take turns as two textures where there are no compute shaders. One day.

### 9. Card times for `app.Quality` with WebGL2 (a decision, not a gain)

The clock is built in for whoever measures. A game is told nothing, so with WebGL2 `app.Quality` still judges by the gaps between pictures alone. Giving it the card's time (the host's `timings` answers as with WebGPU) would let it tell a slow card from a busy page. Two things speak for a trial of its own first: a pass of many draws holds page time too, and at 60 pictures a second the same picture reads 13.9 ms on this card where it reads 2.1 at a free rate (section 10): a card with little to do takes its time.

## 8. What does not pay

| Idea | Measured | Why not |
| --- | --- | --- |
| Fetch a lamp's texels once, not field by field (`lamp_once`) | 0 % at 4K, -2 % at 1080p (`start_third`) | The card's compiler joins equal fetches already |
| A uniform block where a storage buffer is a data texture | 0.068 ms against 0.068 for eight whole pictures (probe) | A fetch of a small texture costs what a uniform costs here |
| No `invariant gl_Position` | -1 % at 4K, -3 % at 1080p | Under the 8 % that count as a difference |
| Values at the pixel's middle, not `centroid` (`one_place`) | +1 % and +1 % | The same |
| A `switch` where a constant array is asked by a number (`disc_switch`) | -3 % at 4K | Under 8 % |
| Parts of the lit shader left out after the start, for WebGL2 too (`Frame.settles`) | WebGPU with all parts kept (`BONES_WHOLE=1`): 0 % at 4K, -1 % at 1080p in `start_third` | In the starters the parts that fall away cost the card nothing; they pay in games that use few features, and for the first picture |
| Draws kept from picture to picture | WebGPU without bundles: card 0 %, page 0.83 against 0.66 ms | A gain of the page, not of the card: `v09/gl-thread` |
| Smaller fog, fewer steps of the clouds, bloom of fewer levels | 1.9 million of 43 million samples a picture are the twins' | The texels are not the cost; the picture would lose and the card not notice |
| One sample where four are (`one_sample`) | -4 % at 1080p (3.16 to 3.03), -8 % at 4K (5.86 to 5.40) in `start_third` | On this card; on a weak one section 5 counts 108 of 185 bytes a pixel to it, and the game's quality steps choose it already (`MANY`) |
| Transform feedback for particles | not built | The same step as drawing into textures, a second path in `webgl.js`, and no packing either (section 6) |
| Grass without compute shaders | not built | Two weeks for a meadow of the near rings that does not bend under feet |

## 9. What could not be measured

- **Weak cards and cards that draw in tiles.** Only the RTX 5090 was here. Section 5 is counted. Proposals 5, 7 and 8 rest on counts alone; `v09/android` and `v09/gl-measure` have the machines.
- **Other drivers.** WebGL2 here is ANGLE on OpenGL on Linux. On Windows it is ANGLE on Direct3D 11, on a Mac ANGLE on Metal, in Firefox and Safari their own. The price of a change of target (3.0 µs here), of `textureGrad` and of long loops may be other there; the census runs anywhere `tools/browser.mjs` does.
- **`mediump`.** Every program is `highp`; on this card they are the same.
- **The clock itself** sees the time between the first and the last call of a pass, so in a pass of hundreds of draws it holds page time too (38 ns a draw in the probe, 1 to 2 µs in the engine). Passes of few draws are not touched by that; the opaque pass was checked from the other side, by leaving parts of the shader out.
- **Card memory in use**: WebGL2 does not tell. Counted from the targets only.
- **How long a read-back holds a player's picture at the screen's pace**: measured on this card only (3 to 5 ms a read, no picture lost); whether a weak card loses a picture at each read follows from proposal 4's reasoning, not from a measurement.

## 10. How it was measured

- **The clock.** `EXT_disjoint_timer_query_webgl2` is there in Chromium on this machine (64 bits for `TIME_ELAPSED`, none for `TIMESTAMP`, so durations only). [card/probe.mjs](card/probe.mjs) proves it with no engine: one dear whole-picture shader, N steps a pixel, eight draws into `rgba16float` at 1920x1080, the same work sent through WebGPU and timed by its timestamps.

  | Steps a pixel | WebGL2, ms (least to most of 9) | WebGPU, ms |
  | --- | --- | --- |
  | 1 | 0.073 (0.067 to 0.076) | 0.076 |
  | 8 | 0.167 (0.166 to 0.171) | 0.166 |
  | 32 | 0.641 (0.640 to 0.645) | 0.626 |
  | 64 | 1.271 (1.268 to 1.275) | 1.230 |
  | 128 | 2.533 (2.528 to 2.550) | 2.432 |

  It grows in a straight line with the work, agrees with WebGPU's clock within 4 %, scatters by under 1 %, counts in steps of 0.1 µs, and nothing leaks from one query into the next: a cheap draw right after a dear one reads 0.008 ms, and so does one after dear work that no query held. A second browser gave the same numbers.
- **What the clock also counts.** WebGL2 hands the card its calls one by one, WebGPU a finished list. So the time between the first and the last call of a pass holds, beside the card's work, whatever the card waited for the next call. The same probe, with nothing to shade: 2,000 draws of 16x16 pixels with a new uniform before each read 0.079 ms with WebGL2 (0.003 for the same pixels in one draw) and 0.032 with WebGPU, so 38 ns a draw against 16; 200 passes of 64x64 pixels into two targets by turns read 0.592 ms with WebGL2 (0.006 for the 200 draws into one target) and 0.281 with WebGPU, so **3.0 µs for a change of target against 1.4**. In the engine a draw is many more calls than in the probe (program, blocks, textures, attributes), and passes of many draws read 1 to 2 µs a draw more than with WebGPU: a pass of few draws is the card's work; a pass of hundreds of draws is partly the page's, and belongs to `v09/gl-thread`.
- **Built in.** `webgl.js` now answers `timestampWrites`, `createQuerySet` and `resolveQuerySet` with such queries when the page measures (`BONES_PROFILE=1`), so `bones.perf()` gives `gpu` and `passes` with WebGL2 as with WebGPU, and `tools/profile-web.mjs` and the panel show them. Only then: with the clock `rhi.timing` would answer in games too, and `app.Quality` and the render scale read it, which is a change of its own (proposal 9). Test: `node tools/test-web-host.mjs "how long the card took"`.
- **The census.** [card/census.mjs](card/census.mjs) serves a build with `webgl.js` changed as it is sent: a query of its own around every pass and every copy, in every frame, so that a copy is not hidden in the pass that asked for it, and with the engine's timer name for each. With WebGPU it gives every pass a timestamp, also those the engine does not time. Three visits a way by turns, 6 s to settle, 4 s (about 400 frames) counted, the frame rate free, quality High (`BONES_QUALITY=2`), the camera standing after Enter. Times are the mean over the frames of a visit and the middle of three visits. `finish` and `readPixels` are not used: results are read frames later, when the card says they are there.
- Under the measuring lock, one game and size a turn. Rows: [card/rows/](card/rows/).
- **The built-in timers agree with the census.** `census.mjs --plain` leaves `webgl.js` as it is and reads `bones.perf()`: `start_third` at 1920x1080 gave 2.84, 3.09 and 2.76 ms with WebGL2 where the census reads 3.16, of which 0.1 are passes the engine gives no timer; with WebGPU 1.01, 1.09, 1.01 against 1.07.
- **A free frame rate, and why.** At the screen's pace (60 pictures a second, `--capped`) the same picture reads far longer: `starter` at 1920x1080 then reads 13.9 ms a picture where it reads 2.1 free, and the opaque pass, the first after the pause, 6.1 ms where it reads 0.46. Most likely the card clocks itself down when it has little to do (not proven; the same was not tried with WebGPU). Such times say how lazy a card is, not how much work it has. So every time on this page is at a free frame rate, where the card is busy; only the waits of the page in proposal 4 are also taken at the screen's pace.
- **Other agents on the machine.** A pass of WebGL2 holds the page's calls, and the page slows when the processor is busy. Rows taken while another job ran beside them are set aside in `rows/disturbed.jsonl.gz` with the reason and were measured again; where a later turn ran with the machine busy (load 20 to 44 of 24 cores, from 21:20 on), the page says so beside the numbers and leans on the times of single steps.

## 11. What is on the branch

Three commits of code, so that each can be taken alone, and one of notes.

- **Built in, whole, with a test**: card times with WebGL2 for whoever measures (`engine/rhi/web/webgl.js`, `host.js`, `perf.js`; test in `tools/test-web-host.mjs`; `engine/rhi/README.md`; `changes/gl-card.md`).
- **Trial 1, exposure in short steps** (`engine/gfx/twins.blood`, and the group counts in `eyes.blood` and `post.blood`): always on without compute shaders. To make it whole: a test that the four steps give the list `METER_WGSL` gives; the same for `harmonics`.
- **Trial 2, several layers a pass** (`webgl.js`, only with `BONES_LAYERS=1` in the address): not for joining as it is. The comment at `LAYERS` says what is missing.
- **Tools** in [card/](card/): `probe.mjs` (the clock, with no engine), `census.mjs` (every pass and copy of a game, both ways; `--swap` for changed copies, `--from` for another build, `--texts` writes the GLSL out, `--capped`, `--hold`, `--plain` for the built-in timers), `suspects.mjs` (the changed copies), `table.mjs` (the tables of this page from the rows), `pictures.mjs` (a changed copy's picture against the unchanged one). Rows in [card/rows/](card/rows/), packed, a visit a line: `census` (the seven games at three sizes, both ways), `suspects` (the changed copies and their unchanged neighbours), `trials` (the first two forms of the exposure trial, and the layers trial before it was mended), `trials2` (the exposure trial as it is: lines by turns, unchanged build then trial build, both named `base`), `layers2` (the layers trial after the mending; the machine was busy), `together`, `capped` (at the screen's pace), `moving` (walking), `calls` (GL calls a picture), `plain` (the built-in timers), and `disturbed`: the 24 rows set aside because another job ran beside them, each with its reason.

Tests run: `tools/test.sh --changed=origin/join/0.9` on the tree as committed, on 8 cores: without a card 1,371 of 1,371 tests in 68 packages and 16 suites (among them `check`, `lint`, `webgl2`, `host`, `docs`, `size`), 1,073 s; with a card, under the lock, 370 of 370 tests in 7 packages and 15 of 16 suites. The one that failed is `web-host`, in one case of 345, on the WebGPU way: "the script that held the page up is not named" in the panel's report, which names what a pause came from; other agents had the machine busy then, and the case passed when run again alone, page and worker (`node tools/test-web-host.mjs "the panel shows"`). The new case for the clock passed in both runs. `node tools/release.mjs check` accepts `changes/gl-card.md`. Not run: the suites that run only by name (`webgl`, `threads`, `native`, `web`), and nothing on another machine or browser.

## 12. Lines for the one writer

- `docs/PERFORMANCE.md:1609` says "`gpu` is null and `passes` empty where the browser gives no timestamps (Safari, WebGL2)". New: "`gpu` is null and `passes` empty where the browser gives no timestamps: Safari, and WebGL2 in a browser without `EXT_disjoint_timer_query_webgl2` or when the page was not opened with `BONES_PROFILE=1`. With WebGL2 a time holds the page's calls of that pass too."
- A table for `docs/PERFORMANCE.md`, card time of a picture with WebGL2 beside WebGPU: the first table of section 1.
- CHANGELOG: the line in `changes/gl-card.md`, for the clock. If trial 1 is joined, one more under "Changed": "Browsers without WebGPU: metering the exposure takes a tenth of the card time it took (0.41 to 0.04 ms a picture on an RTX 5090)."
