# Petal Rush

A game for up to sixteen who come by one link, and the start for your own: everybody sows flowers in their colour wherever they run, and who has the most beds
when the sun sets has won. Dash into somebody and they drop a patch in your colour. Bots fill up to six. `tools/bones new NAME --kind party` copies it.

**Play.** WASD, a stick or a thumb on the left half to run; Space or A to dash.

## With friends
```sh
tools/bones share start_party        # the game with its rooms on one port: lead friends there with a tunnel or a proxy of your choice
```
It prints the link. Open it yourself first, because whoever is first is the host and the match runs on their machine. The others need nothing but a browser.
On a plain web page, without that port, "Invite a friend" lets them in one by one: you send a link, and one comes back ([how](../../engine/lobby/README.md#invite-a-friend)).

## Make it yours
- `rules.blood`: the match, without window and network. `Yard.step` is one tick, `Yard.publish` says what the host tells, `Yard.take` what a guest makes of it, `shape` how the numbers travel.
- `start_party.blood`: `serve` is a tick on the host, `visit` one on a guest's machine, whose own runner answers at once and is corrected quietly. The rest draws.
- `assets/meadow.scene`: the place. Its four stones stand where `STONES` in the rules says.
- Raise `version` in `room()` whenever the rules change: others are then turned away with a sentence.
- `stun` in `room()` names a public server of Cloudflare that tells a player's machine how the internet sees it, so that direct lines can form; it learns that address. `"none"` leaves it out: then everything goes by way of the port you share.

`node tools/net-share.mjs` plays it with sixteen: browsers and native games, one who comes late, a host whose page is hidden and one who goes.
