### Faster
- `water`: spray is moved and drawn only while something can throw it up near the camera: wind above 9 m/s, breakers, a moving hull or a fall. Before, 16,384 drops were drawn in every frame with a sea.
- `water`: the pass that darkens wet sand is left out when no shore within 1 km is in view.
- `vfx`: particles are sorted in 5 or 10 steps instead of 20, by how many can be alive. With 20,000 of them the sort takes 0.17 ms instead of 0.30 (NVIDIA GB10). Without sprites there is no sort at all.
- `vfx`: the particle passes get short again after a big effect. They used to stay as long as the biggest moment since the start had made them.
