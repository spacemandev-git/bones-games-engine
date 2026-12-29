### Changed
- `tools/blood` runs as many compilers at once as the machine has room for (one for every two cores and every 4 GB, at least 3), no longer 6 everywhere, and begins none while less than 3 GB of memory are free. One session has at most half of them, so a long test run no longer keeps everybody else waiting. `BONES_SLOTS=N` holds as before.

### Added
- Who waits for a compiler learns after two seconds who is running: session, what it does, since when.

### Faster
- `tools/bones` builds a program again only after an edit in a package that it is made of. An edit elsewhere in the engine no longer costs a build before the next picture, sound or model.
- Sessions and games in one checkout are built side by side by `tools/bones build`, natively and for the browser, no longer one after the other.
- A second checkout on a machine is ready in a second: `tools/fetch-native.sh` keeps what it fetched and built in `~/.cache/bones/native` and copies it from there (0.1 s in place of a minute). `tools/worktree.sh NAME [FROM]` makes a worktree with everything in it.
- The first `check` and the first build in a new checkout begin with what the nearest checkout on the machine has built already: `tools/blood` copies the compiler's store of that one. Everything checked in 9 s in place of 50, a first game built in 3 s in place of 11 to 24.

### Fixed
- `tools/bones build` and all that starts a game see an edit in a package beside it, as `games/start_coop_api` of `start_coop`. Before, the old program ran.
- `tools/blood` lets the compiler's cache grow to half of the free disk, at most 200 GB, no longer to 40: above that the compiler threw away what other checkouts had built, and quick builds took minutes.
- A command without `BONES_SESSION` goes on in the session that the same assistant has used in this checkout, no longer in `main` in silence. Two assistants in one session are told so.
- `BONES_STORE` also holds for `tools/bones check` and `tools/bones test`, and for every `tools/blood` with an option before its verb.
- A package that does not load stops only what needs it. Before, a half-written file, a broken `package.blood` or a package that names a game with a `main` in its `deps` stopped every check, build and test of the checkout. Now `tools/blood check`, `test` and `build` of one package, and `tools/build-web.sh`, leave out what that package does not need, say so in one line and go on, in a copy with only its own packages.
