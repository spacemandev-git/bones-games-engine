### Added
- `realm.Pass.Signed`: players whose account is on your site come in with a note that the site signed for this one call: who they are, their name, their role and until when it is good. `AccountsDesc.site_keys` or `--site-keys` names the site's public key, `Visit.wanted` gives the key of the call, `Visit.answer` takes the note, and `Visit.no_answer` says that the site gave none, so that the visit asks again a little later. A visit asks anew before each call. `AccountsDesc.site_role` is the highest role that a note may give: players only, unless the game says otherwise. `realm.Note` says how a site signs in Node, what is safe and what is not; `realm.site_account` finds an account by the site's own number.
- `realm.Store.now`: the time of day for a world, in seconds since 1970, in `tick` and in every other call. A recording has it and plays it again, so a world needs no clock of its own.
- `realm.Visit.number`: a number beside the words when somebody is not let in or has to go, such as `realm.NO_WRONG` or `net.NO_OLDER`, for games in other languages. A world gives its own from 1000 on with `World.number`. `net.Session.number`, and `net.Session.close(why, number)`, are the same for a session.
- `realm-data`: `ban`, `unban`, `role`, `logout` and `password` also take a name with a number behind it (`"Alice (7)"`), an account's number (`account:7`) and the site's own (`site:u-4711`), and say which account it was. `realm.account_name` gives an account's name.
### Changed
- `realm`: `AccountsDesc.workers: 0` counts as 1. Before, nobody could log in to such a realm, and whoever tried waited without an answer.
- `realm`: recordings have version 2, for the time of day is in them. Those of before still play; a server from before does not read the new ones.
### Known limits
- `realm.Pass.Signed`: a native game has no way in Bones to ask a site over HTTPS; it needs its own. In a browser `plat.Plat.file_start("/note?caller=…")` asks the page's own site.
