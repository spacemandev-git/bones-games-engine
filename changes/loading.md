### Added
- While a game loads, a drop of blood walks along a bone under the word BONES, natively and in browsers, and its trail is the progress. It costs the page no request and 3.6 KB, shows nothing in a start of less than a third of a second, and stands still for players who want no motion.
- `app.App.loading("none")` as the first line of `main` leaves it out, and `app.App.loading("cover.png")` shows a picture from the game's `assets` instead.
- `boot` of `host.js` takes a fourth argument, `(ready, of) => …`, for a page of your own: how much of the shaders is made.
