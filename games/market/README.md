# Lampwick, a market town for everybody at once

A small online world on market evening. One comes ashore at the harbour, carries crates from the quay to the stalls for coins, buys a
painted lantern, talks, waves, dances, trades with whoever stands near, and when the bell rings everybody lights a lantern on the square
and lets it rise together. It runs in a window and in the browser, and without a server too: then the same town runs in the player's own
program, with the same townspeople.

```sh
tools/blood build market.main -o build/market && build/market                     # alone, with 480 townspeople
tools/blood build market_server.main -o build/market_server && build/market_server # prints its address and its key
MARKET_URL=udp://127.0.0.1:24700 MARKET_KEY=... build/market                       # with others
tools/build-web.sh market                                                         # for browsers: ?MARKET_URL=ws://...&MARKET_KEY=...
```

| | keys and mouse | gamepad | touch |
|---|---|---|---|
| walk, run | W A S D or arrows, Shift | left stick, LT | stick at the left; push it all the way to run |
| look | mouse, wheel for nearer | right stick | drag |
| the one thing to do here | E or Space | A | round button |
| ask to trade, or answer yes / no | T / N | X / B | buttons |
| talk; ready words and signs | Enter; Q, 1 to 4 | Y, cross | the button with a figure |
| pause, settings | Escape | Start | the wheel at the top |

In browsers the settings have no page for gamepads: pads the browser knows play as they come, and the feel or an unknown device is set up in the native game only. `u.pads_page()` would add it ([why not](../../docs/CONTROLLERS.md)).

## Four packages

| | |
|---|---|
| [`market_rules`](../market_rules) | all rules, no clock, no socket, no file: `rules.blood` is the market itself and can be read in a sitting, `folk.blood` are the townspeople, `world.blood` is what goes over the network, `ledger.blood` what is written down, `offline.blood` the town without a server |
| [`market_server`](../market_server) | hangs the rules into `realm.serve` ([engine/realm](../../engine/realm/README.md)): 50 lines |
| `market` | what a player sees and hears. It decides nothing: it sends strides and wishes |
| [`market_visitors`](../market_visitors) | players who need nobody at the keys, over the real network: `tools/market-crowd.sh 1020 FILE` fills the square |

The server decides everything. One's own figure moves at once, by the same function as on the server, and is corrected quietly; others are
shown a few ticks late, so that lost packets do not show. A trade is one step: both say yes to the same round of the same table, everything
changes hands or nothing does, and both records go into the store together (`Store.set_all`).

## Who is who
The game keeps a key of 32 random bytes for its player; the server knows them again by it and gets only signatures. The first time it makes
an account with the name one typed. Whoever wants no account comes as a guest: then nothing is kept. Names are the realm's: one alphabet, and two
that look alike are one.

## What strangers can make grow, and where it ends

| | limit | then |
|---|---|---|
| people in the town | 4,000, townspeople included; `--players` for visitors | "The market is full" |
| coins | 1,000,000 in the world, never more or fewer; a newcomer has none | the chest pays nothing |
| records | one of about 10 bytes for each account, never deleted; accounts are limited by the realm | |
| records that wait for a store which takes none | 5,000 | nobody new comes in |
| words | 120 letters, five sentences at once, then one in two seconds, heard within 14 m; none for the first two seconds | "One thing at a time" |
| words of guests from one address | all of them together three times as much as one person; so several guests from one address can still write more chat than one may | "One thing at a time" |
| signs nobody sees, accents on one letter | none, two | left out |
| wishes of any kind | 50 at once, then ten a second | not heard |
| questions to trade | one of each person, one to each person, 20 s, within 4 m | "They are busy trading" |
| the same question after a no | after 15 s, then 1 min, 4 min, 16 min; 2,000 refusals are remembered | "They would rather not trade just now" |
| an open table | 90 s, 6 m apart | the trade is off |
| names and bubbles on the screen, cards kept by the client | 7, 24, 4,000 | the nearest first |

The tests of `market_rules` try to make or lose coins with 12,000 messages in any order, let two players walk about over a bad line and compare
them with the server, and run the attacks of the security review. Those of `market_server` trade over real sockets, by UDP and WebSocket,
stop the server and look again.

## Settings
`QUALITY=low|medium|high`, `MARKET_FOLK=200` townspeople without a server, `MARKET_BELL=20` seconds until the first bell (server and
offline), `OFFLINE_WEATHER="120 20 5"` a bad line without a server (milliseconds, jitter, per cent lost), `START=1` goes ashore at once, `PILOT=1` walks by itself.
`BAKE=1` writes the map of the town anew for the rules after the town was changed. `VIEWS`, `LINEUP`, `RECORD`, `MAIL` and `FILM` are for pictures:
how a film of 1,020 players and of two who trade is recorded from the real server stands in `tools/market-crowd.sh`.
