### Faster
- On an iPhone's first visit the picture no longer stops for each shader that is made after the first picture. One of the hidden frames stays, makes what the game asks for next, and goes when nothing has been asked for six seconds.

### Fixed
- In a browser a game that left the step below Low soon after its first picture stood still until the shaders for four samples a pixel were made, up to a second on a phone. It now goes on as before until they are there, and waits for the glow as well.
- The light that a slowly changing sky gives no longer holds up the second picture: it eases once its shader is there.
- Clouds that come after the first picture on a phone's first visit fade in over two and a half seconds, and what they take from the light on the ground with them. They stood there almost at once before.
- Where a browser without WebGPU shows a game over WebGL2 and the device's driver refuses a shader, the player reads just that, and no longer that the game needs WebGPU. The console names the shader by the line with which it begins.
