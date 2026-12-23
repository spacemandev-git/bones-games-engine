"""Rebuilds engine/lines/tables.blood from the Unicode Character Database: make.py FOLDER, which holds the files named below.

The files come from https://www.unicode.org/Public/18.0.0/ucd (also its folders extracted, auxiliary and emoji)."""
import os, sys
from collections import Counter

D, N = sys.argv[1], 0x110000
BIDI = 'L R AL EN ES ET AN CS NSM BN B S WS ON LRE LRO RLE RLO PDF LRI RLI FSI PDI'.split()
LONG = dict(zip('Left_To_Right Right_To_Left Arabic_Letter European_Terminator'.split(), 'L R AL ET'.split()))
LINE = 'XX BK CR LF NL SP ZW WJ GL CL CP EX SY IS OP QU NS B2 CB BA HH HY BB HL AL NU PR PO IN ID EB EM RI AK AP AS VF VI JL JV JT H2 H3 CM ZWJ AI CJ SA SG'.split()
CLUSTER = 'Other CR LF Control Extend ZWJ Regional_Indicator Prepend SpacingMark L V T LV LVT'.split()

def rows(name):
    for l in open(os.path.join(D, name), encoding='utf8'):
        missing = l.startswith('# @missing:')
        l = l[11:] if missing else l.split('#')[0]
        f = [x.strip() for x in l.split(';')]
        if len(f) < 2: continue
        a, _, b = f[0].partition('..')
        yield missing, int(a, 16), int(b or a, 16) + 1, f[1:]
def fill(name, first, turn, only=None):
    v = [first] * N
    for part in (True, False):
        for missing, a, b, f in rows(name):
            if missing == part and (not only or f[0] in only): v[a:b] = [turn(f)] * (b - a)
    return v

bidi = fill('DerivedBidiClass.txt', 0, lambda f: BIDI.index(LONG.get(f[0], f[0])))
line = fill('LineBreak.txt', 0, lambda f: LINE.index(f[0]))
cluster = fill('GraphemeBreakProperty.txt', 0, lambda f: CLUSTER.index(f[0]))
gc = fill('DerivedGeneralCategory.txt', 'Cn', lambda f: f[0] if len(f[0]) == 2 else 'Cn')
wide = fill('EastAsianWidth.txt', 'N', lambda f: f[0])
name4 = {f[1].strip(): f[0] for f in ([x.strip() for x in l.split(';')][1:3] for l in open(os.path.join(D, 'PropertyValueAliases.txt'), encoding='utf8') if l.startswith('sc ;'))}
script = fill('Scripts.txt', 'Zyyy', lambda f: name4.get(f[0], 'Zyyy'))
picto = [False] * N
for _, a, b, f in rows('emoji-data.txt'):
    if f[0] == 'Extended_Pictographic': picto[a:b] = [True] * (b - a)
shown = [False] * N
for _, a, b, f in rows('emoji-data.txt'):
    if f[0] == 'Emoji_Presentation': shown[a:b] = [True] * (b - a)
incb = [0] * N
for _, a, b, f in rows('DerivedCoreProperties.txt'):
    if f[0] == 'InCB' and len(f) > 1: incb[a:b] = [{'Consonant': 1, 'Linker': 2, 'Extend': 3}.get(f[1], 0)] * (b - a)
hidden = [False] * N
for _, a, b, f in rows('DerivedCoreProperties.txt'):
    if f[0] == 'Default_Ignorable_Code_Point': hidden[a:b] = [True] * (b - a)

scripts = [s for s, _ in Counter(script).most_common()]
# Flags: 1 wide East Asian, 2 opening quote, 4 closing quote, 8 mark, 16 pictograph, 32 pictograph not assigned yet, 64 letter or digit, 128 shown as an emoji, 256 not shown
def flags(c):
    g = gc[c]
    return (wide[c] in 'FWH') * 1 | (g == 'Pi') * 2 | (g == 'Pf') * 4 | (g in ('Mn', 'Mc', 'Me')) * 8 | picto[c] * 16 | (picto[c] and g == 'Cn') * 32 | (g[0] == 'L' or g == 'Nd') * 64 | shown[c] * 128 | hidden[c] * 256
