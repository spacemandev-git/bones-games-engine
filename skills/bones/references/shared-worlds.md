# Playing together

Two different things. Choose before you write a rule, because the rules are built differently.

| | Room: `net` | Shared world: `realm` |
| --- | --- | --- |
| Players | 2 to 8 who trust each other, 16 at most | strangers; 1,000 at once have been measured |
| Who decides | every machine plays the same game, only keys travel (rollback) | the server; players send inputs and wishes |
| Your rules | `impl net.Game`: `tick`, `save`, `load` | `impl realm.World` on the server, `impl net.Mover` on both sides |
| To run | nothing on one network; a relay across the internet | a server program |
| Accounts, saving | no | yes |
| Begin with | `tools/bones new NAME --kind coop` | copy `games/realm_demo` and `games/realm_visitor` |

**For strangers always the server.** A room believes its players: whoever changes their own game can cheat. Say so when your user wants a public game with rooms.
A game that exists and was made for one player: rooms are the shorter way when its whole state fits into `save` and `load` and `tick` has no clock and no chance of its own.

## A room
```sh
tools/net-two.sh my_coop "120 20 5" headless BONES_AUTO=1 BONES_TICKS=600    # two copies, 120 ms there and back, 20 ms uneven, 5 % lost
```
Both must print the same `hash`. `BONES_AUTO` and `BONES_TICKS` are settings of that starter; give your game something like them. When the hashes differ, a field is missing in `save` and `load`, or `tick` uses something that only one
machine knows: a clock, the camera, the size of the window, the order of a `Map`.
Settings: `BONES_NET=lan-host`, then `BONES_NET=lan-join BONES_ROOM=CODE` on the other machine; `BONES_RELAY=wss://…` across the internet. Code: `docs/RECIPES.md`, "Two players over the net".

## A shared world
```sh
tools/blood build realm_demo.server.main -o build/plaza-server
build/plaza-server --data build/plaza                                        # prints: key JL3YS…   Ctrl+C or SIGTERM saves and ends it
REALM_KEY=JL3YS… tools/blood run realm_visitor.main                          # a window into it
REALM_KEY=JL3YS… REALM_WALK=1 BONES_HEADLESS=1 BONES_FRAMES=1200 tools/blood run realm_visitor.main     # walks by itself, for tests
```
The last one ends with a line like `tick 516, at 12.4 11.0, saw 8, 74 words, 30 KB in, 38 KB out`. It needs a graphics card, also without a window. In a browser: `tools/build-web.sh realm_visitor`, then the page with `?REALM_KEY=…`.

Three packages make a clean game: rules (both sides), server, and the game with its window. Copy the server's `package.blood` from `games/realm_demo`, it grants what a server needs.
Order of work: 1. `Mover.step`, the one rule that both sides share. 2. `enter`, `tick`, `leave` with dots. 3. Two visitors see each other. 4. The look. 5. Wishes in `mail`, each checked. 6. `store`. 7. Accounts.

What goes wrong at first:
- **A jump gets lost** when the line stutters: name the bits that are presses in `net.ServerDesc.presses`.
- **Something is seen once or never**: a number that changes twice between two snapshots. What must not be missed goes by `s.tell(…, true)`, to those near, never to all.
- **A trade is half done after a crash**: change all of its records in one tick, with `store.set_all`.
- **Anything a client sent is a wish**: distance, price, target and speed are checked on the server.
- `World` cannot open files, clocks or sockets. Work of that kind belongs to the program around it.
- After an update of the engine a new library may be missing: `tools/blood pkg fetch`.

**A crowd**: `tools/test/realm.sh short` sends 300 simulated players (20 s, Linux only: it uses addresses that a Mac does not have). `tools/swarm/README.md` has the settings and the table.
Name a number of players to your user only with its conditions: everything so far was measured on one machine over loopback, never over the internet, and your own `tick` comes on top.

`engine/realm/README.md`: accounts, saving, running a server for others, what strangers can cost, limits. `engine/net/README.md`: rooms, relay, viewers.
