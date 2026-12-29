### Added
- `gfx.Environment.cracks`, off by default: small shadows of the sun in the cracks and joints of bricks, rock, pictured walls and ground, from the occlusion that their maps already hold. They grow as the sun sinks. In a game of the kit: `k.env.cracks = true` in `setup`. Not on phones, in WebGL2 or in a drawn look.
- `gfx.Environment.matt`, off by default: matt surfaces know how rough they are in the light of the sun. With it behind you they are lit more evenly, against it ground and roofs get a little darker. `k.env.matt = true`, from the tier High on.
