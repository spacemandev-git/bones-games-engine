### Changed
- `bones new NAME`, called from a folder outside the engine, now makes the game there and no longer in the engine's `games/`. To get the old way, stand in the engine's folder.
- An MCP server (`bones mcp`) that is started in a folder without a game makes its games there, and no longer in the engine's `games/`. Started in the engine, in your home folder or where it may not write, it works as before.

### Added
- A game may live in any folder, with one engine beside it for many games. Stand in the game's folder and call the engine's `tools/bones` by its path: all commands work as for a game in `games/`, and the name of the game may be left out (`bones go`, `bones go --web`, `bones check`). The engine is only read and may be write protected; what is made goes to `build/` of the game and to `~/.cache/bones` (or `BONES_CACHE`).
- `bones new NAME` there makes a complete game with `package.blood`, `workspace.blood`, whose first line says where its engine is, `AGENTS.md` and `.gitignore`. A name that the engine has already is refused.
- All games beside one engine share one build of it, may be built at once, and one that does not compile stops no other.
- `tools/worktree.sh --remove NAME` takes a worktree away with its branch, its builds and the compiler's stores, and says what would be lost instead when something is not committed, not merged and not pushed.
