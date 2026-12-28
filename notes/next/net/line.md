# The line for players in browsers

**Built on 28 December 2026, after the user said yes: a WebRTC data channel beside the WebSocket, for `realm` and for rooms over the relay.** First what came of it, then the research that led to it, as it was written.

## What came of it
The real server, 100 ms there and back, uneven by 20 ms, 24 players of a minute in each cell (three runs). In each cell: ms until half of the own inputs count / age in ms of what is shown of others, 99 % are fresher / stand-stills over 100 ms per minute.

| | nothing lost | 2 % lost | 5 % lost | dead 150 ms every 3 s |
|---|---|---|---|---|
| Chromium, direct line | 135 / 307 / 0 | 140 / 311 / 0 | 142 / 313 / 0 | 195 / 341 / 0.05 |
| Firefox, direct line | 136 / 311 / 0 | 144 / 319 / 0 | 138 / 316 / 0 | 195 / 343 / 0.09 |
| Chromium, WebSocket only | 130 / 308 / 0 | 209 / 364 / 0 | 267 / 464 / 0.6 | 376 / 562 / 1.3 |

| What was asked | What was measured |
|---|---|
| at 2 and 5 % within 20 ms of the trial | 15 and 7 ms later in Chromium, 9 and 4 in Firefox; differences under 30 ms are chance |
| nobody of 336 stands still for over 1 s that the line did not cause | nobody of 352, on nine kinds of lines; the longest of all stood 183 ms, on a line that is dead for 150 ms at a time |
| UDP dies in mid-game, both ways: at most 1.5 s | 0.95 to 1.05 s, 24 players. After any gap of a second, on WebSocket too, inputs count about 200 ms later for some 20 s, until the queue at the server is worked off (since then mended, 5 s: [record.md](record.md)) |
| UDP blocked from the start | plays as before, on the WebSocket: 12 players, 2 % lost, 0 stand-stills |
| the server's processor at most 10 % more | 992 players: 34.9 % of a core (34.4 to 35.2) against 33.7 % on WebSocket (32.1 to 34.7), three rounds of 20 s. It sends 4.3 instead of 2.4 MB/s, for the direct line confirms and encrypts once more |
| the web build of a room game at most +8 kB | +5.0 kB (1.6 packed); a game on a server +16.7 kB (4.0 packed), for it had no WebRTC in it; a game that plays alone: not a byte |

The machine was shared: 0 to 32 % idle in the first table, 32 to 59 % for the processor. Every run is in [line.jsonl](line.jsonl), marked `built`. **Not tried:** Safari, phones, a real router, a real mobile network.

Found on the way: one lost message set off the timer for a silent line in `engine/rtc/sctp` (up to 1.7 s of stand-still, between browsers too; mended), and of many who came within one tick only 16 got a line, the others 42 s later (mended).

---

# The research: does WebSocket hurt, and what would I build?

Measured on 28 December 2026 with [tools/net_line](../../../tools/net_line/README.md): the real `realm` server, Chromium 148, Firefox 150 and native clients, 20 ticks a second, each player on a line of their own in a network made with `tc netem`.

**On a good line WebSocket costs nothing. On a poor one a player's own inputs count up to twice as late, and now and then the picture hitches for a quarter of a second to one second. I would build the WebRTC data channel to the server, not WebTransport.** It made browsers as good as native UDP in this measurement, needs no certificate, and most of it is already in `engine/rtc`.

![Two charts: how late inputs count and how old the picture is, for WebSocket, two WebSockets and WebRTC](line.svg)

100 ms there and back, uneven by 20 ms, Chromium. In each cell: ms until half of the own inputs count / age in ms of what is shown of others, 99 % are fresher / stand-stills over 100 ms per minute.

| | nothing lost | 2 % lost | 5 % lost | dead 150 ms every 3 s | bytes/s on the wire to a player | processor for 1,000 players | what a server owner needs |
|---|---|---|---|---|---|---|---|
| WebSocket, today | 104 / 304 / 0 | 201 / 354 / 0 | 273 / 451 / 0.4 | 374 / 557 / 1.0 | 5,100 | 32 % of a core | for `https` pages a proxy with name and certificate |
| Two WebSockets in turn (trial) | 125 / 311 / 0 | 142 / 322 / 0 | 183 / 351 / 0 | 336 / 480 / 0.4 | 5,300 | 31 % | the same |
| **WebRTC data channel (trial)** | 126 / 315 / 0 | 125 / 310 / 0 | 135 / 317 / 0 | 202 / 343 / 0.1 | 5,500 | about 26 % (22 and 2 to 4 for WebRTC; added up) | the same, and the UDP port that native games use already |
| WebTransport (trial, a program in front) | 125 / 305 / 0 | 118 / 308 / 0 | 136 / 318 / 0 | 194 / 339 / 0 | 6,600 | 22 % and 50 % more on one thread | certificate, name, a second UDP port, ngtcp2 and OpenSSL 3.5; Linux or macOS |
| For comparison: native, UDP | 95 / 299 / 0 | 148 / 306 / 0 | 147 / 306 / 0 | 202 / 338 / 0.1 | 3,500 | 22 % | the UDP port |

