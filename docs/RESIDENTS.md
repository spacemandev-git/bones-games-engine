# Residents

Residents are characters who live in your world for days: they have a home, wishes, habits and a memory, sleep until something concerns them, and need no language model, though a program of yours may think for them.

**Experimental**: new in 0.2, and names and files may still change.

**In a shared world** three live on the hill of `start_world`:
```sh
tools/blood build start_world.main -o build/start_world --release
tools/blood build thinker.main -o build/thinker --release
build/start_world serve --residents games/start_world/residents --thinker "$PWD/build/thinker" --data hill
```
Leave `--thinker` out and they live by habit alone. **To stop all thinking at once, without stopping the world, make a file**: `touch hill/habits-only`. Within a second the
program is ended and everybody goes on by habit; delete the file and it thinks again.

## One resident is two text files

```
resident mara                                              # mara.resident
  name    Mara Quill
  about   Talks to the mill wheel as to a colleague.
  home    mill
  wants   keep flour in the mill [flour >= 1]; save 20 coins for a boat [coins >= 20]
  may     walk, talk, work, rest, eat, light
  wakes   spoken_to, nightfall, endangered, every 6 h
  habit   mill_day
  says    spoken_to: Mind the third step, {who}. | The wheel says good day.
  says    enough: I've told you, {who}. The sacks won't fill themselves.
  budget  12 thoughts a day, 900 letters a note, 20 memories
```
```
hour < 6 -> walk mill; rest                                # mill_day.habit: the first line that fits is what she does
hour >= 21 -> walk mill; rest
flour < 2 -> walk field; work for 2 h
-> walk mill; talk wheel; work for 100 min
```
- Places, verbs and facts (`flour`, `coins`) come from your game. What is wrong in a file is told with its line and what would be right.
- `[…]` lets the world judge a wish. One that begins with `keep` is to hold always: when it no longer does, she wakes with `endangered`.
- `may` is a promise of the world, not a request to a model: nothing that is not in this list is ever done, whoever asks and whatever an answer says.
- The same person hears no line twice within ten minutes; after four answers comes one of `enough`, and then she works on.

Write many lines, and lines with a point of view. Habits repeat themselves: that is what the numbers below say.

## A program that thinks

It reads a line from stdin and writes a line to stdout, in any language. There is no key, no provider and no network in the engine: that is your program's business.

> **The thinker runs with all the rights of your server.** Use only a program you trust, run it as a user of its own if you can, and give it no tools that a player's words could set off.

Of your environment it sees only `PATH`, `HOME` and `LANG` (on Windows also `SYSTEMROOT` and `WINDIR`, where Windows lies), so secrets of the server are not in it. A program of the same user can still
look them up; only a user of its own keeps them from it. What it needs beside them you name: `--thinker-env MODEL_KEY,MODEL_URL`.
```
{"id":17,"who":"mara","woke":"spoken_to","by":"Ann","said":"Could you light the lamp at the quay?","hour":14.5,"at":"mill","left":7,"limit":900,"say_limit":120,"may":["walk PLACE","talk TOPIC","light"],"topics":["wheel"],"talk":[{"said":"Good day"},{"you":"Mind the third step, Ann."}],"residents":[{"name":"Tom Reed","at":"quay"}], …}
{"id":17,"say":"Not now, Ann. Tonight.","notes":[{"key":"later","text":"Ann wants light at the quay","weight":4}]}
```
and at nightfall
```
{"id":18,"do":"walk quay; light","notes":[{"key":"later","text":"on my way to the lamp"}],"then":[{"key":"later","text":"I lit the lamp for Ann"}]}
```
`notes` are remembered at once. What is true only after `do` belongs under `then`: it is remembered when the world has seen the whole plan done, and never if not.
How a plan ended the world writes down itself. Everything in an answer may be missing but the `id`.

`talk` holds the last eight turns with this visitor, the newest that fit. For real talks write `3000 letters a note`: at 900 only one or two do. `say_limit` is the longest `say` in bytes,
`topics` are the words behind `talk`.

