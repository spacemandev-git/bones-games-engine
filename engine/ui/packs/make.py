"""Rebuilds the font packs beside this file from the Noto fonts (needs fonttools).

make.py FOLDER, which holds NotoSansArabic.ttf and so on, the variable fonts of https://github.com/google/fonts (ofl/notosans*).
Keeps the letters named below with their shaping tables, takes one weight, drops hinting and names, and renames."""
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.ttLib.removeOverlaps import removeOverlaps

HERE = os.path.dirname(os.path.abspath(__file__))
MARKS = [(0x200b, 0x200f), (0x25cc, 0x25cc), (0x20, 0x20), (0xa0, 0xa0)]
PACKS = {
    'arabic': ('NotoSansArabic', [(0x600, 0x6ff), (0x750, 0x77f), (0xfd3e, 0xfd3f), (0xfdf2, 0xfdf2), (0xfdfc, 0xfdfd)]),
    'hebrew': ('NotoSansHebrew', [(0x591, 0x5f4), (0x20aa, 0x20aa), (0xfb1d, 0xfb4f)]),
    'devanagari': ('NotoSansDevanagari', [(0x900, 0x97f), (0x20b9, 0x20b9), (0x1cd0, 0x1cd0)]),
    'thai': ('NotoSansThai', [(0xe01, 0xe5b)]),
    'lao': ('NotoSansLao', [(0xe81, 0xedf)]),
    'khmer': ('NotoSansKhmer', [(0x1780, 0x17f9)]),
    'myanmar': ('NotoSansMyanmar', [(0x1000, 0x104f)]),
    'bengali': ('NotoSansBengali', [(0x980, 0x9fe), (0x964, 0x965)]),
    'tamil': ('NotoSansTamil', [(0xb82, 0xbfa), (0x964, 0x965)]),
    'telugu': ('NotoSansTelugu', [(0xc00, 0xc7f), (0x964, 0x965)]),
    'gujarati': ('NotoSansGujarati', [(0xa81, 0xaff), (0x964, 0x965)]),
    'gurmukhi': ('NotoSansGurmukhi', [(0xa01, 0xa76), (0x964, 0x965)]),
    'kannada': ('NotoSansKannada', [(0xc80, 0xcf3), (0x964, 0x965)]),
    'malayalam': ('NotoSansMalayalam', [(0xd00, 0xd7f), (0x964, 0x965)]),
    'sinhala': ('NotoSansSinhala', [(0xd81, 0xdf4), (0x964, 0x965)]),
    'georgian': ('NotoSansGeorgian', [(0x10a0, 0x10ff), (0x1c90, 0x1cbf)]),
    'armenian': ('NotoSansArmenian', [(0x531, 0x58f)]),
    'ethiopic': ('NotoSansEthiopic', [(0x1200, 0x137c)]),
    # Whole words in one face: the letters of Vietnamese, of African and other Latin alphabets, and all of ASCII with them.
    'latin': ('NotoSans', [(0x20, 0x7e), (0xa0, 0x24f), (0x250, 0x2af), (0x2b0, 0x2ff), (0x300, 0x36f), (0x1e00, 0x1eff), (0x2010, 0x2026), (0x20ab, 0x20ab)]),
    'cyrillic': ('NotoSans', [(0x20, 0x7e), (0x400, 0x52f), (0x300, 0x308)]),
}
def build(name, src, ranges):
    f = TTFont(os.path.join(sys.argv[1], src + '.ttf'))
    axes = {a.axisTag: (500 if a.axisTag == 'wght' else a.defaultValue) for a in f['fvar'].axes}
    f = instancer.instantiateVariableFont(f, axes)
    o = subset.Options(); o.hinting = False; o.layout_features = ['*']; o.name_IDs = [0, 13, 14]; o.notdef_outline = True; o.glyph_names = False
    o.layout_features = [x for x in subset.Options().layout_features]
    o.drop_tables += ['DSIG', 'STAT', 'MATH', 'OS/2', 'gasp', 'FFTM', 'post', 'meta']
    if name == 'ethiopic': o.drop_tables += ['GPOS']  # nothing but pairs, and three times the letters
    s = subset.Subsetter(o); s.populate(unicodes=[u for a, b in ranges + ([] if name in ('latin', 'cyrillic') else MARKS) for u in range(a, b + 1)]); s.subset(f)
    try: removeOverlaps(f)
    except Exception as e: print(name, 'overlaps stay:', e)
    n = f['name']; family = 'Bones ' + name.capitalize()
    for i, t in ((1, family), (2, 'Regular'), (4, family), (6, family.replace(' ', ''))): n.setName(t, i, 3, 1, 0x409)
    p = os.path.join(HERE, name + '.ttf'); f.save(p)
    print(f'{name:12} {len(f.getGlyphOrder()):5} glyphs {os.path.getsize(p):7} bytes', {k: len(f.getTableData(k)) for k in ('glyf', 'GSUB', 'GPOS') if k in f})
for k, v in PACKS.items():
    if len(sys.argv) < 3 or k in sys.argv[2:]: build(k, *v)
