# Hardware ray tracing

**Possible today in native games, but not with the wgpu-native release that `tools/fetch-native.sh` downloads.** A patch of about 360 lines to that same version
adds what is missing; `tools/build-wgpu-rays.sh` applies it and builds the library. It is optional. Without it, and in every browser, `rhi.has_rays()` is false and games
draw as they always did. Package: `engine/rays`.

## What is missing in the release, and how we know
Bones pins wgpu-native v29.0.1.1. `engine/rhi/native/rays/probe.c` traces three rays at two triangles.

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

Start with the normal libraries from `tools/fetch-native.sh`. The source build needs Git, Rust and libclang. The installer links and runs a probe
against a staged candidate before replacing anything. It saves the standard library for rollback.

```sh
tools/build-wgpu-rays.sh
tools/build-wgpu-rays.sh test
tools/build-wgpu-rays.sh pack
```

The last command makes an archive for this OS and architecture and prints its SHA-256. For a trusted archive from a matching build,
`tools/build-wgpu-rays.sh install ARCHIVE SHA256` uses the supplied digest, checks the patch and runs the same probe without Rust.
Obtain the digest from a trusted source. No binaries are downloaded by this command. Use `tools/build-wgpu-rays.sh restore` for the saved
standard library, or `tools/fetch-native.sh` for a fresh one. Rebuild the game after switching libraries. A previously linked executable keeps its own version.

## Choosing a mode

`rays.Rays.with_mode(frame, mut batch, .Sun, rays.RaysDesc {})` selects the sun. The alternatives are `.Off`, `.Reflections` and `.Both`.
Choose when creating the batch, before adding models. `.Off` skips all tracing structures and shaders. The existing `Rays.new` keeps its original defaults.
Unsupported devices, browsers, `BONES_GPU=low` and `BONES_RAYS=0` use the standard renderer. Keep shadow maps for terrain, water and other non-batch geometry.

The render demo starts with maps. Set `RAYS=1` for shadows, `RAYS=2` for reflections, `RAYS=3` for both.
The report's `rays true` describes device capability. With `RAYS=0` there should still be zero traced instances.

## Limits that come from below
- wgpu never refits a structure: it builds it anew each time. Bent meshes are built for speed instead, and `rays` spends a budget per frame.
- wgpu calls all of this experimental: mistakes in its use may crash instead of giving an error. The host checks handles and sizes before it calls.
- On Metal naga runs a whole ray at once, so a shader cannot turn down a hit half way. Cut-outs start a new ray behind each hole, on every platform.
- A scene costs about 0.8 us of CPU time per instance each time it is built, and it is built whenever something moves.

## Verification on Apple M4

On a 10-core GPU running macOS 26.2, Blood 0.0.20 and the pinned Metal build, the probe hit instance 7 at distance 5 and instance 9 at distance 8,
then missed. All 110 GPU and ray tests passed. Test the patched build with the host checks and GPU suite, then repeat the render comparison.

```sh
tools/test-host.sh ray_calls
BONES_HEADLESS=1 BLOOD_NO_VERDICT_CACHE=1 tools/blood test --release -k 'gputest.' -k 'rays.'
tools/blood build render_demo.main --release -o build/render_demo
node tools/test/rays.mjs build/render_demo build/ray-check --views
```

The runner records screenshots, logs and JSON. It checks for real instances in traced runs and verifies the forced fallback. The optional views cover all six cameras.
Inspect foliage cutouts and shadows, and check the reflected beams and lamps in the red and blue paint. The stress case adds 200 skinned walkers and 3,000 movers.
On this Mac the acceleration-structure build slot was unavailable (`999` in the demo). The pose and frame timers worked.
See [measured times and limits](../engine/rays/README.md#numbers). Test on your own hardware before enabling an effect.
