### Fixed
- terrain: in Firefox on Windows (tried with Firefox 150) a game that paints its ground when it starts, such as `dogfight`, no longer has black land under a black sky. The shader that paints the materials did not compile there.

### Faster
- terrain: in browsers on Windows such a game shows its first picture as early as with 0.5.0 again. A change since then had made that shader compile in 2.8 s there instead of 1.4.
