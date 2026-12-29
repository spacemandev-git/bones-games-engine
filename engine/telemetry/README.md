# telemetry

What a game tells its maker about itself: how it runs, how it is played, and when it broke off. It goes as [OpenTelemetry](https://opentelemetry.io) writes it down (OTLP/JSON: logs, metrics and traces), so any Collector takes it. **Bones sends nothing unless you give an address and the player says yes.**

```blood
const TELLS: str = """
to https://tell.example.org
version 1.2
died level by        where you lost, and to what
coins                how many coins you found
boss_fight           how long the fight with the boss takes
load_level level     how long a level takes to load
"""
kit.KitDesc { title: "My game", tells: TELLS }               // with kit that is all for speed, rounds and crashes

g.k.tell.event("died", "level=$level by=${foe.kind}")        // from rules too: it only takes, and never fails
g.k.tell.count("coins")
g.k.tell.measure("boss_fight", seconds)                      // arrives as a spread, not one by one
let s = g.k.tell.begin("load_level", "level=3")              // and later g.k.tell.end(s)
```

**TELLS is the whole truth.** One line for each name: the name, the facts that come with it, two spaces or more, and words for the player, who reads the same text in the settings. A name or a fact that is not there is left out, and the log says so. A slip in the address, or in the line `for children`, means that nothing is sent at all. The engine's own names stand in `names.blood`, and nowhere else.

Without `kit`: `Telemetry.open(TELLS, "my_game")` once, `asks()` and `answer(yes)` for the question, `pump()` in every frame, `close()` at the end. `telemetry.blood` has every call.

## The player
- Before the yes nothing is written down, let alone sent. A no is kept for good and clears what waits; the switch in the settings can change both.
- A yes is kept with the names and the address that it was given for. When a new version names more, or another address, it is asked again.
- The number of a session is drawn anew at every start and is not kept. No number lasts, so two starts cannot be tied together. How long somebody plays is told as day, week, month or later, counted from the day of the yes.
- While somebody plays, a mark in the store holds the number of the session. When it is still there at the next start, the game broke off: `app.crash` goes in a letter of its own under the **old** number.
- The machine is told by its kind: `nvidia rtx 50`, `up to 16 GB`, a `middle` window. Many browsers never name the card.

## Limits
| | |
| --- | --- |
| Waiting at most | 200 events, 100 spans, 32 names of numbers. What is over is left out and counted: `bones.lost` |
| A letter | about 20 KB, one written a frame, the first after 15 seconds, then one round a minute |
| Nobody takes it | again after 10, 20 and 40 seconds, or later if the site asks (`Retry-After`). After three lost letters a game is quiet until its next start; a server goes on |
| A value | 64 bytes, a name 48, a line 8 facts. Never put in what a player typed |
| Silent | without a window, for tools, and while `hush(true)`: replays, films, ticks that are played again |
| In a browser build | 109 KB, 40 with gzip, in a small 3D page; less where the game has more. Less than 2 KB in a game with `kit` and without `tells` ([`held`](../held/README.md)) |

- Memory is told every ten seconds, and at once after the yes.
- What waits leaves when the page is hidden, the app goes to the background or the game ends, and once a minute before that. The last letter is a good try and no promise: a system may end an app without a word, and Firefox was seen to drop it when a tab is closed.
- In a browser the Collector has to allow the page (CORS: `Content-Type`, and `Access-Control-Expose-Headers: Retry-After`). Let that hold for a while (`Access-Control-Max-Age: 7200`), or a page that closes has no time to ask first.
- A no in one window holds in all of them: a browser hears of it within a second, other systems before the next letter. A yes switches nothing on elsewhere. A no that cannot be written down, as on a full disk, is obeyed, said in the log and written again.
- A graphics card that went away is told as a game that broke off; without `kit` say `broke()` before `close()`.
- Two windows of one game at the same time share the mark, so one of them may tell of a crash that was none.
- A game that a phone ends in the background is not told as a crash.
- Rollback games (`net.Online`) tell from the picture and not from the tick.

## A tool on this machine
`BONES_TELL=http://127.0.0.1:4318` sends everything there and nowhere else, without asking and in every kind of run, also without TELLS for what the engine tells itself. Only addresses of this machine are taken, or a link could send a player's data to a stranger. A browser build of a game without `tells` needs `BONES_WITH=tells`.

## A server
`Telemetry.serve(ServerDesc { … }, now)` has no player and no question. It is given the time (`at`), hands over its letters (`due`) and is told what became of them (`landed`). Sums and spreads run on from its start.
