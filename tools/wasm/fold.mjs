// Folds functions of a finished browser build that are the same byte for byte: one stays, and all calls go there. Blood writes the code that copies and drops a value for each type
// anew, and a generic function for each type it is used with, and much of that comes out alike in different modules, where the linker does not look. Then the functions that most
// places call get the smallest numbers, which take a byte less at each place.
//   node tools/wasm/fold.mjs FILE   changes FILE and says nothing. Anything it does not know, or a result that is not the same program, ends with 1, and so does the build
// It runs in every build but those of --quick, and `check` with it: a quarter of a second for a large game. What a fault says of its file and line stays, for a function that says otherwise is another one.
// What a function is stays: a pointer is a place in the table, and every place keeps a number of its own, whatever stands there. Functions that the page calls by name are never dropped.
import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'

const stop = why => { throw new Error(`fold: ${why}`) }
const leb = n => { const o = []; do { o.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128) } while (n); return o }

/** The parts of a module: its sections, and where its functions, calls, exports and tables name a function. */
function read(b) {
  if (b.readUInt32LE(0) !== 0x6d736100 || b.readUInt32LE(4) !== 1) stop('this is no module of version 1')
  let p = 8; const byte = () => b[p++], skip = () => { while (b[p++] & 128); }, num = () => { let r = 0, s = 0, x; do { if (s > 28 || p >= b.length) stop(`a number that has no end, at ${p}`); x = b[p++]; r += (x & 127) * 2 ** s; s += 7 } while (x & 128); return r }
  const text = () => { const n = num(); p += n; return b.toString('utf8', p - n, p) }, many = f => { const a = []; for (let n = num(); n--;) a.push(f(a.length)); return a }
  const m = { b, sections: [], imports: 0, types: [], codes: [], exports: [], tables: [], start: -1, names: null, refs: new Set() }
  while (p < b.length) { const id = byte(), n = num(), at = p, end = p + n, s = { id, at, end }; m.sections.push(s)
    if (id === 2) many(() => { text(); text(); const k = byte(); if (k === 0) { num(); m.imports++ } else if (k === 1) { p++; const f = num(); num(); if (f & 1) num() } else if (k === 2) { const f = num(); num(); if (f & 1) num() } else if (k === 3) p += 2; else stop(`an import of kind ${k}`) })
    else if (id === 3) m.types = many(num)
    else if (id === 7) many(() => { const name = [p, 0]; text(); name[1] = p; const kind = byte(); m.exports.push({ name, kind, of: num() }) })
    else if (id === 8) m.start = num()
    else if (id === 9) many(() => { const flags = num(); if (flags !== 0) stop(`a table filled in way ${flags}`); const from = p; if (byte() !== 0x41) stop('a table that starts at no plain number'); skip(); if (byte() !== 0x0b) stop('a table that starts at no plain number'); m.tables.push({ from: [from, p], of: many(num) }) })
    else if (id === 10) many(() => { const size = num(), at = p; p += size; m.codes.push({ at, end: p }) })
    else if (id === 0 && text() === 'name') { m.names = s; s.name = true; s.parts = []; while (p < end) { const k = byte(), n = num(); s.parts.push({ k, at: p, end: p + n }); p += n } }
    if (id !== 0 && p !== end && ![1, 4, 5, 6, 11, 12].includes(id)) stop(`section ${id} is longer than what it says`)
    p = end }
  if (p !== b.length || m.types.length !== m.codes.length) stop('the sections do not fit')
  // Every call in the code, by where its number stands. Whatever is not known here ends the build: a call that is overlooked would go astray.
  for (const c of m.codes) { p = c.at; many(() => { num(); byte() }); c.calls = []; const memory = () => { const f = num(); if (f & 64) num(); skip() }
    while (p < c.end) { const at = p, o = byte()
      if (o === 0x10 || o === 0x12) { const from = p, of = num(); c.calls.push({ from, to: p, of }) }
      else if (o === 0xd2) { const from = p, of = num(); c.calls.push({ from, to: p, of, known: true }); m.refs.add(of) }
      else if (o === 0x11 || o === 0x13) { num(); num() }
      else if (o >= 0x02 && o <= 0x04 || o === 0x3f || o === 0x40 || o === 0x41 || o === 0x42 || o === 0xd0 || o === 0x0c || o === 0x0d || o >= 0x20 && o <= 0x26) skip()
      else if (o === 0x0e) { many(num); num() } else if (o === 0x1c) many(byte)
      else if (o >= 0x28 && o <= 0x3e) memory()
      else if (o === 0x43) p += 4; else if (o === 0x44) p += 8
      else if (o === 0xfc) { const s = num(); if (s < 8) continue; if (s === 8 || s === 10 || s === 12 || s === 14) { num(); num() } else if (s <= 17) num(); else stop(`instruction fc ${s} at ${at}`) }
      else if (o === 0xfd) { const s = num(); if (s <= 11 || s === 92 || s === 93) memory(); else if (s === 12 || s === 13) p += 16; else if (s >= 21 && s <= 34) p++; else if (s >= 84 && s <= 91) { memory(); p++ } else if (s > 275) stop(`instruction fd ${s} at ${at}`) }
      else if (o === 0xfe) { const s = num(); if (s === 3) p++; else if (s <= 2 || s >= 16 && s <= 78) memory(); else stop(`instruction fe ${s} at ${at}`) }
      else if (!(o <= 1 || o === 0x05 || o === 0x0b || o === 0x0f || o === 0x1a || o === 0x1b || o >= 0x45 && o <= 0xc4 || o === 0xd1)) stop(`instruction ${o.toString(16)} at ${at}`) }
    if (p !== c.end) stop(`a function that ends within an instruction, at ${p}`) }
  return m
}

