# letters

Text shaping: from one face and one run of text (one script, one direction) to placed glyphs. No GPU, no interface.

```
let face = letters.Face.parse("Naskh", bytes)      // .Ok / .Err says what is wrong; the bytes are only borrowed
let out: Vec<letters.Shaped> = []
letters.shape(face, text, from, to, letters.script("Arab"), true, "ar", mut out)
for g in out { draw(g.glyph, pen + g.x, g.y); pen += g.advance }      // ems, y up, always left to right
```

Latin, Greek, Cyrillic, Hebrew, Arabic and what joins like it, Devanagari and its sisters, Tibetan and the scripts of the Universal Shaping Engine work. Thai with sara am, Hangul from jamo, Khmer and Myanmar follow on this branch; until then they come out as plain glyphs.
