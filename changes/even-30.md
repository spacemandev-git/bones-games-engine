### Changed
- The step below Low, `gfx.Frame.lean`, draws less where a small picture hardly shows it. Ground of `foliage.Turf` is coarser where that is less than 0.7 of a pixel off, blades take their plainer forms at 0.4 of the distance, a flower beyond 9 m is one triangle in place of four and flowers reach three quarters as far, the ground has no fine bumps, and what was trodden is brought up to date in every second picture. In `stage` trees and models take their coarser forms sooner. Low and all above it look the same bit for bit.

### Faster
- On a phone below Low the camera's pass of `starter` has about half as many triangles, and that of `start_world` three quarters.
- `foliage.Grass` finds out first whether a blade grows at a place, and works out the rest only for those that do: on every card, with the same picture.
- `stage`: only those mountains are drawn that may be in the picture, about a third of 97,000 triangles.
