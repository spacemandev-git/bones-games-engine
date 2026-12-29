# NAME

A game made with Bones, an engine in the language Blood. The engine lies in a folder of its own, named in the first line of `workspace.blood`; it is only read, never changed.

Stand in this folder and call the engine's `tools/bones` by its whole path:
```sh
ENGINE/tools/bones go          # after every edit: check, tests, playtest, a picture
ENGINE/tools/bones go --web    # the same in a browser
ENGINE/tools/bones help        # all commands
```
The engine's `AGENTS.md` and `tools/bones guide` say how to work. Where they write
- `tools/bones`, take the path above;
- `games/NAME/`, that is this folder: `assets/`, `NAME.blood`. The name of the game may be left out;
- `library/`, `engine/`, `docs/`, these lie in the engine, and its commands find them from here;
- `build/`, that is `build/` here: pictures, programs, drafts. Git leaves it out.

To hand the game out: `ENGINE/tools/bones pack NAME`.
