### Added
- On a Mac two fingers that spread or close on the trackpad zoom: natively, in Chrome, in Firefox and in Safari they turn `Input.wheel`, so every game that comes nearer with the wheel follows them. `distance *= (-i.wheel * 0.1).exp()` goes exactly as far as the fingers. The page itself no longer grows.

### Fixed
- On a Mac control and click is the right mouse button, natively and in browsers. Not while the game holds the mouse: there control may be the key to crouch.
- In browsers on a Mac a key stays pressed no longer when it was let go of while Command was down.
- Firefox was silent for a whole visit now and then: when the player clicked before the sound was ready, on a page with several threads and the game in a worker. That holds for Firefox on every system.
