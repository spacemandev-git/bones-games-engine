#!/usr/bin/env python3
"""count.py [--json FILE] FOLDER...: what players saw, from the rows that net_line wrote. One line for each kind of player in each folder.

A stand-still: the moment shown did not move on for more than 100 ms though pictures came. A jump: it moved on by more than 100 ms beyond the time that passed between two
pictures. Pictures that came late themselves (over 50 ms: the machine, not the line) are left out and counted as `hitch`. The first 5 s of each player do not count."""
import glob, json, os, sys
from array import array
STAMPS, ROW, SKIP = 1048576, 7, 5000
def ago(now, then): d = (now - then) % STAMPS; return d if d < STAMPS // 2 else d - STAMPS
def part(sorted_, q): return sorted_[min(int(len(sorted_) * q), len(sorted_) - 1)] if sorted_ else None
def player(path):
    a = array('i'); a.frombytes(open(path, 'rb').read()); rows = [a[i:i + ROW] for i in range(0, len(a), ROW)]
    o = dict(ages=[], news=[], own=[], stands=[], jumps=[], hitch=0, ms=0, down=0, up=0)
    if not rows: return o
    t = 0; begun = None; last = None; still = None; before = None
    for r in rows:
        now, shown, newest, own = r[0], r[1], r[2], r[3]
        dt = ago(now, before[0]) if before else 0; t += dt
        if t < SKIP or shown < 0 or newest < 0: before = r; continue
        if begun is None: begun = (t, r[5], r[6]); still = t; last = shown; before = r; continue
        late = dt > 50
        if late: o['hitch'] += 1
        o['ages'].append(ago(now, shown)); o['news'].append(ago(now, newest))
        if own >= 0: o['own'].append(ago(now, own))
        step = ago(shown, last)
        if step != 0:
            if t - still > 100 + (dt if not late else 1e9): o['stands'].append(t - dt - still)
            if not late and step - dt > 100: o['jumps'].append(step - dt)
            still = t
        elif late: still = t
        last = shown; before = r; o['end'] = (t, r[5], r[6])
    if 'end' in o: e = o.pop('end'); o['ms'] = e[0] - begun[0]; o['down'] = e[1] - begun[1]; o['up'] = e[2] - begun[2]
    return o
def folder(d):
    rtt, jitter, loss, burst, snap, cc, *note = open(f'{d}/what.txt').read().split(); kinds = {}
    # Who meant to come by UDP and went over to a WebSocket belongs to neither.
    other = {l.split()[0] for l in open(f'{d}/udp.log') if ' over ws' in l} if os.path.exists(f'{d}/udp.log') else set()
    for p in sorted(glob.glob(f'{d}/*.rows')):
        if os.path.basename(p)[:-5] in other: continue
        kinds.setdefault(os.path.basename(p).rsplit('-', 1)[0], []).append(player(p))
    inputs = {}
    for l in open(f'{d}/inputs.txt'):
        n, tick, age = l.split()
        if n not in other: inputs.setdefault(n.rsplit('-', 1)[0], {}).setdefault(n, []).append(int(age))
    idle = int(open(f'{d}/vmstat.txt').read().split()[14]); out = []
    for k, ps in kinds.items():
        good = [p for p in ps if p['ms'] > 5000]; mins = sum(p['ms'] for p in good) / 60000
        if not good: out.append(dict(kind=k, folder=d, players=0)); continue
        s = lambda f: sorted(x for p in good for x in p[f]); ages, news, own = s('ages'), s('news'), s('own'); ins = sorted(x for v in inputs.get(k, {}).values() for x in v[(10 if 'walk' in k else 100):])
        r = lambda v: [part(v, .5), part(v, .99), v[-1] if v else None]
        out.append(dict(kind=k, rtt=int(rtt), jitter=int(jitter), loss=float(loss), burst=burst, snap=int(snap), cc=cc, note=' '.join(note), folder=d, players=len(good), of=len(ps), minutes=round(mins, 1),
            age=r(ages), news=r(news), own=r(own), input=r(ins), stands=round(sum(len(p['stands']) for p in good) / mins, 2), stood=round(sum(sum(p['stands']) for p in good) / mins), longest=max([x for p in good for x in p['stands']] or [0]),
            jumps=round(sum(len(p['jumps']) for p in good) / mins, 2), hitch=round(sum(p['hitch'] for p in good) / mins, 1), down=round(sum(p['down'] for p in good) / mins / 60), up=round(sum(p['up'] for p in good) / mins / 60), idle=idle))
    return out
if __name__ == '__main__':
    a = sys.argv[1:]; to = None
    if a and a[0] == '--json': to = a[1]; a = a[2:]
    f = lambda v: '/'.join('-' if x is None else str(x) for x in v)
    print('rtt jit loss  bst sn cc    note         kind      n  min | shown age ½/99/max  | newest ½/99/max  | input counts ½/99/max | stands/min ms/min longest jumps/min | B/s down up | hitch/min idle%'); alls = []
    for d in a:
        for o in folder(d):
            alls.append(o)
            if not o['players']: print(f"{d} {o['kind']}: nobody got in"); continue
            print(f"{o['rtt']:3} {o['jitter']:3} {o['loss']:4g} {o['burst']:>4} {o['snap']:2} {o['cc']:5} {o['note'][:12]:12} {o['kind']:9} {o['players']}/{o['of']} {o['minutes']:4} | {f(o['age']):16} | {f(o['news']):16} | {f(o['input']):18} | {o['stands']:6} {o['stood']:6} {o['longest']:6} {o['jumps']:6} | {o['down']:5} {o['up']:5} | {o['hitch']:5} {o['idle']:3}")
    if to:
        with open(to, 'a') as h:
            for o in alls: h.write(json.dumps(o) + '\n')
