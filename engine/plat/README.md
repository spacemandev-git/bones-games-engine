# plat: the platform

Window, input, clock, sound output, files, saves, settings, clipboard, log and network: everything a game asks of a machine but its graphics card, which is
[`rhi`](../rhi/README.md). A package that only plays sound or sends packets needs `plat` alone, and a server links no graphics library.

```blood
let t0 = plat.Plat.now_ms()
let _ = plat.Plat.store_set("best", std.bytes.of_str("42"))
```

| Service | What | Rather use |
| --- | --- | --- |
| `plat.Plat` | window, events, pads, clock, sound, files, saves, settings, languages, the link of the tools | [`app`](../app/README.md), [`mixer`](../mixer/README.md), [`asset`](../asset/README.md) |
| `plat.Net` | UDP, WebSockets, WebRTC, random bytes | [`net`](../net/README.md), [`realm`](../realm/README.md) |

A function that uses one says `needs { plat.Plat }`; `main`, tests and the exports of a web build `provide` it. In `package.blood`: `Dep { name: "plat", allow_ffi: true }`.

**Older games** write `rhi.Plat` and `rhi.Net`. Both still work, for whoever needs `rhi` anyway: they are other names for these.

## The two sides
`plat.blood` declares the calls. Natively `native/*.c` answers them with SDL3, in browsers [`host.js`](../rhi/web/host.js), which also holds the graphics and so stays with `rhi`; a call
added to one is added to both. `tools/fetch-native.sh` gets SDL3, `tools/test-host.sh`, `tools/test/net.sh` and `tools/test-web-host.mjs` test the sides.

`platform.c` opens a window but knows no graphics card. `gpu.c` of `rhi` hands it five functions before the program begins (`bones_plat_card` in `native/bones_plat.h`): open, resize, size,
lost, present. A program without `rhi` has none; its window stays empty, and all else works.

`rhi.Host` keeps a few calls that `platform.c` answers (`say`, fonts, `clip_set`, `typing_at`), for painters such as `ui`, who have only that service.

## Gamepads
`Plat.gamepad(i, …)` gives six axes and fifteen buttons of pad 0 to 7, in the same order for every make. `pad_info` tells name, maker, family and what the pad can, `pad_raw` its numbers as the device sends them, `pad_map` lays a map over those, `pad_motion` reads its sensors, `pad_rumble` runs four motors, `pad_light` colour and number. `app.Pads` is the comfortable way. A run without a window sees no device unless `BONES_PADS=1`; [docs/CONTROLLERS.md](../../docs/CONTROLLERS.md) says what was tried.
