### Faster
- A second checkout on a machine is ready in a second: `tools/fetch-native.sh` keeps what it fetched and built in `~/.cache/bones/native` and copies it from there (0.1 s in place of a minute). `tools/worktree.sh NAME [FROM]` makes a worktree with everything in it.
- The first `check` and the first build in a new checkout begin with what the nearest checkout on the machine has built already: `tools/blood` copies the compiler's store of that one. Everything checked in 9 s in place of 50, a first game built in 3 s in place of 11 to 24.

### Fixed
- `BONES_STORE` also holds for `tools/bones check` and `tools/bones test`, and for every `tools/blood` with an option before its verb.
