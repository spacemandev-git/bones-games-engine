### Changed
- `AGENTS.md` and the skill are short now, and for makers: a table of what to use for a game, a model, a picture, a sound, a material, a person or a land, how to go on, and when a game is done. The engine's own tests, change notes and commits are no part of that. The rules for work on the engine moved to `docs/ENGINE.md`, unchanged. If your notes or prompts point at a section of `AGENTS.md`, point them there.
- A build that fails takes the old program away: `tools/blood build … -o FILE` and `tools/build-web.sh` leave no `game.wasm` or program from before under the name of the new one, so nobody measures or shows an old game by mistake. What another build wrote meanwhile stays.

### Added
- `App.log`: a line to the terminal or console from any function that has the game as `mut`, without `needs`: `g.k.app.log("hit $n")`. It comes out at the end of the frame. `app.log` and `app.env` stay as they are.
- `bones check GAME` checks one game with what it uses, so that a fault in somebody else's package is not in your way.
- The skill's page about Blood begins with what differs from Rust, Swift and TypeScript, taken from what agents got wrong.
- Claude Code, Codex and others that read `.agents/skills` find the skill `bones` by themselves when they work in a checkout; nothing has to be installed for that.
