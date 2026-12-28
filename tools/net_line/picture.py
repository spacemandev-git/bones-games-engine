#!/usr/bin/env python3
"""picture.py LINE.jsonl OUT.svg: the picture of notes/next/net/line.md from the numbers that `count.py --json` wrote."""
import json, sys
rows = [json.loads(l) for l in open(sys.argv[1])]
WAYS = [('WebSocket, as today', '#257de0', 'chromium', 'base'), ('two WebSockets in turn', '#f47230', 'twicechromium', 'trial'), ('WebRTC data channel', '#00b894', 'rtcchromium', 'trial')]
LINES = [('nothing lost', 0, '1'), ('1 % lost', 1, '1'), ('2 % lost', 2, '1'), ('5 % lost', 5, '1'), ('dead 150 ms\nevery 7 s', 2, 't150'), ('dead 150 ms\nevery 3 s', 5, 't150')]
def find(kind, note, loss, burst): return next((r for r in rows if r['kind'] == kind and r['note'] == note and r['rtt'] == 100 and r['jitter'] == 20 and r['loss'] == loss and r['burst'] == burst), None)
PANELS = [('Until my own input counts, ms', 'half of all inputs were faster', lambda r: r['input'][0], 400, 100), ('Age of what I see of others, ms', '99 % of all pictures were fresher', lambda r: r['age'][1], 600, 200)]
W, L, R, TOP, H, GAP = 860, 52, 12, 104, 190, 92; INK, SOFT, GRID = '#191919', '#666666', '#e6e6e6'
o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {TOP + 2 * H + GAP + 62}" font-family="system-ui, sans-serif" font-size="13" fill="{INK}"><rect width="100%" height="100%" fill="#ffffff"/>',
     f'<text x="{L}" y="26" font-size="17" font-weight="600">What a bad line costs a player in Chromium</text>', f'<text x="{L}" y="46" fill="{SOFT}">100 ms there and back, uneven by 20 ms, 20 ticks a second. A native game over UDP is as fast as the data channel.</text>']
x = L
for name, c, *_ in WAYS: o.append(f'<rect x="{x}" y="60" width="12" height="12" rx="3" fill="{c}"/><text x="{x + 18}" y="71">{name}</text>'); x += 40 + 7.2 * len(name)
band = (W - L - R) / len(LINES); bar = 24
for p, (title, sub, value, most, step) in enumerate(PANELS):
    top = TOP + p * (H + GAP) + 8; base = top + H
    o.append(f'<text x="{L}" y="{top - 10}" font-weight="600">{title} <tspan font-weight="400" fill="{SOFT}">({sub})</tspan></text>')
    for v in range(0, most + 1, step):
        y = base - H * v / most * .94; o.append(f'<line x1="{L}" x2="{W - R}" y1="{y:.1f}" y2="{y:.1f}" stroke="{GRID if v else "#b5b5b5"}"/><text x="{L - 8}" y="{y + 4:.1f}" text-anchor="end" fill="{SOFT}" font-size="12">{v}</text>')
    for i, (words, loss, burst) in enumerate(LINES):
        mid = L + band * (i + .5)
        for k, (_, c, kind, note) in enumerate(WAYS):
            r = find(kind, note, loss, burst)
            if not r: print('missing', kind, loss, burst); continue
            v = value(r); h = H * v / most * .94; x = mid + (k - 1.5) * (bar + 2) + 1; y = base - h
            o.append(f'<path d="M{x:.1f} {base}V{y + 4:.1f}q0 -4 4 -4h{bar - 8}q4 0 4 4V{base}z" fill="{c}"/>')
            if k != 1: o.append(f'<text x="{x + bar / 2:.1f}" y="{y - 5:.1f}" text-anchor="middle" font-size="12">{v}</text>')
        for n, w in enumerate(words.split('\n')): o.append(f'<text x="{mid:.1f}" y="{base + 18 + n * 15}" text-anchor="middle" fill="{SOFT}" font-size="12">{w}</text>')
open(sys.argv[2], 'w').write('\n'.join(o) + '\n</svg>\n')
