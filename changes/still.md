### Faster

- vfx: no pass for particles while none is alive.
- sky: clouds are not marched, and not drawn in front of the scene, while the picture holds nothing but ground below them, as when a camera looks down on a yard, or while the weather has none. The first picture that shows them again is as if they had been made all the time.
- sky: the picture of the clear sky is made again only when the sun, the weather or the height of the eye is another.
- gfx: lights are sorted into the picture's cells again only when a light or the camera has moved, and not at all while none of them reaches the picture.
- sky: while nothing but slow clouds moves in the sky, its light and reflections are made at a quarter of the pace: `gfx.Environment.calm`, which `sky.Sky.prepare` sets.
