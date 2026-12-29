### Changed
- `residents`: what one visitor said, and what a thinker noted in a talk with them, is in no note about a talk with another. Only the number (`Who.id`) counts, never a name. Shall they pass on what they hear, as before? Set `village.gossip = true`. Saves load as they are; whose words an old note holds is known only for what visitors said themselves, so an old note of a thinker is kept out of talks until a newer one replaces it.
- `residents`: when nobody talks, a thinker sees its own notes about visitors, marked `"private":true`, and may act on them, but its `say` is refused, and `say_limit` is 0. So after visits it is seldom heard at nightfall; the lines for that in the file are said as before. `gossip` changes this, too.
- `residents`: what somebody did is remembered under their number, `event:robbed:17` in place of `event:robbed:Bob`, and reads `robbed (Bob): words`. Two with one name no longer replace each other.
- `residents`: while the thinker has a question the habit is silent, for up to 20 s, where it spoke after 5 s until now. Show who is thought about (`take_thinking`), or set `village.late` to fewer seconds.
- `residents`: a recording (`Tape`) made by an older Bones is refused in words, for residents now ask at other times. Record it anew.

### Added
- `residents.Village.take_thinking`: who spoke and will be thought about, to show until words or a nod come. `asked(i)`: whose question the thinker has now. `Word.to`: whom words answer.
- `residents`: visitors who speak while the thinker is busy wait their turn, up to eight, and are asked about one after the other.
- `residents`: the note to a thinker holds the last eight turns with this visitor (`talk`), as far as there is room, the other `residents` and where they are, the `topics` of `talk TOPIC`, and `say_limit`, the longest answer in bytes. `talk TOPIC` is not offered to somebody without topics.
- `residents`: up to 5,000 thoughts a day, until now 288. `Village.talk_share` says how much of them talk may have, `purse` how many a visitor may have in an hour of real time in place of a part of the day, and `share_left(i, who)` how many are left, so that a game can say "tired" before somebody types.
- `residents.Note.shown_to(who)`: what of a memory a game may show to this visitor.
- `residents.Village.late` and `patience`: how long the thinker may take, and how long somebody waits for their turn before the habit answers.

### Fixed
- `residents`: whoever speaks gets words or a nod, never both and never neither. Until now a slow thinker's words came after the habit's, nods came for people who then got words, and an answer without words, a refused or a late one left them without a sign or waiting for five seconds.

### Security
- `residents`: a visitor whose name was a part of what another had said got that note put before the thinker: "Hanna" what "Hannah" said, and an account called `said` everybody's words. Do you run a server with `--thinker`? Update.

### Known limits
- `residents`: what a resident does can still give away what a visitor told it, and an answer to a visitor is heard by all who stand near, unless your game sends it to `Word.to` alone. A thinker with a memory of its own can carry words from one note to another.
