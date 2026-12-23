# lines

The rules of Unicode for text in any language, without fonts and without drawing: which way each letter runs, where one letter ends and the next
begins, where a line may end, which script a stretch is in. `letters` turns the stretches into glyphs, and `ui` uses both once a game calls
`speak`. Take this package by itself for text you lay out yourself: labels in the world, names, a terminal.

```blood
let t = lines.Tables.new()                              // once; keep it
let x = lines.Text.of("Level 7: مرحبا")                 // code points, and the byte each begins at
let dir = lines.direction(t, x.cps)                     // .Ltr or .Rtl after the first letter that has one, else .Auto
let level = lines.levels(t, x.cps, dir)
for p in level.pieces(0, x.cps.len()) { … }             // from left to right on the screen: p.from, p.to, p.level (odd: right to left)
for r in lines.scripts(t, x.cps) { … }                  // r.from, r.to, lines.script_name(r.script): "Latn", "Arab"
let stops = lines.breaks(t, x.cps, true)                // may a line end before this code point: .No, .May, .Must
let next = lines.next_cluster(t, text, at)              // the byte behind the letter at `at`: a caret, Delete, typing out
```

`last_cluster` and `count_clusters` do the same backwards and for lengths ("at most 20 letters"); `lines.plain_text(s)` says that a text needs none of this.

## How right it is

Unicode 18.0, by its own test files, which are not in this repository (`BONES_UCD=FOLDER tools/blood test engine/lines` reads them again; without it these tests pass unread, and 47 lines about brackets, worked out by hand from the rules, are what is left):

| rule | file | wrong |
|---|---|---|
| Direction, UAX 9 | `BidiTest.txt`, `BidiCharacterTest.txt` | 0 |
| Letters, UAX 29 | `GraphemeBreakTest.txt` | 0 |
| Line ends, UAX 14 | `LineBreakTest.txt` | 0 |

**A slash between words** is the one departure, and only of `breaks`, not of the tables: `and/or` may end a line behind its slash, `/mute` and `1/2` may not.

**Languages written without spaces.** Chinese and Japanese break by the rules above. Thai has a list of about 875 common words made for this package.
On articles it was not made with, it finds 92 % of the breaks macOS finds, and 73 % of the breaks it offers are also breaks for macOS; the others stand
at the edge of a syllable, but inside a word or a compound that macOS keeps whole. Lao, Khmer and Burmese break between syllables only, which can part a word, and nobody has measured how often. Write U+200B
(a space of no width) between words where it matters: every script obeys it.

## Limits

- Memory follows the length of the text; time as well, but for `last_cluster`, which in a long row of quotes, flags or marks looks far back. Cut what strangers send
  to a few hundred letters.
- No hyphenation, and no rules of a single language beyond Thai words: no Hungarian or Dutch exceptions.
- `Tables.new` unpacks its tables each time: make one and keep it.

`tables.blood` is made by `make.py` from the Unicode Character Database, `words.blood` was written for Bones. Licence of the tables: `THIRD_PARTY.md`.
