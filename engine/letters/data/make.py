"""Rebuilds engine/letters/tables.blood from the Unicode Character Database and the three data files Microsoft publishes for its
Universal Shaping Engine (IndicSyllabicCategory-Additional, IndicPositionalCategory-Additional, IndicShapingInvalidCluster).

make.py FOLDER_WITH_THOSE_FILES"""
import collections, os, sys
UCD = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
TOP = 0x1F800  # Everything above is plain, but for what letters.class_of names by hand.

def lines(name):
    for l in open(os.path.join(UCD, name), encoding='utf-8-sig'):
        l = l.split('#')[0].strip()
        if l: yield [x.strip() for x in l.split(';')]
def ranges(name):
    for f in lines(name):
        a, _, b = f[0].partition('..')
        yield range(int(a, 16), int(b or a, 16) + 1), f[1:]

gc, ccc, dec, first = {}, {}, {}, None
for f in lines('UnicodeData.txt'):
    c = int(f[0], 16)
    if f[1].endswith('First>'): first = c; continue
    for k in range(first if first is not None else c, c + 1):
        gc[k] = f[2]; ccc[k] = int(f[3])
    first = None
    if f[5] and f[5][0] != '<': dec[c] = [int(x, 16) for x in f[5].split()]
isc, ipc, ajt, di, pict, excl = {}, {}, {}, set(), set(), set()
for r, f in ranges('IndicSyllabicCategory.txt'):
    for c in r: isc[c] = f[0]
for r, f in ranges('IndicPositionalCategory.txt'):
    for c in r: ipc[c] = f[0]
uisc, uipc = dict(isc), dict(ipc)
for r, f in ranges('IndicSyllabicCategory-Additional.txt'):
    for c in r: uisc[c] = f[0]
for r, f in ranges('IndicPositionalCategory-Additional.txt'):
    for c in r: uipc[c] = f[0]
for r, f in ranges('DerivedJoiningType.txt'):
    for c in r: ajt[c] = f[0]
group = {int(f[0], 16): f[3] for f in lines('ArabicShaping.txt')}
for r, f in ranges('DerivedCoreProperties.txt'):
    if f[0] == 'Default_Ignorable_Code_Point': di.update(r)
for r, f in ranges('emoji-data.txt'):
    if f[0] == 'Extended_Pictographic': pict.update(r)
for f in lines('CompositionExclusions.txt'): excl.add(int(f[0], 16))

# The numbers below are the constants of classes.blood.
NAMES = open(os.path.join(HERE, '..', 'classes.blood')).read()
def consts(prefix):
    out = {}
    for l in NAMES.split('\n'):
        if l.startswith('const ' + prefix): 
            n, v = l[6:].split(': u32 = '); out[n[len(prefix):]] = int(v)
    return out
K, U = consts('K_'), consts('U_')

KIND = {'Mn': 1, 'Mc': 2, 'Me': 3, 'Nd': 5, 'Nl': 5, 'No': 5, 'Zs': 6}
def kind(c): g = gc.get(c, 'Cn'); return KIND.get(g, 4 if g[0] == 'L' else 0)
def join(c):
    t = ajt.get(c, 'U')
    if group.get(c) == 'ALAPH': return 6
    if group.get(c) == 'DALATH RISH': return 7
    return 'URDCLT'.index(t)

# Indic (nine scripts and Sinhala), after the script development descriptions.
ISC = {'Avagraha': 'SYM', 'Bindu': 'SM', 'Brahmi_Joining_Number': 'PLACE', 'Cantillation_Mark': 'A', 'Consonant': 'C', 'Consonant_Dead': 'C', 'Consonant_Final': 'CM', 'Consonant_Medial': 'CM',
       'Consonant_Placeholder': 'PLACE', 'Consonant_Preceding_Repha': 'REPHA', 'Consonant_With_Stacker': 'CS', 'Gemination_Mark': 'SM', 'Invisible_Stacker': 'H', 'Joiner': 'ZWJ', 'Non_Joiner': 'ZWNJ',
       'Nukta': 'N', 'Number': 'PLACE', 'Number_Joiner': 'PLACE', 'Pure_Killer': 'M', 'Register_Shifter': 'RS', 'Syllable_Modifier': 'SM', 'Virama': 'H', 'Visarga': 'SM', 'Vowel': 'V',
       'Vowel_Dependent': 'M', 'Vowel_Independent': 'V'}
