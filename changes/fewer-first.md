### Faster
- On a first visit with an iPhone the first picture of a game with plants or effects waits for fewer shaders: 33 instead of 55 in `starter`, with a third less text. Trees, grass and particles come after it, each with its shadow and its light, as soon as their shaders are made; the finished picture is the same. Clothes of people are drawn with the shader of their skin until their own is there, and copying a texture and halving it are one shader.

### Changed
- In a browser an effect that plays once, such as a burst, begins when its shaders are there, with its light and its flash. Before, one that began with the game was over before anybody could see it. Fires and other loops burn from the start, and their particles follow.
- `foliage.Forest.compute` takes the forest as `mut`: `pub fn draw(mut g: Game)` where it was `g: Game`.
