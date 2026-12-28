# Dogfight

Propeller planes over one island: mountains, a canyon and the sea. You are in the air a moment after you press Play, against bots, and friends drop into the same
fight. First to 20 kills wins, or whoever leads after five minutes. Up to sixteen may fly; bots fill up to eight and make room for people.

![A plane goes down in smoke over the valley](still.webp)

| | Keyboard and mouse | Gamepad | Phone |
| --- | --- | --- | --- |
| Steer | mouse: the plane flies where you look; or W A S D | left stick | left thumb |
| Guns | left button or Space | R2 | Guns |
| Seeker | right button or E, once the ring has closed | X | Seeker |
| Flares, against a seeker behind you | F | B | Flares |
| Boost | Shift | A | Boost |
| Slow | Q | L2 | Slow |
| Look back | C | Y | |
| Scores | V | Back | |
| Invite a friend | I | pause menu | pause menu |

Bots leave a newcomer alone for the first 25 seconds.

## Friends
**On a plain web page, without any server:** press I in the middle of the fight, or choose "Invite a friend" in the menu.

1. You send your friend a link, in any chat. It is good for one friend.
2. The friend opens it and sends the link back that they see there. Open it, or paste it on the page with the invitation.

The friend is in your fight a moment later. Nothing waits meanwhile: you fly on, and up to fifteen can come this way. When you go, each of them flies on in a match of
their own. How it works, and what a page that embeds the game must allow (`clipboard-write`): [Invite a friend](../../engine/lobby/README.md#invite-a-friend).

**With one link for everybody:** `tools/bones share dogfight` puts the game and its rooms on one port of your machine and prints the link; lead friends there with a tunnel or a
proxy of your choice. Whoever opens it is in the running match, and when the host leaves, somebody else's game takes over with all scores.
A page on another server does the same with `BONES_RELAY`, the address of a [relay](../../docs/uses/worlds-for-many.md).

**What others learn:** machines that talk to each other directly know each other's internet address, so invite people you know. To find its own address, a game asks a public server of
Cloudflare (`stun` in `room()`), and only once a room is open; whoever plays alone talks to nobody. Behind some strict firewalls a direct line does not form; only the way with a relay works there.

## Work on it
| File | What is in it |
| --- | --- |
| `types` | what all parts share, and the numbers of the game |
| `flyer`, `pilots` | how a plane flies; the bots |
| `war` | the match without window and network: seats, shells, seekers, scores |
| `wire` | what travels between host and guests |
| `land`, `models`, `effects` | the island, the planes, smoke, fire and sound |
| `island`, `island_text` | the island's heights as 154 KB that are read at the start, and how they are written |
| `hud` | marks, dials, help, scores |
| `dogfight` | ties them together; `room()` names the room |

Raise `version` in `room()` whenever the rules or the island change: others are then turned away with a sentence.

**The island** comes from a recipe and some drawing in `land` (`made`), which takes a second or two. So the game brings the finished heights along instead.
After a change there, write them again with `tools/blood run --release dogfight.write_land.main`; a test fails until you do. Ground, fields and roads are laid at the start, from
`COVER`, `FIELDS` and `WAYS`: a change to those needs nothing more. Trees and sounds come while the title already stands (`Game.later`).

```sh
tools/blood test games/dogfight
tools/test.sh dogfight              # the same, and real players: browsers with keys, mouse and thumb, native games, with and without a relay
node tools/net-dogfight.mjs invite build/pictures      # one of alone, invite, link, match, with a picture of every step; needs the builds
```
`BONES_SEED=7` gives the same match again, `BONES_LONG=1500` ends it after so many ticks, and `BONES_TELL=1` writes down four times a second how your plane does.
