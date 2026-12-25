### Fixed
- Safari 26.2 stopped games on several threads with "Unreachable code" while a world was built. It has a fault with shared memory that grows; where a browser has it, the game now runs on one thread (`docs/WEB_THREADS.md`).
- When a helper thread stops, its reason reaches the console.
- Safari: what a game copies (`Host.clip_set`, the link in the lobby) reaches the clipboard, as the key or button is let go. It was refused before, without a word.
