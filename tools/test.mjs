// tools/test.sh [NAME…] [--quick[=REF]] [--changed[=REF]] [--fresh] [--no-gpu] [--jobs=N] [--list] [-v]: every test to run before a commit, side by side in one checkout.
//   NAME       a package (geo, engine/geo, games/fuzz) or a suite: a file of tools/test/suites (check, lint, host, net, docs, playtest, …); all of them without one, but for the suites that
//              run only by name: same (one simulation natively and in wasm), threads (several in a browser), graft-room, share, dogfight, webgl, kinds, native and web (tools/check-all.sh). `all` is really everything
//   --changed  only what differs from main (or REF), committed or not, and the packages that depend on it
//   --quick    after an edit, in seconds: the tests of the packages that differ from the last commit (or REF), without those that use them, and the suites marked `quick`: types, what is written wrong
//   --fresh    also what has passed before with the same content, and every case of `cast`. Without it such passes are taken from the store that all checkouts of this machine share
//   --export FILE, --import FILE  hand kept passes to another machine: writes what has passed of this content, or takes such a file in. Alone they run nothing
//   --no-gpu   leaves out what opens a graphics card or a browser          --jobs=N  compilers at once; without it as many as cores and memory allow
//   --list     says what would run; with -v also when it is stopped        -v        one line for every job, and the slowest tests
// Exit 0 when everything passed, 1 when something failed, 2 when it could not start. The whole output of every job is in build/test, and in jobs.json there when each began and ended.
// `blood test engine/geo` runs geo's tests and those of everything that uses geo; here `geo` means its own, and every test runs once.
// Tests are built with optimisation: they then take a sixth of the time, which more than pays for the building, and still trap on overflow and bounds.
// The packages are dealt to a few compilers. Each has its own store (BONES_STORE), for two builds in one store cancel each other.
// What a kept pass depends on stands in tools/test/rules.mjs. What only ran out of time beside the others is tried once more, alone, and the last line says so.
// On Windows a command line holds 32,767 characters, so fewer tests go into one call. That makes many short lists, and a store is slow to fill: each compiler there takes the store that is free.
import './windows.mjs'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync, openSync, closeSync } from 'node:fs'
import { availableParallelism, freemem, totalmem } from 'node:os'
import { join, resolve } from 'node:path'
import { quiet } from './quiet.mjs'
import * as rules from './test/rules.mjs'; import * as store from './test/store.mjs'; import { suites as every } from './test/suite.mjs'

const WIN = process.platform === 'win32', ROOT = join(import.meta.dirname, '..'), OUT = join(ROOT, 'build/test'), t0 = Date.now(), GB = 2 ** 30, from = process.cwd(), { closure } = rules
process.chdir(ROOT)
// Blood keeps its cache under 10 GB by itself, and a full run needs more: it would delete libraries (`~/.cache/blood/v1/pkgs`) that the next job still reads. The next build outside a run tidies up.
process.env.BLOOD_CACHE_MAX_GB ??= '0'
// The name that an agent works under is not part of a test: kept passes would count for that agent alone, and two servers of one name stop each other's games.
delete process.env.BONES_SESSION
const stop = (why, code = 2) => { console.error(why); process.exit(code) }
const flags = {}, names = []
for (let i = 2; i < process.argv.length; i++) { const a = process.argv[i], m = /^--?([a-z-]+)(?:=(.+))?$/.exec(a); if (!m) names.push(a.replace(/\/$/, '')); else flags[m[1]] = m[2] ?? (/^(im|ex)port$/.test(m[1]) ? process.argv[++i] ?? stop(`--${m[1]} needs a file`) : true) }
for (const f of Object.keys(flags)) if (!['changed', 'quick', 'no-gpu', 'jobs', 'list', 'v', 'fresh', 'import', 'export'].includes(f)) stop(readFileSync(import.meta.filename, 'utf8').split('\n').filter((l, i) => i < 12).map(l => l.slice(3)).join('\n'), f === 'help' || f === 'h' ? 0 : 2)

