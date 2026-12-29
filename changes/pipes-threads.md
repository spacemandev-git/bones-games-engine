### Faster
- Android: the first start of an app shows its first picture much sooner: 3.4 instead of 6.2 seconds for `start_third` on a phone with eight cores. Several threads, half as many as the phone has cores and four at most, make what the driver compiles of the shaders. It takes up to 72 MB more memory meanwhile. Later starts are as fast as before.
### Fixed
- What is wrong with a pipeline that a thread makes is told with one of the next pictures, also when nothing draws with it.
- `bones phone install --full` always installs the whole package. Before, it could lay a new program beside an older app, which came back when the app's data were cleared.
- `bones phone install` sees that the app's data were cleared on the phone, and installs the app again instead of saying that nothing had changed.
