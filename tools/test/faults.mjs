// node tools/test/faults.mjs PACKAGE[,PACKAGE…] [--n=80] [--seed=1] [--store=NAME] [--users]: which tests notice when the source is wrong?
// Plants N faults, one after the other, in the source of the packages, and writes down for each ALL tests that fail. A test that is slow and never the only one to
// notice is one to look at. tools/test/faults-table.mjs makes tables of the rows. The source must be as Git has it; it is put back after every fault, also when this is stopped.
//   --users        runs the tests of the packages that use these directly too (none that open a graphics card)
//   --in=REGEX     only functions whose `engine/NAME/file.blood function` it matches: to aim at what a test claims to try
//   --tests=REGEX  only these tests
//   --given=FILE   not faults by chance but these, a JSON line each with `file`, `was`, `now`, `why` and, where `was` stands there more than once, `at`: to take back what was once repaired
//   --part=I/K     every K-th fault, for K copies of the checkout side by side, each with a --store of its own
//   --out=FILE     rows as JSON lines (else build/faults/PACKAGE-SEED.jsonl); a run that was stopped goes on where it was
//   --all          runs every test for every fault, also those that do not reach it: to check the short way below
//   --reach=FILE   finds out which test runs which function in one --dev run instead of with traps (tools/test/faults-reach.c, Linux on x86-64); FILE keeps it for the next run
//   --said         also keeps what the failing tests said, in OUT.said: which build or move inside a large test it was
//   --cache        asks for each fault also a --dev build with and without Blood's cache of verdicts, and says where they differ
// The short way: before the first fault in a function a trap is set at its start, and the tests that fall into it are those that run it. Only they are asked about its faults.
// (With --reach that is known beforehand, but for functions that are always built into their callers.)
// The first row has the tests with the milliseconds of a clean run; the numbers in `reached`, `by` and `late` (ran out of time, which counts as noticed) are places in that list.
// Result: `caught`, `none` (some test runs the function, and no test noticed), `unrun` (no test runs the function) and `unbuilt` (does not compile). The last two do not count: others take their place.
import { spawn, spawnSync } from 'node:child_process'; import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'
import * as rules from './rules.mjs'
const ROOT = join(import.meta.dirname, '../..'); process.chdir(ROOT)
const args = process.argv.slice(2), opt = (n, or) => args.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or, flag = n => args.includes(`--${n}`)
const names = (args.find(a => a[0] !== '-') ?? '').split(',').filter(Boolean), N = +opt('n', 80), seed = +opt('seed', 1), store = opt('store', 'faults'), only = new RegExp(opt('in', '')), [part, parts] = opt('part', '0/1').split('/').map(Number)
const out = opt('out', `build/faults/${names.join('-')}-${seed}${parts > 1 ? `-${part}` : ''}.jsonl`), { pkgs, drawing } = rules.packages(new rules.Checkout(ROOT))
if (!names.length || names.some(n => !pkgs.has(n))) { console.error(readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 18).map(l => l.slice(3)).join('\n')); process.exit(2) }
const dirs = names.map(n => pkgs.get(n).dir)
if (spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...dirs]).status) { console.error(`${dirs.join(', ')}: differs from the last commit; commit it or put it back first`); process.exit(2) }

