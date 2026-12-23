// node tools/test/wasm.mjs [COUNT] [FIRST] [web|chromium]: makes COUNT (2000) random WebAssembly modules, runs them in Node and in engine/wasm, and compares every result,
// trap, byte of memory, global and the budget used. With `web` the engine's own machine runs inside WebAssembly too, as it does in a browser build; with `chromium` that happens in a real browser.
// With `broken` the modules are damaged first, and both must refuse the same ones.
// Start several with different FIRST to use more processors. Build first: tools/blood build wasm_lab.main -o build/wasm_lab
// node tools/test/wasm.mjs file MODULE.wasm NAME [ARG...] [, NAME [ARG...]]...: calls one after the other in both. `$` is the result of the first call.
import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const [I32, I64, F32, F64] = [0x7f, 0x7e, 0x7d, 0x7c], ALL = [I32, I64, F32, F64]
const uleb = n => { n = BigInt(n); const o = []; do { let b = Number(n & 127n); n >>= 7n; if (n) b |= 128; o.push(b) } while (n); return o }
const sleb = n => { n = BigInt(n); const o = []; for (;;) { const b = Number(n & 127n); n >>= 7n; if ((n === 0n && !(b & 64)) || (n === -1n && b & 64)) { o.push(b); return o } o.push(b | 128) } }
const vec = items => [...uleb(items.length), ...items.flat()], name = s => [...uleb(s.length), ...Buffer.from(s)]
const buf = new DataView(new ArrayBuffer(8))
const bytesOf = (bits, n) => { buf.setBigUint64(0, BigInt.asUintN(64, bits), true); return [...new Uint8Array(buf.buffer, 0, n)] }

function dice(seed) {
  let s = (seed * 0x9E3779B1 + 0x1234567) >>> 0
  const next = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (t ^ (t >>> 14)) >>> 0 }
  const below = n => next() % n
  return { next, below, pick: a => a[below(a.length)], odds: (a, b) => below(b) < a }
}
const NASTY32 = [0, 1, 2, -1, -2, 31, 32, 33, 0x7fffffff, -0x80000000, 255, 256, 65535, 65536, 128, 0x7f800000, 0x80000000 | 0, 0xff800000 | 0, 0x3f800000, 0x4f000000, 0x5f000000]
const NASTY64 = [0n, 1n, -1n, 63n, 64n, 65n, 0x7fffffffffffffffn, -0x8000000000000000n, 0xffffffffn, 0x100000000n, 0x80000000n, -0x80000000n, 0x7ff0000000000000n, 0x3ff0000000000000n, 0x43e0000000000000n, 0x41e0000000000000n, 0xc1e0000000200000n]
const FLOATS = [0, -0, 1, -1, 0.5, -0.5, 1.5, 2.5, -2.5, NaN, Infinity, -Infinity, 2147483647, 2147483648, -2147483648, -2147483649, 4294967295, 4294967296, 9223372036854775807, -9223372036854775808, 18446744073709551615, 1e-45, 1e38, 3.4e38, 1e300, 5e-324, 0.1, 8388609, 4503599627370497, -0.99999994, 1e10]

