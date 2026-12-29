### Changed
- On an iPhone's first visit to a game with a wood the loading picture stays until the trees and the grass stand, 6.5 s at most, where the bare land was seen before. The game waits under it: no tick runs, no sound plays and nothing pressed counts, so no play is lost, and the drop on its bone goes on until the end. Where plants are there at once, as on a desktop, nothing changes. `App.covered` says so to a game that keeps a clock of its own; in a page `bones.cover()` does.
### Faster
- On an iPhone's later visits trees and grass stand sooner: under the loading picture the page makes their shaders without rests between them.
