### Changed
- In Safari, and in every browser on an iPhone or iPad, a game runs on the page and not in a worker of its own: Safari gives a worker its frames by a timer, and four of six demos were slower and less even there. `BONES_WORKER=1` in the address asks for the worker (`docs/WEB_THREADS.md`).

### Fixed
- Safari 27: a game that runs in a worker keeps it from the second visit on, when the page may share memory. `tools/test/safari.swift` says where a game runs, fails when that is not where it should, and sees pictures drawn in a worker.
- Safari: a game in a hidden tab keeps up with the others in its room. Safari slows every clock there to four ticks a second; what the others send now gives the game its turn as well.