const co = new rules.Checkout(ROOT), { pkgs, drawing, timed, pure, env } = rules.packages(co), host = rules.machine(co, env)
if (flags['no-gpu']) for (const p of pkgs.values()) p.tests = p.tests.filter(t => !drawing.has(t))
for (const p of pkgs.values()) p.gpu = p.tests.some(t => drawing.has(t))
const users = n => [...pkgs.values()].filter(p => p.deps.includes(n)).map(p => p.name)
// The other suites, each in a file of its own: tools/test/suite.mjs says what stands in them.
const suites = await every(), named = n => Object.keys(suites).filter(s => s === n || suites[s].file === n)
// What Windows cannot run, and why (docs/WINDOWS.md). There these run only by name, and the last line says that they did not run.
const UNIX = WIN ? { 'they steer a native game through a Unix socket': ['bare', 'hot-art', 'kinds', 'library', 'make', 'mcp', 'playtest', 'record', 'tiers', 'world'], 'the realm server needs the signals of Unix': ['line', 'realm', 'zones'], 'its test is made of fork and signals': ['net'] } : {}, here = s => !Object.values(UNIX).flat().includes(suites[s].file)
// Single tests: the realm server wants a folder that nobody else can read (`chmod 700`), and these open one; and what somebody said right before a connection was reset is still heard on Unix, while Windows throws it away.
const CLOSED = { 'realm (its folder needs the rights of Unix)': /^realm\.(a first start makes its folder|a server ends in the middle of a game|a player logs out everywhere|a visitor (comes in over UDP|whose WebSocket breaks)|a world (on its saving thread|with ids of its own)|an account comes in, is still|notes are written beside|somebody turned away is told|the same account twice|what (a world wishes|is saved counts)|when the server stops and begins again)/, 'ws (Windows forgets the last words before a reset)': /^ws\.(last words are heard behind|what somebody said before they went)/,
  'realm_data (it opens the folder of the realm server)': /^realm_data\.an account is kept out/, 'record (it plays through a program of somebody else, started as on Unix)': /^record\.a program that plays and never reads/,
  'bench_run (they end programs of others with the signals of Unix)': /^bench_run\.(a helper that the first round|a hostile program is left|an answer in JSON is refused|one line answers each turn|what thinking cost is added)/ }

if ((flags.import || flags.export) && !co.files) stop('without Git no pass is kept')
if (flags.import) {
  let r; try { r = store.unbundle(resolve(from, flags.import), host.name) } catch (e) { stop(`cannot read ${flags.import}: ${e.message}`) }
  if (!r) stop(`${flags.import} is damaged, or no file of --export`); console.log(`${r.n} passes taken in from ${r.from}${r.left ? `; ${r.left} count only on ${r.from}` : ''}`)
}
if (flags.quick) flags.changed = flags.quick === true ? 'HEAD' : flags.quick
const alone = !names.length && !flags.changed && !flags.fresh && !flags.list
/// Writes for --export what has passed of the content that is here now.
function hand() {
  const parts = [...pkgs.values()].filter(p => p.tests.length).map(p => ({ ...depends(p), what: p.dir, pure })); parts.push({ key: rules.ofShapes(co, pkgs, host).key, what: 'every case of engine/cast' })
  for (const s of Object.keys(suites)) if (!suites[s].never) parts.push({ key: rules.ofSuite(co, pkgs, host, suites[s].file, suites[s]).key, what: `suite ${s}` })
  const n = store.bundle(resolve(from, flags.export), host.name, parts); console.log(`${n} passes written to ${flags.export}`)
}
const deps = new Map(), depends = p => deps.get(p.name) ?? deps.set(p.name, rules.ofPackage(co, pkgs, host, p)).get(p.name)
if (alone && (flags.import || flags.export)) { if (flags.export) hand(); process.exit(0) }