At 200 ms it hurts more: with 5 % lost, WebSocket needs 454 ms until an input counts and stands still 1.8 times a minute, WebRTC 194 ms and never. At 50 ms and 2 % you hardly notice (134 to 102). Jumps came only on the worst lines, dead every 3 s at 50 or 200 ms. When a line is dead for half a second at a time, nothing helps, native UDP neither.

## What helps cheaply on WebSocket: nothing I would put in
- `TCP_NODELAY` is on already, and rightly: without it 6 to 11 stand-stills a minute. `TCP_NOTSENT_LOWAT`, thin-stream timeouts, a cap on the resend timer, an empty frame between ticks, BBR: no clear gain. Never more than one snapshot under way: about 50 stand-stills a minute.
- **Two connections in turn** is the one real gain, against single losses more than against dead moments. It is about 80 lines and needs a safe way to tie the second socket to the session, so it is no small change.
- A good part of the delay of inputs is a queue at the server that grows with every stall. Emptying it at once makes inputs count 60 ms sooner (201 to 142 at 2 %), but the server is then without an input 2 to 3 times as often. That is a trade, not a gain, so it is not built.

## Why WebRTC and not WebTransport
| | WebRTC over `engine/rtc` | WebTransport with Blood 0.0.25 |
|---|---|---|
| Browsers, [Nov 2026](https://gs.statcounter.com/browser-market-share): Chrome 70 %, Safari 16, Edge 5, Firefox 2.5 | [all of them, Safari since 11](https://caniuse.com/mdn-api_rtcdatachannel) | the same, but [Safari only since 26.4](https://caniuse.com/mdn-api_webtransport), March 2026; older iPhones not |
| Page without `https`, such as a server at home | works | the browser refuses |
| Missing | see the price below | three settings in `http.h3` (I added them, then both browsers connected), stream headers, closing; the [standard is still a draft](https://datatracker.ietf.org/doc/html/draft-ietf-webtrans-http3-16) |
| Libraries | none, Windows too | [ngtcp2](https://github.com/ngtcp2/ngtcp2) (MIT) and OpenSSL (Apache 2.0). In [Ubuntu 26.04](https://packages.ubuntu.com/source/resolute/ngtcp2), [Fedora](https://packages.fedoraproject.org/pkgs/ngtcp2/ngtcp2-crypto-ossl) and Homebrew; Debian 13 has it [too old](https://tracker.debian.org/pkg/ngtcp2). Ubuntu's developer package holds static files, so we could link them in (not tried), and would then owe every security update. No Windows |
| Can the server stay free of them? | nothing to stay free of | yes: my trial is a program of its own in front (820 KB), and `realm` did not change |
| A ready proxy instead | not needed | none found that passes datagrams on in a stable release |
| Audited | no | ngtcp2 and OpenSSL are widely used, Blood's part is not audited. In both cases the session's own encryption lies inside |

**`wss://` from the server itself?** It could be done: `pkg/tls` is pure Blood, reads ordinary certificate files and has the server's side. I advise against it. Its own page says "early pre-alpha and unaudited, do not use it in production", and it would face every stranger before the login. Getting and renewing certificates would still be left to the owner, which a proxy such as Caddy does by itself.

## The price
The trial is about 120 lines (a commit that was not joined). To finish it, I estimate 250 to 400 lines with tests, a few hours of one agent:
1. **Back to WebSocket after a second of silence.** When UDP died in mid-game, the trial stood still for 10 s before it went on.
2. **A fault in `engine/rtc/sctp`:** after several dead moments its window shrinks to one packet and its timer doubles up to 4 s. One of 336 players had stand-stills of up to 3.8 s from it, over half a minute.
3. The server must know its own address, by a setting or by asking a STUN server; clearing up after those who leave; limits; hostile clients in `tools/swarm`.

The line's version need not rise: the WebSocket stays as it is, and the new way is one more that the session moves to. Old games keep their calls and bytes. Without UDP (strict company networks) a player simply stays on the WebSocket.

**If you say no:** leave WebSocket as it is. Up to 2 % loss it is quite playable. If poor lines matter later, two WebSockets in turn bring two thirds of the gain against single losses, a quarter against dead moments, and need no UDP.

## How certain is this?
- **Certain:** the order of the ways, seen in both browsers and in 29 kinds of lines (WebTransport in 11), 8 players of a minute each. TCP really lost and resent (`nstat`, `ss`). Differences under about 30 ms mean nothing: that much depends on where in a tick somebody starts.
- **Less certain:** the machine was shared, 0 to 65 % idle, mostly 31. Late pictures were left out, at most 17 a minute. The processor numbers are rough, and that of WebRTC is added up from two measurements.
- **Not measured:** Safari, phones, real mobile networks, and how many players have such lines. That last one decides how much this is worth.
- Loss in a row is counted in time, not in packets. My first series counted packets and made WebSocket look ten times worse than it is; it is not used here.

Numbers of all runs: [line.jsonl](line.jsonl).
