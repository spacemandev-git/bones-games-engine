# Worlds for many

There are two ways to play together, and the first question decides which: **do the players know each other, and does the world go on without them?**

| | A room | A shared world |
| --- | --- | --- |
| For | a match among friends: 2 to 8 players, up to 16 | strangers, hundreds of them, in a world that stays |
| Who decides | everybody's machine plays the same game and only keys travel | a server decides everything; players send keys and wishes |
| You run | nothing on one network, a small relay across the internet | a server program |
| Accounts, saved world | no | yes |
| Trust | **the players trust each other**: a changed game can cheat | the server believes nothing it is told |
| Begin with | `tools/bones new NAME --kind coop` | `games/realm_demo` |
| Package | [net](../../engine/net/README.md) | [realm](../../engine/realm/README.md) |

**You need** a working checkout: [README, Quick start](../../README.md#quick-start), steps 1 and 2. Run everything from its folder.

## Two players

**1. Make the game**, and play it against itself: two copies on this machine, over a line that is as bad as you say.
```sh
tools/bones new my_coop --kind coop
tools/net-two.sh my_coop "120 20 5"                                             # two windows; 120 ms there and back, 20 ms uneven, 5 % lost
tools/net-two.sh my_coop "120 20 5" headless BONES_AUTO=1 BONES_TICKS=600        # the same without windows, for tests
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
Across the internet both need a relay that you run: [Run a relay for real](../../engine/net/README.md#run-a-relay-for-real). A menu can make the same choices: `net.Online.enter`.

**3. Your own rules** go into `tick`, and every field it touches into `save` and `load`: [the recipe](../RECIPES.md#two-players-over-the-net). No clocks and no chance in `tick`, or the two games drift apart; the game says so when they do.

## A shared world

**1. Start a server.** `games/realm_demo` is a whole one in 80 lines: people walk, talk to those near them, and leave.
```sh
tools/blood build realm_demo.server.main -o build/plaza-server
build/plaza-server --data build/plaza
```
```
plaza 1 on port 24700 of this machine, 20 ticks a second, up to 2000 players, 0 records
key JL3YS72BMVVLPW5FUYHB5DMGM5KWY4JSWRBRPUFEB38RVQWV8DLE
```
The key tells a game that this is really your server. It is made at the first start and kept in `build/plaza/server.key`: **keep a copy of that file**, for no game that is already out can get in with another one.

**2. Walk in**, from a second terminal with the key you got. Start it several times; W, A, S, D walk, Space says hello.
```sh
REALM_KEY=… tools/blood run realm_visitor.main
```

**3. From a browser**, into the same world: build the page, serve its folder, and put the key into the address.
```sh
tools/build-web.sh realm_visitor
python3 -m http.server -d build/web/realm_visitor      # then open http://localhost:8000/?REALM_KEY=…
```
![A yellow dot and a blue dot on a dark plane; the line above them says "2 here, 2 words heard, WebSocket"](worlds-for-many.webp)

*A visitor in a browser, over WebSocket, sees one who came natively, over UDP. The server takes both on one port. A dot is all the demo draws: how people look is your game's affair.*

**4. Make it yours.** `world.blood` holds the rules, `server.blood` starts them, and `games/realm_visitor` is the player's side. The parts that every world has:

| In the world | When |
| --- | --- |
| `admit` | somebody knocks: give them a number, or say why not |
| `enter`, `leave` | they are in, they are gone: read and write their record |
| `tick` | 20 times a second: move everybody by their input, say with `put` what others see of them, with `look` from where they look |
| `mail` | a word or a wish has come. Believe nothing in it, check it like a letter from a stranger |

The game draws the player's own steps at once and corrects them when the server's word comes; the others glide a moment behind. All of that is in `realm.Visit`.
[A world on a server that a thousand players share](../RECIPES.md#a-world-on-a-server-that-a-thousand-players-share) has both sides in 40 lines to copy.

**5. Accounts.** One more field in the server's `RealmDesc`, and the player's side says who they are:
```blood
realm.serve(realm.RealmDesc { game: "town", accounts: .Some(realm.AccountsDesc {}) }, mut world)            // the server
let v = realm.Visit.open_as(url, key, "town", 1, .Password { name, password, fresh: true }, hello)          // the player; `fresh` makes the account
```
Then `who.uid` in `admit` is the same person's for ever. Guests, tickets instead of passwords, bans and roles are there too: [accounts](../../engine/realm/README.md#accounts-accountsblood).

**6. What stays.** `store.set("hero/$uid", bytes)` keeps something. What changes in one tick is saved together or not at all, so no trade is ever half done. Look into the saved world, also while the server runs:
```sh
tools/blood build realm_data.main -o build/realm-data
build/realm-data check build/plaza/world
```

**7. For others.** `--lan` lets other machines in. A service for Linux, what to do about browsers on `https://` pages, firewalls and a new version of your game: [Running it](../../engine/realm/README.md#running-it).

## Will it carry them? Simulate the crowd

`tools/swarm` sends real connections, half over UDP and half over WebSocket, that walk, wave and talk, and compare what they are shown with what the others really did.
```sh
tools/test/realm.sh short          # 300 players who come, go and lose their line: 20 seconds
tools/test/realm.sh foes           # 13 kinds of hostile clients beside honest players: 3 minutes
```
**This needs Linux**: the players use addresses that a Mac does not have. On a Mac, start the visitor of step 2 several times with `REALM_WALK=1`, and it walks by itself; eight at once did here.

What came out for the bare world of the tool, 20 ticks a second with a snapshot in each:

| | 1,000 players, spread out | 500 players in a square of 40 m |
| --- | --- | --- |
| time for a tick: half of them, 99 % | 6.5, 45.6 ms | 19.6, 54.9 ms |
| the server takes | 0.31 of a core, 41 MB | 0.53 of a core, 62 MB |
| sent to each player: half, 99 % | 2.4, 2.9 KB/s | 16.4, 18.6 KB/s |
| somebody's action is seen by a neighbour after: half, 99 % | 88, 140 ms | 102, 256 ms |
| shown something wrong, words or presses lost | none | none |

*Conditions: everything on one machine, over its own loopback and not over the internet, 24 cores that other work kept 76 to 92 % busy, 8 seconds each. A tick has 50 ms. Your own rules in `tick` come on top, on one thread.*
With 4,000 players spread out an action took 344 ms until half of the neighbours saw it, and 1,600 ms until 99 %: too slow to play. More rows: [swarm](../../tools/swarm/README.md#measured).

## Limits

- **It has not met the internet.** Delay and loss were acted out. No finished game with real people has run on it.
- Nobody outside the project has examined the encryption or the accounts. Do not trust them with more than a game.
- A power cut costs about the last second. Everything saved is in the server's memory, and on one machine: send copies elsewhere.
- No payment, no matchmaking, no mail: who forgets a password gets a new one from you, with `realm-data`.
- One world is one process, up to 2,000 players unless you say otherwise; the table above is what has been measured.
- The server keeps out strangers who flood it, not players who play by your rules in a way you did not think of: check every wish.
