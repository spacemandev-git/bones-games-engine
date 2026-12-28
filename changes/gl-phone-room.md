### Fixed
- **WebGL2 on older iPhones, and in the iPhone simulator**: games there were black but for the sky, with `a wrong target, rgba16float, …` in the console. Light is worked out for eight layers in one pass, which wants 64 bytes a texel; those chips have room for 32. How much the card takes is now tried at the start.
