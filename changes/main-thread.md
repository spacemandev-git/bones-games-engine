### Faster
- `kit`: a game's own people can get their pose once a picture as well, as the people of a level do: the slower the machine, the more it saves. `start_world`, `start_party` and `start_coop` do it.

### Added
- `kit.Actor.walk`, `stride` and `place`, for people whose hands no rule asks for. In the tick `look.walk(mut walker, go, at, .Some(yaw))` takes the place of `walker.tick` and `settle`. For the picture `look.stride(mut k, mut walker)` makes the pose, and says whether it is new: then lay over it what the body does besides, with `reach` or a blend. `look.show(mut k, look.place())` draws it.
