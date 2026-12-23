"""table.py OUT [BEFORE]: the worst of every kind of fault for every character; beside the numbers of an earlier run."""
import sys, glob, os, collections
def load(d):
    r = collections.defaultdict(list)
    for f in glob.glob(d + '/check-*.tsv') + [d + '/cost.tsv']:
        if not os.path.exists(f): continue
        for l in open(f):
            p = l.rstrip('\n').split('\t')
            if len(p) == 9: r[(p[0], p[1])].append((float(p[4]), p[2], int(p[3]), p[5], int(p[6]), int(p[7]), p[8]))
    return r
def worst(r, who, metric, level=None, part=None):
    v = [x for x in r.get((who, metric), []) if (level is None or x[2] == level) and (part is None or part(x[1]))]
    return max(v, key=lambda x: x[0]) if v else None
COLS = [('tris0', 'rest: triangles', 0, None), ('tris1', 'rest: triangles', 1, None), ('tris2', 'rest: triangles', 2, None), ('joints', 'rest: joints', None, None),
    ('open', 'rest: open edges', None, None), ('insideout', 'rest: inside out', None, None), ('NaN', 'rest: broken numbers', None, None), ('w!=1', 'rest: weights off 1', None, None), ('flat', 'rest: flat triangles', None, None), ('sliver', 'rest: slivers', 0, None), ('n<0', 'rest: normals against face', 0, None), ('plane', 'rest: one plane cm2', 0, None),
    ('elbow%', 'section lost %', None, lambda p: p.startswith('fore_')), ('wrist%', 'section lost %', None, lambda p: p.startswith('hand_')), ('should%', 'section lost %', None, lambda p: p.startswith('arm_')), ('knee%', 'section lost %', None, lambda p: p.startswith('shin_')), ('hip%', 'section lost %', None, lambda p: p.startswith('thigh_')), ('finger%', 'section lost %', None, lambda p: p.startswith('fingers_')), ('neck%', 'section lost %', None, lambda p: p.startswith('neck')), ('trunk%', 'section lost %', None, lambda p: p.startswith('spine') or p.startswith('chest')),
    ('flip', 'flipped cm2', None, None), ('stretch', 'stretch x', None, None), ('cross', 'crossing mm', None, None), ('floor', 'under floor mm', None, None), ('jump', 'jump deg a tick', None, None), ('walk^', 'knee lift deg', None, lambda p: p == 'walk'), ('run^', 'knee lift deg', None, lambda p: p == 'run'), ('sprint^', 'knee lift deg', None, lambda p: p == 'sprint'),
    ('lod1px', 'level: surface off, pixels', 1, None), ('lod2px', 'level: surface off, pixels', 2, None), ('lodcol', 'level: brightness off %', None, None)]
def table(r, old):
    who = sorted({k[0] for k in r}); print('%-12s' % '' + ''.join('%10s' % c[0] for c in COLS))
    for w in who:
        for d, tag in ((r, w), (old, '  before')) if old else ((r, w),):
            if not any(k[0] == w for k in d): continue
            print('%-12s' % tag + ''.join('%10s' % ('-' if (x := worst(d, w, c[1], c[2], c[3])) is None else ('%d' % round(x[0]) if x[0] >= 100 else '%.4g' % round(x[0], 1 if x[0] >= 1 else 5))) for c in COLS))
def costs(r, old):
    print('\n%-12s%9s%9s%9s%9s%9s%9s%9s%9s%9s%9s' % ('cost', 'build ms', 'mesh MB', 'pict MB', 'joints', 'tris 0', 'tris 1', 'tris 2', 'idle us', 'walk us', 'sprint'))
    for w in sorted({k[0] for k in r if k[1] == 'cost: build ms'}):
        for d, tag in ((r, w), (old, '  before')) if old else ((r, w),):
            if (w, 'cost: build ms') not in d: continue
            g = lambda m, l=None, p=None: worst(d, w, m, l, p)[0]
            print('%-12s' % tag + ''.join('%9.4g' % x for x in (g('cost: build ms'), g('cost: mesh MB'), g('cost: picture MB'), g('cost: joints'), g('cost: triangles', 0), g('cost: triangles', 1), g('cost: triangles', 2), g('cost: tick us', None, lambda p: p == 'idle'), g('cost: tick us', None, lambda p: p == 'walk'), g('cost: tick us', None, lambda p: p == 'sprint'))))
def budget(r, old):
    """The limits of the brief against the earlier run."""
    print('\nbudget: now / before, and what the brief allows')
    g = lambda d, w, m, l=None, p=None: worst(d, w, m, l, p)[0]
    for w in sorted({k[0] for k in r if k[1] == 'cost: build ms' and k in old}):
        out = []
        for n, m, l, p, most in (('tris0', 'cost: triangles', 0, None, 1.4), ('tris1', 'cost: triangles', 1, None, 1.0), ('tris2', 'cost: triangles', 2, None, 1.0), ('joints', 'cost: joints', None, None, 1.6), ('build', 'cost: build ms', None, None, 1.5), ('idle', 'cost: tick us', None, 'idle', 1.5), ('walk', 'cost: tick us', None, 'walk', 1.5), ('sprint', 'cost: tick us', None, 'sprint', 1.5)):
            f = (lambda x, p=p: x == p) if p else None
            k = g(r, w, m, l, f) / g(old, w, m, l, f)
            out.append('%s %.2f/%.1f%s' % (n, k, most, ' OVER' if k > most + 0.005 else ''))
        print('  %-10s' % w + '  '.join(out))
def top(r, metric, n=25):
    v = sorted(((x, k[0]) for k in r if k[1] == metric for x in r[k]), key=lambda x: -x[0][0])[:n]
    print('\n' + metric)
    for x, w in v: print('  %8.2f  %-11s L%d %-34s %-12s n=%-4d in %-3d SPOT=%s' % (x[0], w, x[2], x[1], x[3], x[4], x[5], x[6]))
if __name__ == '__main__':
    r = load(sys.argv[1]); old = load(sys.argv[2]) if len(sys.argv) > 2 else None
    table(r, old); costs(r, old)
    if old: budget(r, old)
    if '-v' in os.environ.get('TOP', ''):
        for m in sorted({k[1] for k in r}):
            if not m.startswith('cost') and not m.startswith('rest: tri'): top(r, m)
    print('\nodd recipes'); print(open(sys.argv[1] + '/odd.tsv').read())
