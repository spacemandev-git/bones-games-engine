# rtc: straight from player to player, browsers too

The other end of a browser's `RTCDataChannel`, in Blood: STUN, ICE, DTLS 1.2 and SCTP for one UDP socket. Two native games find each other with it
through home routers as well. Pure: packets, milliseconds and random bytes go in, packets come out; the socket and the clock are yours.

**Nobody has audited this, nor the curves and ciphers of [`p256`](../p256/README.md) and `std.crypto` under it.** It keeps out the curious; do not trust secrets to it.

```blood
let me = rtc.Identity.new(entropy)                      // once per start: a key and a certificate
let p = rtc.Peer.new(me, offers, entropy2)              // one per player; exactly one of the two ends offers
p.place(.Own, ip, port)                                 // where this socket is, and `.Seen` what a STUN server said
send_to_the_other_somehow(p.card().pack())              // up to 1,100 bytes of text, through somebody whom both trust
p.meet(now, rtc.Card.read(text)?)                       // theirs; again when one with more places comes
// every frame or tick
for each packet { p.receive(now, ip, port, packet) }    // false: not for this peer
for m in std.mem.take(mut p.mail) { .. }                // m.channel: rtc.LOOSE or rtc.FIRM; m.data
p.send(data)                                            // at once or never; `tell`: surely, and in order
p.flush(now, mut out)                                   // send all of `out`: ip, port, data
match p.state { .Waiting | .Trying => {}, .Open => {}, .Closed(why) => show(why) }
```
- **A server, one socket for all:** `rtc.Host`. Put its addresses into `places`; `meet(now, key, card, may)` answers the card of visitor `key` with the server's own; `take` every packet for which `is_ours` holds and look into `mail`; `send(key, data)`;
  `flush` every 10 to 50 ms, and `hurry` after single packets, which only looks at those where something happened. `ask` finds out by STUN how the internet sees the socket. Two cards of one visitor lie 2 s apart at least, and it calls nobody.
  By hand: remember who a packet's address belongs to; for a new address `rtc.callee(packet)` is the `name()` of the peer it calls. [`tools/rtc_echo`](../../tools/rtc_echo/rtc_echo.blood) does that in 120 lines.
- **A browser** opens `createDataChannel('', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 })`, and if it likes `{ negotiated: true, id: 1 }` for
  `tell`. `sdpOf` and `cardOf` in [`tools/test/rtc-page.js`](../../tools/test/rtc-page.js) turn cards into SDP and back. It hides its own addresses, so it must be able to reach one of yours.
- **STUN alone:** `stun_ask(id)` with 12 random bytes, `stun_address(packet, id)` for the reply, `stun_answer(packet, ip, port)` for a server, which keeps nothing.
- `route`, `mirror` (your address as they see it), `rtt`, `silence`, `pending`, `skipped` tell how it goes. `close(why)` hands over what was told, then says goodbye; flush until `gone()`.
- It asks for no `caps`, so nobody above it has to grant any.

## Limits
| | |
|---|---|
| Routers | Works unless both sides give every connection another port ("symmetric"), or one does and the other lets in only known ports. Then both hear so after 15 s; there is no TURN, use the relay |
| Not there | IPv6, ICE restart (make a new peer), channels opened later (DCEP), closing one channel (close the connection), DTLS 1.3, certificates without a P-256 key |
| Message | 256 KB (`Limits.message`). Up to 1,132 bytes travel in one packet; a longer loose one is lost when any of its packets is |
| Kept for one peer | 1 MB not read, 1 MB not sent, 16 KB of an unfinished handshake. A loose message that could not leave for half a second is dropped |
| Under way, not confirmed | Loose messages: ten packets at least. After silence one packet, and one more a round trip; reliable ones wait up to 4 s then, or until the line is heard again |
| Strangers | No answer without the password of the card. An address that only a packet names never gets more bytes than came from it |
| An end that dies | noticed after 15 s; a router that changes its address costs under a second when the other end is reachable |

## Measured
On an M4 with other work (load average 30), best of five runs of `build/rtc_echo measure`, both ends in one process:

| | |
|---|---|
| meeting | 0.17 ms of one core for each end; 90 to 100 ms at 10 ms one way through two routers, 5 to 7 ms with Chromium on one machine once both cards are there |
| a message of 32, 1,000, 16,384 bytes | 0.3, 1.5, 40 us, sending and receiving together |
| an idle peer | 0.1 to 1 us a tick, one packet a second, 10 KB |

Tests: the samples of RFC 5769; two ends on a pretend road with loss, delay, repeats and three kinds of routers; broken input at every layer.
`node tools/test/rtc.mjs` talks to Chromium in both roles (12,000 messages of 1 byte to 16 KB, goodbyes, ends that die), `--webkit` to the WebKit of macOS. Firefox 150 and Chromium 148 play over it in [`tools/net_line`](../../tools/net_line/README.md).