// What to run.
let some = [...pkgs.values()].filter(p => p.tests.length), others = Object.keys(suites).filter(s => !suites[s].extra && here(s))
if (names.length && !names.includes('all')) {
  const known = n => named(n).length || pkgs.has(n.split('/').pop()) && (!n.includes('/') || pkgs.get(n.split('/').pop()).dir === n), odd = names.filter(n => !known(n))
  if (odd.length) stop(`no package or suite "${odd.join('", "')}". Suites: ${Object.keys(suites).join(', ')}, all`)
  others = names.flatMap(named); some = names.filter(n => pkgs.get(n.split('/').pop())?.tests.length || !named(n).length).map(n => pkgs.get(n.split('/').pop())); some = [...new Set(some)]   // a package and a suite may share a name
  const empty = some.filter(p => !p.tests.length); if (empty.length && !flags['no-gpu']) stop(`no tests in ${empty.map(p => p.dir).join(', ')}`); some = some.filter(p => p.tests.length)
} else if (names.includes('all')) others = Object.keys(suites).filter(here)
let whole = !names.length || names.includes('all')
if (flags.changed) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean)
  let base; for (const r of flags.changed === true ? ['origin/main', 'main'] : [flags.changed]) try { base ??= git('merge-base', 'HEAD', r)[0] } catch { }
  if (!base) stop(`cannot compare with ${flags.changed === true ? 'main' : flags.changed}`)
  const moved = [...git('diff', '--name-only', base), ...git('ls-files', '-o', '--exclude-standard')], all = moved.some(f => /^(package\.lock|workspace\.blood|tools\/(blood|test\.(sh|mjs)|test\/(rules|store|suite)\.mjs))$/.test(f))
  const near = closure([...pkgs.values()].filter(p => moved.some(f => f.startsWith(p.dir + '/') && !f.endsWith('.md'))).map(p => p.name), users)
  // An edit is followed by many more, so what uses the package waits for --changed.
  if (flags.quick) { whole = false; some = some.filter(p => moved.some(f => f.startsWith(p.dir + '/') && !f.endsWith('.md'))); others = others.filter(s => suites[s].quick && suites[s].of.some(o => o === '*' ? moved.length : near.has(o) || moved.some(f => f.startsWith(o)))) } else
  if (!all) { whole = false; some = some.filter(p => near.has(p.name)); others = others.filter(s => suites[s].of.some(o => o === '*' ? near.size || moved.some(f => f.startsWith('tools/')) : near.has(o) || moved.some(f => f.startsWith(o))) || moved.includes(`tools/test/suites/${suites[s].file}.mjs`)) }
  // Where nothing but games has changed, a suite can say what is left of it: only these games, or nothing. What it passes then is kept under a name of its own.
  if (!all && !flags.quick && moved.every(f => f.startsWith('games/'))) others = others.flatMap(n => {
    const s = suites[n], run = s.games?.([...near].filter(g => pkgs.get(g).dir.startsWith('games/')).sort()); if (!s.games || run === true) return [n]; if (!run) return []
    const more = run.filter(a => !s.run.includes(a)).join(' '), own = `${n} of ${more && more.length < 200 ? more : `less, ${rules.sha(...run).slice(0, 6)}`}`; suites[own] = { ...s, run }; return [own]
  })
}
// Suites that this system cannot run at all, by the reason that stands in their file.
const away = {}; others = others.filter(n => { const s = suites[n].system; if (!s || s[0] === process.platform) return true; (away[s[1]] ??= []).push(n); return false })
if (flags['no-gpu']) { others = others.filter(s => !suites[s].card || suites[s].bare); for (const s of others) if (suites[s].bare) Object.assign(suites[s], { run: suites[s].bare, card: false }) }
if (!some.length && !others.length && !Object.keys(away).length) { console.log('nothing to test'); process.exit(0) }

