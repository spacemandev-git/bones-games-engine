### Fixed
- A game in a folder of its own keeps what the linker of its browser build remembers in its own `build/`. It went into the folder of the engine, or was lost where nobody may write there, and the next build took longer.
