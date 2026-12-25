### Faster
- `water`: spray is moved and drawn only while something can throw it up near the camera: wind above 9 m/s, breakers, a moving hull or a fall. Before, 16,384 drops were drawn in every frame with a sea.
- `water`: the pass that darkens wet sand is left out when no shore within 1 km is in view.
- `vfx`: particles are sorted in 1 or 10 steps instead of 20, by how many can be alive, and the sums between them are made side by side. On an NVIDIA GB10 the sort takes 0.04 ms instead of 0.29 with 20,000 of them, 0.10 instead of 0.35 with 300,000. Without sprites there is no sort at all.
- `vfx`: the particle passes get short again after a big effect. They used to stay as long as the biggest moment since the start had made them.
- Trees: the draws of the shadow maps that can never hold a plant are left out: middle levels in the far maps, and everything low in the last two.

### Fixed
- `vfx`: a trail begins where its particle is drawn, also between two ticks, and no longer creeps back and jumps forward every few ticks. Sprites with `ride` move evenly too.
- `dogfight`: the camera of a plane that flies by itself, the horizon that comes level and the step back while boosting take the same time at every frame rate.
- `dogfight`: the ring of a crash runs over the ground, whatever its slope, and its dirt flies away from the slope. Before, a level disc cut into the hill.
- `vfx`: particles whose effect ended while nothing was drawn, or in a long pause of a match with others, no longer come back in the colours of the next effect that takes their place.
