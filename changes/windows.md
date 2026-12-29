### Fixed
- On a Windows PC reached over SSH or from a service, with nobody signed in at its screen, `tools/bones screenshot --web`, `playtest --web` and `page.screenshot` of a script with `visit` show the game. The browser leaves a WebGPU canvas out there, and the picture was black.
- Windows: a browser build no longer needs Microsoft's SDK. Blood, LLVM, Node and Git for Windows are enough.
- Windows: `tools/bones model`, `sculpt`, `mat`, `sound`, `sprite`, `style`, `level`, `world`, `scene check` and all else that opens no window need neither Microsoft's SDK nor the fetched libraries any more: they run as WebAssembly in Node, on all cores. So `check GAME` reads the recipes of a game there too.
- Windows: a recipe with `use` finds its files, and `scene view`, `scene export` and `seq` find the scene. `kit.Kit.path` takes `C:/…` and `C:\…` for full paths.
- `model` asks for the fetched libraries on no system any more: it is linked without them.
- `scene view` fails when the scene could not be read, in place of a picture of nothing.
