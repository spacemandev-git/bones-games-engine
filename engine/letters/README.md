# letters

Text shaping: from one face and one run of text (one script, one direction) to placed glyphs. No GPU, no interface.

```
let face = letters.Face.parse("Naskh", bytes)      // .Ok / .Err says what is wrong; the bytes are only borrowed
let out: Vec<letters.Shaped> = []
letters.shape(face, text, from, to, letters.script("Arab"), true, "ar", mut out)
for g in out { draw(g.glyph, pen + g.x, g.y); pen += g.advance }      // ems, y up, always left to right
```

First version: Latin, Greek, Cyrillic, Arabic, Ethiopic, Thaana. The other scripts follow on this branch; until then they come out as plain glyphs.