/// The text with everything blank that is no code: comments, strings, long strings (WGSL), tests. Places stay the same.
function code(s) {
  const blank = t => t.replace(/[^\n]/g, ' '); s = s.replace(/"""[^]*?"""|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)'|\/\/[^\n]*/g, blank)
  for (const m of s.matchAll(/^\s*(?:@\w+(?:\([^)]*\))?\s*)*test\s[^{]*/gm)) { const open = m.index + m[0].length, end = close(s, open); s = s.slice(0, m.index) + blank(s.slice(m.index, end)) + s.slice(end) }
  return s
}
function close(s, i) { let d = 0; for (; i < s.length; i++) if ('{(['.includes(s[i])) d++; else if ('})]'.includes(s[i]) && --d === 0) return i + 1; return s.length }
/// The functions of a file: name, first place inside the body, end. What lies between them (tables, constants) is one more, without a name.
function functions(s) {
  const all = []
  for (const m of s.matchAll(/^[ \t]*(?:@\w+(?:\([^)]*\))?\s+)*(?:pub(?:\([^)]*\))? |priv )?fn ([\w.]+)/gm)) {
    let i = s.indexOf('(', m.index + m[0].length); if (i < 0) continue; const from = i; i = close(s, i); const params = s.slice(from + 1, i - 1), sig = i
    // The body is the first `{` that belongs to no list of services or errors.
    for (; i < s.length && s[i] !== '{' || /(needs|fails|from)\s*$/.test(s.slice(sig, i)); i++) if (s[i] === '{') i = close(s, i) - 1; else if (s[i] === '}' || /^\n\s*(pub )?fn /.test(s.slice(i, i + 12))) { i = s.length; break }
    if (i < s.length) all.push({ name: m[1], inline: /@inline\(always\)/.test(m[0]), from: i + 1, to: close(s, i) - 1, params, type: /->\s*([^{]*?)\s*(?:(?:needs|fails)\b.*)?$/s.exec(s.slice(sig, i))?.[1] ?? '' })
  }
  let rest = s; for (const f of all) rest = rest.slice(0, f.from) + rest.slice(f.from, f.to).replace(/[^\n]/g, ' ') + rest.slice(f.to)
  return { all, rest }
}
const near = v => /\./.test(v) ? String(+(+v ? +v * 1.1 : 0.01).toPrecision(6)).replace(/^\d+$/, '$&.0') : String(+v + 1), far = v => /\./.test(v) ? +v ? (+v * 3).toFixed(4) : '1.0' : +v > 1 ? '0' : String(+v + 7)
const NUMBER = /(?<![\w.])\d+(?:\.\d+)?(?=(?:[fui]\d+)?(?![\w.]))/g, swap = (re, o) => [re, m => o[m]]
/// The faults of an operator or a word: what to look for in the code, and what comes in its place.
const KINDS = {
  edge: swap(/(?<= )(<=?|>=?)(?= )/g, { '<': '<=', '<=': '<', '>': '>=', '>=': '>' }), turn: swap(/(?<= )(<=?|>=?|==|!=)(?= )/g, { '<': '>=', '<=': '>', '>': '<=', '>=': '<', '==': '!=', '!=': '==' }),
  sum: swap(/(?<= )[+-]=?(?= )|\.(?:add|sub)\(/g, { '+': '-', '-': '+', '+=': '-=', '-=': '+=', '.add(': '.sub(', '.sub(': '.add(' }), product: swap(/(?<= )[*/]=?(?= )/g, { '*': '/', '/': '*', '*=': '/=', '/=': '*=' }),
  little: [NUMBER, near], much: [NUMBER, far], logic: swap(/&&|\|\|(?= )/g, { '&&': '||', '||': '&&' }), minmax: swap(/\.(?:min|max)\(/g, { '.min(': '.max(', '.max(': '.min(' }), sincos: swap(/\.(?:sin|cos)\(/g, { '.sin(': '.cos(', '.cos(': '.sin(' }),
  index: [/(?<=[\w\])]\[)\w+(?: [+-] 1)?(?=\])|(?<=\.\.)\w[\w.]*(?:\(\))?(?= [{)])/g, m => / [+-] 1$/.test(m) ? m.slice(0, -4) : `${m} ${/^\d+$|^[a-z]\w{0,2}$/.test(m) ? '+' : '-'} 1`],
  drop: [/(?<=^[ \t]+)(?:[\w.]+(?:\[[^\]\n]*\])?(?:\.\w+)* [-+*/|&]?= |[\w.]+(?:\[[^\]\n]*\])?\.push\()[^\n]*(?=$)/gm, m => close(`(${m})`, 0) === m.length + 2 && !/^let\b/.test(m) ? '' : null],
}
/// A function that comes back at once, with nothing or with what it was given.
function early(f) { const t = f.type.trim(), given = f.params.split(',').map(p => /^\s*(?:mut |move )?(\w+): (.+?)\s*$/.exec(p)).find(p => p && p[2] === t)?.[1]; const v = t === '' || t === '()' ? '' : given ?? (/^f(32|64)$/.test(t) ? '0.0' : /^[ui]\d+$/.test(t) ? '0' : t === 'bool' ? 'false' : /^Option</.test(t) ? '.None' : /^Vec</.test(t) ? '[]' : null); return v === null ? null : ` return ${v}\n` }
/// Every place in a function where a fault can go, by kind.
function sites(s, f) {
  const by = {}; for (const [kind, [re, to]] of Object.entries(KINDS)) { if (!f.name && !/little|much/.test(kind)) continue; for (const m of s.slice(f.from, f.to).matchAll(re)) { const now = to(m[0]); if (now !== null && now !== undefined) (by[kind] ??= []).push({ at: f.from + m.index, was: m[0], now }) } }
  const e = f.name && early(f); if (e && f.to - f.from > 40) by.early = [{ at: f.from, was: '', now: e }]; return by
}

