### Changed
- The first visit on a phone begins with the step below Low, and what the phone can do beyond that shows within seconds. `KitDesc.lean = false` forbids the step, as before.

### Added
- `rhi.Caps.first_visit`: whether this is the first visit of an iPhone or iPad, whose browser makes shaders one after the other. What a first picture is right without can come after it there (`rhi.ready`).

### Faster
- A game's first visit on an iPhone waits for fewer shaders, and for them sooner. A build writes down which ones the first picture is drawn with (`game.first`, about 40 KB, fetched by such phones on a first visit alone), and the page begins them while the game is still on its way. `BONES_BAKE=0` leaves the list out.
- On that visit three hidden, empty frames make shaders beside the page, for the browser of an iPhone makes those of one page one after the other. On a phone with iOS 26.5, 40 shaders took 5.9 seconds and not 11.5. The frames go as soon as they have nothing left to do; one that fails or stays silent leaves its work to the page.
- On such a visit clouds and the band of the Milky Way come a moment after the first picture and grow in. A closed sky, an eye above the clouds and clouds that you placed yourself are there from the start, as before.
- A scene that arrives after a loading picture no longer makes the shaders of people twice, once without its lamps and once with them.
