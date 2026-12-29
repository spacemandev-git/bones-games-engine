### Faster
- `kit`: people are posed for the picture and no longer in every tick. Arms, gaze, face, cloth and hair of everybody (`kit.Actor`, `kit.Hero`) are made once a picture, for the time it shows, and people of a level get their whole pose that way: the slower the machine, the more it saves. Who is small in the picture gets a new pose in every 2nd or 3rd tick, who is outside of it in every 8th, by turns. Runs without a picture make none. Rules see what they saw before: where people stand, `Hero.steps`, and `look.pose` and `look.world` in a tick.

### Added
- `anim.Walker.steer` and `Walker.stride`: the two halves of `tick`, for crowds of your own. `steer` in every tick says where somebody is, `stride` makes the pose when it is shown, for all the time since the last one.

### Fixed
- `anim.Spring`, and the cloth and arms of `cast` characters: they swing alike at 30, 60 and 144 pictures a second.
