### Added
- `tools/bones sculpt guide`, `look`, `export`: finely detailed figures, ships, buildings, rocks and bones from a text of parts and plates, as a light mesh with one set of painted maps (colour, relief, roughness, metal, glow) and, for figures, a skeleton with stances. `look` draws eight pictures, for our examples in 6 to 8 s, and says what a player would see that is wrong, from where, on which line, and what to do. Twelve examples lie in `library/sculpts`.
- A line `wear helmet helm visor slot=head hides=hair,ears` in such a text, and `sculpt export FILE --piece helmet`: one piece of armour or clothing as a file of its own, with its map, the joints it hangs on, where it is worn and what of the wearer it hides (`asset.extras.gear`).
- Package `sculpt`: the same as functions. Plain data without a graphics card, the same bytes on every machine. A game takes the finished `.glb` and does not name the package.
- `sculpt make` and `sculpt look` also name what the check of finished files finds: a hole one looks into, faces that look inwards, two colours in one plane. Thorns and stones whose foot is buried keep it, and no longer leave a rag that looks inwards.
- A plate that a wing sticks through counts as held by it, and the cut ends of a `module`, where its neighbour goes on, are no holes.

### Known limits
- Heads in `sculpt` are those `character` makes, with hair and beard of their own; their faces do not move.
