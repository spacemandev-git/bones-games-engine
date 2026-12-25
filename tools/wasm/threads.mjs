// What Blood 0.0.22 and wasm-ld cannot yet do for a browser build with threads; docs/WEB_THREADS.md says why. Called by tools/wasm-ld-threads.sh.
//   node threads.mjs before LIST DIR   copies the linker's inputs named in the response file LIST to DIR, with atomics allowed
//   node threads.mjs after IN OUT      sends the work of par.team to all threads and drops the names of functions, or with -names as a last word keeps them
// Exit 3: the game has no parallel work. Exit 1, with one line: this is not what was expected, so better no threads.
import { readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'
const [step, from, to, names] = process.argv.slice(2), stop = (why, code = 1) => { console.error('threads: ' + why); process.exit(code) }

if (step === 'before') {
  // Every function carries the list of what it may use, and without atomics in it LLVM makes atomic operations plain and
  // thread-local data common. The list is a string in the bitcode: one name gives way to another text of the same length.
  // (Every wasm engine has mutable globals; "-gc" twice says what holds anyway and fills the gap.)
  const old = '+mutable-globals', neu = '+atomics,-gc,-gc'
  // Bitcode writes a character as two groups of six bits, beginning at any bit.
  const bits = s => [...s].flatMap(c => { const n = c.charCodeAt(0), w = n & 31 | 32 | n >> 5 << 6; return Array.from({ length: 12 }, (_, i) => w >> i & 1) })
  const at = (b, i) => b[i >> 3] >> (i & 7) & 1
  const finder = s => { const want = bits(s), whole = Array.from({ length: 8 }, (_, off) => { const skip = (8 - off) & 7; return { off, skip, bytes: Buffer.from(Array.from({ length: want.length - skip >> 3 }, (_, i) => want.slice(skip + i * 8, skip + i * 8 + 8).reduce((a, x, k) => a | x << k, 0))) } })
    return b => { const all = []; for (const { skip, bytes } of whole) for (let i = -1; (i = b.indexOf(bytes, i + 1)) >= 0;) { const s = i * 8 - skip; if (s >= 0 && want.every((x, k) => at(b, s + k) === x)) all.push(s) } return all } }
  const lists = finder('target-features'), olds = finder('+bulk-memory,' + old), skip = bits('+bulk-memory,').length, put = bits(neu)
  let n = 0, hits = 0
  const list = readFileSync(from, 'utf8').replace(/(['"]?)([^\s'"]+\.o)\1/g, (_, q, f) => {
    const b = readFileSync(f); if (b.readUInt32BE(0) !== 0x4243c0de) stop(`${f.slice(-20)} is not LLVM bitcode`)
    const found = olds(b); if (found.length !== lists(b).length) stop('this Blood compiler describes its functions in another way')
    for (const s of found) for (let k = 0; k < put.length; k++) { const i = s + skip + k; b[i >> 3] = b[i >> 3] & ~(1 << (i & 7)) | put[k] << (i & 7) }
    hits += found.length; const out = join(to, n++ + '.o').replaceAll('\\', '/'); writeFileSync(out, b); return out })  // the linker would take a backslash away
  if (!hits) stop('found no bitcode to change')
  writeFileSync(join(to, 'list'), list)
} else {
  const b = readFileSync(from); let p = 8
  const num = () => { let r = 0, s = 0, x; do { x = b[p++]; r += (x & 127) * 2 ** s; s += 7 } while (x & 128); return r }, str = () => { const l = num(); p += l; return b.toString('latin1', p - l, p) }, many = f => Array.from({ length: num() }, f)
  const leb = n => { const o = []; do { o.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128) } while (n); return o }
  const parts = []; while (p < b.length) { const id = b[p++], n = num(); parts.push({ id, at: p, end: p + n }); p += n }
  let imports = 0, types, own, par = false; const named = { team: [], bones_team: [], bones_step: [] }
  for (const s of parts) { p = s.at
    if (s.id === 1) types = many(() => { p++; return [many(() => b[p++]), many(() => b[p++])] })
    if (s.id === 2) many(() => { str(); str(); const kind = b[p++]; if (kind === 0) { num(); imports++ } else if (kind === 2) { const f = num(); num(); if (f & 1) num() } else stop('an import of an unknown kind') })
    if (s.id === 3) own = many(num)
    if (s.id === 0 && str() === 'name') while (p < s.end) { const kind = b[p++], n = num(), end = p + n; if (kind === 1) many(() => { const i = num(), n = str(); par ||= /^blood\$par_par\./.test(n); (/^blood\$par_par\.team\$/.test(n) ? named.team : named[n === 'team' ? '' : n])?.push(i) }); p = end } }
  if (!par) stop('this game has no parallel work', 3)
  if (Object.values(named).some(l => l.length !== 1)) stop('par.team is not there once: ' + JSON.stringify(named))
  const I32 = 0x7f, [team] = named.team, type = own[team - imports], [takes, gives] = types[type]
  // The job arrives as the address of its code and its captures, or as these two: the optimiser chooses.
  if (!(takes.length === 1 || takes.length === 2) || takes.some(t => t !== I32) || gives.length !== 1 || gives[0] !== I32) stop('par.team takes something else now')
  const pass = takes.flatMap((_, i) => [0x20, i]), code = takes.length === 1 ? [0x20, 0, 0x28, 2, 0] : [0x20, 0], last = own.length + imports
  // par.team calls bones_team(job, job's code), and that calls bones_step, which calls what was par.team, now the last function.
  const fresh = { [team]: [0, ...pass, ...(takes.length === 1 ? [0x41, 0] : []), ...code, 0x10, ...leb(named.bones_team[0]), 0x0b], [named.bones_step[0]]: [0, ...pass, 0x10, ...leb(last), 0x0b] }
  const out = [b.subarray(0, 8)]
  for (const s of parts) { if (s.id === 0 && !names) continue; let body = b.subarray(s.at, s.end); p = s.at
    if (s.id === 3) { num(); body = Buffer.concat([Buffer.from(leb(own.length + 1)), b.subarray(p, s.end), Buffer.from(leb(type))]) }
    if (s.id === 10) { let was; const all = many(k => { const start = p, n = num(); p += n; const f = b.subarray(start, p); return f }).map((f, k) => { const x = fresh[k + imports]; if (k + imports === team) was = f; return x ? Buffer.from([...leb(x.length), ...x]) : f }); body = Buffer.concat([Buffer.from(leb(all.length + 1)), ...all, was]) }
    out.push(Buffer.from([s.id, ...leb(body.length)]), body) }
  writeFileSync(to, Buffer.concat(out))
}