def kind(c):
    # Hangul syllables take turns; the code tells them apart by their number.
    if 0xac00 <= c <= 0xd7a3: return kind_of(0xac00)
    return kind_of(c)
def kind_of(c): return (bidi[c], line[c], cluster[c], incb[c], scripts.index(script[c]), flags(c))

A = [chr(c) for c in range(0x28, 0x7f) if c != 0x5c]
def num(v):
    if v < 56: return A[v]
    if v < 2120: return A[56 + (v - 56) // 86] + A[(v - 56) % 86]
    if v < 39100: v -= 2120; return A[80 + v // 7396] + A[v // 86 % 86] + A[v % 86]
    return A[85] + ''.join(A[v // 86 ** k % 86] for k in (3, 2, 1, 0))
def signed(v): return num(v * 2 if v >= 0 else -v * 2 - 1)

memo = {}
runs = []
for c in range(N):
    k = kind(c)
    if runs and runs[-1][1] == k: runs[-1][0] += 1
    else: runs.append([1, k])
kinds = [k for k, _ in Counter(k for _, k in runs).most_common()]
at = {k: i for i, k in enumerate(kinds)}
data = {
    'RUNS': ''.join(num(n) + num(at[k]) for n, k in runs),
    'KINDS': ''.join(''.join(num(x) for x in k) for k in kinds),
    'SCRIPTS': ''.join(scripts),
}
pairs = sorted((a, int(f[0], 16)) for m, a, b, f in rows('BidiMirroring.txt') if not m)
brackets = {a: f for m, a, b, f in rows('BidiBrackets.txt') if not m}
out, last = '', 0
for a, b in pairs:
    k = {'o': 1, 'c': 2}.get(brackets[a][1] if a in brackets else '', 0)
    assert k == 0 or int(brackets[a][0], 16) == b
    out += num(a - last) + signed(b - a) + num(k); last = a
data['MIRRORS'] = out
note = {'RUNS': 'Runs of code points of one kind: how many, which kind.', 'KINDS': 'Six numbers for each kind: direction, line break, cluster, conjunct, script, flags.',
        'SCRIPTS': 'Four letters for each script, as in ISO 15924.', 'MIRRORS': 'Characters that turn round in right to left text: distance from the last, distance to the partner, 1 opening or 2 closing bracket.'}
here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, 'tables.blood'), 'w') as w:
    w.write('namespace lines\n\n// Made by make.py from the Unicode Character Database 18.0.0. Copyright 1991-2026 Unicode, Inc., see THIRD_PARTY.md.\n// Numbers are written as signs: see `Reader`.\n')
    for n, s in data.items(): w.write(f'\n/// {note[n]}\nconst {n}: str = "{s}"\n')
    for pre, names in (('B_', BIDI), ('L_', LINE), ('G_', [x.upper()[:9] for x in CLUSTER])):
        w.write('\n'); w.write(''.join(f'const {pre}{x}: u8 = {i}\n' for i, x in enumerate(names)))
    w.write('\n'); w.write(''.join(f'pub const {n}: u32 = {scripts.index(s)}\n' for n, s in (('COMMON', 'Zyyy'), ('INHERITED', 'Zinh'), ('LATIN', 'Latn'), ('ARABIC', 'Arab'), ('HEBREW', 'Hebr'), ('HAN', 'Hani'), ('HIRAGANA', 'Hira'), ('KATAKANA', 'Kana'), ('HANGUL', 'Hang'), ('BOPOMOFO', 'Bopo'), ('THAI', 'Thai'), ('LAO', 'Laoo'), ('KHMER', 'Khmr'), ('MYANMAR', 'Mymr'))))
print(len(runs), 'runs', len(kinds), 'kinds', len(scripts), 'scripts', {k: len(v) for k, v in data.items()})
