// node tools/test/wasm-spec.mjs CORE WABT [FILE-PART] [web|chromium]: runs the public test suite of WebAssembly on engine/wasm and counts.
// CORE is the folder test/core of a checkout of github.com/WebAssembly/spec (v2.0.0 was used), WABT a folder where `npm install wabt` was run; neither is kept here.
// Build first: tools/blood build wasm_lab.main -o build/wasm_lab
import { readFileSync, readdirSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { inBones, why, where, done } from './wasm.mjs'

const [core, home, part = ''] = process.argv.slice(2).filter(a => a !== where)
const wabt = await createRequire(resolve(home, 'x.js'))('wabt')()
const KNOWS = { exceptions: false, mutable_globals: true, sat_float_to_int: true, sign_extension: true, simd: false, threads: false, multi_value: true, tail_call: false, bulk_memory: true, reference_types: true }
mkdirSync('build', { recursive: true })

/// The lists of a text file, as arrays of words and arrays; every array knows its text.
function lists(s) {
  const out = [], open = [out]
  for (let i = 0; i < s.length;) {
    const c = s[i], top = open[open.length - 1]
    if (/\s/.test(c)) i++
    else if (s.startsWith(';;', i)) { while (i < s.length && s[i] !== '\n') i++ }
    else if (s.startsWith('(;', i)) { let n = 1; i += 2; while (n) { if (s.startsWith('(;', i)) { n++; i += 2 } else if (s.startsWith(';)', i)) { n--; i += 2 } else i++ } }
    else if (c === '(') { const l = []; l.from = i++; top.push(l); open.push(l) }
    else if (c === ')') { top.text = s.slice(top.from, ++i); open.pop() }
    else { let j = i; if (c === '"') { j++; while (s[j] !== '"') j += s[j] === '\\' ? 2 : 1; j++ } else while (j < s.length && !/[\s()";]/.test(s[j])) j++; top.push(s.slice(i, j)); i = j }
  }
  return out
}
/// The bytes of a quoted text.
function bytes(q) {
  const o = []
  for (let i = 1; i < q.length - 1; i++) {
    if (q[i] !== '\\') { o.push(...Buffer.from(String.fromCodePoint(q.codePointAt(i)))); if (q.codePointAt(i) > 0xffff) i++; continue }
    const c = q[++i], one = { t: 9, n: 10, r: 13, '"': 34, "'": 39, '\\': 92 }[c]
    if (one !== undefined) o.push(one)
    else if (c === 'u') { const e = q.indexOf('}', i); o.push(...Buffer.from(String.fromCodePoint(parseInt(q.slice(i + 2, e), 16)))); i = e }
    else o.push(parseInt(q.slice(i, ++i + 1), 16))
  }
  return Buffer.from(o)
}
const compile = text => { const m = wabt.parseWat('t', text, KNOWS); try { return Buffer.from(m.toBinary({ write_debug_names: false }).buffer) } finally { m.destroy() } }
function moduleOf(l) {
  let k = 1
  if (l[k]?.[0] === '$') k++
  if (l[k] === 'binary') return Buffer.concat(l.slice(k + 1).map(bytes))
  if (l[k] === 'quote') return null
  return compile(l.text)
}
const LETTER = { 'i32.const': 'i', 'i64.const': 'l', 'f32.const': 'f', 'f64.const': 'd' }, KIND = { i: 0, l: 1, f: 2, d: 3 }
/// The bits of constants, by way of a module that returns them.
function constants(all) {
  const text = '(module ' + all.map(([op, v]) => `(func (result ${op.slice(0, 3)}) (${op} ${v}))`).join('') + ')', b = compile(text)
  let i = 8; const leb = () => { let x = 0, s = 0, c; do { c = b[i++]; x += (c & 127) * 2 ** s; s += 7 } while (c & 128); return x }
  while (b[i] !== 10) { i++; const n = leb(); i += n }
  i++; leb()
  return Array.from({ length: leb() }, () => {
    const end = leb() + i; i += 1; const op = b[i++]; let x = 0n
    if (op < 0x43) { let s = 0n, c; do { c = b[i++]; x |= BigInt(c & 127) << s; s += 7n } while (c & 128); if (c & 64) x -= 1n << s; x = BigInt.asUintN(op === 0x41 ? 32 : 64, x) } else for (let j = (op === 0x43 ? 4 : 8) - 1; j >= 0; j--) x = (x << 8n) | BigInt(b[i + j])
    i = end
    return x
  })
}
/// Version 3 reads the index of a memory where version 2 wanted a zero, and lets constants use any global before them. Blood's linker and browsers follow it.
const NEWER = /zero byte expected|unknown global/
/// What the machine leaves out: references as values, vectors, memories, tables and globals from outside.
const PURPOSE = /something else than functions|does not know|this machine knows|only functions can be had|which grafts cannot|more than the|a constant takes|past the end|fills the table past/
const WHY = 'about references, vectors, globals from outside or linked modules', total = {}, count = (k, n = 1) => { total[k] = (total[k] ?? 0) + n }
const wrong = []
for (const file of readdirSync(core).filter(f => f.endsWith('.wast') && f.includes(part)).sort()) {
  const cases = [], checks = [], ids = {}, values = [], shared = {}
  let now = null
  const value = l => { if (!Array.isArray(l) || !LETTER[l[0]]) return null; if (/^nan:(canonical|arithmetic)$/.test(l[1])) return { k: LETTER[l[0]], nan: l[1] }; const v = { k: LETTER[l[0]], at: values.push([l[0], l[1]]) - 1 }; return v }
  const act = l => { // (invoke $id? "name" args…): the call it became, or null
    let k = 1, c = now
    if (l[k][0] === '$') c = ids[l[k++]]
    const args = l.slice(k + 1).map(value)
    if (l[0] !== 'invoke' || !c || c.linked || args.includes(null)) return null
    c.calls.push({ name: bytes(l[k]), args })
    return { c, i: c.calls.length - 1 }
  }
  /// A module that uses another's memory or table changes what both answer; such calls are left out.
  const link = (l, c) => { for (const [, from] of l.text.matchAll(/\(import\s+"([^"]*)"/g)) if (shared[from]) shared[from].linked = c.linked = true }
  const add = (l, check) => { try { const plain = moduleOf(l); if (!plain) { count('only about the text format'); return null } const c = { plain, calls: [], slice: 1n << 40n }; cases.push(c); if (check) checks.push({ c, ...check }); return c } catch (e) { count('not read by wabt'); return null } }
  for (const l of lists(readFileSync(`${core}/${file}`, 'utf8'))) {
    const what = l[0], at = l.text.slice(0, 160).replace(/\s+/g, ' ')
    if (what === 'module') { now = add(l, { is: 'module', at }); if (l[1]?.[0] === '$' && now) ids[l[1]] = now
      link(l, now) }
    else if (what === 'register') { const c = l[2] ? ids[l[2]] : now; if (c) shared[bytes(l[1])] = c }
    else if (what === 'invoke') act(l)
    else if (what === 'assert_return') { const a = act(l[1]), w = l.slice(2).map(value); if (a && !w.includes(null)) checks.push({ is: 'return', at, w, ...a }); else count(WHY) }
    else if (what === 'assert_trap' || what === 'assert_exhaustion') { if (l[1][0] === 'module') { const c = add(l[1], { is: 'no start', at }); if (c) link(l[1], c) } else { const a = act(l[1]); if (a) checks.push({ is: 'trap', at, w: bytes(l[2]).toString(), ...a }); else count(WHY) } }
    else if (what === 'assert_invalid' || what === 'assert_malformed') add(l[1], { is: what === 'assert_invalid' ? 'invalid' : 'malformed', at, w: l[2] })
    else if (what === 'assert_unlinkable') count('about linking modules')
    else count(`other: ${what}`)
  }
  const bits = values.length ? constants(values) : []
  for (const c of cases) for (const k of c.calls) k.args = k.args.map(v => [KIND[v.k], bits[v.at]])
  const out = cases.length ? await inBones(cases, where, true) : []
  cases.forEach((c, i) => { c.out = out[i]; c.refused = out[i][0].startsWith('refused') ? out[i][0] : ''; if (out[i][0].startsWith('start ')) c.start = out[i].shift() })
  for (const k of checks) {
    const line = k.i === undefined ? '' : k.c.out[k.i]
    const bad = s => { count('WRONG'); wrong.push(`${file}: ${k.at}\n    ${s}`) }
    if (k.is === 'module') { if (!k.c.refused) count('modules that load'); else if (PURPOSE.test(k.c.refused)) count('modules refused on purpose'); else bad(k.c.refused) }
    else if (k.is === 'invalid' || k.is === 'malformed') { if (k.c.refused) count(`${k.is} modules refused`); else if (NEWER.test(k.w)) count('invalid only before version 3 of the standard'); else bad(`accepted, but ${k.w}`) }
    else if (k.is === 'no start') { if (k.c.refused || k.c.start?.includes('broken')) count('modules that must not start'); else bad('started') }
    else if (k.c.refused) count('calls into modules refused on purpose')
    else if (k.is === 'trap') { const a = why(line.replace(/^broken /, '').replace(/ used \d+$/, '')), b = /exhaust/.test(k.w) ? 'deep' : /uninitialized|indirect call|undefined element/.test(k.w) ? 'entry' : /invalid conversion|integer overflow/.test(k.w) ? 'big' : why(k.w === 'integer divide by zero' ? 'divide by zero' : k.w.startsWith('out of bounds') ? 'out of bounds' : k.w); if (line.startsWith('broken') && a === (b === 'table' ? 'outside' : b)) count('traps'); else bad(`${line} instead of a trap: ${k.w}`) }
    else {
      const got = [...line.matchAll(/ ([ilfd])(\d+)/g)].map(m => [m[1], BigInt(m[2])])
      const ok = line.startsWith('done') && got.length === k.w.length && k.w.every((w, i) => {
        const [t, x] = got[i], [sign, quiet] = t === 'f' ? [0x7fffffffn, 0x7fc00000n] : [0x7fffffffffffffffn, 0x7ff8000000000000n]
        return t === w.k && (w.nan ? (w.nan === 'nan:canonical' ? (x & sign) === quiet : (x & quiet) === quiet) : x === bits[w.at] )
      })
      if (ok) count('results'); else bad(`${line} instead of ${k.w.map(w => w.k + (w.nan ?? bits[w.at])).join(' ')}`)
    }
  }
}
for (const w of wrong.slice(0, 200)) console.log(w)
for (const k of Object.keys(total).sort()) console.log(`${String(total[k]).padStart(7)}  ${k}`)
await done()
process.exit(wrong.length ? 1 : 0)
