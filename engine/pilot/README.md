# pilot

How a program plays a game it has never seen: it tries the keys, finds its way, and turns what it wants into keys and mouse travel. [`tools/record`](../../tools/record/README.md), [`tools/players`](../../tools/players/README.md) and
`tools/bench` play with it, and so does [`games/show_players`](../../games/show_players/README.md) in a page.

It has no input or output of its own. The game is a function that takes a request of the link (`docs/AGENTS_GUIDE.md`) and gives the JSON it answers, so it may be a process at the end of a socket or a simulation in the same memory:

```blood
let model = pilot.learn({ q => try { game.ask(q)? } }, 1280.0, 720.0)?        // what each key does
let who = pilot.Player.new(.Goals, model, seed, 3, 1280.0, 720.0, bounds)
let events = hands.wish(who.wish(state, others, own, tick), tick)              // inputs for the next 3 ticks
let next = pilot.State.read(pilot.need({ q => try { game.ask(q)? } }, "act 3 ${pilot.wire(events, tick)}")?)
```
| File | |
| --- | --- |
| `ask.blood` | the game as a function, and what it says when it is gone |
| `state.blood` | what a game answers: place, markers, goals, numbers |
| `learn.blood` | holds each key and compares with holding none: walking, turning, jumping, steering |
| `find.blood` | where one has been, and ways around walls that were bumped into |
| `player.blood` | players that wander, explore, go for goals, or play a file |
| `hands.blood` | wishes to key presses at ticks, and the format of inputs |
| `dice.blood` | chance from a seed |

The same answers give the same inputs, on every machine.

## Limits
- It learns only the controls a game names with `Agent.control`.
- Walls are found by walking into them. Doors that open later are tried again after a while.
