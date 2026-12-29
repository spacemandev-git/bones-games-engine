### Faster
- A second checkout on a machine is ready in a second: `tools/fetch-native.sh` keeps what it fetched and built in `~/.cache/bones/native` and copies it from there (0.1 s in place of a minute). `tools/worktree.sh NAME [FROM]` makes a worktree with everything in it.
