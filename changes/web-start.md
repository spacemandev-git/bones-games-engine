### Faster
- In Safari, which makes shaders one after the other, a game's first picture waits only for what it draws with. The rest is made after it, one at a time, while the game runs. Before, it waited for everything the game ever asked for.
- In Safari the first pictures do without what may come later, such as grass, plants, glass and effects, as in Chrome.
- A browser build is one game file for both visits. Up to now the second visit, which may use several threads, downloaded another file as large as the first. `game.threads.wasm` is gone; `game.wasm` runs on one thread and on several. Building a game for browsers takes one link instead of two.
- In a browser something new that comes while a game runs, such as a model with a shader of its own, no longer stops the pictures until its shaders are made. The game goes on without it, and it appears when all it is drawn with is ready. What is drawn only once, such as a portrait, waits as before, and so does everything where tools count frames; `BONES_WHOLE=1` in the address waits for all.
- Without WebGPU a running game does without grass, plants, glass and effects until their shaders are made, as in Chrome with WebGPU, and gets two shaders at a time instead of sixteen or more.
- A game with a long start that runs in a worker, as in Chrome, begins its shaders as soon as the graphics card is there. Now and then they waited for the end of that start, up to a second.

### Added
- In a phone's browser the picture reaches under the notch and to the round corners, and menus, HUD and thumb buttons keep clear of them: `app.App.edges` tells them there too. Up to now a phone on its side showed bars left and right.
- Every browser build and release can go on the Home Screen, with the game's title and `games/GAME/icon.png`. From there it has the whole screen; on an iPhone no page gets that in another way.
- The screen stays on while a game is in front in a browser, as in the app of a game.
- In a phone's browser a long press selects nothing and opens no menu, and pulling down or tapping twice moves nothing. When a game had to stop, its message can be touched to load the page again.
- A page can bring settings of its own, which no link changes: `<meta name="bones-set" content="REALM_URL=wss://play.example.org">`, a line for each. So the page of a shared world names the server.

### Changed
- **A link no longer plays a delivered game.** `?BONES_SCRIPT=…` in a link was played as the mouse and keys of whoever clicked it, and `REALM_URL` or `BONES_RELAY` led them to a server of the link's writer. A build for players (`tools/build-web.sh`, `tools/pack.sh`) now takes from its address only how the game looks and runs, such as `BONES_QUALITY`, `BONES_STYLE` and `LANG_CODE`, invitations to rooms, and what the game names in its `package.blood`: `// web_settings: ["LEVEL", "SEED"]`. Scripts, servers and keys cannot be named there. All else is left out, and the browser's console says so. On `localhost` and `127.0.0.1` every setting counts as before, as it does in the builds of `tools/bones`. A game that took a setting of its own or `BONES_RELAY` from links has to name the one and bring the other as `<meta name="bones-relay" content="wss://…">` in its page.

### Fixed
- A browser takes the graphics card away from a page now and then, above all on phones, and Safari gives it no other. The game now gets one last frame in which it hears `app.EV_BLUR`, as when the player leaves, and can save; then the page loads itself again and comes back plainer. If that happens twice within ten minutes it says so instead.
- In Firefox a game that talks to others showed about 25 pictures a second for its first half minute, and again for ten seconds whenever something new was drawn, until quality fell to the lowest. Firefox answers late when its graphics card is done; pictures that ran ahead now wait for no such answer, and the page asks for it, so that it comes after 3 ms instead of 100.
