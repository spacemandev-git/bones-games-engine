# letters

Text shaping: from a font and a run of text to placed glyphs, in every script. Arabic joins, Hindi reorders, vowels and accents sit where the
font wants them. No GPU, no interface: `letters` says which glyph stands where, and whoever draws text draws them.

```blood
let face = letters.Face.parse("Naskh", bytes)?          // says what is wrong with a font it refuses; the bytes are only borrowed
let shaper = letters.Shaper.new()                       // one for the game: it remembers what it has shaped
let out: Vec<letters.Shaped> = []
shaper.shape(face, text, 0, text.len(), letters.script("Arab"), true, "ar", mut out)
let pen = 0.0f32
for g in out {
    draw(g.glyph, pen + g.x, g.y)                       // ems, y up, from left to right in every script
    pen += g.advance
}
```

- **One call is one run**: one font, one script, one direction, from byte `from` to byte `to`. Whoever lays out lines splits the text first. Arabic
  letters look at their neighbours outside the run, so give the whole text and not a piece of it.
- `script` takes the four letters of ISO 15924: `Latn`, `Arab`, `Deva`, `Thai`, `Hani`. `lang` is a language tag (`"tr"`, `"ur"`, `"sr"`) or `""`: fonts have rules for some.
- `Shaped.cluster` is the byte of the text where the letter of the glyph starts. Glyphs with the same cluster belong together: put the caret and the
  ends of a selection only between clusters. The recipe [a line in any script, with a caret](../../docs/RECIPES.md#a-line-in-any-script-with-a-caret-that-never-cuts-a-letter) shows how.
- An emoji sequence (a family, a flag, a skin tone, a keycap) is one cluster, so one picture can stand for it. Checked with the 5,244 of Unicode's own list.
- `letters.shape_with(face, text, from, to, letters.Options { … }, mut out)` has two more: `column: true` for text from top to bottom, with the upright forms
  of Chinese, Japanese and Korean, and `features`, such as `"smcp -liga"`. In a column `advance` goes down.
- `letters.shape` does the same without a memory. `Shaper.clear()` forgets everything when a game puts its fonts away.
- Fonts without the newer tables work too: pairs from the old `kern` table, and accents placed by the outline of their letter.

`letters.sample(letters.ARABIC)` is a tiny font of a few letters without outlines, for tests. There are eight. A game that names none carries none.

## How right it is

Compared with HarfBuzz 15, the shaper of most browsers, run as a program outside this repository: the same glyphs, the same clusters, the same
places to the unit of the font. The fonts are 94, all but one of the Noto family. Words are from free spelling dictionaries, word counts of film
subtitles, the Universal Declaration of Human Rights and the names in Unicode's CLDR. Random strings are 3,000 per font, of letters and signs of the
script in any order, most of which nobody writes. Where fonts differ, each has its number.

| script | fonts | real words that are equal | random strings that are equal |
|---|---|---|---|
| Latin | 2 | 3,911 of 3,911 | 100 % |
| Greek | 1 | 2,496 of 2,496 | 100 % |
| Cyrillic | 1 | 4,373 of 4,373 | 100 % |
| Arabic | 3 | 9,000 of 9,000 | 98.90 %, 99.16 %, 99.96 % |
| Hebrew | 2 | 6,000 of 6,000 | 99.83 % |
| Devanagari | 2 | 5,391 of 5,391 | 99.26 % |
| Bengali | 2 | 2,995 of 2,996, 2,996 of 2,996 | 100 % |
| Gurmukhi | 2 | 2,045 of 2,045 | 97.23 % |
| Gujarati | 2 | 3,719 of 3,719 | 99.90 %, 99.93 % |
| Oriya | 1 | 2,837 of 2,837 | 99.96 % |
| Tamil | 2 | 4,291 of 4,291 | 99.96 % |
| Telugu | 2 | 3,000 of 3,000 | 98.76 % |
| Kannada | 2 | 2,953 of 2,953 | 100 % |
| Malayalam | 2 | 4,000 of 4,000 | 100 % |
| Sinhala | 2 | 3,000 of 3,000 | 100 %, 99.86 % |
| Thai | 2 | 3,000 of 3,000 | 100 % |
| Lao | 2 | 3,000 of 3,000 | 99.76 %, 99.86 % |
| Khmer | 2 | 5,396 of 5,396 | 99.80 % |
| Myanmar | 2 | 8,816 of 8,816 | 96.36 % |
| Tibetan | 1 | 979 of 979 | 98.80 % |
| Hangul | 1 | 3,000 of 3,000 | 100 % |
| Kana and Han | 1 | 4,000 of 4,000 | 100 % |
| Syriac | 2 | 544 of 554, 554 of 554 | 100 % |
| N'Ko | 1 | 684 of 684 | 99.80 % |
| Thaana | 1 | 3,435 of 3,435 | 100 % |
| Ethiopic | 1 | 1,393 of 1,393 | 100 % |
| Armenian | 1 | 722 of 722 | 100 % |
| Georgian | 1 | 4,000 of 4,000 | 100 % |
| Javanese | 1 | 137 of 137 | 99.93 % |
| Mongolian | 1 | 29 of 29 | 100 % |
| Adlam | 1 | 697 of 697 | 99.86 % |
| Chakma | 1 | 710 of 710 | 99.93 % |
| Grantha | 2 | 644 of 644 | 99.93 %, 99.96 % |
| Tai Viet | 1 | 420 of 420 | 100 % |

Mongolian (29 words) and Javanese (137) have short lists, so their numbers say little. Of 43 more scripts (Balinese, Tai Tham, Cham, Tibetan's and Brahmi's relatives,
Philippine scripts and others) only random strings were compared: Balinese 97.67 %, Kaithi 99.23 %, Marchen 99.43 %, Soyombo 99.46 %, all others 99.8 % or more.
Nobody who reads these scripts has looked at the result yet.

What differs, by kind:
- **Syriac**: the abbreviation mark U+070F is not stretched over its letters. The 10 words that differ have it.
- **Bengali**: one word, স্ক্ৰিপ্ট, an Assamese spelling: one part of a letter stands elsewhere, in one of two fonts, with the rules for `"as"` and without.
- **Myanmar**: strings with the Khamti signs U+AA7C and U+AA7D, and vowels in an order nobody writes.
- **Gurmukhi**: the sign udaat (U+0A51) together with other signs below.
- **Telugu**: the length marks U+0C55 and U+0C56 behind Vedic signs. **Devanagari**: the sign U+20F0. **Tibetan**: signs behind a zero-width joiner.
- **Balinese**: vowels written in two parts, for which the font also has a whole letter.
- **Arabic**: places of several marks on ligatures that Unicode has as one character.

## Numbers

On one busy desktop processor, in the middle of 30 runs:

| | per word | a new line of 50 letters | the first line, rules of the font included |
|---|---|---|---|
| Latin | 0.8 µs | 8 µs | 13 µs |
| Arabic, Naskh | 1.9 µs | 16 µs | 21 µs |
| Arabic, Nastaliq | 25 µs | 214 µs | 242 µs |
| Devanagari | 6.3 µs | 36 µs | 44 µs |

A word that the `Shaper` knows takes 0.05 µs, a whole page of 2,000 letters 5 to 11 µs.

In the browser a game grows by 210 KB (94 KB with gzip, 67 KB with brotli) when it uses `letters`, 26 KB of it Unicode's tables. A game that does not use it does not grow.

## Limits

- Reads TrueType and OpenType files. A collection (`.ttc`) and web fonts (`.woff`, `.woff2`) are refused with a sentence; variable fonts are shaped as their default.
- It does not split text by script or direction, does not break lines, and does not choose a second font for letters that the first lacks: those come out as glyph 0.
- Kashida, the stretching of Arabic lines, is not done.
- Arabic needs a font with joining rules (GSUB). One that only has the old joined characters of Unicode comes out unjoined.
- Accents by rule need TrueType outlines. In a CFF font without GPOS they stay where they are drawn.
- A run over 2 KB is shaped in pieces, cut behind a space where there is one. In 12 scripts and lines up to 20 KB one mark in one line stood elsewhere than in one piece.
- Fonts and texts may come from strangers: 100,000 broken fonts and 100,000 broken texts end without a crash (`node tools/fuzz.mjs letters/`). A font whose
  rules go in circles runs out of steps and its text comes out with the rules applied so far. One letter becomes 268 glyphs at most.

## Where it comes from

Written from the OpenType specification, the Unicode standard and Microsoft's descriptions of the script engines. The order of some steps, which none of them
tells, was found by comparing with HarfBuzz from the outside; its licence stands in [THIRD_PARTY.md](../../THIRD_PARTY.md) with those of Unicode's data and Microsoft's
tables. `games/letters_tables` makes `tables.blood` from Unicode's files. The small fonts are cut from Noto and renamed, under the SIL Open Font License ([OFL.txt](OFL.txt)).
