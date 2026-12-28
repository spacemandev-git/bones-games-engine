### Changed
- `start_top`: the knight's blade cuts when it arrives, 4 ticks after the key and no longer with it.
- `start_third`, `start_side` and `start_top` make landings, pick-ups and blows with `k.hit`.

### Added
- `Kit.hit(word, kit.Hit { pos, dir, power, of, who })`: one call that makes a blow, a shot, a blast, a landing or a pick-up felt. In one tick it plays an effect turned along the blow and scaled by its power, bits of what was hit, a lamp, a push of the camera, a sound at that place, the gamepad and a mark on the ground, all weaker from afar, and gives the ticks for which those who take part should stand still.
- Twelve words for it: `light`, `heavy`, `critical`, `shot`, `blast`, `land`, `slam`, `pickup`, `block`, `parry`, `break`, `heal`; and thirteen stuffs, from `stone` to `magic`, each with bits, dust and a sound of its own. `Kit.hits(lines)` changes both tables or adds to them, and gives the settings a page to turn camera shake and flashes down.
- `Kit.flash(who, tint)` and `Kit.flinch(who)` draw whoever was hit white for a moment and pushed along the blow; `Hero.who` does it for a hero.
- `Hero.still` and `Chaser.still`: ticks for which they stand still in the middle of what they do. A jump that was asked for meanwhile comes afterwards.
- `Hero.landing()`: what `Kit.hit("land", …)` needs to know about the feet and the ground.
- `gfx.Batch.push_skinned_tinted`: a figure with joints in a colour of its own.
- `tools/bones guide hits`.