/** For every function of `m` the number of its class: two are in one when no run can tell them apart. All that look alike but for whom they call start as one, and are parted as long as they call different ones. */
function classes(m) {
  const { b, imports } = m, ids = keys => { const seen = new Map(); return [keys.map(k => { let n = seen.get(k); if (n === undefined) seen.set(k, n = seen.size); return n }), seen.size] }
  const looks = m.codes.map((c, k) => { let t = `${m.types[k]} `, at = c.at; for (const x of c.calls) { t += b.toString('latin1', at, x.from) + (x.of < imports ? `\u0100${x.of}\u0101` : '\u0102'); at = x.to } return t + b.toString('latin1', at, c.end) })
  let [of, count] = ids(looks); const first = of
  for (;;) { const [next, n] = ids(m.codes.map((c, k) => `${first[k]}:${c.calls.map(x => x.of < imports ? '' : of[x.of - imports]).join()}`)); if (n === count) return next; [of, count] = [next, n] }
}

/** The same module with equal functions folded; `goes` says which function a call of an old one reaches now, and `now` where one is that the page may know, and that so stays whatever it equals. */
export function fold(b) {
  const m = read(b), { imports } = m, of = classes(m), kept = new Map(), stays = new Set([...m.refs, ...m.exports.filter(x => x.kind === 0).map(x => x.of)]), to = []
  of.forEach((c, k) => { if (stays.has(k + imports) && !kept.has(c)) kept.set(c, k) }); of.forEach((c, k) => { if (!kept.has(c)) kept.set(c, k) })
  of.forEach((c, k) => { to[k] = kept.get(c) }); const lives = k => to[k] === k || stays.has(k + imports)
  const called = new Map(); m.codes.forEach((c, k) => { if (lives(k)) for (const x of c.calls) if (x.of >= imports) { const t = to[x.of - imports]; called.set(t, (called.get(t) ?? 0) + 1) } })
  // Only those whose number gets shorter move; the others keep their order, in which neighbours belong together.
  const left = [...to.keys()].filter(lives), first = left.filter(k => called.has(k)).sort((x, y) => called.get(y) - called.get(x) || x - y).slice(0, Math.max(0, 128 - imports)), moved = new Set(first), order = [...first, ...left.filter(k => !moved.has(k))]
  const place = new Map(order.map((k, n) => [k, n + imports])), goes = n => n < imports ? n : place.get(to[n - imports]), now = n => stays.has(n) && n >= imports ? place.get(n - imports) : goes(n)
  const section = (id, parts) => { const c = Buffer.concat(parts.map(x => Buffer.isBuffer(x) ? x : Buffer.from(x))); return Buffer.concat([Buffer.from([id, ...leb(c.length)]), c]) }
  const out = [b.subarray(0, 8)]
  for (const s of m.sections) {
    if (s.id === 3) out.push(section(3, [leb(order.length), order.flatMap(k => leb(m.types[k]))]))
    else if (s.id === 7) out.push(section(7, [leb(m.exports.length), ...m.exports.flatMap(x => [b.subarray(...x.name), [x.kind, ...leb(x.kind === 0 ? now(x.of) : x.of)]])]))
    else if (s.id === 8) out.push(section(8, [leb(goes(m.start))]))
    else if (s.id === 9) out.push(section(9, [leb(m.tables.length), ...m.tables.flatMap(t => [[0], b.subarray(...t.from), leb(t.of.length), t.of.flatMap(n => leb(goes(n)))])]))
    else if (s.id === 10) out.push(section(10, [leb(order.length)].concat(order.flatMap(k => { const c = m.codes[k], parts = []; let at = c.at; for (const x of c.calls) { parts.push(b.subarray(at, x.from), Buffer.from(leb((x.known ? now : goes)(x.of)))); at = x.to } parts.push(b.subarray(at, c.end)); return [leb(parts.reduce((n, x) => n + x.length, 0)), ...parts] }))))
    else if (s.name) { // What functions are called, for tools/profile-cpu.mjs. Names of locals and labels would have to move too, and nothing reads them.
      const parts = s.parts.filter(x => x.k !== 2 && x.k !== 3).map(x => { if (x.k !== 1) return section(x.k, [b.subarray(x.at, x.end)]); let p = x.at; const num = () => { let r = 0, s = 0, y; do { y = b[p++]; r += (y & 127) * 2 ** s; s += 7 } while (y & 128); return r }, all = []
        for (let n = num(); n--;) { const k = num(), size = num(); p += size; all.push([now(k), k >= imports && !lives(k - imports), b.toString('utf8', p - size, p)]) }
        // One that stands for others bears their names too, its own first, so that a fault in it shows whom it may have met.
        all.sort((x, y) => x[0] - y[0] || x[1] - y[1]); const called = []; for (const [k, , t] of all) { const last = called[called.length - 1]; if (last?.[0] === k) last[1].push(t); else called.push([k, [t]]) } return section(1, [leb(called.length)].concat(called.flatMap(([k, t]) => { const s = Buffer.from([...t.slice(0, 4), ...(t.length > 4 ? [`${t.length - 4} more`] : [])].join(' = ')); return [leb(k), leb(s.length), s] }))) })
      out.push(section(0, [[4], Buffer.from('name'), ...parts])) }
    else out.push(section(s.id, [b.subarray(s.at, s.end)])) }
  return { wasm: Buffer.concat(out), now, goes, dropped: to.length - order.length }
}

