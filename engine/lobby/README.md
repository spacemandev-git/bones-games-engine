# lobby: meet before the match

The pages on which up to sixteen people come together: a name, a link to copy, who is there and who is ready, a chat, and the host's switches
(begin, send away, let nobody else in). They work with mouse, keys, gamepad and touch, from a phone to a wide screen. Under them is `net.Online`.

```blood
let l = lobby.Lobby.open(mut k, net.RoomDesc { game: "party", version: 1, members: 16, authoritative: true, direct: true })

// every frame
if !k.begin() { return }
let _ = l.begin(mut k)                                    // receives, and shows its pages while no match is on
for e in l.news() { match e { .Started(seed) => fresh(seed), .CaughtUp(seed) => fresh(seed), _ => {} } }
while l.tick(mut k) { step() }                            // in a match and alone. `l.hosts()`: this machine decides; else show what the host says
l.end()                                                   // sends

l.finish("Ann won with 86 beds")                          // the host ends the match: everybody is back in the room, for another one
```

- **`l.tick` takes the place of `k.tick`.** It hands on keys, buttons and touch, so read them inside: `k.actions.pressed("dash")`. A game that counts with `l.ticks(dt)` calls `k.step()` at the start of each tick.
- **Who comes by a link is asked for a name and is in.** Such a link is `https://…/#CODE`; `tools/bones share GAME` gives it ([net](../net/README.md#one-link-for-everybody)). Everybody else finds "Play together" in the title.
- Whoever opens the link first is the host. When the host goes, another one is told `.Hosting`, in the middle of the match too: carry on from what you saw last.
- A latecomer gets `.CaughtUp(seed)` instead of `.Started`. "Restart" in the menu is the host's and brings everybody back into the room; "Quit" leaves it.
- `least` players must be there (2). `note` stands above the list; set it at the end of a match on the guests' side too.
- For scripts: `BONES_NAME`, `BONES_AUTO=1` (always ready, begins with `BONES_PLAYERS`), `BONES_SEED`.

`games/start_party` is a whole game on it: `tools/bones new NAME --kind party`. Its `rules.blood` knows nothing of the network.
Tests lay out both pages for 1, 2 and 16 people at nine sizes; `node tools/net-share.mjs` fills a room by one link, and `node tools/net-person.mjs` plays in one with real keys and a thumb.