**Whoever speaks gets one end: words or a nod.** The habit is silent while your program has the question. If it is late (`village.late`, 20 s), answers without `say`, or says what is not
allowed, the habit answers at once. Show meanwhile that somebody is thinking: `take_thinking` tells you about whom. Others wait their turn, for 5 s (`village.patience`), then the habit takes over.

If the program is late, talks nonsense, or dies, habits go on; it is started again after 1 s, then 2, 4, up to 5 minutes.
[`script.blood`](../engine/residents/script.blood) is a whole thinker without a model: begin from it.

## What a model would cost: an estimate

**Reckoned from the sizes of notes before 0.10, not measured with any model;** a note may now fill its whole `limit` with the talk, so reckon with that for long talks. With 40 visits a day a note of the three on the hill has 1,090 letters on average. At about 3 letters a token that is
360 tokens, with 500 for your own instructions 860 in and about 80 out for each thought. The 12 thoughts of a day are then 10,300 tokens in and 1,000 out for each resident; in 30 days
**310,000 in and 29,000 out**. Multiply by the prices of whoever you ask.

`budget` is the most that is ever asked, also over a restart: a thought counts as spent, on disk, before it is asked. **A day is a day of their world**: with `--day 10` twelve thoughts are
twelve in ten minutes, 144 times the cost above. Your program should have a limit of its own as well.

Talk gets two thirds of the thoughts at most, and one visitor, or all from one address together, a quarter of those: with twelve thoughts, two. So nobody uses up what is there for the
others, and a family behind one address shares.

For talks that go on, write up to `5000 thoughts a day` and choose who gets them:
```blood
village.talk_share = 0.9                                       // of the day's thoughts; the rest is for robbers and the night
village.purse = 60                                             // for each visitor and each address, in an hour of real time; they come back one a minute
if village.share_left(i, who) == 0 { … }                       // "Mara is tired": only the habit would answer. Say it before they type
```
The day's budget holds all the same.

## What you owe your players

- **Tell them that they talk to a machine.** The law asks for it in a growing number of countries, and decency everywhere. The engine helps: `Village.label` ends in "(machine)", `start_world` says it
  once to everybody who talks to one, on the screen and not over a head, where the next words would cover it, and the plainest claims to be a person ("I am a human") are not said. If you write your own name plates, keep it there.
- **Let them be left alone**: `/mute oda` in `start_world`. Whoever mutes a resident is neither spoken to nor listened to, and nobody else hears of the command.
- **Never leave somebody without a sign.** Residents do not answer everything: after four answers comes `enough`, and of two who speak at once one is answered. `take_nods` tells you who got no words. Show it.
- **What players say goes to the program**, with their names in the game. If it sends that to somebody else, say so before they play.
- **What one visitor says is not told to another**, by the engine and not by the good will of a model. In a talk your program is told nothing of what others said, nor what it noted about them.
  When nobody talks, at nightfall or after a robbery, it sees its own notes about all visitors, marked `"private":true`, for otherwise it could keep no promise; what it then says is refused
  (`say_limit` is 0), what it does is done. With `village.gossip = true` residents pass on what they hear: tell your players.
- **Tell your players to say nothing private all the same.** Where a resident goes and what it does can give something away. An answer may repeat what the same visitor said before, and all who
  stand near hear it, unless your game sends it to `Word.to` alone. Your program must answer each note from that note alone: a memory of its own, or one prompt for several notes, carries words from one to another.
- The check of a thinker's words (length, web addresses, your list `never`) is a rough one. It sees through odd spaces and unseen letters, not through other spellings, and it is **no
  protection for children**: if they play, your program has to do that.

## In your own game

[engine/residents](../engine/residents/README.md) has the calls and the numbers. Two games to copy from: [`start_world`](../games/start_world/residents.blood) for many players on a server, and
[`residents_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/residents_demo) of v0.4.0, a mill, its miller and you, for one player without a server. To see days pass in seconds, with visitors who chat, order, threaten and flood:
```sh
tools/blood build start_world.day.main -o build/residents_day --release && build/residents_day --visits 40 --mind scripted --words
```
