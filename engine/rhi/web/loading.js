// What a page shows while a game loads: a drop of blood walks along a bone, its trail is the progress, and the word BONES above bleeds a little.
// tools/wasm/evening.mjs puts this text into the page itself, where `/*loading*/` stands, so nothing more is asked for; a game that says `App.loading("none")` gets none of it.
// engine/rhi/native/waiting.h draws the same in a window: change both, and tools/test/loading.mjs compares them.
// `bonesLoading(at, until)`: so much is done, from 0 to 1, and what is known next is `until`: it creeps some way towards that. It never goes back. Below 0: it is over, or something else is said now.
// Painted by the processor and small, as the evening is. Nothing is there for the first 0.35 s of a visit, so that a quick start does not flash. A phone gets 15 pictures a second, for its thread has the game to load.
{
  const BONE = '#fbefdb', LINE = '#2b1019', RED = '#c01c33', SHINE = '#f27b84', { PI, sin, cos, min, max, hypot, sqrt, abs, exp, ceil } = Math
  const sat = x => min(1, max(0, x)), ease = x => (x = sat(x)) * x * (3 - 2 * x), two = [-1, 1]
  const box = document.getElementById('w') ?? document.getElementById('bar'), c = document.createElement('canvas'), kept = document.createElement('canvas'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches
  const wide = min(.6 * innerWidth, 184 + .12 * innerWidth, .75 * innerHeight), k = wide * min(2, devicePixelRatio || 1) / 118, W = c.width = kept.width = ceil(k * 124) || 1, H = c.height = kept.height = ceil(k * 91) || 1
  box.querySelector('i,div')?.remove(); if (box.id === 'bar') box.style.cssText = 'width:auto;height:auto;background:none'; box.setAttribute('role', 'progressbar'); box.setAttribute('aria-label', 'Loading')
  c.style.cssText = `width:${W / k * wide / 118}px;height:${H / k * wide / 118}px;margin:auto;` + (box.id === 'w' ? 'position:absolute;inset:0' : ''); box.append(c)
  let g, p, path
  // Every shape is a line with round ends and a thickness at each. All since the last `ink` are one shape.
  const on = v => { g = v.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, k, W / 2, 53.5 * k); path = new Path2D() }
  const cone = (x, y, r, u = x, v = y, q = r) => { if (r <= 0 && q <= 0) return; const d = hypot(u - x, v - y); if (d <= abs(r - q) + 1e-3) { if (r < q) [x, y, r] = [u, v, q]; path.moveTo(x + r, y); path.arc(x, y, r, 0, 7); return }
    const a = Math.atan2(v - y, u - x), b = Math.acos((r - q) / d); path.moveTo(x + r * cos(a + b), y + r * sin(a + b)); path.arc(x, y, r, a + b, a - b + 2 * PI); path.arc(u, v, q, a - b, a + b); path.closePath() }
  const line = (l, r, q = r) => { for (let i = 1, n = l.length - 1; i <= n; i++) cone(...l[i - 1], r + (q - r) * (i - 1) / n, ...l[i], r + (q - r) * i / n) }
  const ink = f => { g.fillStyle = f; g.fill(path); path = new Path2D() }
  // The letters: strokes, the knobs at their ends, and how far the blood runs along each stroke from which share of the loading on.
  const bow = (x, y, a, b, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const w = (from + (to - from) * i / n) * PI / 180; return [x + a * cos(w), y + b * sin(w)] })
  const T = -47.4, M = -38, B = -28.6, flat = [1.9, 0, 2.25], arm = [0, 1.4, 1.8], tip = [1.41, -.51, 2]
  const letters = [[[[-46, T], [-46, B]], flat, flat, .62, 0], [[[-46, T], ...bow(-39, -42.8, 5.4, 4.6, -90, 90, 9), [-46, M - .2]], 0, 0, .5, .04], [[[-46, M - .2], ...bow(-38.4, -33.4, 6.2, 4.8, -90, 90, 9), [-46, B]]],
    [bow(-17.5, M, 8.6, 9.8, -90, -270, 14), 0, 0, .28, .2], [bow(-17.5, M, 8.6, 9.8, -90, 90, 14), 0, 0, .46, .17],
    [[[1, T], [1, B]], flat, flat, .32, .38], [[[1, T + .5], [12.5, B - .5]], 0, 0, .5, .36], [[[12.5, T], [12.5, B]], flat, flat, .44, .46],
    [[[24, T], [24, B]], flat, flat, .5, .56], [[[24, T], [33, T]], 0, arm, .5, .6], [[[24, M], [31, M]], 0, arm], [[[24, B], [33, B]], 0, arm],
    [[...bow(46, -42.8, 5.4, 4.7, -20, -270, 13), ...bow(46, -33.2, 5.6, 4.7, -90, 160, 13)], tip, tip, .4, .74]]
  const L = 48, bar = e => { cone(-L, 15, 6 + e, L, 15, 6 + e); for (const s of two) for (const t of two) cone(s * L, 15 + 5.6 * t, 7.4 + e) }
  on(kept); for (const e of [1.1, 0]) { for (const [l, a, b] of letters) { line(l, 1.75 + e); for (const [[x, y], q] of [[l[0], a], [l.at(-1), b]]) if (q) for (const s of two) cone(x + s * q[0], y + s * q[1], q[2] + e) } ink(e ? LINE : BONE) }
  bar(1.5); ink(LINE); bar(0); ink(BONE); cone(-34, 18.6, 1.2, 34, 18.6, 1.2); ink('#e6d2b8')
  // A drop that swells at (x, y), lets go, falls and goes plop: `a` from 0 to 1.
  const drip = (x, y, a, far) => { if (a < .6) { const s = ease(a / .6); return cone(x, y - 1.5, 1.7, x, y + 2 * s, 2.3 * s) } const f = ((a - .6) / .22) ** 2, b = (a - .82) / .18, z = y + 2 + far; if (f < 1) return cone(x, y - 2.6 + f * far, .4, x, y + 2 + f * far, 2.3)
    const q = 1.27 * (1 - b), w = (7 * b + 2.4) * (1 - b); if (q < .25) return; cone(x - w, z, q * 1.3, x + w, z, q * 1.3); for (const s of [-1, .8]) cone(x + s * (3 + 6 * b), z - sin(b * 3.1) * 6 * abs(s), q) }
  const DRIPS = [[-46, 13], [-35, 7], [-27, 12], [-16, 5], [-7, 10.5], [3, 6], [12, 12], [23, 5], [32, 9]]
  // t: seconds, p: the share shown, v: how fast it grows, idle: seconds since it last grew
  const paint = (t, p, v, idle) => { const at = 2 * L * p - L; on(c); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(kept, 0, 0); g.restore()
    for (const [l, a, , far, from] of letters) { const h = far ? sat((p - from) / .26) : 0; if (!h) continue; if (a === flat) { const e = ease(h * 3); for (const s of two) cone(l[0][0] + 1.9 * s * e, T, 2.3 * e) }
      const n = far * h * (l.length - 1), i = min(l.length - 2, n | 0), f = n - i, [x, y] = l[i], [u, w] = l[i + 1], end = [x + (u - x) * f, y + (w - y) * f], e = ease(h * 8); line([...l.slice(0, i + 1), end], 1.8 * e, e); cone(...end, 1.35 * e) }
    cone(-L, 9.4, 7.6); if (at > -40) cone(-L, 12.6, 3.8, min(at, L - 3), 12.6, 3.8); if (p > .93) cone(L - 3, 12.6, 3.8, L, 9.4, 7.6 * ease((p - .93) * 14))
    DRIPS.forEach(([x, h], i) => { const e = ease((at - x) / 26); if (e) cone(x, 13, 3 * e, x, 13 + h * e + (still ? 0 : .5 * sin(t * 2 + i * 2)), 1.7 + .5 * e); if (!still && h > 11 && at > x + 26) drip(x, 14 + h, (t / 3.1 + i * .185) % 1, 17 - h) })
    ink(RED); cone(-L - 3, 5.6, 1.1, -L, 4.4, 1.1); ink(SHINE)
    // The figure. Where nothing may move it waits at the goal, and only the trail comes nearer.
    const x = still ? L : at, there = p > .985, step = still ? 0 : sat(v * 5), near = sat((abs(x) - 34) / 8), hop = abs(sin(p * 34)) * step, doze = still || there ? 0 : ease((idle - 1.6) * 1.2), q = 1 + .1 * hop - .05 * step + (still ? 0 : sin(t * (doze ? 1.7 : 2.6)) * .0175) - doze * .06
    const d = 1 - ((abs(x) - L) / 8.4) ** 2, y = min(9.2, d > 0 ? 9.6 - 8 * sqrt(d) : 9) - 9.6 * q + 1.6 - hop * 6 * (1 - near), a = x + step
    const body = e => { cone(x - .8, y + 1.6, 9.6 / sqrt(q) + e, x + .8, y + 1.6, 9.6 / sqrt(q) + e); cone(x, y, 8.9 + e, x - step * 2.4 + doze * 2, y - 12.6 * q, 1.1 + e) }; body(1.5); ink(LINE); body(0); ink('#d3263d'); cone(x - 5.4, y - 3, 1.5, x - 3.6, y - 6, 1); ink(SHINE)
    const b = t % 3.7, o = still ? 1 : min(b < .16 ? abs(b / .08 - 1) : 1, 1 - doze), eyes = [-3.4, 4.6], v3 = (x, y, w, h, r) => line([[x - w, y], [x, y + h], [x + w, y]], r)
    for (const s of eyes) if (there) v3(x + s, y + .8, 1.8, -2, .85); else if (o < .3) v3(x + s, y + .2, 1.9, 1, .75); else cone(a + s, y - .9 * o, .7 + 1.2 * o, a + s, y + .9 * o, .7 + 1.2 * o)
    v3(a + .6, y + 4, 1.5, .9, .7); ink(LINE); if (o > .5 && !there) for (const s of eyes) cone(a + s + .5, y - 1.2, .7); ink('#fff'); for (const s of [-6.6, 7.8]) cone(x + s, y + 3, 1.3); ink('#f0808a')
    if (doze > .5) for (const i of [0, .5]) { const f = (t * .45 + i) % 1, z = 1.1 + 1.2 * f, u = x + (x > 25 ? -1 : 1) * (12 + f * 9), w = y - 4 - f * 7; line([[u - z, w - z], [u + z, w - z], [u - z, w + z], [u + z, w + z]], .75 * sin(f * PI)) } ink(BONE) }
  let known = 0, next = .1, since = performance.now(), shown = 0, t = 0, v = 0, idle = 0, last = 0, drawn = -1, clock, heard = 0, told = -9e9
  // Comes in over a fifth of a second. A late picture does not make it jump: it goes on from where it was.
  const picture = () => { const now = performance.now(); if (!c.isConnected) return clearInterval(clock); const real = last ? (now - last) / 1000 : 0, dt = min(real, .07), was = shown; last = now; t += dt
    const goal = known + (next - known) * .7 * (1 - exp((since - now) / 2500)); shown += max(0, goal - shown) * (1 - exp(-dt * (known >= 1 ? 14 : 5))); v += ((dt ? (shown - was) / dt : 0) - v) * min(1, dt * 8); idle = v > .004 ? 0 : idle + real
    const n = (shown * 4 | 0) * 25; if (n > heard && now - told > 2000) { box.setAttribute('aria-valuenow', heard = n); told = now }
    if (still) { if (t > .2 && abs(shown - drawn) < .01) return; drawn = shown } if (document.hidden) return; paint(t, shown, v, idle); if (t < .2) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.fillStyle = `rgb(0 0 0/${ease(t / .2)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over' } }
  const wait = setTimeout(() => { picture(); clock = setInterval(picture, touch ? 66 : 33) }, max(0, 350 - performance.now()))
  window.bonesLoading = (at, until = at) => { if (at < 0) { clearTimeout(wait); clearInterval(clock); c.remove(); return } if (at < known || at === known && until <= next) return; const now = performance.now(), here = known + (next - known) * .7 * (1 - exp((since - now) / 2500)); known = min(1, max(at, here)); next = max(known, until); since = now }
}