const files = new Map(), pools = []
for (const f of [...new rules.Checkout(ROOT).files].filter(f => dirs.some(d => f.startsWith(d + '/')) && f.endsWith('.blood') && !/_tests\.blood$|\/package\.blood$|third_party/.test(f))) {
  const text = readFileSync(f, 'utf8'), s = code(text), { all, rest } = functions(s); files.set(f, text)
  const list = all.map(x => ({ ...x, file: f, by: sites(s, x) })); if (/\d/.test(rest)) list.push({ name: '', file: f, by: sites(rest, { name: '', from: 0, to: rest.length }) })
  const fns = list.filter(x => Object.keys(x.by).length && only.test(`${f} ${x.name}`)); if (fns.length) pools.push({ fns, size: fns.reduce((n, x) => n + (x.name ? x.to - x.from : 200), 0) })
}
if (!pools.length) { console.error('no function to put a fault in'); process.exit(2) }
/// The same row of faults for the same seed: a file by its size, a function of it, a kind, a place. At most four in one function, forty in the tables of a file.
function* faults() {
  let h = seed * 2654435761 >>> 0; const rnd = n => { h = h + 0x6D2B79F5 >>> 0; let t = Math.imul(h ^ h >>> 15, h | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) % n }, pick = a => a[rnd(a.length)], total = pools.reduce((n, p) => n + p.size, 0), seen = new Set(), much = new Map()
  for (let tries = 0; tries < 200000; tries++) {
    let r = rnd(total), k = 0; while (r >= pools[k].size) r -= pools[k++].size
    const f = pick(pools[k].fns), kind = pick(Object.keys(f.by)), c = pick(f.by[kind]), id = `${f.file}@${c.at}:${kind}`, who = `${f.file} ${f.name}`; if (seen.has(id) || (much.get(who) ?? 0) >= (f.name ? 4 : 40)) continue
    seen.add(id); much.set(who, (much.get(who) ?? 0) + 1); yield { ...c, id, kind, f }
  }
}

function* given(file) { for (const g of readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))) { const text = files.get(g.file), at = g.at ?? text?.indexOf(g.was) ?? -1, p = pools.flatMap(p => p.fns).find(f => f.file === g.file && f.from <= at && at < f.to); if (at < 0 || !p || !text.startsWith(g.was, at)) console.log(`not there any more: ${g.why}`); else yield { at, was: g.was, now: g.now, id: `${g.file}@${g.why}`, kind: 'old', f: p } } }

