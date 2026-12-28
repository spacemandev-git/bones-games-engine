#!/usr/bin/env python3
"""Pictures for blind viewers, from the raw frames of sheet.mjs (--raw).
  python3 tools/research/effects/viewers.py build/fx-sheet OUT [OTHERS]
OUT/a_NN.png  strips of eight moments, sound effects mixed with four planted faults (frozen, all white, popping, wrong speed)
OUT/b_NN.png  outline strips of other effects
OUT/c_NN.png  single stills, ours mixed with the pictures in OTHERS (looked at only, never kept)
OUT/key.txt   what each picture is. Viewers never get the key."""
import sys, os, random
from PIL import Image, ImageDraw, ImageChops
src, out = sys.argv[1], sys.argv[2]; others = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(out, exist_ok=True); rnd = random.Random(9)
key = {l.split('\t')[0]: l.rstrip('\n').split('\t') for l in open(f'{src}/key.txt') if '\t' in l}
times = lambda n: [float(t) for t in key[n][5].split()[1:]]
frame = lambda n, i: Image.open(f'{src}/raw/{n}/near_{i:02d}.png').convert('RGB')
def pick(n, k=8):
    m = len(times(n)); return [round(1 + j * (m - 2) / (k - 1)) for j in range(k)]
def strip(frames, labels):
    im = Image.new('RGB', (4 * 242 + 2, 2 * 137 + 2), (20, 20, 22)); d = ImageDraw.Draw(im)
    for j, (f, t) in enumerate(zip(frames, labels)):
        x, y = 2 + (j % 4) * 242, 2 + (j // 4) * 137; im.paste(f.resize((240, 135), Image.LANCZOS), (x, y)); d.rectangle((x, y, x + 46, y + 11), fill=(0, 0, 0)); d.text((x + 2, y), f'{t:.2f} s', fill=(255, 240, 200))
    return im
def sound(n):
    ix = pick(n); return strip([frame(n, i) for i in ix], [times(n)[i] for i in ix])
def frozen(n):
    f = frame(n, len(times(n)) // 2); return strip([f] * 8, [0.1 * (j + 1) ** 1.6 for j in range(8)])
def white(n):
    ix = pick(n); e = Image.open(f'{src}/raw/{n}/empty.png').convert('RGB'); fs = []
    for i in ix:
        f = frame(n, i); mask = ImageChops.difference(f, e).convert('L').point(lambda v: 255 if v > 28 else 0); g = f.copy(); g.paste((255, 255, 255), mask=mask); fs.append(g)
    return strip(fs, [times(n)[i] for i in ix])
def popping(n):
    ix = pick(n); e = Image.open(f'{src}/raw/{n}/empty.png').convert('RGB'); fs = [frame(n, i) for i in ix]
    fs[2] = e; fs[5] = e; fs[7] = fs[4]; return strip(fs, [times(n)[i] for i in ix])
def slow(n):
    return strip([frame(n, i) for i in range(1, 9)], [0.8 * (j + 1) for j in range(8)])
A = [(n, sound) for n in 'explosion campfire portal sword_slash water_splash healing_aura smoke_column lightning hit_impact fire glass_shards frost_burst'.split()]
A += [('dust_puff', frozen), ('magic_burst', white), ('tyre_smoke', popping), ('blast_small', slow)]
rnd.shuffle(A); lines = []
for i, (n, f) in enumerate(A): f(n).save(f'{out}/a_{i + 1:02d}.png'); lines.append(f'a_{i + 1:02d}\t{n}\t{f.__name__}')
B = 'magic_charge fire_ring fireworks shockwave level_up_beam tesla_arcs waterfall meteor_impact shield_bubble critical_hit jet_exhaust confetti_burst'.split(); rnd.shuffle(B)
for i, n in enumerate(B):
    s = Image.open(f'{src}/{n}.png'); rows = -(-len(times(n)) // 6); y = 2 + rows * 114
    s.crop((0, y, s.width, y + 112)).save(f'{out}/b_{i + 1:02d}.png'); lines.append(f'b_{i + 1:02d}\t{n}\toutline')
def still(n, i):
    f = frame(n, i); return f.crop((105, 0, 375, 270)).resize((256, 256), Image.LANCZOS)
C = [(f'ours {n}', still(n, i)) for n, i in [('fire', 16), ('campfire', 16), ('explosion', 12), ('blast_small', 8), ('smoke_column', 16), ('magic_burst', 7), ('plasma_orb', 14), ('muzzle_flash', 1), ('black_hole', 14), ('portal', 14), ('level_up_beam', 9), ('house_fire', 18)]]
if others:
    for f in sorted(os.listdir(others)):
        m = Image.open(f'{others}/{f}').convert('RGB'); s = min(m.size); m = m.crop(((m.width - s) // 2, (m.height - s) // 2, (m.width + s) // 2, (m.height + s) // 2)).resize((256, 256), Image.LANCZOS); C.append((f'other {f}', m))
rnd.shuffle(C)
for i, (n, m) in enumerate(C): m.save(f'{out}/c_{i + 1:02d}.png'); lines.append(f'c_{i + 1:02d}\t{n}\tstill')
open(f'{out}/key.txt', 'w').write('\n'.join(lines) + '\n'); print(len(lines), 'pictures in', out)