// What has passed before with the same content is not run again. `kept`: those passes. `spared`: the cases of `cast` that a normal run leaves to `--fresh` and to the next change of a character.
const kept = new Map(), left = Object.fromEntries(others.map(s => [s, suites[s]])); let spared = 0
if (some.length) left.list = { run: ['tools/blood', 'test', '--list'], of: ['*.blood'], db: 'check', reads: [], guess: 5, judge: listed, file: 'list' }
if (co.files) {
  for (const [n, s] of Object.entries(left)) if (!s.never) { s.dep = rules.ofSuite(co, pkgs, host, s.file, s); const p = !flags.fresh && store.get(s.dep.key).get(n); if (p) { kept.set(`suite ${n}`, p); delete left[n] } }
  for (const p of some) {
    p.dep = depends(p); const cast = p.tests.some(rules.spare); if (cast) p.dep.shapes = rules.ofShapes(co, pkgs, host).key; if (flags.fresh) continue
    const own = store.get(p.dep.key), free = store.get(p.dep.free), short = cast && !names.length ? store.get(p.dep.shapes) : new Map()
    p.todo = p.tests.filter(t => { const was = own.get(t) ?? (pure.has(t) ? free.get(t) : undefined); if (was) kept.set(t, was); else if (rules.spare(t) && short.has(t) || rules.rare(t) && !names.length) spared++; else return true; return false })
  }
}
const closed = {}; for (const p of some) { p.todo ??= p.tests; if (WIN) for (const [why, re] of Object.entries(CLOSED)) { const n = p.todo.length; p.todo = p.todo.filter(t => !re.test(t)); if (n > p.todo.length) closed[why] = n - p.todo.length } }
const asked = some; some = some.filter(p => p.todo.length); others = Object.keys(left).filter(n => n !== 'list')

// How many compilers: each keeps about four cores busy and takes up to 2 GB.
const memory = process.platform === 'darwin' ? totalmem() / 2 : freemem(), room = Math.max(1, Math.min(Math.floor(availableParallelism() / 4), Math.floor(memory / (3 * GB))))
const width = flags.jobs ? +flags.jobs : room; if (!(width >= 1)) stop('--jobs needs a number from 1')

