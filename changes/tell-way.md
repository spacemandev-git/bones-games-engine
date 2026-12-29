### Added
- `plat.AskDesc.keep`: a question that may outlive its page or program, for a last letter to a site. Browsers send it on after the page is gone; at its end a native program waits for it, half a second at most. All such questions under way have 64 KB together, and one too many is refused with a sentence in `why()`.
- `plat.Answer.retry`: how many seconds a busy site asks us to wait (`Retry-After`, as a number or a date), else 0. In a browser another site has to let the page see it, with `Access-Control-Expose-Headers: Retry-After`.
- `plat.Plat.away()`: 0 the player is here, 1 the page is hidden or the phone's app has left the screen, 2 the page is being left or the window closed. A game that asks gets a frame for it at once; one that never asks pays nothing.
- `plat.Plat.random`, the same bytes as `plat.Net.random`, and `rhi.card()`: the graphics card as its driver names it, in browsers maker and family ("nvidia lovelace"), "" where nothing is said.
### Known limits
- The last letter is a good try, no promise: a phone's system may end an app without a word, a browser that is killed sends nothing, and Firefox was seen to end a page in the middle of its farewell when its tab was closed (leaving for another page works there). What must not be lost is better sent now and then, and when `away()` turns 1.
- Tried on Linux, in Chromium, by hand in Firefox 162, and on one iPhone (the web view of an app) and one Android phone (Chrome and an app); not in Safari itself, on macOS or on Windows.
