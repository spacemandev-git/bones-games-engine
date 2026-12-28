# What Blood's own packages can give Bones (28 December 2026, Blood 0.0.25)

All 90 packages under `pkg/` looked through by their pages; those named here can be fetched by our release (tried with `blood pkg lock`), unless it says otherwise. Bones already uses `math`, `image`, `kv`, `toml`, `tls`.

| Package | For | State |
| --- | --- | --- |
| `quic`, `http.h3` | WebTransport for browsers: QUIC with datagrams, HTTP/3, extended CONNECT with `webtransport` are there | in the comparison of `v09/net-line`; links ngtcp2 and OpenSSL 3.5, no word about Windows |
| `ui` | interfaces written in Blood; windows around a game | tried by `v09/ui-ways` |
| `motion` | springs and easing for screens | weighed by `v09/ui-ways` |
| `svg` | icons from .svg files, at build time | weighed by `v09/ui-ways` |
| `verify` | tests that walk all states and shrink a fault | offered to `v09/net-fair`; later physics, saves, realm |
| `metrics` | a server's numbers for monitoring | in the brief of the recording, if time is left |
| `lua` | mods and scripts without a compiler | not in 0.9. Tried: 0.5 MB, 172 kB packed, in a browser build; a million simple loop steps in 50 to 60 ms on a busy SpaceSpark: enough for rules, not for hordes. Our grafts (wasm) are faster but need the compiler |
| `ui.web`, `ui/a11y` | what a screen reader needs | not in 0.9; the new interface leaves room for it |

**Not worth it, for Bones has its own that does more or fits games better:** `audio`, `shader`, `materials`, `noise`, `color`, `gpu`, `timeline`, `watch`, `graph`, `ratelimit`, `fuzzy`; `lz4`, `snappy`, `xz`, `brotli` (zstd and deflate are in `std`). This judgement rests on their pages, not on a trial.
**Nothing to do with games:** databases, documents, chains, telemetry, terminals and the like.

Mind: Blood calls its TLS and cryptography early and unaudited.
