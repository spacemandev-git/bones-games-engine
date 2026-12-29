# Bones on Linux

Native games run through Vulkan (wgpu-native) and SDL3, browser games in Chromium with WebGPU. Measured on two machines:

| Card | Processor | Driver | System |
| --- | --- | --- | --- |
| RTX 5090 | x86-64 | NVIDIA 620.85 | an Arch relative |
| GB10 | aarch64 | NVIDIA 580.178 | Ubuntu 24.04 |

The first 30 demos ran natively on both cards, and their pictures at frame 60 matched the Mac's. Games named here that are not in `games/` are in [v0.4.0](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games). The later ones have run natively on the GB10.
In headless Chromium those 30 ran on the RTX 5090 and 28 of them on the GB10; there `fluid_demo` and `vfx_demo` were too slow to be pictured on a busy machine (see the limits).

## From a fresh clone

1. Tools: `git`, `curl`, `unzip`, `zip`, `xz`, `ar` (binutils), `cmake`, `make`, Node 20.14 or newer with `npm` (from [nodejs.org](https://nodejs.org) or conda-forge if your system's is older), Clang and LLD. Browser builds want Clang and LLD 23.1.8 or newer, from [LLVM's release](https://github.com/llvm/llvm-project/releases) while conda-forge has none (29 December 2026; take the `.tar.xz`, for the `.tar.zst` opens only with `zstd --long=30`): 23.1.0 to 23.1.7 can make wrong code of a loop and are refused.
   LLD 20 could not link browser builds on aarch64 (`undefined symbol: __truncsfhf2`); 23 can.
2. Headers that decide what SDL can do. Without the first line there is no window, without the second no sound.

   | | Ubuntu, Debian | Arch |
   | --- | --- | --- |
   | Windows | `libx11-dev libxext-dev libxrandr-dev libxcursor-dev libxi-dev libxfixes-dev libxss-dev libxtst-dev libxkbcommon-dev libwayland-dev wayland-protocols libegl-dev` | `libx11 libxext libxrandr libxcursor libxi libxfixes libxss libxtst libxkbcommon wayland wayland-protocols` |
   | Sound | `libasound2-dev libpulse-dev libpipewire-0.3-dev` | `alsa-lib libpulse pipewire` |
   | Tools | `git curl unzip cmake make ninja-build` | `git curl unzip cmake make ninja` |

   No administrator rights? Everything can come from conda-forge with `micromamba` (this is how we built):
   `clang clangxx lld cmake ninja zip unzip xorg-libx11 xorg-libxext xorg-libxrandr xorg-libxcursor xorg-libxi xorg-libxfixes xorg-libxrender xorg-libxscrnsaver xorg-libxtst xorg-xorgproto libxkbcommon alsa-lib pulseaudio-client`,
   then `export CMAKE_PREFIX_PATH=$PREFIX PKG_CONFIG_PATH=$PREFIX/lib/pkgconfig` before step 4.
3. The Blood compiler, as in the README, and `export PATH="$HOME/.blood/bin:$PATH"`. With another version there, from 0.0.19 on, `blood` fetches the one that `workspace.blood`
   names. Tried on x86-64 and arm64.
4. In the clone:

   ```sh
   npm ci                                   # playwright-core
   npx playwright-core install chromium     # only for browser pictures
   sh tools/fetch-native.sh                 # wgpu-native, glibc 2.31 to link releases against, SDL3 and the player for videos built from source
   tools/blood pkg fetch                    # the libraries in package.lock
   tools/blood check
   tools/shot.sh starter build/s.png        # a native picture, no display needed
   tools/build-web.sh starter && node tools/web-shot.mjs starter build/w.png
   ```

A game packed by `tools/pack.sh` needs only glibc 2.31 or newer, a Vulkan driver and its loader (`libvulkan.so.1`). X11, Wayland and sound libraries are loaded when present.
A game with a [film](../engine/video/README.md#linux) brings its own small player, 0.34 MB packed, and needs the film as `.webm`: `tools/bones video add film.mov my_game` makes it. Seen without a window only; [what is not tried](../engine/video/README.md#not-tried-on-a-real-machine).

Playwright keeps its browsers in one folder for all projects (`~/.cache/ms-playwright`), and an install removes those that no project it knows of still uses.
If other checkouts share the machine, install with `PLAYWRIGHT_SKIP_BROWSER_GC=1`. `CHROME=path` makes the tools use a browser of your own.

At every start `TU: error: … VK_ERROR_INCOMPATIBLE_DRIVER` may appear: a Mesa driver for another chip saying it does not fit. It is harmless.

## Choosing the card

A machine with two cards uses the fast one. To force one, name its driver file:
`VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json build/starter`.

## Browsers

- Chromium finds no WebGPU adapter the first time a page asks on an NVIDIA card, and finds it the next time. `web/host.js` asks up to ten times.
- Headless Chromium leaves the WebGPU canvas black in screenshots; the tools read the finished frame back and lay it over the page. With a display (also `Xvfb`) the canvas shows.
- `tools/browser.mjs` passes `--enable-unsafe-webgpu --ignore-gpu-blocklist --enable-features=Vulkan --use-angle=vulkan --disable-vulkan-surface`.
  With an Intel and an NVIDIA card in one machine it also gives Chromium only the NVIDIA driver (`VK_DRIVER_FILES`), or frames fail with
  `Requested allocation size … is smaller than the image requires`.
- With NVIDIA's driver 620.85.02 a first visit could end with "the GPU went away", and the page said "The GPU was reset". It is a race in the driver, while the browser makes its very first pipelines. Since 0.7.0 a game makes those
  so that we no longer meet it: 0 of 230 starts, 3 of about 160 before. If you see it all the same, reload the page.
- Chrome on Linux may keep WebGPU switched off for players: `chrome://flags/#enable-unsafe-webgpu`.

## Four things Vulkan does not forgive

All four looked fine on macOS. Keep them in mind when something works there and not here.

- **Timers.** Resolving a timestamp query that was never written makes the GPU wait for ever: wgpu asks Vulkan to wait for each result.
  On NVIDIA the game stops after its first frames and the kernel log says `NVRM: Xid … 32`. The host resolves only the timers a frame wrote.
- **Workgroup memory.** WGSL says `var<workgroup>` starts at zero. wgpu-native v29.0.1.1 compiles every pipeline with
  `zero_initialize_workgroup_memory: false` and its C API cannot change that, so natively it holds leftovers. Clear it in the shader, then
  `workgroupBarrier()`. `node tools/test/workgroup.mjs` finds shaders that forget.
- **Remainders of negative numbers.** WGSL says `-1 % 6` is -1. wgpu turns it into SPIR-V's `OpSRem`, which Vulkan leaves undefined for
  negative operands; NVIDIA answers 3. Division is defined: `let r = a - a / n * n; select(r, r + n, r < 0)`.
- **Reading back.** Vulkan wants a barrier before the CPU reads mapped memory and wgpu leaves it out. On an NVIDIA GB10 the bytes landed some
  microseconds after the fence, so a read could show what the memory held before. The host sends a second small submission behind every read
  (`settle` in `gpu.c`); `games/gputest` tests it.

## When something is wrong

- `[bones gpu] the GPU has finished nothing for 120 seconds`: the driver stopped. `journalctl -k | grep -E 'Xid|amdgpu|i915'` often says why.
- A game in the browser says "The GPU was reset": the graphics process died. NVIDIA's driver 620.85 can do that during the first pictures; then the page has already loaded itself anew once, by itself. Load it again.
- The Vulkan validation layer names most mistakes: install `vulkan-validation-layers` (Ubuntu: `vulkan-validationlayers`), then `VK_INSTANCE_LAYERS=VK_LAYER_KHRONOS_validation build/starter`.
  It always reports `VUID-StandaloneSpirv-None-10684` for shaders made by wgpu; that one does no harm we know of.

## Not tested, and known limits

- Games in a real window, with sound, or with a gamepad: all runs here were without a display.
- AMD cards beyond two: an integrated Radeon Vega with Mesa 26.3 runs all twelve starters, natively and in Chromium ([times](PERFORMANCE.md#an-older-amd-chip-09)). Intel ones beyond a few pictures. Mesa's software renderer on aarch64 ends the program at the start.
- The package names for Ubuntu, Debian and Arch come from their lists; the builds here used the conda-forge set for tools.
- A game runs only where glibc is at least as new as on the machine that built it.
- `fluid_demo` and `vfx_demo` are slow in Chromium on NVIDIA, for a reason not found yet: 4 and 13 frames a second on the RTX 5090, while `gi_demo`
  ran at 44 and `water_demo` at 39 beside them on the same busy machine. Natively they are fast.
- On a fast card `vgeo_demo` shows its coarsest far ground for the first second or so in the browser, as a thin bar on the horizon.
- GPU frame times are not recorded here yet.
