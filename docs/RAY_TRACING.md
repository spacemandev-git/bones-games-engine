# Hardware ray tracing

**Possible today in native games, but not with the wgpu-native release that `tools/fetch-native.sh` downloads.** A patch of about 360 lines to that same version
adds what is missing; `tools/build-wgpu-rays.sh` applies it and builds the library. It is optional. Without it, and in every browser, `rhi.has_rays()` is false and games
draw as they always did. Package: `engine/rays`.

## What is missing in the release, and how we know
wgpu-native v29.0.1.1, the newest when this was written. `engine/rhi/native/rays/probe.c` traces three rays at two triangles.

| Question | Answer |
| --- | --- |
| Does it know the GPU can? | Yes: the adapter reports `WGPUNativeFeature_RayQuery` |
| Can a device have it? | No: "experimental features are not enabled". The switch is fixed to off in its source |
| Can C build structures? | No: the headers have no call for it and no way to bind one |
| Is the rest there? | Yes: wgpu-core and naga inside it do all of it, for Vulkan and Metal |
| With the patch? | The probe hits both triangles at the right distance with the right numbers and misses where it should: "ray tracing works" |

Ways not taken:
- **Vulkan directly**: wgpu-native does not hand out its Vulkan device, and a structure made outside wgpu cannot be bound in its shaders. It would also do nothing for Macs.
- **A small library beside it**: the types behind its handles are private to the static library.
- **Waiting**: the main branch of wgpu-native still has the switch off.

## Getting it
```sh
tools/fetch-native.sh            # as before
tools/build-wgpu-rays.sh         # needs git, Rust (rustup.rs) and libclang; half a minute on 20 cores plus the downloads
tools/build-wgpu-rays.sh test    # runs the probe again
tools/fetch-native.sh            # back to the release
```
`gpu.c` looks for `webgpu/wgpu_rays.h`, so the same source builds with either library. People who only fetch lose nothing. To give rays to them too, host the built
libraries (52 MB each, one per platform) and pin their checksums in `fetch-native.sh`. The patch must be carried to each new version of wgpu-native.
`BONES_RAYS=0` turns rays off for one run.

## Limits that come from below
- wgpu never refits a structure: it builds it anew each time. Bent meshes are built for speed instead, and `rays` spends a budget per frame.
- wgpu calls all of this experimental: mistakes in its use may crash instead of giving an error. The host checks handles and sizes before it calls.
- On Metal naga runs a whole ray at once, so a shader cannot turn down a hit half way. Cut-outs start a new ray behind each hole, on every platform.
- A scene costs about 0.8 us of CPU time per instance each time it is built, and it is built whenever something moves.

## To check on a Mac (nothing here has run on Metal)
1. macOS 15 or later: `tools/build-wgpu-rays.sh` builds, links without warnings about versions, and ends with "ray tracing works".
2. `tools/test-host.sh ray_calls`, `tools/blood test games/gputest`: the tests in `rays_tests.blood` cover standing, moving and bent meshes, mirrors, cut-outs and what casts no shadow.
3. `tools/shot.sh render_demo build/a.png 60 1920x1080` with `TIME=15` and `RAYS=0`, `1` and `3`, `VIEW=0` to `5`: same shadows in the same places; in the car paint (`VIEW=1`)
   pergola, lamps and floor the right way round, with the right colours. Wrong colours would mean instance numbers arrive wrong; solid cards for leaves, that cut-outs fail.
4. `WALKERS=200 MOVERS=3000`: shadows follow. The `build` and `pose` timers show numbers, not 999.
5. Times of `sun`, `opaque` and `late` against `BONES_RAYS=0`. M1 and M2 have no hardware for rays: Metal then does it in software, so also decide whether to leave it on there.
6. With the released library: everything as before, `rays false` in the demo's report.
