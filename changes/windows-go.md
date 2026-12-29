### Added
- Windows: `bones go`, `playtest`, `screenshot`, `sheet`, `run`, `play`, `review` and `profile` work there. They take the browser build, with or without `--web`, for tools cannot play a native game on Windows; the tester looks for the way in the pages themselves. `bones run NAME --window` stays native.
- Windows: `bones test` runs without Microsoft's headers. The compiler then runs the tests itself. It names those that it could not judge, because they take too long there or need the system, and counts them neither as good nor as bad.

### Fixed
- Windows: a game in a folder of its own, beside the engine, is checked, tested, played and built there, also where its path holds a blank. Before, every command ended with "a package path is a real directory inside the checkout".
- Where the headers of the C library are missing, `bones build` and `bones test` say so. Before, they said that the graphics driver and the window library were missing, also when both were there.
