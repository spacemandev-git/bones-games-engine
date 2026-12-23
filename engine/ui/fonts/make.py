"""Rebuilds engine/ui/font_*.blood from the original fonts (needs fonttools, brotli and skia-pathops).

make.py InterVariable.woff2 Overpass-900.ttf STIXGeneralBol.ttf
Subsets to Latin, Greek and Cyrillic, drops hinting, keeps kerning, renames as the licences ask, and writes base64."""
import base64, io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib import instancer

TEXT = [(0x20, 0x7e), (0xa0, 0x17f), (0x218, 0x21b), (0x384, 0x3ce), (0x401, 0x45f), (0x490, 0x491), (0x1e9e, 0x1e9e), (0x2010, 0x2026), (0x2030, 0x2030),
        (0x2039, 0x203a), (0x20ac, 0x20ac), (0x20bd, 0x20bd), (0x2116, 0x2116), (0x2122, 0x2122), (0x2190, 0x2193), (0x2212, 0x2212), (0x221e, 0x221e), (0x2264, 0x2265), (0xfffd, 0xfffd)]
HERE = os.path.dirname(os.path.abspath(__file__))

def build(src, const, family, axes=None):
    f = TTFont(src)
    if axes: f = instancer.instantiateVariableFont(f, axes)
    o = subset.Options(); o.hinting = False; o.layout_features = ['kern']; o.name_IDs = [0, 13, 14]; o.notdef_outline = True; o.drop_tables += ['DSIG', 'STAT', 'MATH', 'GDEF', 'GSUB', 'OS/2', 'gasp', 'FFTM']
    s = subset.Subsetter(o); s.populate(unicodes=[u for a, b in TEXT for u in range(a, b + 1)]); s.subset(f)
    removeOverlaps(f)
    f.flavor = None
    n = f['name']
    for i, t in ((1, family), (2, 'Regular'), (4, family), (6, family.replace(' ', ''))): n.setName(t, i, 3, 1, 0x409)
    b = io.BytesIO(); f.save(b); d = b.getvalue(); t = base64.b64encode(d).decode()
    note = ' '.join(n.getDebugName(0).split()).rstrip('. ')
    if len(note) > 120: note = note.split(',')[0] + ' and others, named in fonts/OFL.txt'
    with open(os.path.join(HERE, '..', f'font_{const.lower()}.blood'), 'w') as w:
        w.write(f'namespace ui\n\n/// {family}: a TrueType file in base64, made by fonts/make.py. {note}. SIL Open Font License 1.1, see fonts/OFL.txt.\nconst FONT_{const}: str = "{t}"\n')
    print(family, len(f.getGlyphOrder()), 'glyphs', len(d), 'bytes', {k: len(f.getTableData(k)) for k in f.keys() if k in ('glyf', 'GPOS', 'kern', 'cmap')})

inter, overpass, stix = sys.argv[1:4]
build(inter, 'SANS', 'Bones Sans', {'opsz': 14, 'wght': 500})
build(inter, 'BOLD', 'Bones Sans Bold', {'opsz': 14, 'wght': 750})
build(overpass, 'HEAVY', 'Bones Heavy')
build(stix, 'SERIF', 'Bones Serif')
