# Characters

People and other figures come from text recipes in `cast`: no files to load, one skeleton, and every move of `anim` works on all of them. Look at what is ready before you make one.

| Ready | ranger, explorer, knight, witch, robot, fox, giant, keeper |
| --- | --- |

**In a scene file**, one line for a person who stands or wanders and says something:
```
entity nina at=2,0,11
  npc who=ranger color=#6a2f4a seed=5 does=stand say="Mind the well."
```
`tools/bones scene blocks` lists every field. Without `who` the seed chooses, so a crowd is a few lines with other seeds.

**The player**, in a `kit` game:
```
let hero = kit.Hero.cast(mut k, mut level.world, "knight", cast.Options { height: 1.75, without: ["sword"] }, math.Vec3.ZERO, 0.0)
```
`cast.Options` also has `colours` (`cast.colours(name)` lists the words), `seed`, and `extra` for more lines of recipe.

**Your own figure**: `cast.recipe("ranger")` is the text, one part a line. Change it, then `cast.from_text(name, text, options)`. `engine/cast/README.md` names the parts.

**Look at it closely, always more than once:**
```sh
WHO=ranger MOVE=wave tools/shot.sh cast_view build/ranger.png 60        # studio light; AT=face, hands, feet, back; TURN=30; MOVE=walk, run, …
```
Ask of each picture: does the outline say who this is? Do the eyes look somewhere? Is something of the clothes inside the body? Do the feet stand on the ground? Judge walking with `tools/bones sheet`, never on one picture.

Limits: these figures are stylised, not realistic; fingers bend together; hair may pass through cloth; colours are per vertex. An animal that walks is in `anim`, a rigged character from a file comes through `gltf`.
