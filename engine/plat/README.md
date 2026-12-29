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

## Ask a site
A game asks over HTTPS without waiting, natively as in browsers:

```
let q = plat.Ask.start("https://api.example.org/scores")          // plat.AskDesc: headers, POST, PUT or DELETE with a body, limits for size and time
if q.done() is .Some(a) { if a.good() { show(a.text()) } else { say(a.why()) } }     // once a frame, in what `needs { plat.Plat }`; also `status` and `body`
```
Only `https://`, and `http://` to this machine. Certificates are checked, redirects are not followed, 16 at a time. The system's own TLS does it, on Linux the player's libcurl. In a browser the other site has to allow the page (CORS). Tried on Linux, natively on Windows, in Chromium, and on one Android phone; macOS and an app on an iPhone are not.

`keep: true` is for a letter that may outlive the page or the program: 64 KB of all such together, more is refused with a sentence. At its end a program waits for them, half a second at most. `Plat.away()`
says when to write it: 0 the player is here, 1 nobody sees the game, 2 it ends; a game that asks this gets a frame for it at once. `Answer.retry` is what the site says in `Retry-After`, in seconds, else 0
(in a browser another site has to send `Access-Control-Expose-Headers: Retry-After`).

## The two sides
`plat.blood` declares the calls. Natively `native/*.c` answers them with SDL3, in browsers [`host.js`](../rhi/web/host.js), which also holds the graphics and so stays with `rhi`; a call
added to one is added to both. `tools/fetch-native.sh` gets SDL3, `tools/test-host.sh`, `tools/test/net.sh` and `tools/test-web-host.mjs` test the sides.

`platform.c` opens a window but knows no graphics card. `gpu.c` of `rhi` hands it five functions before the program begins (`bones_plat_card` in `native/bones_plat.h`): open, resize, size,
lost, present. A program without `rhi` has none; its window stays empty, and all else works.

`rhi.Host` keeps a few calls that `platform.c` answers (`say`, fonts, `clip_set`, `typing_at`), for painters such as `ui`, who have only that service.

## Gamepads
`Plat.gamepad(i, …)` gives six axes and fifteen buttons of pad 0 to 7, in the same order for every make. `pad_info` tells name, maker, family and what the pad can, `pad_raw` its numbers as the device sends them, `pad_map` lays a map over those, `pad_motion` reads its sensors, `pad_rumble` runs four motors, `pad_light` colour and number. `app.Pads` is the comfortable way. A run without a window sees no device unless `BONES_PADS=1`; [docs/CONTROLLERS.md](../../docs/CONTROLLERS.md) says what was tried.
