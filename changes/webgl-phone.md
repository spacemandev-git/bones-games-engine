### Fixed
- Without WebGPU, 3D games start on phones with Mali graphics. Their driver refused every shader with an array written in one go, such as `array(a, b, c)` in WGSL, and the page said that the browser was too old. The translator now fills such arrays value by value, in the shaders of your own game as well: nothing has to be written differently.
