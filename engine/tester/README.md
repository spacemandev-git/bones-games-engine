# tester

Figures that look for faults in a game: the part of [`tools/bones players`](../../docs/PLAYERS.md) that needs no process, no files and no clock. The tool plays with it against games it starts;
[`games/show_players`](../../games/show_players/README.md) plays with it inside a page. Both ask the game through a function, as [`pilot`](../pilot/README.md) does.

```blood
let role = tester.Role.new(.Hurried, seed)
let b = seat.sit(model, "near", seed, 1280.0, 720.0)
b.wake({ q => try { game.ask(q)? } })?
while !b.over() && b.tick < b.until {
    let told = b.ready({ q => try { game.ask(q)? } }, mut seat, false)?
    let said = role.next(std.json.Value.parse(team.tell(mut seat, b, told, "")) ?? std.json.Value.Null)
    let verbs = said.pop() ?? ""
    for l in said { team.side(mut seat, b, l) }
    b.answer({ q => try { game.ask(q)? } }, verbs)?
}
team.close(mut seat, b, episode, "")
let shown = tester.judge(team.finds, { f => begin_again(); tester.again({ q => try { game.ask(q)? } }, f) ?? false })
```
| File | |
| --- | --- |
| `table.blood` | a turn: what a player is told, and what its answer does |
| `verbs.blood` | reads an answer: verbs, raw inputs, or a reason why not |
| `body.blood`, `side.blood` | turn a verb into keys, mouse and clicks; `side` is for games seen from the side |
| `roles.blood` | newcomer, explorer, hurried and rule breaker: programs, no language models |
| `team.blood` | board, journals, who gets credit |
| `proof.blood` | what counts as wrong, and whether the same inputs show it again |

A verb runs to its end before the call returns, up to 40 s of play. A page that shows it plays the game ahead and draws what was kept.

How it was measured, and what it does not find: [tools/players](../../tools/players/README.md).
