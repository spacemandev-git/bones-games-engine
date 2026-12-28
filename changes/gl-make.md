### Fixed
- The left and top edge of the picture had a strip five pixels wide of another shade where `Post.ao` is on: a slope towards nothing. It is gone, with WebGPU and without.
- The water of `kit.Pools` has the same waves on every graphics card. Its pattern came from the sine of large numbers, of which each driver makes something else.
