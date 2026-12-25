"""Rebuilds the display faces beside this file, for titles and counters (needs fonttools and skia-pathops).

faces.py FOLDER, which holds bangers/Bangers-Regular.ttf and so on, as the folder ofl/ of https://github.com/google/fonts does.
Keeps the letters of European languages in Latin script with their kerning (that of the stencil is larger than its letters, and left out), drops hinting, and renames as the licences ask."""
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps

HERE = os.path.dirname(os.path.abspath(__file__))
TEXT = [(0x20, 0x7e), (0xa0, 0x17f), (0x218, 0x21b), (0x1e9e, 0x1e9e), (0x2013, 0x2014), (0x2018, 0x201e), (0x2022, 0x2022), (0x2026, 0x2026),
        (0x2039, 0x203a), (0x20ac, 0x20ac), (0x2122, 0x2122), (0x2212, 0x2212)]
FACES = {'comic': 'bangers/Bangers-Regular', 'paper': 'lilitaone/LilitaOne-Regular', 'block': 'russoone/RussoOne-Regular', 'stencil': 'blackopsone/BlackOpsOne-Regular',
         'carved': 'germaniaone/GermaniaOne-Regular', 'racing': 'racingsansone/RacingSansOne-Regular', 'bubble': 'cherrybombone/CherryBombOne-Regular', 'future': 'audiowide/Audiowide-Regular'}
for name, src in FACES.items():
    f = TTFont(os.path.join(sys.argv[1], src + '.ttf'))
    o = subset.Options(); o.hinting = False; o.layout_features = [] if name == 'stencil' else ['kern']; o.name_IDs = [0, 13, 14]; o.notdef_outline = True; o.glyph_names = False
    o.drop_tables += ['DSIG', 'STAT', 'GDEF', 'GSUB', 'gasp', 'FFTM', 'meta']
    s = subset.Subsetter(o); s.populate(unicodes=[u for a, b in TEXT for u in range(a, b + 1)]); s.subset(f)
    removeOverlaps(f)
    n, family = f['name'], 'Bones ' + name.capitalize()
    for i, t in ((1, family), (2, 'Regular'), (4, family), (6, family.replace(' ', ''))): n.setName(t, i, 3, 1, 0x409)
    out = os.path.join(HERE, name + '.ttf'); f.save(out)
    print(name, len(f.getGlyphOrder()), 'glyphs', os.path.getsize(out), 'bytes', {k: len(f.getTableData(k)) for k in f.keys() if k in ('glyf', 'GPOS', 'kern')})