let child = null, open = null; const put = (f, s) => { open = f; writeFileSync(f, s) }, back = () => { if (open) { writeFileSync(open, files.get(open)); open = null } }
const stop = () => { if (child) try { process.kill(-child.pid, 'SIGKILL') } catch { } back() }; process.on('exit', stop); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
/// Runs these tests on the source as it is now. A fault can ask for memory without end, so every process has a limit (16 GB).
const held = () => { try { return !readdirSync(process.env.BONES_CARD_LOCK || '/nonexistent').some(f => f.startsWith('faults.')) } catch { return false } }
async function run(tests, limits, how = '--release', cached = false, more = {}) {
  // Somebody measures on this machine (docs/ENGINE.md): nothing begins until that is over, or the turn is ours (a file `faults.PID` in the folder).
  while (held()) await new Promise(r => setTimeout(r, 2000))
  return new Promise(done => {
    const a = ['-c', 'ulimit -v 16000000 2>/dev/null; exec tools/blood "$@"', 'sh', 'test', how, '--exact', '--slowest', '9999', '--timeout', `${Math.max(10, ...limits.values())}`, ...tests.flatMap(t => ['-k', t]), ...tests.filter(t => limits.has(t) && !t.includes('=')).flatMap(t => ['--timeout', `${t}=${limits.get(t)}`])]
    const env = { BONES_HEADLESS: '1', ...process.env, BONES_STORE: store, BLOOD_NO_VERDICT_CACHE: '1', ...more }; if (cached) delete env.BLOOD_NO_VERDICT_CACHE
    child = spawn('sh', a, { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true }); let s = ''; for (const o of [child.stdout, child.stderr]) o.on('data', d => { s += d })
    child.on('close', () => { child = null; done({ ...rules.results(s), built: /^(ok )?listed=\d+ .*executed=[1-9]/m.test(s) || /cached=[1-9]/.test(s), text: s }) })
  })
}
/// The whole message of a failing test, where rules.results keeps the beginning.
const said = s => Object.fromEntries([...s.matchAll(/^(.+) \(depth \d+, \w+\) \w+\n([^]*?)(?=\nbacktrace:|\n\n|\n\s*rerun:|(?![^]))/gm)].map(m => [place.get(m[1]), m[2].trim().slice(0, 20000)]))
/// A run that says nothing although the source compiles (the machine was full) must not pass for a fault that does not compile.
const compiles = r => r.built || !/error\[|^error/m.test(r.text)

mkdirSync(dirname(out), { recursive: true }); const old = existsSync(out) ? readFileSync(out, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [], row = o => appendFileSync(out, JSON.stringify(o) + '\n')
let clean = old.find(r => r.tests)
if (!clean) {
  const users = flag('users') ? [...pkgs.values()].filter(p => p.deps.some(d => names.includes(d)) && !names.includes(p.name) && !p.draws) : [], tests = [...names.map(n => pkgs.get(n)), ...users].flatMap(p => p.tests).filter(t => !drawing.has(t) && new RegExp(opt('tests', '')).test(t)), r = await run(tests, new Map(tests.map(t => [t, 300])))
  if (!r.ran.size) { console.error(r.text.slice(-3000)); process.exit(1) }
  // A test that fails or is refused without a fault says nothing about one.
  const good = tests.filter(t => r.ran.has(t) && !r.bad.has(t)).sort((a, b) => r.ran.get(b) - r.ran.get(a)); for (const t of tests) if (!good.includes(t)) console.log(`left out, it does not pass here: ${t}`)
  row(clean = { packages: names, users: users.map(p => p.name), seed, tests: good.map(t => [t, r.ran.get(t)]) })
}
const tests = clean.tests.map(t => t[0]), place = new Map(tests.map((t, i) => [t, i])), limits = new Map(clean.tests.map(([t, ms]) => [t, Math.max(10, Math.ceil(ms * 3 / 1000))])), done = new Map(old.filter(r => r.id).map(r => [r.id, r])), reach = new Map(old.filter(r => r.probe).map(r => [r.probe, r.reached]))
/// How Blood names a function in a program.
const symbol = (pkg, space, name) => `${pkg}_${space}.${name}`.slice(0, 64)
/// The functions each test runs, from one run with breakpoints: `{ names, tests: { FUNCTION: [places] } }`. Two tests that Blood gives one name, for it cuts long ones, share what either runs.
async function stops(file) {
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')); const dir = mkdtempSync(join(ROOT, 'build/reach-')), lib = join(dir, 'stops.so'), home = new Map([...pkgs.values()].flatMap(p => p.tests.map(t => [t, p.name]))), who = Map.groupBy(tests, t => symbol(home.get(t), t.slice(0, t.indexOf('.')), t.slice(t.indexOf('.') + 1).replace(/\W/g, '_')))
  const c = spawnSync('clang', ['-O2', '-shared', '-fPIC', '-o', lib, 'tools/test/faults-reach.c'], { encoding: 'utf8' }); if (c.status) { console.error(c.stderr); process.exit(1) }
  writeFileSync(join(dir, 'tests'), [...who.keys()].map(n => n.slice(n.indexOf('.') + 1)).join('\n') + '\n'); const r = await run(tests, new Map(tests.map(t => [t, 600])), '--dev', false, { FAULTS_REACH: dir, LD_PRELOAD: lib }), of = {}, stem = l => l.split('$')[1], seen = new Set()
  for (const f of readdirSync(dir).filter(f => /^\d+\.\d+$/.test(f))) { let now = []; for (const l of readFileSync(join(dir, f), 'utf8').split('\n').filter(Boolean)) { const n = stem(l); if (who.has(n)) { now = who.get(n).map(t => place.get(t)); for (const t of now) seen.add(t) } else for (const t of now) (of[n] ??= new Set()).add(t) } }
  // A test that failed in this build, or was not seen, counts as one that runs everything.
  const lost = tests.map((t, i) => i).filter(i => !seen.has(i) || r.bad.has(tests[i])), all = { lost, names: [...new Set(readFileSync(join(dir, 'names'), 'utf8').split('\n').filter(Boolean).map(stem))], tests: Object.fromEntries(Object.entries(of).map(([n, s]) => [n, [...s]])) }
  rmSync(dir, { recursive: true }); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(all)); console.log(`breakpoints: ${all.names.length} functions, ${lost.length} tests of which nothing is known: ${lost.slice(0, 5).map(i => tests[i]).join('; ')}`); return all
}
const places = ts => [...ts].map(t => place.get(t)).filter(i => i !== undefined).sort((a, b) => a - b), mine = Math.ceil((N - part) / parts); let counted = 0, caught = 0, k = -1; const count = r => { if (/caught|none/.test(r.result)) { counted++; caught += r.result === 'caught' } }
console.log(`${names.join(', ')}: ${tests.length} tests, ${Math.round(clean.tests.reduce((n, t) => n + t[1], 0) / 1000)} s of them, ${mine} faults to ${out}`)
if (flag('cache')) await run(tests, limits, '--dev', true)
const met = opt('reach') ? await stops(opt('reach')) : null
for (const c of opt('given') ? given(opt('given')) : faults()) {
  if (counted >= mine) break; if (++k % parts !== part) continue
  let r = done.get(c.id); if (r) { count(r); continue }
  const text = files.get(c.f.file), t0 = Date.now(), who = `${c.f.file} ${c.f.name}`, planted = text.slice(0, c.at) + c.now + text.slice(c.at + c.was.length), line = text.slice(0, c.at).split('\n').length
  // Which tests run this function? `null`, unknown, for tables and for what the compiler itself works out: then all are asked.
  if (c.f.name && !reach.has(who) && met && !c.f.inline) {
    // One made for several types has an ending of its own in each.
    const n0 = symbol(names.find(n => c.f.file.startsWith(pkgs.get(n).dir + '/')), /^namespace\s+([\w.]+)/m.exec(files.get(c.f.file))?.[1] ?? '', c.f.name), own = met.names.filter(n => n === n0 || n.startsWith(n0 + '_') && /^[0-9a-f]+$/.test(n.slice(n0.length + 1)))
    if (own.length) { reach.set(who, [...new Set([...met.lost, ...own.flatMap(n => met.tests[n] ?? [])])].sort((a, b) => a - b)); row({ probe: who, reached: reach.get(who), how: 'stops' }) }
  }
  if (c.f.name && !reach.has(who)) {
    put(c.f.file, text.slice(0, c.f.from) + ' assert false\n' + text.slice(c.f.from)); const p = await run(tests, limits); back()
    reach.set(who, compiles(p) && p.ran.size ? places(p.bad.keys()) : null); row({ probe: who, reached: reach.get(who), seconds: (Date.now() - t0) / 1000 })
  }
  const known = reach.get(who) ?? null, t1 = Date.now(), ask = known && !flag('all') ? known.map(i => tests[i]) : tests; r = { id: c.id, at: `${c.f.file}:${line}`, fn: c.f.name, kind: c.kind, was: c.was, now: c.now.trim(), line: text.split('\n')[line - 1].trim().slice(0, 200), reached: known }
  put(c.f.file, planted)
  // Nobody runs it: one test is enough to see whether it compiles.
  const idle = !ask.length, b = await run(idle ? tests.slice(-1) : ask, limits), extra = {}
  if (b.built && !idle && flag('cache')) { const on = await run(ask, limits, '--dev', true), off = await run(ask, limits, '--dev'), say = x => places(x.bad.keys()).join(); extra.cache = { same: say(on) === say(off), dev: say(off) === places(b.bad.keys()).join(), kept: +(/cached=(\d+)/.exec(on.text)?.[1] ?? 0), on: say(on), off: say(off) } }
  back()
  if (!b.built && compiles(b)) { console.log(`no answer, left out: ${r.at}\n${b.text.slice(-600)}`); continue }
  Object.assign(r, { result: !b.built ? 'unbuilt' : b.bad.size ? 'caught' : idle ? 'unrun' : 'none', by: b.built ? places(b.bad.keys()) : [], late: places(b.late), seconds: (Date.now() - t1) / 1000, ...extra }); row(r); if (flag('said') && r.by.length) appendFileSync(`${out}.said`, JSON.stringify({ id: r.id, said: said(b.text) }) + '\n')
  count(r)
  console.log(`${counted}/${mine} ${r.result.padEnd(7)} ${String(r.by.length).padStart(3)} of ${known ? known.length : 'all'} ${r.seconds.toFixed(0)} s ${r.at} ${r.kind}: ${r.was} -> ${r.now}`.slice(0, 220))
}
console.log(`${counted} faults, ${caught} caught, ${counted - caught} by no test: ${out}`)