RA = {0x930, 0x9B0, 0x9F0, 0xA30, 0xAB0, 0xB30, 0xBB0, 0xC30, 0xCB0, 0xD30, 0xDBB}
def span(t):
    s = set()
    for x in t.split(): a, _, b = x.partition('-'); s.update(range(int(a, 16), int(b or a, 16) + 1))
    return s
FIX = [('PLACE', '0030-0039 00A0 00D7 2010-2014 2022 25FB-25FE'), ('DOT', '25CC'), ('ZWNJ', '200C'), ('ZWJ', '200D')]
INDIC = FIX + [('SM', '0953 0954'), ('A', '1CF7 0951 0952 1CD0-1CD2 1CD4-1CE8 1CED 1CF4 1CF8 1CF9 20F0 A8E0-A8F1'), ('SYM', '1CE9-1CEC 1CEE-1CF1 A8F2-A8F7 1CFA'), ('C', '0A72 0A73 1CF2 1CF3'), ('CS', '1CF5 1CF6'), ('N', '0AFB 0B55 1133B 1133C'), ('REPHA', '0D4E'), ('PLACE', '0980 0C80 09FC 0D04'), ('V', 'A8FE'), ('M', 'A8FF 0A51')]
KHMER = FIX + [('C', '1780-17A2'), ('RA', '179A'), ('V', '17A3-17B3'), ('H', '17D2'), ('VPST', '17B6 17BF 17C0 17C4 17C5'), ('VABV', '17B7-17BA 17BE'), ('VBLW', '17BB-17BD'), ('VPRE', '17C1-17C3'), ('ROBAT', '17CC 17C9 17CA'),
        ('XG', '17C6 17CB 17CD-17D1'), ('YG', '17C7 17C8 17DD 17D3'), ('PLACE', '17E0-17E9')]
MYAN = FIX + [('PLACE', '2015 1040-1049 1090-1099'), ('C', '1000-1020 103F 1050 1051 105A-105D 1061 1065 1066 106E-1070 1075-1081 108E AA60-AA6F AA71-AA76 AA7A AA7E AA7F A9E0-A9E4 A9E7-A9EF A9FA-A9FE'), ('PLACE', '104E AA74-AA76'), ('RA', '1004 101B 105A'), ('V', '1021-102A 1052-1055'),
        ('AN', '1032 1036'), ('AS', '103A'), ('DB', '1037'), ('H', '1039'), ('MH', '103E 1060'), ('MR', '103C'), ('MW', '103D 1082'), ('MY', '103B 105E 105F'), ('PT', '1063 1064 1069-106D AA7B'),
        ('SM', '1038 1087-108D 108F 109A-109C'), ('VABV', '102D 102E 1033-1035 1071-1074 1085 1086 109D A9E5'), ('VBLW', '102F 1030 1058 1059'), ('VPRE', '1031 1084'), ('VPST', '102B 102C 1056 1057 1062 1067 1068 1083'), ('VS', 'FE00-FE0F')]
def hand(t):
    d = {}
    for k, s in t:
        for c in span(s): d[c] = k
    return d
HI, HK, HM = hand(INDIC), hand(KHMER), hand(MYAN)
def cat(c):
    if 0x1780 <= c < 0x1800: return HK.get(c, 'X')
    if 0x1000 <= c < 0x10A0 or 0xA9E0 <= c < 0xAA00 or 0xAA60 <= c < 0xAA80 or 0xFE00 <= c <= 0xFE0F: return HM.get(c, 'X')
    if c in HI: return HI[c]
    if c in RA: return 'RA'
    if 0x900 <= c < 0xE00: return ISC.get(isc.get(c), 'X')
    return 'X'
PLACE = {'Top': 1, 'Bottom': 2, 'Left': 3, 'Right': 4, 'Top_And_Bottom': 2, 'Top_And_Right': 4, 'Bottom_And_Right': 4, 'Top_And_Bottom_And_Right': 4, 'Left_And_Right': 3, 'Top_And_Left': 3,
         'Top_And_Left_And_Right': 3, 'Overstruck': 2, 'Visual_Order_Left': 3, 'Bottom_And_Left': 2, 'Top_And_Bottom_And_Left': 3}

