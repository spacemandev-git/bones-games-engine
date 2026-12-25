### Fixed
- `tools/bones model check` and `sheet` heed `--with`. They looked at the recipe with its own numbers and called it sound, whatever settings were asked for, even misspelt ones. The report names the settings, `sheet` fails when a recipe cannot be built, and `print`, which shows the recipe as it is written, refuses `--with`.
