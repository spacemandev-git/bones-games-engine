### Fixed

- Windows: `BONES_BACKEND=dx12` no longer starts a game in which things are missing. Where Direct3D 12 cannot make the engine's shaders, the game says so in a sentence and uses Vulkan.
- Windows: a game sees when a file changed to the fraction of a second. Two edits within one second were loaded as one.
- Windows: a relay or another server made with `ws` hears the last words of a player who hangs up, also when it was about to tell them something.
- Windows: `tools/bones sprite`, `model` and the other tools for assets save files; every `--save` was refused there. The `.json` of a sheet names its picture without the folder it was made in.