# The Universal Shaping Engine, after its table of classes.
def side(base, c, default):
    p = uipc.get(c, 'NA')
    if base == 'V': s = {'Top': 'ABV', 'Top_And_Bottom': 'ABV', 'Top_And_Bottom_And_Right': 'ABV', 'Top_And_Right': 'ABV', 'Bottom': 'BLW', 'Overstruck': 'BLW', 'Bottom_And_Right': 'BLW', 'Right': 'PST',
                         'Left': 'PRE', 'Top_And_Left': 'PRE', 'Top_And_Left_And_Right': 'PRE', 'Left_And_Right': 'PRE'}.get(p, default)
    elif base == 'M' and p == 'Top_And_Bottom_And_Left': s = 'PRE'
    else: s = {'Top': 'ABV', 'Bottom': 'BLW', 'Overstruck': 'BLW', 'Left': 'PRE', 'Right': 'PST', 'Bottom_And_Left': 'BLW', 'Bottom_And_Right': 'BLW'}.get(p, default)
    return base + s
def use(c):
    s, g = uisc.get(c, 'Other'), gc.get(c, 'Cn')
    lo = g == 'Lo'
    if c == 0x34F: return 'CGJ'
    if c == 0x1A60: return 'SAKOT'
    if c in (0x11302, 0x11303, 0x114C1): return 'VMABV'  # Written on the right, but followed by the signs above.
    if c in (0xF18, 0xF19): return 'VBLW'
    if c == 0xF3E: return 'VPST'
    if c == 0xF3F: return 'VPRE'
    if c == 0xDCA: return 'HVM'
    if 0xFE00 <= c <= 0xFE0F or 0xE0100 <= c <= 0xE01EF or c in (0x180B, 0x180C, 0x180D, 0x180F): return 'VS'
    if c == 0x2060: return 'O'
    if c in di and s not in ('Joiner', 'Non_Joiner', 'Invisible_Stacker', 'Hieroglyph_Joiner', 'Virama'): return 'O'
    if s in ('Hieroglyph',): return 'G'
    if s == 'Hieroglyph_Joiner': return 'J'
    if s in ('Hieroglyph_Mark_Begin', 'Hieroglyph_Segment_Begin'): return 'SB'
    if s in ('Hieroglyph_Mark_End', 'Hieroglyph_Segment_End'): return 'SE'
    if s == 'Hieroglyph_Mirror': return 'HR'
    if s == 'Hieroglyph_Modifier': return 'HM'
    if s in ('Number', 'Consonant', 'Consonant_Head_Letter', 'Tone_Letter', 'Vowel_Independent'): return 'B'
    if lo and s in ('Avagraha', 'Bindu', 'Consonant_Final', 'Consonant_Medial', 'Consonant_Subjoined', 'Vowel', 'Vowel_Dependent'): return 'B'
    if s == 'Other' and ajt.get(c, 'U') in 'CDLR' and g[0] != 'M': return 'B'
    if s in ('Nukta', 'Gemination_Mark', 'Consonant_Killer'): return side('CM', c, 'ABV')
    if s == 'Symbol_Modifier': return side('SM', c, 'ABV')
    if s == 'Consonant_With_Stacker': return 'CS'
    if s in ('Consonant_Final', 'Consonant_Succeeding_Repha'): return side('F', c, 'PST')
    if s in ('Syllable_Modifier', 'Consonant_Final_Modifier'): return side('FM', c, 'PST')
    if s == 'Consonant_Placeholder' or c in (0x2015, 0x2022) or 0x25FB <= c <= 0x25FE or c in (0xA0, 0xD7) or 0x2010 <= c <= 0x2014: return 'GB'
    if s == 'Virama': return 'H'
    if s == 'Invisible_Stacker': return 'IS'
    if s == 'Number_Joiner': return 'HN'
    if s == 'Consonant_Medial': return side('M', c, 'PST')
    if s == 'Brahmi_Joining_Number': return 'N'
    if s in ('Consonant_Preceding_Repha', 'Consonant_Prefixed'): return 'R'
    if s == 'Reordering_Killer': return 'RK'
    if s == 'Consonant_Subjoined': return 'SUB'
    if s in ('Vowel', 'Vowel_Dependent', 'Pure_Killer'): return side('V', c, 'ABV')
    if s in ('Bindu', 'Tone_Mark', 'Cantillation_Mark', 'Register_Shifter', 'Visarga'): return side('VM', c, 'PST')
    if s == 'Joiner': return 'ZWJ'
    if s == 'Non_Joiner': return 'ZWNJ'
    if g in ('So', 'Sc'): return 'S'
    return 'O'

def record(c):
    a = ccc.get(c, 0) | kind(c) << 8 | (c in di) << 11 | join(c) << 12 | (c in pict) << 15 | (c in dec) << 16
    return a | K[cat(c)] << 17 | U[use(c)] << 23 | PLACE.get(ipc.get(c), 0) << 29
