# Worlds for many

Two friends in one match, or a hill on which strangers meet: both can be made, natively and for browsers.

![A crowd on a green hill pulls stones up around a fire; the corner says "69 here"](worlds-for-many.webp)

*`tools/bones run my_world` with a hundred simulated players, seen by one who came along. The server shows each player only those who are near.*

There are two ways, and one question decides: **do the players know each other, and does the world end with the match?**

| | A room | A shared world |
| --- | --- | --- |
| For | a match among friends: 2 to 8 players, up to 16 | strangers, hundreds of them, in a world that stays |
| Who decides | everybody's machine plays the same game and only keys travel | a server decides everything; players send keys and wishes |
| You run | nothing on one network or with an invitation, a small relay for everybody else | a server program |
| Accounts, saved world | no | yes |
| Trust | **the players trust each other**: a changed game can cheat, so give the code of a room to friends and never publish it | the server believes nothing it is told |
| Begin with | `tools/bones new my_coop --kind coop` | `tools/bones new my_world --kind world` |
| Package | [net](../../engine/net/README.md) | [realm](../../engine/realm/README.md) |

**You need** a working checkout: [README, Quick start](../../README.md#quick-start), steps 1 and 2. Run everything from its folder.

If you drive a browser game yourself over `BONES_LINK`, build the page with `BONES_AGENT=1 tools/build-web.sh GAME`. The [tool link](../../engine/agent/README.md#the-link) comes with the copy that `tools/bones` builds for itself.

## Two players

**1. Make the game**, and play it against itself: two copies on this machine, over a line that is as bad as you say.
```sh
tools/bones new my_coop --kind coop
tools/net-two.sh my_coop "120 20 5"                                             # two windows; 120 ms there and back, 20 ms uneven, 5 % lost
tools/net-two.sh my_coop "120 20 5" headless BONES_DRAW=0 BONES_AUTO=1 BONES_TICKS=600    # without windows or a graphics card, for tests
```
```
one: net: hosting room VKV7NY6Q837PH2AJ
two: net: looking for room VKV7NY6Q837PH2AJ
one: net: result {"tick":600,"hash":1869820776,"seat":0,"caught":3,"missed":0,"won":false,"rollbacks":69}
two: net: result {"tick":600,"hash":1869820776,"seat":1,"caught":3,"missed":0,"won":false,"rollbacks":63}
```
The two `hash` are equal: both saw the same game, although keys came late and some never came.

**2. On two machines** of one network. The first makes a room and shows its code on the screen; the second needs that code. Both need the same build of the game.
```sh
BONES_NET=lan-host build/my_coop                                                # shows: Room VKV7NY6Q837PH2AJ: waiting for a friend
BONES_NET=lan-join BONES_ROOM=VKV7NY6Q837PH2AJ build/my_coop                    # on the other machine
```
**Across the internet** there are two ways. A menu can make the same choices: `net.Online.enter`.
- **With an invitation, and no server.** "Invite a friend", in the title or the pause menu, gives a link for any chat; the friend sends a link back, which you open or paste. In `games/dogfight` they drop into the fight you are in. This works from one browser to another, so a game on a plain web page is enough. Some networks let no direct line through, and both of you learn each other's internet address: for people you know. Between two homes the game must name somebody who tells it how the internet sees it, `RoomDesc.stun`: [Finding the way](../../engine/net/README.md#straight-from-player-to-player).
- **With a relay that you run**: [Run a relay for real](../../engine/net/README.md#run-a-relay-for-real). It reaches everybody, with a short code instead of two letters. `RoomDesc { direct: true }` lets players talk straight to each other where that is possible.

**3. Your own rules** go into `tick`, and every field it touches into `save` and `load`: [the recipe](../RECIPES.md#two-players-over-the-net). No clocks and no chance in `tick`, or the two games drift apart; the game says so when they do.

## One link for all your friends
Up to sixteen in browsers, with nothing to install and nothing to paste. The host's machine plays the match for everybody.
```sh
tools/bones new my_party --kind party
tools/bones share my_party
```
```
my_party is on port 47800: page, files and rooms.

  on this machine:   http://localhost:47800/#8GPBJJ99YEY8ERCL
  for your friends:  https://YOUR-ADDRESS/#8GPBJJ99YEY8ERCL
```
**The way in is yours to choose:** a tunnel to `http://localhost:47800` (Cloudflare, ngrok, Tailscale), a proxy on your own server, a forwarded port with `--lan`. It has to bring HTTPS and let WebSockets pass. A Cloudflare quick tunnel needs no account: `cloudflared tunnel --url http://localhost:47800` prints an address. If you know the address beforehand, add `--at https://…`, and "Copy the link" in the room gives the whole link.

Open the link yourself first: whoever is first is the host. Keep that page open; it may be in the background. When the host closes it, somebody else's machine takes over. The port and the code stay the same the next time; `--fresh` makes a new code.
Any game with rooms can be shared, `coop` too. What it needs: [the lobby](../../engine/lobby/README.md), and [how the page finds its room](../../engine/net/README.md#one-link-for-everybody).

- **Who can come in?** Whoever has the link, and everybody they give it to. The host can lock the room and send people away. The page and files of the game are open to anybody who finds the address, so share nothing that has secrets in its `assets`.
- **It is not a server.** When your machine sleeps or `bones share` ends, the room is gone.

## A shared world

**1. Make it, and go in.** The first `run` starts a server on this machine and a player; the next one is a second player in the same world.
```sh
tools/bones new my_world --kind world
tools/bones run my_world --window
tools/bones run my_world --window         # again: somebody else
```
```
made games/my_world
the server has started: REALM_URL=udp://127.0.0.1:60198 REALM_KEY=RY9QHDP8DBHVL85WEY2Z…
```
A ring of stones has fallen, and it takes many hands to raise it. Walk with W, A, S, D, hold E at a rope, talk with Enter. The button in the corner makes an account; guests need none.

**2. Send a crowd.** A hundred players who walk and pull by themselves, over real connections:
```sh
tools/bones run my_world --crowd 100
tools/bones run my_world                                    # a player without a window, for tools: it stands still until told
tools/bones play my_world "hold W 2s, wait 6s"
tools/bones look my_world --out build/world.png             # the picture above
tools/bones stop my_world                                   # everybody out; the world is saved
```
```
100 simulated players are on their way
tick 482 (8.0 s), paused, 1280x720
values: things 64, first stone distance 3600, whole ring distance 21600, does 0, people 69
stopped my_world-dbcab3, my_world-8bc276, my_world-0cfc3c, my_world-18f1a6
```
This server lets everybody in, because it is for trying. One that you run yourself takes 32 players from one address: step 5.
`--web` lets a browser in: `tools/bones run my_world --web` plays the browser build in the same world.

**3. Change a rule.** They are all in `games/my_world/rules.blood`, and server and game use the same file. Let people run instead of walk, and count the version up, so that older games are told they do not fit:
```blood
pub const VERSION: u32 = 5                // was 4
const STRIDE: f32 = 0.4                   // was 0.24: metres in a tick, and 20 ticks are a second
```
```sh
tools/bones test my_world
```
```
ok: 25 tests pass in games/my_world
```
Change the numbers as you like, `WORK` for example, how heavy a stone is: the tests still hold. When you add a rule, add a test that says what must always be true of it.
A world that is kept remembers the old rules too: stones that lay half raised still do. To begin again, use another `--data` folder in step 5.

**4. Understand the parts.** `README.md` in the folder of the game names every file. These are the moments that every world has, in `server.blood`:

| In the world | When |
| --- | --- |
| `admit` | somebody knocks, and `realm` has checked who they are: let them in, or say why not |
| `enter`, `leave` | they are in, they are gone: read and write their record |
| `tick` | 20 times a second: move everybody by their input, say with `put` what others see of them, with `look` from where they look |
| `mail` | a word or a wish has come. Believe nothing in it, check it like a letter from a stranger |

The game draws the player's own steps at once and corrects them when the server's word comes; the others glide a moment behind. `realm.Visit` does all of that.
`store.set("person/$uid", bytes)` keeps something. What changes in one tick is saved together or not at all, so no trade is ever half done.
The same in 40 lines, to copy: [A world on a server that a thousand players share](../RECIPES.md#a-world-on-a-server-that-a-thousand-players-share).

**5. For others.** Build the program and let it serve. It prints its key, which a game needs to know that this is really your server.
```sh
tools/blood build my_world.main -o build/my_world
build/my_world serve --lan --data build/my-world            # --help lists all settings
REALM_URL=udp://203.0.113.5:24700 REALM_KEY=… BONES_ASSETS=games/my_world/assets build/my_world         # a player elsewhere
```
```
my_world 2 on port 24700 of this machine, 20 ticks a second, up to 2000 players, 0 records
120 players, 127 things; tick 1.1 ms, 99 % 35.0, worst 38.3, late 7; out 138 KB/s, in 172; turned away 0, dropped 0
```
- **The key** is in `server.key` in the data folder. Lose it, and no game that is already out gets in again; whoever has it can pose as your server. Keep one copy apart, guard it like a
  password, and leave it out of ordinary backups.
- **32 players from one address** are let in. Whoever comes after them reads why not, and gets in when there is room. For a school, an event or a crowd of your own: `--per-address 200`.
  `REALM_URL=… REALM_KEY=… build/my_world crowd 120` sends one to your server, and says so when it meets this limit.
- **The saved world**: `tools/blood build realm_data.main -o build/realm-data`, then `build/realm-data check build/my-world/world`. The same tool lists, copies, bans, makes the first admin
  and gives a new password, some of it only while the server is stopped. For a backup choose a new name. The tool leaves an existing destination or its `.part` folder alone.
- A service for Linux, browsers on `https://` pages, firewalls: [Running it](../../engine/realm/README.md#running-it).

## Will it carry them?

`tools/swarm` measures it: real connections, half over UDP and half over WebSocket, that walk, wave and talk, and compare what they are shown with what the others really did.
```sh
tools/test/realm.sh short          # 300 players who come, go and lose their line: 20 seconds
tools/test/realm.sh foes           # 16 kinds of hostile clients beside honest players: 4 minutes
```
`foes` needs Linux: its players use addresses that a Mac does not have. `short` runs on both; only on Linux does it also measure the server's time and memory.

What came out for the bare world of that tool, 20 ticks a second with a snapshot in each:

| | 1,000 players, spread out | 500 players in a square of 40 m |
| --- | --- | --- |
| time for a tick: half of them, 99 % | 6.5, 45.6 ms | 19.6, 54.9 ms |
| the server takes | 0.31 of a core, 41 MB | 0.53 of a core, 62 MB |
| sent to each player: half, 99 % | 2.4, 2.9 KB/s | 16.4, 18.6 KB/s |
| somebody's action is seen by a neighbour after: half, 99 % | 88, 140 ms | 102, 256 ms |
| shown something wrong, words or presses lost | none | none |

*Conditions: everything on one machine, over its own loopback and not over the internet, 24 cores that other work kept 76 to 92 % busy, 8 seconds each. A tick has 50 ms. Your own rules in `tick` come on top, on one thread.*
With 4,000 players spread out an action took 344 ms until half of the neighbours saw it, and 1,600 ms until 99 %: too slow to play. More rows: [swarm](../../tools/swarm/README.md#measured).

## People who live there

**Residents** are experimental: characters with a home, habits and a memory, in text files. Three live on the hill of `start_world` when you ask for them:
```sh
tools/blood build start_world.main -o build/start_world --release
build/start_world serve --residents games/start_world/residents --data hill
```
They live by habit; a program of yours may think for them. Tell your players that they talk to a machine: [Residents](../RESIDENTS.md).

## Limits

- **It has not met the internet.** Delay and loss were acted out. No finished game with real people has run on it.
- **Nobody independent has checked the cryptography** of rooms, sessions and accounts. Send no secrets over them, and do not trust them with more than a game.
- **The code of a room is its only key.** Whoever has it and a changed program can speak as any other player, take over as host and open the lock that `room.locked` closes. To be rid of
  somebody, open a room with a new code.
- **A large flood can still make a server or a relay unreachable.** What a stranger can make grow has a limit, but the line to the machine has one too. A flood can also keep people from
  logging in with a password from a place that is new to their account.
- A power cut costs about the last second. The whole world is in the server's memory and on one machine: send copies elsewhere.
- Accounts never expire. No payment, no matchmaking, no mail: who forgets a password gets a new one from you, with `realm-data`.
- One world is one process. Several for one world ([zones](../../engine/realm/README.md#zones-a-world-larger-than-one-process)) are **experimental**: not together with accounts; the ports between
  them must never be open to the internet; whoever crosses a border waits until the save is on the disk, on a busy one for seconds, and others may not see them meanwhile, so give the server a disk of its own ([zones](../../engine/realm/ZONES.md)); their clocks must agree to a second or two; and whoever was sent away can come back once all zones have been started again.
- The server keeps out strangers who flood it, not players who play by your rules in a way you did not think of: check every wish.
