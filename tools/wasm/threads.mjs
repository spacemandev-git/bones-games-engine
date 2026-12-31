// What Blood 0.0.28 and wasm-ld cannot yet do for a browser build with threads; docs/WEB_THREADS.md says why. Called by tools/wasm-ld-threads.sh.
//   node threads.mjs before LIST DIR   copies the linker's inputs named in the response file LIST to DIR, with atomics allowed
//   node threads.mjs after IN OUT      sends the work of par.team, and of asset.team beside it, to all threads and drops the names of functions, or with -names as a last word keeps them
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
  let imports = 0, types, own, sp = -1, par = false; const owned = new Set(), named = { team: [], member: [], here: [], bones_team: [], bones_crew: [], bones_hands: [], bones_step: [] }
  for (const s of parts) { p = s.at
    if (s.id === 1) types = many(() => { p++; return [many(() => b[p++]), many(() => b[p++])] })
    if (s.id === 2) many(() => { str(); str(); const kind = b[p++]; if (kind === 0) { num(); imports++ } else if (kind === 2) { const f = num(); num(); if (f & 1) num() } else stop('an import of an unknown kind') })
    if (s.id === 3) own = many(num)
    if (s.id === 7) many(() => { const n = str(), kind = b[p++], i = num(); if (kind === 3 && n === '__stack_pointer') sp = i })
    if (s.id === 0 && str() === 'name') while (p < s.end) { const kind = b[p++], n = num(), end = p + n; if (kind === 1) many(() => { const i = num(), n = str(); if (/^blood\$phys_phys\./.test(n)) owned.add(i); par ||= /^blood\$par_par\./.test(n); const own = /^blood\$par_par\.(team|member|here)(_[0-9a-f]+)?\$/.exec(n)?.[1] ?? /^blood\$asset_asset\.(team)\$/.exec(n)?.[1] ?? (n.startsWith('bones_') ? n : ''); named[own]?.push(i) }); p = end } }
  if (!par) stop('this game has no parallel work', 3)
  // Blood makes one par.team for each type of the items; all others are there once, and par.member and par.here only in a game with a par.crew.
  const { team, member, here: [seen], bones_team: [share, ...more], bones_step: [step, ...most], bones_crew: [crew], bones_hands: [hands] } = named, teams = [...team, ...member], I32 = 0x7f, I64 = 0x7e
  if (!team.length || member.length > 1 || crew === undefined || hands === undefined || share === undefined || step === undefined || more.length || most.length) stop('par.team or a part of threads.c is not there: ' + JSON.stringify(named))
  if (sp < 0) stop('the stack pointer is not exported')
  const LOAD = { [I32]: [0x28, 2], [I64]: [0x29, 3] }, STORE = { [I32]: [0x36, 2], [I64]: [0x37, 3] }, first = own.length + imports, fresh = {}, turns = []
  const int = n => { const o = [0x41]; for (;; n >>= 7) { if (n >= -64 && n < 64) return [...o, n & 127]; o.push(n & 127 | 128) } }, stack = op => [op, ...leb(sp)] // i32.const n
  teams.forEach((t, k) => {
    const [takes, gives] = types[own[t - imports]]
    if (gives.length !== 1 || gives[0] !== I32 || takes.length > 14 || takes.some(x => !LOAD[x])) stop('par.team or par.member takes something else now')
    // This par.team leaves what it was given on the stack, for the helpers to read, and calls bones_team(where, k, the job's code). The job is the address of its code and its captures, and
    // comes last. Should the optimiser drop or split an argument, a number below 0, which no code has, stands for it: that only tells the places of work apart (`sites` in threads.c).
    // A par.member goes to bones_crew(where, k), which asks nothing about its place.
    const here = takes.length, room = int(here * 8 + 15 & 112), whole = takes.join() === [I32, I64, I32, I64, I32].join(), one = member.includes(t)
    fresh[t] = [1, 1, I32, ...stack(0x23), ...room, 0x6b, 0x22, here, ...stack(0x24), ...takes.flatMap((x, i) => [0x20, here, 0x20, i, ...STORE[x], i * 8]),
      0x20, here, ...int(k), ...(one ? [] : whole ? [0x20, here - 1, 0x28, 2, 0] : int(-1 - k)), 0x10, ...leb(one ? crew : share), 0x20, here, ...room, 0x6a, ...stack(0x24), 0x0b]
    // bones_step(where, k) takes a turn: it calls what was the k-th par.team, which now stands behind all other functions.
    turns.push(0x20, 1, ...int(k), 0x46, 0x04, 0x40, ...takes.flatMap((x, i) => [0x20, 0, ...LOAD[x], i * 8]), 0x10, ...leb(first + k), 0x0f, 0x0b)
  })
  fresh[step] = [0, ...turns, 0x00, 0x0b]
  // The solver's threads share speeds and pushes as `Atomic<u64>`, for Blood lets them share nothing else. WebAssembly has no relaxed atomics: each of these would be in order with all others, and the
  // passes over contacts took up to half as long again. In `phys` every 64-bit word has one owner at a time, and the 32-bit counters between the passes hand them on: `Solver.clashes` in passes.blood
  // says why, and a test proves it. So only there these loads and stores become ordinary ones. The new code is as long as the old: 3, the alignment, is written in two bytes.
  const plain = end => {
    const skip = k => { while (k--) num() }, spot = () => { if (num() & 64) num(); num() }
    many(() => { num(); p++ })
    while (p < end) { const at = p, op = b[p++]
      if (op >= 0x28 && op <= 0x3e) spot()
      else if (op >= 0x02 && op <= 0x04 || op === 0x0c || op === 0x0d || op === 0x10 || op === 0x12 || op >= 0x20 && op <= 0x26 || op >= 0x3f && op <= 0x42 || op === 0xd0 || op === 0xd2) skip(1)
      else if (op === 0x11 || op === 0x13) skip(2)
      else if (op === 0x0e) skip(num() + 1)
      else if (op === 0x1c) p += num()
      else if (op === 0x43 || op === 0x44) p += op === 0x43 ? 4 : 8
      else if (op === 0xfc) { const x = num(); skip([8, 10, 12, 14].includes(x) ? 2 : x > 7 ? 1 : 0) }
      else if (op === 0xfd) { const x = num(); if (x < 12 || x === 92 || x === 93) spot(); else if (x < 14) p += 16; else if (x > 20 && x < 35) p++; else if (x > 83 && x < 92) { spot(); p++ } }
      else if (op === 0xfe) { const x = num(); if (x === 3) p++; else { if ((x === 0x11 || x === 0x18) && b[p] === 3) b.set([x === 0x11 ? 0x29 : 0x37, 0x83, 0], at); spot() } }
      else if (op !== 0x00 && op !== 0x01 && op !== 0x05 && op !== 0x0b && op !== 0x0f && op !== 0x1a && op !== 0x1b && op !== 0xd1 && !(op >= 0x45 && op <= 0xc4)) stop('unknown code ' + op.toString(16))
    }
    if (p !== end) stop('the code of a function ends elsewhere')
  }
  for (const s of parts) if (s.id === 10) { p = s.at; many((_, k) => { const n = num(), end = p + n; if (owned.has(k + imports)) plain(end); p = end }) }
  if (seen !== undefined) { if (types[own[seen - imports]][1].join() !== String(I32)) stop('par.here gives something else now'); fresh[seen] = [0, 0x10, ...leb(hands), 0x0b] }
  const out = [b.subarray(0, 8)]
  for (const s of parts) { if (s.id === 0 && !names) continue; let body = b.subarray(s.at, s.end); p = s.at
    if (s.id === 3) { num(); body = Buffer.concat([Buffer.from(leb(own.length + teams.length)), b.subarray(p, s.end), Buffer.from(teams.flatMap(t => leb(own[t - imports])))]) }
    if (s.id === 10) { const was = {}; const all = many(k => { const start = p, n = num(); p += n; const f = b.subarray(start, p); return f }).map((f, k) => { const x = fresh[k + imports]; was[k + imports] = f; return x ? Buffer.from([...leb(x.length), ...x]) : f }); body = Buffer.concat([Buffer.from(leb(all.length + teams.length)), ...all, ...teams.map(t => was[t])]) }
    out.push(Buffer.from([s.id, ...leb(body.length)]), body) }
  writeFileSync(to, Buffer.concat(out))
}
