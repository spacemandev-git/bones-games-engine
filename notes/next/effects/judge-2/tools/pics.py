# pics.py OUT: small JPEGs for the notes, all cut from Bones' own pictures.
import sys, glob, os
from PIL import Image
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
A = os.environ['FXJ'] + '/'
def find(root, name):
    g = glob.glob(f'{A}{root}/build/fx-sheet-*/{name}.png'); return Image.open(g[0]).convert('RGB')
def save(im, name, w):
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{out}/{name}.jpg', quality=72, optimize=True)
for e in sys.argv[2].split(','):
    o, n = find('fx-judge-old', e), find('fx-judge', e); h = max(o.height, n.height)
    p = Image.new('RGB', (o.width + n.width + 12, h), (200, 30, 30)); p.paste(o, (0, 0)); p.paste(n, (o.width + 12, 0)); save(p, f'pair-{e}', 1500)
for f in sys.argv[3].split(','):
    save(Image.open(f'{A}fx-judge/build/stage/{f}.png').convert('RGB'), f'stage-{f}', 960)
for f in glob.glob('view/style-*.png') + glob.glob('view/web-*.png'):
    save(Image.open(f).convert('RGB'), os.path.basename(f)[:-4], 1450)
for f in glob.glob(f'{A}fx-judge/build/games/*.png') + glob.glob(f'{A}fx-judge/build/wish-*.png'):
    save(Image.open(f).convert('RGB'), ('game-' if '/games/' in f else '') + os.path.basename(f)[:-4], 1100)
for e in sys.argv[4].split(','):
    save(Image.open(f'{A}fx-judge/build/films/{e}.png').convert('RGB'), f'film-{e}', 1300)