// Deals the packages to `n` compilers by the time their tests take: longest first, to whoever has least. A package's tests run beside each other.
// A time is only replaced when it is far off, so that packages stay with the compiler that has built them before.
// What tests and suites took is kept for all checkouts of the machine, so that a new one deals as well as an old one.
const times = store.times()
const cost = p => { const t = p.todo.map(n => times[n] ?? (drawing.has(n) ? 2000 : 300)); return 500 + Math.max(...t, t.reduce((a, b) => a + b, 0) / 6) }
const blood = (how, tests) => ({ how, tests, run: ['tools/blood', ...how, ...tests.flatMap(t => ['-k', t])], judge: judged })
/// The tests of one call, in as many parts as the system takes: on Windows one package alone can have more names than a command line holds.
const parts = tests => { const out = [[]]; let n = 0; for (const t of tests) { const own = JSON.stringify(t).length + 4; if (WIN && n + own > 30000) { out.push([]); n = 0 } out.at(-1).push(t); n += own } return out }
function deal(list, n, label) {
  // Blood reports results at the end of the invocation. Give large suites separate logs and deadlines
  // even on a machine with room for only one compiler. Keep each package together.
  const groups = Math.max(n, Math.ceil(list.reduce((sum, p) => sum + p.todo.length, 0) / (WIN ? 200 : 550)))
  const lanes = Array.from({ length: Math.min(groups, list.length) }, () => ({ ms: 0, list: [] }))
  for (const p of list.toSorted((a, b) => cost(b) - cost(a) || (a.name < b.name ? -1 : 1))) { const l = lanes.reduce((a, b) => b.ms < a.ms ? b : a); l.ms += cost(p); l.list.push(p) }
  return lanes.flatMap((l, i) => parts(l.list.flatMap(p => p.todo)).map((tests, k, all) => ({ name: `${label}${i + 1}${all.length > 1 ? `-${k + 1}` : ''}`, tests, guess: 6 + l.ms / 1000 / all.length, says: l.list.map(p => p.name).join(' '),
    ...blood(rules.RELEASE, tests), card: tests.some(t => drawing.has(t)) })))
}
const opens = p => p.todo.some(t => drawing.has(t)), drawn = some.filter(opens), plain = some.filter(p => !opens(p)), lanes = width < 4 ? 1 : 2
const jobs = [...(width === 1 ? deal(some, 1, 'cpu') : [...deal(drawn, lanes, 'gpu'), ...deal(plain, drawn.length ? width - lanes : width, 'cpu')]), ...Object.entries(left).map(([name, s]) => ({ name, says: '', ...s, guess: (times[`suite ${name}`] ?? s.guess * 1000) / 1000 }))].sort((a, b) => b.guess - a.guess)
/// After how many minutes a job is stopped. Others may hold the graphics card.
const minutes = j => Math.max(j.limit ?? (j.tests ? 30 : 15), j.extra || j.card ? 40 : 0) * (WIN ? 2 : 1)  // with an empty store `size` and `styles` need over 15 minutes on Windows
/// What this system left out, and why.
const SYSTEM = { win32: 'Windows', darwin: 'macOS', linux: 'Linux' }[process.platform] ?? process.platform, out = [...Object.entries(away).map(([why, s]) => `${s.join(' ')} (${why})`), ...whole || flags.changed ? Object.entries(UNIX).map(([why, s]) => `${s.join(' ')} (${why})`) : [], ...Object.entries(closed).map(([why, n]) => `${n} test${n > 1 ? 's' : ''} of the package ${why}`), ...WIN && process.env.BONES_OVERLOAD !== '1' && others.includes('web-profile') ? ['1 case of the suite web-profile (it overloads the graphics card, see docs/WINDOWS.md)'] : []].join(', ')
/// What was not run, and since when that is known.
const before = () => {
  const t = [...kept.keys()].filter(k => !k.startsWith('suite ') || pkgs.has(k)).length, all = [...kept.values()], when = all.map(p => p.when).sort(), far = all.filter(p => p.where !== 'here'), day = w => new Date(w + 'Z').toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  return [all.length && `not run again: ${t} tests and ${all.length - t} suites that passed with the same content, ${day(when[0])}${when.at(-1) === when[0] ? '' : ` to ${day(when.at(-1))}`}${far.length ? `, ${far.length} of them on ${[...new Set(far.map(p => p.where))].join(' and ')}` : ''}`, spared && `${spared} long cases left to --fresh${some.some(p => p.dep?.shapes) ? ', or until a character changes' : ''}`, out && `NOT RUN on ${SYSTEM}: ${out}`].filter(Boolean).map(l => '; ' + l).join('')
}
if (flags.list) {
  for (const j of jobs) console.log(`${j.name}${flags.v ? ` (at most ${minutes(j)} minutes)` : ''}${j.tests ? `: ${j.tests.length} tests of ${j.says}` : ''}`)
  if (before()) console.log(before().slice(2)); process.exit(0)
}
if (!jobs.length) { if (flags.export) hand(); console.log(`ok: nothing to run${before()}; ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0) }
// Libraries that Git does not hold and that a package, or what it uses, is linked with. Blood refuses every test of such a package without them, also one that draws nothing, but only after
// half an hour of compiling. Some libraries are for one system alone. Here and not in rules.mjs, for a change of that file makes every kept pass worthless.
const own = WIN ? 'windows' : process.platform === 'darwin' ? 'macos-arm64' : 'linux', linked = new Map([...pkgs.values()].filter(p => p.links).map(p => [p.name, [...new Set([...readFileSync(`${p.dir}/package.blood`, 'utf8').matchAll(/"(third_party\/[\w.-]+\/([\w-]+))/g)].filter(m => m[2] === own).map(m => `${p.dir}/${m[1]}`))].filter(d => !existsSync(d))]))
const lacking = ps => [...closure(ps.map(p => p.name), n => pkgs.get(n)?.deps ?? [])].flatMap(n => linked.get(n) ?? []).sort(), lacks = lacking(some)
if (lacks.length) {
  const theirs = some.filter(p => lacking([p]).length), rest = some.filter(p => !theirs.includes(p)), few = theirs.slice(0, 8).map(p => p.name).join(' ') + (theirs.length > 8 ? ` and ${theirs.length - 8} more` : '')
  stop(`run tools/fetch-native.sh first: ${lacks.join(' and ')} ${lacks.length > 1 ? 'are' : 'is'} missing, and ${few} cannot be built without${rest.length ? `. What needs none of it: tools/test.sh ${rest.map(p => p.name).join(' ')}` : ''}`)
}
store.prune()

mkdirSync(OUT, { recursive: true }); const lock = join(OUT, 'running'), alive = p => { try { process.kill(p, 0); return true } catch { return false } }
try { const p = +readFileSync(lock, 'utf8'); if (p && alive(p)) stop(`process ${p} is testing in this checkout already`) } catch { }
writeFileSync(lock, `${process.pid}`); process.on('exit', () => rmSync(lock, { force: true }))

const read = j => { try { return readFileSync(j.log, 'utf8').replaceAll('\r\n', '\n') } catch { return '' } }, passed = new Set(), tail = (s, n) => s.trim().split('\n').slice(-n).map(l => l.slice(0, 300)).join('\n')
/// Whoever fails without a word has failed all the same.
const silent = j => `it ended with exit code ${j.code} and said nothing`
const again = [], late = [], loose = new Set(), home = new Map(asked.flatMap(p => p.tests.map(t => [t, p])))
/// Whether the files of a result are still those that its digest was made of. Asked when a job ends, for somebody may edit meanwhile.
const same = dep => { const now = new rules.Checkout(ROOT); return !!now.files && rules.pick(now, pkgs, dep.words).join('\n') === dep.files.join('\n') && co.still(dep.files) }
function keep(dep, what, passes) { if (!dep) return; if (same(dep)) store.add(dep.key, what, passes); else loose.add(what) }
/// What is wrong with a run of `blood test`, or ''. Every test must have been run and passed. What only took too long gets another run at the end.
function judged(j) {
  const s = read(j), { ran, bad, late: over, turns, ok, sure } = rules.results(s), wrong = []; for (const [t, now] of ran) { const was = times[t]; if (!over.has(t) && (was === undefined || Math.abs(now - was) > 500 && (now > was * 3 || now < was / 3))) times[t] = now }
  const slow = j.second || !sure ? [] : [...bad.keys()].filter(t => over.has(t) || timed.has(t)); for (const [t, why] of bad) if (!slow.includes(t)) wrong.push(`${t}\n    ${why}`)
  if (slow.length) again.push({ ...blood(j.how, slow), name: `${j.name}-again`, db: j.db ?? j.name, says: slow.join('; '), guess: 0, second: true })
  if (turns.size) queue.push({ ...blood(rules.TURNS, [...turns]), name: `${j.name}-vm`, db: WIN ? undefined : j.name, says: 'steps in turn', guess: 60 })
  const good = new Map(); for (const [t, ms] of ran) if (sure && !bad.has(t)) { passed.add(t); const p = home.get(t); if (p) (good.get(p) ?? good.set(p, new Map()).get(p)).set(t, { when: new Date().toISOString().slice(0, 16), where: 'here', ms }) }
  for (const [p, passes] of good) { keep(p.dep, p.dir, passes); if (p.dep?.shapes && same(p.dep)) store.add(p.dep.shapes, 'every case of engine/cast', [...passes].filter(([t]) => rules.spare(t))) }
  // The compiler leaves out a name it does not know without a word.
  const fine = bad.size ? sure : turns.size ? sure : !j.code && ok, lost = bad.size || !fine ? [] : j.tests.filter(t => !ran.has(t) && !turns.has(t)); if (lost.length) return `these did not run: ${lost.join('; ')}`
  return wrong.length ? wrong.join('\n') : fine ? '' : tail(s, 12) || silent(j)
}
/// The compiler's own list, against tests that were overlooked in rules.mjs. Names begin with their namespace, which two packages may share. It is kept only when none is missing anywhere.
function listed(j, s) {
  const want = [...s.matchAll(/^(.+) \(depth \d+, \w+\)( \w+)?$/gm)].map(m => m[1]), mine = new Set(asked.flatMap(p => [p.name, ...p.tests.map(t => t.split('.')[0])])), seen = new Set([...pkgs.values()].flatMap(p => p.tests)), lost = want.filter(n => !seen.has(n) && !(flags['no-gpu'] && drawing.has(n))), here = lost.filter(n => whole || mine.has(n.split('.')[0]))
  if (lost.length) j.dep = null
  return here.length ? `these tests did not run: ${here.join('; ')}` : j.code || !want.length ? tail(s, 12) || silent(j) : ''
}

const running = new Set()
/// Stops programs with everything they started; games and browsers lead process groups of their own.
function end(pids) {
  if (WIN) { for (const p of pids) try { execFileSync('taskkill', ['/T', '/F', '/PID', `${p}`], { stdio: 'ignore' }) } catch { } return }
  const kids = execFileSync('ps', ['-A', '-o', 'pid=,ppid='], { encoding: 'utf8' }).trim().split('\n').map(l => l.trim().split(/\s+/).map(Number))
  for (const p of closure(pids, p => kids.filter(k => k[1] === p).map(k => k[0]))) try { process.kill(p, 'SIGKILL') } catch { }
}
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { end([...running].map(j => j.pid)); process.exit(130) })
let failed = 0, slots = width + 2
/// A job waits while somebody measures, before its own time begins. It counts as running meanwhile, for the queue is done when nothing runs. What it starts is not asked again.
const run = async j => { running.add(j); await quiet(); return work(j) }
/// A suite in parts has a colon in its names, which no file of Windows may have.
const file = j => j.name.replace(/[^\w.-]+/g, '-').slice(0, 80)
/// The compiler loads every game that is there, those too that another test writes, breaks on purpose and takes away.
const GONE = /store_error: cannot read this file \(games\/(test_\w+_\d+|docs_\w+)\/|^\[load\] rejected \w+: .*\(games\/test_empty_\w+\//m
const work = j => new Promise(done => {
  j.log = join(OUT, `${file(j)}.log`); const fd = openSync(j.log, 'w'), at = j.at = Date.now()
  const p = spawn(j.run[0], j.run.slice(1), { env: { BONES_HEADLESS: '1', ...process.env, BONES_MEASURING: '1', BLOOD_DB: undefined, BONES_STORE: `test-${j.db ?? file(j)}`, BLOOD_NO_VERDICT_CACHE: '1' }, stdio: ['ignore', fd, fd], detached: true }); closeSync(fd); j.pid = p.pid; running.add(j)
  const timer = setTimeout(() => { j.late = true; end([p.pid]) }, minutes(j) * 60000)
  p.on('error', e => { j.code = 127; writeFileSync(j.log, String(e)) })
  p.on('close', code => {
    clearTimeout(timer); running.delete(j); j.code ??= code ?? 128; j.s = (Date.now() - at) / 1000
    // Other suites make games and take them away again. The compiler lists a folder first and reads it then, so it may miss one in between: that says nothing about anything.
    if (j.code && !j.late && (j.turns ?? 0) < 5 && GONE.test(read(j))) { queue.unshift({ ...j, turns: (j.turns ?? 0) + 1, code: undefined }); jobs.splice(jobs.indexOf(j), 1, queue[0]); if (flags.v) console.log(`turn ${j.name}: a game of another test went away or was broken while the compiler read it`); return done() }
    // 75: only what measures time was at fault. So is whoever was stopped.
    const slow = (j.late || j.code === 75 && !j.tests) && !j.second, why = j.late ? `stopped after ${Math.round(j.s)} s\n${tail(read(j), 12)}` : j.judge ? j.judge(j, read(j)) : j.code ? tail(read(j), 25) || silent(j) : ''
    if (slow) { again.push({ ...j, name: `${j.name}-again`, db: j.db ?? j.name, of: j.name, second: true, late: undefined, code: undefined }); if (flags.v) console.log(`slow ${j.name} ${j.s.toFixed(0)} s, once more at the end`) }
    else if (why) { failed++; console.log(`FAIL ${j.name}${j.second ? ', also alone' : ''} (all of it in build/test/${file(j)}.log)\n${why}`) }
    else {
      if (!j.tests) j.note ??= /^NOTE (.+)$/m.exec(read(j))?.[1]
      if (j.second) late.push(j.tests ? j.says : j.of)
      if (!j.tests && j.dep) keep(j.dep, `suite ${j.second ? j.of : j.name}`, [[j.second ? j.of : j.name, { when: new Date().toISOString().slice(0, 16), where: 'here', ms: Math.round(j.s * 1000) }]])
      if (flags.v) console.log(`ok   ${j.name} ${j.s.toFixed(0)} s${j.tests ? `, ${j.tests.length} tests of ${j.says}` : ''}`)
    }
    done()
  })
})
// Longest first, and never more than two that open a GPU: opening one takes the driver a third of a second, one program after the other,
// and dozens at once make browsers and games miss their time. The pictures of all demos wait until nothing else runs.
const queue = jobs.filter(j => !j.alone), busy = new Set(); let cards = 2, testing = width
await new Promise(done => {
  const next = () => {
    for (let k = 0; k < queue.length && slots;) {
      const j = queue[k]
      if (j.card && !cards || j.tests && !testing || busy.has(j.db)) { k++; continue }
      if (WIN && j.tests) j.db ??= ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'].find(d => !busy.has(d))
      queue.splice(k, 1); slots--; if (j.card) cards--; if (j.tests) testing--; if (j.db) busy.add(j.db)
      run(j).then(() => { slots++; busy.delete(j.db); if (j.card) cards++; if (j.tests) testing++; next() })
    }
    if (!queue.length && !running.size) done()
  }; next()
})
for (const j of jobs.filter(j => j.alone)) await run(j)
for (let j; (j = queue.shift() ?? again.shift());) { if (!jobs.includes(j)) jobs.push(j); await run(j) }

for (const j of jobs) if (!j.tests && !j.second && !j.late && !j.code) { const n = `suite ${j.name}`; times[n] = Math.round(times[n] ? (times[n] * 2 + j.s * 1000) / 3 : j.s * 1000) }
store.times(times); writeFileSync(join(OUT, 'jobs.json'), jobs.map(j => JSON.stringify({ job: j.name, from: j.at - t0, to: j.at - t0 + j.s * 1000, code: j.code, tests: j.tests?.length })).join('\n') + '\n')
if (some.length) {
  if (flags.v) console.log(`slowest: ${some.flatMap(p => p.todo).filter(n => times[n]).sort((a, b) => times[b] - times[a]).slice(0, 10).map(n => `${n} ${(times[n] / 1000).toFixed(1)} s`).join('; ')}`)
}
if (flags.export) hand()
const longest = jobs.reduce((a, b) => (b.s ?? 0) > (a.s ?? 0) ? b : a), notes = jobs.map(j => j.note).filter(Boolean)
console.log(`${failed ? `FAILED (${failed})` : 'ok'}: ${passed.size} of ${some.reduce((n, p) => n + p.todo.length, 0)} tests in ${some.length} packages, ${others.length} other suites${others.length ? ` (${others.join(' ')})` : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s, longest ${longest.name}${notes.length ? `; ${notes.join(', ')}` : ''}${late.length ? `; too slow beside the others, passed alone: ${late.join('; ')}` : ''}${loose.size ? `; passed, but not kept, for files changed meanwhile: ${[...loose].join(', ')}` : ''}${before()}`)
process.exit(failed ? 1 : 0)
