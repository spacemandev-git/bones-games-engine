### Fixed
- On a graphics card without indirect draws, as in the simulator of iOS and in some old phones, sparks, fire, smoke and the plants of `foliage` are in the picture, and the log no longer holds a graphics error at every start. What the program itself writes into a buffer with `BUF_INDIRECT` is now drawn there too; only one that a shader writes to is still refused.
