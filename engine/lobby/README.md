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
- **On a page without a server** (GitHub Pages, itch.io) the same game has "Invite a friend" there instead, see below. `RoomDesc.stun` must name a server for it, or friends only meet inside one network.
- Whoever opens the link first is the host. When the host goes, another one is told `.Hosting`, in the middle of the match too: carry on from what you saw last.
- A latecomer gets `.CaughtUp(seed)` instead of `.Started`. "Restart" in the menu is the host's and brings everybody back into the room; "Quit" leaves it.
- `least` players must be there (2). `note` stands above the list; set it at the end of a match on the guests' side too.
- For scripts: `BONES_NAME`, `BONES_AUTO=1` (always ready, begins with `BONES_PLAYERS`), `BONES_SEED`.

## Invite a friend
"Invite a friend" stands in the title of such a page and in every pause menu. `l.invite(mut k)` opens the same page from a key or button of your own.

| | What the host does | What the friend does |
|---|---|---|
| a relay, or a native game at home | copies the one link or code, for everybody | opens it, and is in |
| a page without a server | copies a link for this friend | opens it, copies the link that is shown, sends it back |
| | opens that link in the same browser, or pastes it | is in as soon as the host has it |

The link that comes back opens a second tab, which hands the answer to the game in the first one. Put `lobby.pass_on()` first in the start of your game, so that this happens before that tab builds its world.

**Into a round that is on.** With `least` 1 and `authoritative`, whoever plays alone goes on with the same round, now as its host, and gets `.Hosting`. Give their own thing the number of the room then:
```blood
.Hosting => if w.seat_of(ALONE) is .Some(i) { w.seats[i].uid = l.online.room.me } else { w.inherit() }
```
While the host is alone, menus and the page stop time, as they did before. Friends get `.CaughtUp`. With `least` 2 everybody meets on the page with the list first.

Every friend needs a link of their own, and 15 can be out or in use at a time. When the host leaves, the room is over: guests of an invitation know each other only through the host. Some networks let no direct line through; the page says so after 20 s. Both pages say that the two learn each other's address.

`games/start_party` is a whole game on it: `tools/bones new NAME --kind party`. Its `rules.blood` knows nothing of the network.
Tests lay out all pages, for 1, 2 and 16 people, at nine sizes; `node tools/net-dogfight.mjs` invites friends into the middle of a fight, with and without a relay; `node tools/net-share.mjs` fills a room by one link, and `node tools/net-person.mjs` plays in one with real keys and a thumb.