recs, ids, low, mid, top = [], {}, [], [], []
def intern(store, seen, block):
    k = tuple(block)
    if k not in seen: seen[k] = len(seen); store.extend(block)
    return seen[k]
sl, sm = {}, {}
cp = []
for c in range(TOP):
    r = record(c)
    if r not in ids: ids[r] = len(recs); recs.append(r)
    cp.append(ids[r])
B, M = 16, 32
lows = [intern(low, sl, cp[i:i + B]) for i in range(0, TOP, B)]
tops = [intern(mid, sm, lows[i:i + M]) for i in range(0, len(lows), M)]

pairs = sorted((c, d) for c, d in dec.items() if len(d) == 2)
ones = sorted((c, d[0]) for c, d in dec.items() if len(d) == 1)
near = [(c, d) for c, d in pairs if c < 0x10000]
far = [(c, d) for c, d in pairs if c >= 0x10000]
def composes(c, d): return c not in excl and not ccc.get(c) and not ccc.get(d[0])
mirror = sorted((int(f[0], 16), int(f[1], 16)) for f in lines('BidiMirroring.txt'))
bad = [[int(x, 16) for x in f[0].split()] for f in lines('IndicShapingInvalidCluster.txt')]

out, size = [], collections.OrderedDict()
def emit(name, note, ty, v):
    w = {'u8': 1, 'u16': 2, 'u32': 4}[ty]; size[name] = len(v) * w
    assert max(v) < 1 << 8 * w, name
    out.append(f'/// {note}\nconst {name}: [{ty}; {len(v)}] = [{", ".join(map(str, v))}]\n')
def fit(v): return 'u8' if max(v) < 256 else 'u16'
emit('CLASS_TOP', 'Blocks of 512 code points.', fit(tops), tops)
emit('CLASS_MID', 'Blocks of 16 code points.', fit(mid), mid)
emit('CLASS_LOW', 'Row of CLASS_ROWS by code point.', fit(low), low)
emit('CLASS_ROWS', 'See classes.blood for the bits.', 'u32', recs)
emit('PAIR_OF', 'Characters below U+10000 that are two others, in order.', 'u16', [c for c, d in near])
emit('PAIR_A', 'What PAIR_OF starts with.', 'u16', [d[0] for c, d in near])
emit('PAIR_B', 'What PAIR_OF ends with.', 'u16', [d[1] for c, d in near])
emit('PAIR_BACK', 'Rows of PAIR_OF that may be put together again, ordered by their two parts.', 'u16', [i for _, i in sorted((d, i) for i, (c, d) in enumerate(near) if composes(c, d))])
emit('FAR', 'Whole, first and second part of the pairs above U+FFFF.', 'u32', [x for c, d in far for x in (c, *d)])
emit('FAR_JOINS', 'Which rows of FAR may be put together again.', 'u8', [int(composes(c, d)) for c, d in far])
emit('ONE_OF', 'Characters that are another one, in order; those of the supplementary plane less 0x20000.', 'u16', [c & 0xffff for c, d in ones])
emit('ONE_IS', 'Low 16 bits of what they are.', 'u16', [d & 0xffff for c, d in ones])
emit('ONE_HIGH', 'Rows of ONE_IS above U+FFFF, one bit each.', 'u8', [sum((ones[i + k][1] >> 16 == 2) << k for k in range(8) if i + k < len(ones)) for i in range(0, len(ones), 8)])
emit('MIRROR', 'Bracket and its mirror image, those below U+10000.', 'u16', [x for p in mirror if max(p) < 0x10000 for x in p])
emit('BAD_VOWELS', 'Vowel letters written in pieces, three code points each, the last 0 for two.', 'u32', [x for b in bad for x in (b + [0])[:3]])
split = next((i for i, (c, d) in enumerate(ones) if c >= 0x20000), len(ones))
out.append(f'/// The first row of ONE_OF in the supplementary plane.\nconst ONE_SPLIT: u64 = {split}\n')
assert all(c < 0x10000 or c >> 16 == 2 for c, d in ones), [hex(c) for c, d in ones if c >= 0x10000 and c >> 16 != 2]
open(os.path.join(HERE, '..', 'tables.blood'), 'w').write('namespace letters\n\n// Made by data/make.py from Unicode 18.0 and the data files of the Universal Shaping Engine: see THIRD_PARTY.md. Do not edit.\n\n' + '\n'.join(out))
print(size, sum(size.values()), 'bytes,', len(recs), 'rows')