/** Reads the folded module anew and goes through both: every old function must be, but for the numbers in its calls, what stands at its new place, and so must whatever names one. */
export function check(was, wasm, now, goes) {
  const a = read(was), b = read(wasm), same = (x, y, what) => { if (x !== y) stop(`${what} is not the same any more`) }
  same(a.imports, b.imports, 'the number of imports'); same(a.sections.filter(s => s.id).map(s => s.id).join(), b.sections.filter(s => s.id).map(s => s.id).join(), 'the order of the sections')
  const plain = m => m.sections.filter(s => ![0, 3, 7, 8, 9, 10].includes(s.id)).map(s => m.b.subarray(s.at, s.end)); plain(a).forEach((x, i) => { if (!x.equals(plain(b)[i])) stop('a section without functions is not the same any more') })
  for (const at of [now, goes]) a.codes.forEach((c, k) => { const n = at(k + a.imports) - a.imports, d = b.codes[n]; if (!d) stop(`function ${k} is nowhere`); same(a.types[k], b.types[n], `the type of function ${k}`); same(c.calls.length, d.calls.length, `function ${k}`); let [i, j] = [c.at, d.at]
    c.calls.forEach((x, q) => { const y = d.calls[q]; if (was.compare(wasm, j, y.from, i, x.from)) stop(`function ${k} is not the same any more`); same((x.known ? now : goes)(x.of), y.of, `a call in function ${k}`); [i, j] = [x.to, y.to] }); if (was.compare(wasm, j, d.end, i, c.end)) stop(`function ${k} is not the same any more`) })
  same(a.exports.length, b.exports.length, 'the list of exports'); a.exports.forEach((x, i) => { const y = b.exports[i]; same(a.b.toString('latin1', ...x.name) + x.kind, b.b.toString('latin1', ...y.name) + y.kind, 'an export'); same(x.kind === 0 ? now(x.of) : x.of, y.of, 'an export') })
  const named = m => m.exports.filter(x => x.kind === 0).map(x => x.of); same(new Set(named(a)).size, new Set(named(b)).size, 'which exports are one')
  same(a.tables.length, b.tables.length, 'the table'); a.tables.forEach((t, i) => { same(a.b.toString('latin1', ...t.from), b.b.toString('latin1', ...b.tables[i].from), 'the table'); same(t.of.map(goes).join(), b.tables[i].of.join(), 'the table') })
  same(a.start < 0 ? -1 : goes(a.start), b.start, 'what runs at the start')
  if (!WebAssembly.validate(wasm)) stop('the result is no valid module')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { const file = process.argv[2], was = readFileSync(file), { wasm, now, goes } = fold(was); check(was, wasm, now, goes); writeFileSync(file, wasm) } catch (e) { console.error(e.message.startsWith('fold: ') ? e.message : e.stack); process.exit(1) }
}
