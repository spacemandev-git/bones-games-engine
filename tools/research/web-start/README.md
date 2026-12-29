# Does a game start sooner on the real iPhone?

`tools/phone-panel.mjs GAME` puts a panel into a build that says what no tool can look at on a phone: when the picture stood, how many pipelines it waited for, which files were new. It works in builds
from before and after 0.10 alike. The phone has to open it from a secure page (`https`).

    # on the building machine: the build of today and that of 0.9 with the same game file as then, each with the panel
    node tools/phone-panel.mjs start_third                                   # build/web/start_third-phone
    node tools/phone-panel.mjs start_third_old build/web/start_third-base    # build/web/start_third_old-phone

`start_third` has no plants. Hold the phone on its side, let it cool between rounds, and take turns: old, new, old, new.

| Step | Do | Expected |
| --- | --- | --- |
| 1, 2 | Open `?fresh=1&BONES_WORKER=0`, wait for the panel, photograph it. Then `fresh=2` with the other build, and so on: a number never used before makes a first visit | Pipelines before the cover goes: 88 in the old build, about 44 in the new one. Seconds: about half |
| 3 | Load the same address with the same `fresh` a second and a third time | "game file game.wasm" every time, "new files" 0 KB from the second load on. The old build names game.threads.wasm at the second, about 3150 KB. Look into the log of the server as well: only it knows what the phone's cache gave. Threads: 1, then 3 or 4 |
| 3 | `?fresh=N&BONES_THREADS=1` against `?fresh=N` after the second load, `bones.perf()` of both | Whether threads pay on this phone at all: nobody has measured it |
| 3 | "pictures a second" of the first visit, old against new, same warmth | The same. The one file lends the game memory that threads could share, also on one thread; in Chrome that costs nothing (+0.6 % in the simulation), Safari may copy more on the way to the card |
| 4 | Touch "take the card away" | The page loads itself again, the panel says "light yes". A second time within ten minutes: a message, no loading; touching the message loads the page |
| 5 | Turn the phone, both ways, in the tab and from the Home Screen | The picture reaches the round corners, no button lies under the notch. A long press, a double tap and a pull move nothing. The screen stays on for longer than its time without a touch |

Say with every number: build, `fresh`, load, warmth of the phone, Safari or web view.
