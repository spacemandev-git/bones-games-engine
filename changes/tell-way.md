### Added
- `plat.AskDesc.keep`: a question that may outlive its page or program, for a last letter to a site. Browsers send it on after the page is gone; at its end a native program waits for it, half a second at most. All such questions under way have 64 KB together, and one too many is refused with a sentence in `why()`.
- `plat.Answer.retry`: how many seconds a busy site asks us to wait (`Retry-After`, as a number or a date), else 0. In a browser another site has to let the page see it, with `Access-Control-Expose-Headers: Retry-After`.
- `plat.Plat.away()`: 0 the player is here, 1 the page is hidden or the phone's app has left the screen, 2 the page is being left or the window closed. A game that asks gets a frame for it at once; one that never asks pays nothing.
### Known limits
- A phone's system may end an app without a word, and a browser that crashes or is killed sends nothing. The last letter has been tried on Linux and in Chromium, not on macOS, iOS, Windows, an Android phone, in Firefox or in Safari.