/// One random module: { plain, counted, calls }. `counted` counts its own instructions in its last global, and tells its last import, `touch`, where it writes.
function make(seed) {
  const r = dice(seed), wild = r.odds(1, 2)
  // The arithmetic of tame modules stays bare and is merged as in real code. A NaN of theirs has the usual bits here and on ARM, but x86 sets its
  // sign, and the standard allows both. So Node gets a copy of a tame module, N, that gives every NaN the usual bits; `counted` does it without paying.
  const nImports = r.below(3), nFuncs = 1 + r.below(5), types = [], typeOf = t => { const k = JSON.stringify(t); let i = types.findIndex(x => JSON.stringify(x) === k); return i < 0 ? types.push(t) - 1 : i }
  const some = n => Array.from({ length: r.below(n + 1) }, () => r.pick(ALL))
  const funcs = Array.from({ length: nImports + nFuncs }, () => ({ p: some(r.odds(1, 8) ? 14 : 4), r: some(r.odds(1, 4) ? r.odds(1, 4) ? 12 : 3 : 1) }))
  const leaf = funcs.length - 1, table = Array.from({ length: 1 + r.below(6) }, () => r.odds(1, 6) ? -1 : r.odds(1, 4) && nImports ? r.below(nImports) : leaf)
  const globals = Array.from({ length: r.below(5) }, () => ({ t: r.pick(ALL), mut: r.odds(4, 5) }))
  const count = globals.length, pages = 1 + r.below(2), grows = r.odds(1, 3)
  let A, B, N
  const raw = (...b) => { A.push(...b); B.push(...b); N.push(...b) }
  const op = (...b) => { if (!grows) B.push(0x23, ...uleb(count), 0x42, 1, 0x7c, 0x24, ...uleb(count)); raw(...b) }
  // Copying and filling costs more when it does not trap, so it is paid after it.
  const pay = n => { if (!grows && n) B.push(0x23, ...uleb(count), 0x42, ...sleb(n), 0x7c, 0x24, ...uleb(count)) }
  // A jump and a call pay one more for every 4 values they hand on.
  const carries = n => pay(n >> 2), callTo = g => { carries(funcs[g].p.length + funcs[g].r.length); op(); A.push(0x10, ...uleb(g)); N.push(0x10, ...uleb(g)); B.push(0x10, ...uleb(g < nImports ? g : g + 1)) }
  const constant = t => t === I32 ? [0x41, ...sleb(r.odds(1, 2) ? r.pick(NASTY32) : r.odds(1, 2) ? r.below(100) : r.next() | 0)]
    : t === I64 ? [0x42, ...sleb(BigInt.asIntN(64, r.odds(1, 2) ? r.pick(NASTY64) : r.odds(1, 2) ? BigInt(r.below(100)) : (BigInt(r.next()) << 32n) | BigInt(r.next())))]
      : t === F32 ? (buf.setFloat32(0, r.pick(FLOATS), true), [0x43, ...(Number.isNaN(buf.getFloat32(0, true)) ? [0, 0, 0xc0, 0x7f] : new Uint8Array(buf.buffer.slice(0, 4)))])
        : (buf.setFloat64(0, r.pick(FLOATS), true), [0x44, ...(Number.isNaN(buf.getFloat64(0, true)) ? [0, 0, 0, 0, 0, 0, 0xf8, 0x7f] : new Uint8Array(buf.buffer.slice(0, 8)))])
  const bodies = [], counted = [], usual = []
  for (let f = nImports; f < funcs.length; f++) {
    A = []; B = []; N = []
    const fn = funcs[f], locals = [...fn.p]
    const extra = Array.from({ length: r.odds(1, 10) ? 20 + r.below(40) : r.below(7) }, () => r.pick(ALL))
    locals.push(...extra)
    const scratch = { [F32]: locals.push(F32) - 1, [F64]: locals.push(F64) - 1, [I32]: locals.push(I32) - 1, [I64]: locals.push(I64) - 1 }, at = locals.push(I32) - 1, counters = [locals.push(I32) - 1, locals.push(I32) - 1, locals.push(I32) - 1]
    const pool = t => locals.map((x, i) => x === t && i < fn.p.length + extra.length ? i : -1).filter(i => i >= 0)
    let size = 40 + r.below(120), loops = 0
    const labels = [{ r: fn.r }]
    const canon = t => {
      const nan = t === F32 ? [0x43, 0, 0, 0xc0, 0x7f] : [0x44, 0, 0, 0, 0, 0, 0, 0xf8, 0x7f], x = uleb(scratch[t]), steps = [[0x22, ...x], nan, [0x20, ...x], [0x20, ...x], [t === F32 ? 0x5b : 0x61], [0x1b]]
      for (const b of steps) if (wild) op(...b); else { N.push(...b); B.push(...b) }
    }
    const address = d => { if (r.odds(1, 40)) return expr(I32, d); expr(I32, d); op(0x41, ...sleb(r.odds(1, 30) ? 0x1ffff : 0xfff8)); op(0x71) }
    const offset = () => uleb(r.odds(1, 60) ? 0xfffffff0 : r.below(r.odds(1, 2) ? 9 : 4000))
    const args = (ts, d) => ts.forEach(t => expr(t, d))
    const block = ts => ts.length === 0 ? [0x40] : ts.length === 1 && r.odds(3, 4) ? [ts[0]] : sleb(typeOf({ p: [], r: ts }))
    function dead() { for (let i = r.below(3); i > 0; i--) { const t = r.pick(ALL); raw(...constant(t)); if (r.odds(1, 2)) raw(0x1a); else raw(...(r.odds(1, 2) ? [0x1a, 0x1a, 0x1a] : [0x1a])) } }
    // Jumps to a random block with what it takes.
    function jump(d) {
      const k = r.below(labels.length), l = labels[labels.length - 1 - k]
      if (l.loop) return false
      args(l.r, d - 1)
      carries(l.r.length)
      op(0x0c, ...uleb(k))
      return true
    }
    function table_jump(d) {
      const ks = labels.map((l, i) => labels.length - 1 - i).filter(k => !labels[labels.length - 1 - k].loop && !labels[labels.length - 1 - k].r.length)
      if (!ks.length) return false
      expr(I32, d - 1)
      if (r.odds(3, 4)) { op(0x41, 7); op(0x71) }
      op(0x0e, ...vec(Array.from({ length: r.below(5) }, () => uleb(r.pick(ks)))), ...uleb(r.pick(ks)))
      return true
    }
    function expr(t, d) {
      size--
      const c = d <= 0 || size < 0 ? r.below(4) : r.below(22), mine = pool(t)
      if (c < 2 && mine.length) return op(0x20, ...uleb(r.pick(mine)))
      if (c === 2) { const g = globals.map((x, i) => x.t === t ? i : -1).filter(i => i >= 0); if (g.length) return op(0x23, ...uleb(r.pick(g))) }
      if (c <= 3) return op(...constant(t))
      if (c === 4 && mine.length) { expr(t, d - 1); return op(0x22, ...uleb(r.pick(mine))) }
      if (c === 5 || c === 6) return opened(c === 5 ? 0x02 : 0x04, [t], d)
      if (c === 7) { expr(t, d - 1); expr(t, d - 1); expr(I32, d - 1); return r.odds(1, 4) ? op(0x1c, 1, t) : op(0x1b) }
      if (c === 8) {
        const can = funcs.map((x, i) => i).filter(i => (i < nImports || i > f) && funcs[i].r.length === 1 && funcs[i].r[0] === t)
        if (can.length) { const g = r.pick(can); args(funcs[g].p, d - 2); return callTo(g) }
      }
      if (c === 9 && f < leaf) {
        // Through the table, now and then with the wrong type. Only the last function and imports are in it, so nothing calls itself.
        const can = funcs.filter(x => x.r.length === 1 && x.r[0] === t)
        if (can.length) { const g = r.pick(can); args(g.p, d - 2); expr(I32, 0); if (r.odds(9, 10)) { op(0x41, ...sleb(table.length)); op(0x70) } carries(g.p.length + g.r.length); return op(0x11, ...uleb(typeOf(g)), 0) }
      }
      if (c === 10) { address(d - 1); const [o, a] = r.pick({ [I32]: [[0x28, 2], [0x2c, 0], [0x2d, 0], [0x2e, 1], [0x2f, 1]], [I64]: [[0x29, 3], [0x30, 0], [0x31, 0], [0x32, 1], [0x33, 1], [0x34, 2], [0x35, 2]], [F32]: wild ? [[0x2a, 2]] : [], [F64]: wild ? [[0x2b, 3]] : [] }[t]) ?? [0]; if (o) return op(o, ...uleb(r.below(a + 1)), ...offset()); op(0x1a); return op(...constant(t)) }
      if (c === 11 && t === I32) return grows && r.odds(1, 6) ? (op(0x41, r.below(3)), op(0x40, 0)) : op(0x3f, 0)
      if (c === 12 && r.odds(1, 4)) { if (jump(d)) return dead() }
      if (t === I32) {
        const k = r.below(10)
        if (k < 1) { expr(I32, d - 1); return op(r.pick([0x45, 0x45, 0x67, 0x68, 0x69, 0xc0, 0xc1])) }
        if (k < 6) { expr(I32, d - 1); expr(I32, d - 1); return op(r.odds(1, 3) ? 0x46 + r.below(10) : 0x6a + r.below(15)) }
        if (k < 7) { expr(I64, d - 1); expr(I64, d - 1); return op(0x51 + r.below(10)) }
        if (k < 8) { const u = r.pick([F32, F64]); expr(u, d - 1); expr(u, d - 1); return op((u === F32 ? 0x5b : 0x61) + r.below(6)) }
        if (k < 9) { const u = r.pick([F32, F64]); expr(u, d - 1); return r.odds(3, 4) ? op(0xfc, (u === F32 ? 0 : 2) + r.below(2)) : op((u === F32 ? 0xa8 : 0xaa) + r.below(2)) }
        const u = r.pick(wild ? [I64, F32] : [I64]); expr(u, d - 1); return op(u === I64 ? r.pick([0x50, 0xa7]) : 0xbc)
      }
      if (t === I64) {
        const k = r.below(10)
        if (k < 1) { expr(I64, d - 1); return op(r.pick([0x79, 0x7a, 0x7b, 0xc2, 0xc3, 0xc4])) }
        if (k < 6) { expr(I64, d - 1); expr(I64, d - 1); return op(0x7c + r.below(15)) }
        if (k < 8) { expr(I32, d - 1); return op(0xac + r.below(2)) }
        const u = r.pick([F32, F64]); expr(u, d - 1)
        return wild && u === F64 && r.odds(1, 3) ? op(0xbd) : r.odds(3, 4) ? op(0xfc, (u === F32 ? 4 : 6) + r.below(2)) : op((u === F32 ? 0xae : 0xb0) + r.below(2))
      }
      const k = r.below(10), one = t === F32 ? 0x8b : 0x99, two = t === F32 ? 0x92 : 0xa0
      if (k < 2) { expr(t, d - 1); const o = wild ? r.below(7) : r.pick([0, 2, 3, 4, 5]); op(one + o); if (o > 1) canon(t); return }
      if (k < 7) { expr(t, d - 1); expr(t, d - 1); const o = r.below(wild ? 7 : 6); op(two + o); if (o < 6) canon(t); return }
      if (k < 9) { const u = r.pick([I32, I64]); expr(u, d - 1); return op((t === F32 ? 0xb2 : 0xb7) + (u === I32 ? 0 : 2) + r.below(2)) }
      expr(t === F32 ? F64 : F32, d - 1); op(t === F32 ? 0xb6 : 0xbb); canon(t)
    }
    function opened(kind, ts, d) {
      if (kind === 0x04) { expr(I32, d - 1); op(0x04, ...block(ts)) } else raw(0x02, ...block(ts))
      labels.push({ r: ts })
      for (let i = r.below(3); i > 0; i--) stmt(d - 1)
      args(ts, d - 1)
      if (ts.length && r.odds(1, 3)) { expr(I32, d - 1); carries(ts.length); op(0x0d, 0) }
      if (kind === 0x04) { raw(0x05); for (let i = r.below(2); i > 0; i--) stmt(d - 1); args(ts, d - 1) }
      labels.pop()
      raw(0x0b)
    }
    function stmt(d) {
      size--
      const t = r.pick(ALL), mine = pool(t), c = r.below(size < 0 ? 4 : 17)
      if (c < 4 || d <= 0) { if (!mine.length) return op(0x01); expr(t, d - 1); return op(0x21, ...uleb(r.pick(mine))) }
      if (c === 4) { const g = globals.map((x, i) => x.mut ? i : -1).filter(i => i >= 0); if (!g.length) return; const i = r.pick(g); expr(globals[i].t, d - 1); return op(0x24, ...uleb(i)) }
      if (c < 8) { address(d - 1); const [o, a, u] = r.pick([[0x36, 2, I32], [0x37, 3, I64], [0x38, 2, F32], [0x39, 3, F64], [0x3a, 0, I32], [0x3b, 1, I32], [0x3c, 0, I64], [0x3d, 1, I64], [0x3e, 2, I64]]); expr(u, d - 1)
        const to = offset()
        if (!grows) B.push(0x21, ...uleb(scratch[u]), 0x22, ...uleb(at), 0x20, ...uleb(at), 0x41, ...sleb(BigInt.asIntN(32, BigInt(valueOf(to)))), 0x41, 1 << a, 0x10, ...uleb(nImports), 0x20, ...uleb(scratch[u]))
        return op(o, ...uleb(r.below(a + 1)), ...to)
      }
      if (c === 8) { expr(t, d - 1); return op(0x1a) }
      if (c === 9) { const ts = r.odds(1, 4) ? some(9) : []; opened(r.pick([0x02, 0x04]), ts, d); ts.forEach(() => op(0x1a)); return }
      if (c === 10) { expr(I32, d - 1); op(0x04, 0x40); labels.push({ r: [] }); stmt(d - 1); labels.pop(); return raw(0x0b) }
      if ((c === 11 || c === 12) && loops < 2) {
        // A loop with its own counter.
        const i = counters[loops++], n = 1 + r.below(4)
        op(0x41, ...sleb(n)); op(0x21, ...uleb(i)); raw(0x03, 0x40); labels.push({ r: [], loop: true })
        for (let j = 1 + r.below(3); j > 0; j--) stmt(d - 1)
        op(0x20, ...uleb(i)); op(0x41, 1); op(0x6b); op(0x22, ...uleb(i))
        if (r.odds(1, 3)) { op(0x41, 0); op(r.pick([0x47, 0x4a])) } else if (r.odds(1, 3)) { op(0x45); op(0x45) }
        op(0x0d, 0); labels.pop(); raw(0x0b); loops--; return
      }
      if (c === 13) { const k = r.below(labels.length), l = labels[labels.length - 1 - k]; if (l.loop || l.r.length) return; expr(I32, d - 1); return op(0x0d, ...uleb(k)) }
      if (c === 14) { const g = r.pick(funcs.map((x, i) => i).filter(i => i < nImports || i > f).concat(-1)); if (g < 0) return; args(funcs[g].p, d - 2); callTo(g); funcs[g].r.forEach(() => op(0x1a)); return }
      if (c === 15) { const n = r.odds(1, 8) ? 70000 : r.below(300), to = r.below(65000); op(0x41, ...sleb(to)); op(0x41, ...sleb(r.below(65000))); op(0x41, ...sleb(n)); if (r.odds(1, 2)) op(0xfc, 10, 0, 0); else op(0xfc, 11, 0); if (!grows) B.push(0x41, ...sleb(to), 0x41, 0, 0x41, ...sleb(n), 0x10, ...uleb(nImports)); return pay(n >> 4) }
      raw(0x02, 0x40); labels.push({ r: [] }); stmt(d - 1); if (table_jump(d)) dead(); labels.pop(); raw(0x0b)
    }
    for (let i = 1 + r.below(6); i > 0; i--) stmt(4)
    args(fn.r, 4)
    if (r.odds(1, 4)) { op(0x0f); dead() }
    const more = locals.slice(fn.p.length), own = Math.floor(more.length / 16)
    const head = [...vec(more.map(t => [1, t]))]
    const first = !grows && own ? [0x23, ...uleb(count), 0x42, ...sleb(own), 0x7c, 0x24, ...uleb(count)] : []
    const wrap = b => [...uleb(b.length), ...b]
    bodies.push(wrap([...head, ...A, 0x0b])); usual.push(wrap([...head, ...N, 0x0b])); counted.push(wrap([...head, ...first, ...B, 0x0b]))
  }
  const sec = (id, b) => [id, ...uleb(b.length), ...b], ft = funcs.map(typeOf), touch = typeOf({ p: [I32, I32, I32], r: [] })
  const inits = globals.map(g => [g.t, g.mut ? 1 : 0, ...constant(g.t), 0x0b])
  const data = Array.from({ length: r.below(4) }, () => [0, 0x41, ...sleb(r.below(65000)), 0x0b, ...vec(Array.from({ length: r.below(200) }, () => [r.below(256)]))])
  // Names of functions, now and then twice or before everything.
  const list = vec(funcs.map((_, i) => [...uleb(i), ...name(`fn${i}`)])), names = () => r.odds(1, 4) ? sec(0, [...name('name'), 1, ...uleb(list.length), ...list]) : [], early = names(), late = [...names(), ...names()]
  const file = (code, more) => new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, ...early,
    ...sec(1, vec(types.map(t => [0x60, ...vec(t.p.map(x => [x])), ...vec(t.r.map(x => [x]))]))),
    ...sec(2, vec([...Array.from({ length: nImports }, (_, i) => [...name('env'), ...name(`h${i}`), 0, ...uleb(ft[i])]), ...more.map(() => [...name('env'), ...name('touch'), 0, ...uleb(touch)])])),
    ...sec(3, vec(ft.slice(nImports).map(uleb))),
    ...sec(4, vec([[0x70, 0, ...uleb(table.length)]])), ...sec(5, vec([[1, pages, pages + 3]])),
    ...sec(6, vec([...inits, ...more])),
    ...sec(7, vec([...funcs.slice(nImports).map((_, i) => [...name(`f${i + nImports}`), 0, ...uleb(i + nImports + more.length)]), [...name('memory'), 2, 0], ...globals.map((_, i) => [...name(`g${i}`), 3, i]), ...more.map(() => [...name('count'), 3, count])])),
    ...sec(9, vec(table.map((f, i) => f < 0 ? null : [0, 0x41, i, 0x0b, 1, ...uleb(f < nImports ? f : f + more.length)]).filter(Boolean))),
    ...sec(10, vec(code)), ...sec(11, vec(data)), ...late])
  const calls = Array.from({ length: 1 + r.below(4) }, () => { const f = nImports + r.below(nFuncs); return { name: `f${f}`, args: funcs[f].p.map(t => { const b = constant(t); return [ALL.indexOf(t), bits(b)] }) } })
  return { plain: file(bodies, []), usual: file(usual, []), counted: !grows ? file(counted, [[I64, 1, 0x42, 0, 0x0b]]) : null, calls, slice: r.odds(1, 2) ? 1 + r.below(60) : 1000000, kinds: globals.map(g => ALL.indexOf(g.t)) }
}
const valueOf = b => b.reduceRight((x, c) => x * 128 + (c & 127), 0)
/// The bits of a constant instruction.
function bits(b) {
  if (b[0] === 0x43 || b[0] === 0x44) return b.slice(1).reduceRight((x, y) => (x << 8n) | BigInt(y), 0n)
  let x = 0n, s = 0n
  for (const c of b.slice(1)) { x |= BigInt(c & 127) << s; s += 7n }
  if (b[b.length - 1] & 64) x -= 1n << s
  return BigInt.asUintN(b[0] === 0x41 ? 32 : 64, x)
}
// Values as JavaScript has them, and their bits. NaNs lose their bits on the way through JavaScript, so results that are NaN are compared as such.
const toJs = ([k, x]) => k === 0 ? Number(BigInt.asIntN(32, x)) : k === 1 ? BigInt.asIntN(64, x) : (buf.setBigUint64(0, x, true), k === 2 ? buf.getFloat32(0, true) : buf.getFloat64(0, true))
const fromJs = (k, v) => k === 0 ? `i${v >>> 0}` : k === 1 ? `l${BigInt.asUintN(64, v)}` : (buf.setBigUint64(0, 0n, true), k === 2 ? (buf.setFloat32(0, v, true), `f${Number.isNaN(v) ? 2143289344 : buf.getUint32(0, true)}`) : (buf.setFloat64(0, v, true), `d${Number.isNaN(v) ? 9221120237041090560n : buf.getBigUint64(0, true)}`))
const kindsOf = (b) => { // parameters and results of every function, from the type, import and function sections
  let i = 8; const leb = () => { let x = 0, s = 0, c; do { c = b[i++]; x += (c & 127) * 2 ** s; s += 7 } while (c & 128); return x }
  const types = [], imports = [], funcs = [], exports = {}
  while (i < b.length) {
    const id = b[i++], end = leb() + i
    if (id === 1) for (let n = leb(); n > 0; n--) { i++; const p = [], r = []; for (let m = leb(); m > 0; m--) p.push(ALL.indexOf(b[i++])); for (let m = leb(); m > 0; m--) r.push(ALL.indexOf(b[i++])); types.push({ p, r }) }
    if (id === 2) for (let n = leb(); n > 0; n--) { const text = () => { const m = leb(); i += m; return Buffer.from(b.subarray(i - m, i)).toString() }, module = text(), name = text(); i++; imports.push({ module, name, ...types[leb()] }) }
    if (id === 3) for (let n = leb(); n > 0; n--) funcs.push(types[leb()])
    if (id === 7) for (let n = leb(); n > 0; n--) { const m = leb(), s = Buffer.from(b.subarray(i, i + m)).toString(); i += m; const k = b[i++], x = leb(); if (k === 0) exports[s] = [...imports, ...funcs][x] }
    i = end
  }
  return { imports, exports }
}
const WHY = [[/table index/, 'table'], [/null function|signature|other types|empty entry/, 'entry'], [/divide by zero|remainder by zero|divides by zero/, 'zero'], [/unrepresentable|too large for its type|not a number/, 'big'], [/out of bounds|outside its memory/, 'outside'], [/unreachable|stopped itself/, 'stop'], [/call stack|too many calls/, 'deep'], [/is not a function|has no function/, 'none']]
const why = s => WHY.find(w => w[0].test(s))?.[1] ?? s
function reply(kinds, i, vs) {
  let h = i + 7
  vs.forEach((v, j) => { const s = BigInt(fromJs(kinds.p[j], v).slice(1)); h = Math.imul(h ^ Number(s & 0xffffffffn) ^ Number(s >> 32n), 16777619) })
  const out = kinds.r.map((k, j) => { const x = (h + j) >>> 0; return k === 0 ? x | 0 : k === 1 ? BigInt.asIntN(64, BigInt(x) | (BigInt(x) << 32n)) : k === 2 ? x & 65535 : x })
  return out.length < 2 ? out[0] : out
}
function sum(b) { let h = 2166136261; for (const x of new Uint32Array(b)) h = Math.imul(h ^ x, 16777619); return h >>> 0 }
function inNode(file, calls, kinds, countedToo) {
  const out = [], { imports, exports } = kindsOf(file), given = {}
  imports.forEach((k, i) => { (given[k.module] ??= {})[k.name] = (...vs) => reply(k, i, vs) })
  // The first change to a block of 4 KB costs 500 in each call.
  let seen = new Set()
  if (countedToo) given.env.touch = (at, offset, n) => { const to = (at >>> 0) + (offset >>> 0); if (n && to + n <= e.memory.buffer.byteLength) for (let b = to >>> 12; b <= (to + n - 1) >>> 12; b++) if (!seen.has(b)) { seen.add(b); e.count.value += 500n } }
  const e = new WebAssembly.Instance(new WebAssembly.Module(file), given).exports
  for (const c of calls) {
    let line
    if (countedToo) { e.count.value = 0n; seen = new Set() }
    try { const x = e[c.name](...c.args.map(toJs)), r = exports[c.name].r; line = 'done' + (r.length === 0 ? [] : r.length === 1 ? [x] : x).map((v, j) => ' ' + fromJs(r[j], v)).join('') } catch (err) { line = `broken ${why(err.message)}` }
    out.push(countedToo ? `${line} used ${e.count.value}` : line)
  }
  out.push(`end ${sum(e.memory.buffer)} ${e.memory.buffer.byteLength}` + kinds2(kinds, e))
  return out
}
const kinds2 = (kinds, e) => kinds.map((k, i) => ' ' + fromJs(k, e[`g${i}`].value)).join('')
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b }, u64 = n => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b }
const pack = c => Buffer.concat([u32(c.plain.length), c.plain, u64(c.slice), u32(c.calls.length), ...c.calls.flatMap(k => [u32(Buffer.from(k.name).length), Buffer.from(k.name), u32(k.args.length), ...k.args.flatMap(([t, x]) => [Buffer.from([t]), u64(x)])])])
// JavaScript does not show the bits of a NaN, so there is only one here; those in memory are compared.
const flat = s => s.replace(/ f(\d+)/g, (w, x) => (x & 0x7fffffff) > 0x7f800000 ? ' f2143289344' : w).replace(/ d(\d+)/g, (w, x) => (BigInt(x) & 0x7fffffffffffffffn) > 0x7ff0000000000000n ? ' d9221120237041090560' : w)
const tidy = s => flat(s).replace(/^broken (.*?)( used \d+)?$/, (_, w, u) => `broken ${why(w)}${u ?? ''}`)
/// Whether a line of Node's and one of ours say the same. Of a wrong place in a table Node does not say whether it was called or copied.
const equal = (a, b) => a === b || a === 'broken table' && (b === 'broken entry' || b === 'broken outside')
/// Runs a file of cases in the machine that is itself a WebAssembly module. Also sent to the browser, so it uses nothing from outside.
function inWeb(e, file) {
  e.__wasm_call_ctors?.()
  const at = e.blood_alloc(file.length, 16) >>> 0
  new Uint8Array(e.memory.buffer, at, file.length).set(file)
  const h = e.lab_run(at, file.length), n = Number(e.lab_len(h)), to = e.blood_alloc(n, 16) >>> 0
  e.lab_take(h, to, n)
  return new TextDecoder().decode(new Uint8Array(e.memory.buffer, to, n))
}
let browser, page
async function inChromium(file) {
  if (!browser) {
    browser = await (await import('../browser.mjs')).launch(); page = await browser.newPage()
    await page.evaluate(`{ ${inWeb}\nconst bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)); window.play = async (lab, s) => inWeb((await WebAssembly.instantiate(bytes(lab), {})).instance.exports, bytes(s)); 0 }`)
  }
  return page.evaluate(([lab, s]) => window.play(lab, s), [readFileSync('build/wasm_lab.wasm').toString('base64'), file.toString('base64')])
}
/// What the engine's machine says of a file of cases: a list of lines for each. `where` is empty for a native build, `web` or `chromium`.
async function inBones(cases, where, raw = false) {
  const file = Buffer.concat(cases.map(pack))
  let text
  if (where === 'chromium') text = await inChromium(file)
  else if (where) text = inWeb(new WebAssembly.Instance(new WebAssembly.Module(readFileSync('build/wasm_lab.wasm')), {}).exports, file)
  else {
    const at = `build/wasm_cases_${process.pid}.bin`
    writeFileSync(at, file)
    const p = spawnSync('build/wasm_lab', [at, 'used'], { encoding: 'utf8', maxBuffer: 1 << 30 })
    unlinkSync(at)
    if (p.status !== 0) throw new Error(`wasm_lab ended with ${p.status ?? p.signal}: ${p.stderr.slice(0, 3000)}\nafter ${p.stdout.slice(-200)}`)
    text = p.stdout
  }
  return text.split(/^# \d+\n/m).slice(1).map(s => { const l = s.trimEnd().split('\n'); return raw ? l : l.map(tidy) })
}

/// Damages a module: bits, bytes, stretches, numbers at their limits. The lengths of sections and functions are often put right again, so that the damage gets past them.
function damage(b, seed) {
  const r = dice(seed ^ 0x5bd1e995), out = [...b]
  for (let n = 1 + r.below(3); n > 0 && out.length > 9; n--) {
    const at = 8 + r.below(out.length - 8), k = r.below(9)
    if (k < 3) out[at] = r.below(256)
    else if (k === 3) out[at] ^= 1 << r.below(8)
    else if (k === 4) out[at] = r.pick([0, 1, 0x7f, 0x80, 0xff, 0x40, 0x0b, 0x05, 0x04, 0x0e, 0x41])
    else if (k === 5) out.splice(at, 1 + r.below(4))
    else if (k === 6) out.splice(at, 0, ...out.slice(at, at + 1 + r.below(12)))
    else if (k === 7) out.splice(at, 0, ...r.pick([[0x1a], [0x0b], [0x00], [0x41, 0], [0x0c, 0], [0x0f], [0x02, 0x40], [0xff, 0xff, 0xff, 0xff, 0x0f], [0x80, 0x80, 0x80, 0x80, 0], [0xfc, 11, 0], [0x20, 0], [0x21, 0], [0x05]]))
    else if (r.odds(1, 10) && at < out.length) out.length = at
  }
  return mend(new Uint8Array(out), b)
}
/// Puts the lengths right where the sections can still be followed: every section keeps the id it had, and takes its share of the change.
function mend(b, old) {
  const parts = [], leb = (a, i) => { let x = 0, s = 0, c; do { c = a[i++]; x += (c & 127) * 2 ** s; s += 7 } while (c & 128 && s < 35); return [x, i] }
  for (let i = 8; i < old.length;) { const [n, from] = leb(old, i + 1); parts.push([i, from, from + n]); i = from + n }
  let same = 0
  while (same < b.length && b[same] === old[same]) same++
  const grew = b.length - old.length, p = parts.find(([, , to]) => same < to)
  if (!grew || !p || same < p[1]) return b
  let body = b.slice(p[1], p[2] + grew)
  if (old[p[0]] === 10) {
    let [n, i] = leb(old, p[1])
    for (; n > 0; n--) { const [m, from] = leb(old, i); if (same < from + m && same >= from) { const mine = b.slice(from, from + m + grew); body = Uint8Array.from([...b.slice(p[1], i), ...uleb(mine.length), ...mine, ...b.slice(from + m + grew, p[2] + grew)]); break } i = from + m }
  }
  return Uint8Array.from([...b.slice(0, p[0] + 1), ...uleb(body.length), ...body, ...b.slice(p[2] + grew)])
}
/// Things that Node knows and this machine refuses on purpose, by the words it does it with. Node also takes an offset written in up to ten bytes, as for a 64-bit memory; the standard allows five.
const OURS = /does not know|written too long|which grafts cannot|more than|this machine knows|only functions can be had|past (its|the) end|a start value|too many|says it has|names an unknown table|takes or gives/
async function hostile(count, first, web) {
  const tally = { both: 0, ours: 0, run: 0, traps: 0 }
  let bad = 0
  const say = (seed, c, s) => { bad++; writeFileSync(`build/wasm_bad_${seed}.wasm`, c.plain); console.log(`seed ${seed}: ${s}  (build/wasm_bad_${seed}.wasm)`) }
  for (let at = first; at < first + count && bad < 6; at += 1000) {
    const cases = Array.from({ length: Math.min(1000, first + count - at) }, (_, i) => { const c = make(at + i >> 2); c.plain = damage(c.plain, at + i); c.slice = 20000; return c })
    const got = await inBones(cases, web)
    cases.forEach((c, i) => {
      const mine = got[i] ?? ['nothing'], refused = mine[0]?.startsWith('refused '), node = WebAssembly.validate(c.plain)
      if (refused && !node) { tally.both++; return }
      if (refused) { if (OURS.test(mine[0])) tally.ours++; else say(at + i, c, `Node accepts it, engine/wasm says "${mine[0]}"`); return }
      if (!node) { let why = ''; try { new WebAssembly.Module(c.plain) } catch (e) { why = e.message } say(at + i, c, `engine/wasm accepts it, Node says "${why}"`); return }
      // JavaScript turns arguments into the type it needs; this machine does not.
      if (mine.some(l => /^endless|^broken takes /.test(l))) return
      let want
      try { want = inNode(c.plain, c.calls, [], false) } catch (e) { if (!/exports|import|kinds|Uint32Array|undefined/i.test(e.message)) say(at + i, c, `Node: ${e.message}`); return }
      tally.run++; tally.traps += want.filter(l => l.startsWith('broken')).length
      const bare = l => (l ?? '').replace(/^(end \d+ \d+).*$/, '$1').replace(/ used \d+$/, ''), n = want.findIndex((l, j) => !equal(l, bare(mine[j])))
      // Damaged arithmetic can carry a NaN whose bits differ between machines; the undamaged runs watch those.
      if (n >= 0 && !(n === want.length - 1 && /[\x8b-\xa6]/.test(Buffer.from(c.plain).toString('latin1')))) say(at + i, c, `line ${n}: Node says "${want[n]}", engine/wasm "${mine[n]}"`)
    })
  }
  console.log(bad ? `${bad} damaged modules differ` : `${count} damaged modules: ${tally.both} refused by both, ${tally.ours} only here and on purpose, ${tally.run} run in both (${tally.traps} calls end in a trap): no difference${web ? ` in ${web}` : ''}`)
  return bad
}

mkdirSync('build', { recursive: true })
export { make, inNode, inBones, kindsOf, fromJs, toJs, why, pack, where }
export const done = () => browser?.close()
const where = process.argv.find(a => a === 'web' || a === 'chromium') ?? '', args = process.argv.slice(2).filter(a => a !== where)
if (import.meta.filename !== process.argv[1]) { } else if (args[0] === 'file') {
  const file = readFileSync(args[1]), { exports } = kindsOf(file), calls = [], lists = args.slice(2).join(' ').split(',').map(s => s.trim().split(/\s+/))
  let first = 0n
  for (const [n, ...vs] of lists) {
    calls.push({ name: n, args: exports[n].p.map((t, i) => { const v = vs[i] === '$' ? first : vs[i] ?? 0; return [t, t < 2 ? BigInt.asUintN(t ? 64 : 32, BigInt(v)) : BigInt(fromJs(t, +v).slice(1))] }) })
    if (calls.length === 1 && lists.length > 1) first = BigInt(inNode(file, calls, [], false)[0].match(/\d+/)?.[0] ?? 0)
  }
  const t0 = performance.now(), want = inNode(file, calls, [], false), t1 = performance.now(), mine = (await inBones([{ plain: file, slice: 1n << 50n, calls }], where))[0], t2 = performance.now()
  // Only what both can see: this module need not export its globals.
  const bare = l => l.replace(/^(end \d+ \d+).*$/, '$1').replace(/ used \d+$/, ''), n = want.findIndex((l, i) => !equal(l, bare(mine[i] ?? '')))
  const used = mine.reduce((s, l) => s + +(l.match(/used (\d+)$/)?.[1] ?? 0), 0)
  console.log(n < 0 ? `the same: ${want.length > 4 ? `${want.length - 1} calls` : want.join(', ')}; ${(used / 1e6).toFixed(1)} million instructions, ${(t2 - t1).toFixed(0)} ms, Node ${(t1 - t0).toFixed(0)} ms` : `line ${n}: Node says "${want[n]}", engine/wasm "${mine[n]}"`)
  process.exitCode = n < 0 ? 0 : 1
} else if (args[0] === 'broken') process.exitCode = await hostile(+(args[1] ?? 10000), +(args[2] ?? 0), where) ? 1 : 0
else {
  const count = +(args[0] ?? 2000), first = +(args[1] ?? 0), web = where
  let bad = 0, calls = 0, broken = 0, counts = 0
  for (let at = first; at < first + count; at += 500) {
    const cases = Array.from({ length: Math.min(500, first + count - at) }, (_, i) => make(at + i))
    const got = await inBones(cases, web)
    cases.forEach((c, i) => {
      if (bad > 4) return
      const want = inNode(c.usual, c.calls, c.kinds, false), mine = got[i] ?? ['nothing']
      calls += c.calls.length; broken += want.filter(l => l.startsWith('broken')).length
      const bare = mine.map(l => l.replace(/ used \d+$/, ''))
      const n = want.findIndex((l, j) => !equal(l, bare[j] ?? ''))
      if (n >= 0 || bare.length !== want.length) { bad++; writeFileSync(`build/wasm_bad_${at + i}.wasm`, c.plain); console.log(`seed ${at + i}, line ${n}: Node says "${want[n]}", engine/wasm "${mine[n]}"  (build/wasm_bad_${at + i}.wasm)`); return }
      if (c.counted) {
        const paid = inNode(c.counted, c.calls, c.kinds, true); counts += c.calls.length
        const n = paid.findIndex((l, j) => !equal(l.replace(/ used.*/, ''), (mine[j] ?? '').replace(/ used.*/, '')) || l.match(/ used.*/)?.[0] !== mine[j].match(/ used.*/)?.[0])
        if (n >= 0) { bad++; writeFileSync(`build/wasm_bad_${at + i}.wasm`, c.plain); console.log(`seed ${at + i}, line ${n}: counted "${paid[n]}", engine/wasm "${mine[n]}"`) }
      }
    })
    if (bad > 4) break
  }
  console.log(bad ? `${bad} modules differ` : `${count} random modules, ${calls} calls (${broken} end in a trap), ${counts} budgets: no difference${web ? ` in ${web}` : ''}`)
  process.exitCode = bad ? 1 : 0
}
await done()
