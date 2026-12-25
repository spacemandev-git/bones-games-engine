// tools/test.sh [NAME…] [--changed[=REF]] [--no-gpu] [--jobs=N] [--list] [-v]: every test to run before a commit, side by side in one checkout.
//   NAME       a package (geo, engine/geo, games/fuzz) or a suite (check, lint, host, net, relay, rtc, workgroup, web-host, web-profile, graft, docs, tools, mcp, world, library, make, playtest, …); all of
//              them without one. Only by name: same (one simulation natively and in wasm), threads (several in a browser), graft-room (a guest gets the host's graft), native and web (tools/check-all.sh), and `all` for really everything
//   --changed  only what differs from main (or REF), committed or not, and the packages that depend on it
//   --no-gpu   leaves out what opens a graphics card or a browser          --jobs=N  compilers at once; without it as many as cores and memory allow
//   --list     says what would run; with -v also when it is stopped        -v        one line for every job, and the slowest tests
// Exit 0 when everything passed, 1 when something failed, 2 when it could not start. The whole output of every job is in build/test.
// `blood test engine/geo` runs geo's tests and those of everything that uses geo; here `geo` means its own, and every test runs once.
// Tests are built with optimisation: they then take a sixth of the time, which more than pays for the building, and still trap on overflow and bounds.
// The packages are dealt to a few compilers. Each has its own store (BLOOD_DB) in .blood/test, for two builds in one store cancel each other.
// On Windows the packages make many short lists and a store is slow to fill, so each compiler there takes the store that is free.
import './windows.mjs'
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync, openSync, closeSync } from 'node:fs'
import { availableParallelism, freemem, totalmem } from 'node:os'
import { join } from 'node:path'

// Windows: see tools/windows.mjs. A command line there holds 32,767 characters, so fewer tests go into one call.
const WIN = process.platform === 'win32', ROOT = join(import.meta.dirname, '..'), OUT = join(ROOT, 'build/test'), t0 = Date.now(), GB = 2 ** 30
process.chdir(ROOT)
const stop = (why, code = 2) => { console.error(why); process.exit(code) }
const flags = {}, names = []
for (const a of process.argv.slice(2)) { const m = /^--?([a-z-]+)(?:=(.+))?$/.exec(a); if (m) flags[m[1]] = m[2] ?? true; else names.push(a.replace(/\/$/, '')) }
for (const f of Object.keys(flags)) if (!['changed', 'no-gpu', 'jobs', 'list', 'v'].includes(f)) stop(readFileSync(import.meta.filename, 'utf8').split('\n').filter((l, i) => i < 10).map(l => l.slice(3)).join('\n'), f === 'help' || f === 'h' ? 0 : 2)

// The packages: their tests, what they need, and which of those open a GPU.
// A test inside a text, as in the template of a new organ, is none: long strings are left out.
const pkgs = new Map(), drawing = new Set(), files = (d, out = []) => { for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) { if (!/^(third_party|assets|node_modules)$/.test(e.name)) files(join(d, e.name), out) } else if (e.name.endsWith('.blood')) out.push(join(d, e.name)); return out }
for (const top of ['engine', 'organs', 'games', 'grafts', 'tools']) for (const d of existsSync(top) ? readdirSync(top) : []) {
  const dir = `${top}/${d}`; if (!existsSync(`${dir}/package.blood`)) continue
  const text = readFileSync(`${dir}/package.blood`, 'utf8'), name = /name:\s*"([^"]+)"/.exec(text)[1], tests = []
  for (const f of files(dir)) { const s = readFileSync(f, 'utf8').replace(/"""[^]*?"""/g, '""'), ns = /^namespace\s+([\w.]+)/m.exec(s)?.[1] ?? name; for (const m of s.matchAll(/^\s*test\s+"((?:[^"\\]|\\.)*)"/gm)) { const t = `${ns}.${m[1]}`; tests.push(t); if (/provide \{[^}]*rhi\.Host/.test(s.slice(m.index, s.indexOf('\n}', m.index)))) drawing.add(t) } }
  if (flags['no-gpu']) tests.splice(0, tests.length, ...tests.filter(t => !drawing.has(t)))
  pkgs.set(name, { name, dir, tests, deps: [...text.matchAll(/Dep \{[^}]*?name:\s*"([^"]+)"(?![^}]*source:\s*\.(?!Path))/g)].map(m => m[1]), gpu: tests.some(t => drawing.has(t)) })
}
const closure = (from, next) => { const all = new Set(from); for (const n of all) for (const m of next(n)) all.add(m); return all }
const users = n => [...pkgs.values()].filter(p => p.deps.includes(n)).map(p => p.name)

// The other suites. `of`: the packages and the start of the paths that they test. `card`: they open a GPU; `bare`: what they
// can do without one. `extra`: only by name. `alone`: after everything else.
const node = (f, ...a) => ['node', '--test', '--test-force-exit', `tools/agent/test/${f}.test.mjs`, ...a]
// Not every package under agent_demo: those two test the tools, which only these can break.
const played = ['tools/agent', 'engine/agent', 'engine/app', 'engine/rhi', 'games/agent_demo']
const guides = how => ['sh', '-c', `d=build/test/copy; rm -rf $d; mkdir -p $d; { git ls-files -coz --exclude-standard -- . ':!site' ':!*/assets/*'; printf '.blood/pkgs\\0'; } | tar cf - --null -T - | tar xf - -C $d &&
    { [ ! -d engine/rhi/third_party ] || cp -cR engine/rhi/third_party $d/engine/rhi/ 2>/dev/null || cp -Rl engine/rhi/third_party $d/engine/rhi/; } && node $d/tools/test/docs.mjs ${how}; r=$?; rm -rf $d; exit $r`]
const suites = {
  check: { run: ['tools/blood', 'check'], of: ['*'], guess: 6 },
  lint: { run: ['tools/blood', 'lint'], of: ['*'], guess: 8, judge: lint },
  host: { run: ['tools/test-host.sh'], of: ['engine/rhi', 'tools/test-host.sh'], guess: 13, card: true,
    bare: ['sh', '-c', 'tools/test-host.sh files && for c in link_lines odd_numbers no_gpu no_adapter not_drawn unopened; do build/host_test $c || exit 1; done'] },
  net: { run: ['tools/test/net.sh'], of: ['engine/rhi', 'tools/test/net'], guess: 1 },
  graft: { run: ['node', 'tools/test/graft.mjs'], of: ['graft', 'nerve', 'wasm', 'logic', 'graft_lab', 'graft_bad', 'grafts/', 'tools/graft.sh', 'tools/wasm-ld-graft.sh', 'tools/test/graft.mjs'], guess: 45, card: true, bare: ['node', 'tools/test/graft.mjs', '--no-web'] },
  relay: { run: ['sh', '-c', 'tools/blood build relay.main -o build/relay && exec node tools/test/relay.mjs'], of: ['relay', 'tools/test/relay.mjs'], guess: 11 },
  // A browser and a program of ours talk over WebRTC.
  rtc: { run: ['sh', '-c', 'tools/blood build rtc_echo.main -o build/rtc_echo && exec node tools/test/rtc.mjs'], of: ['rtc', 'p256', 'rtc_echo', 'ws', 'tools/browser.mjs', 'tools/test/rtc'], guess: 19, card: true },
  'world-data': { run: ['node', 'tools/test/world_data.mjs'], of: ['tools/record_check', 'tools/bench_models', 'docs/WORLD_DATA.md', 'docs/BENCH.md', 'docs/world_data.py', 'tools/test/world_data.mjs'], guess: 12 },
  record: { run: ['node', 'tools/test/record.mjs'], of: [...played, 'episode', 'record', 'record_check', 'show_neon', 'show_worlds', 'tools/test/record.mjs'], guess: 35, card: true },
  // Hundreds of players and some villains against a world server, all in Blood.
  realm: { run: ['tools/test/realm.sh'], of: ['swarm', 'realm', 'ws', 'net', 'tools/test/realm.sh'], guess: 18 },
  // One world in five processes: players cross its borders, first in peace, then while one zone after the other is killed. It measures time, so nothing runs beside it.
  zones: { run: ['sh', '-c', 'tools/test/zones.sh walk 48 25 && tools/test/zones.sh kill 48 45'], of: ['zones_demo', 'zones_walkers', 'realm', 'ws', 'net', 'tools/test/zones.sh'], guess: 95, alone: true },
  workgroup: { run: ['node', 'tools/test/workgroup.mjs'], of: ['*'], guess: 1 },
  'web-host': { run: ['node', 'tools/test-web-host.mjs'], of: ['engine/rhi', 'tools/browser.mjs', 'tools/test-web-host.mjs'], guess: 13, card: true },
  // The profiler for browsers against loads that are known. It measures time, so nothing runs beside it.
  'web-profile': { run: ['sh', '-c', 'BONES_THREADS=0 tools/build-web.sh render_demo && exec node tools/test/profile-web.mjs'], of: ['engine/rhi/web', 'engine/agent', 'tools/browser.mjs', 'tools/profile-web.mjs', 'tools/agent/profile', 'tools/test/profile-web.mjs'], guess: 45, card: true, alone: true },
  // Every starter in a browser without WebGPU: a merge without a clash can still give one a thing that WebGL2 does not have.
  webgl: { run: ['node', 'tools/test/webgl-starters.mjs'], of: ['engine/rhi', 'engine/wgsl', 'engine/gfx', 'engine/sky', 'engine/kit', 'games/start_', 'tools/browser.mjs', 'tools/test/webgl-starters.mjs'], guess: 400, extra: true, card: true },
  // It makes games and takes them away again, so it works in a copy, out of sight of the other compilers. Every step checks the whole
  // workspace anew: five minutes on a quiet machine, more than fifteen on a busy one.
  docs: { run: guides(''), of: ['*', 'docs/', 'skills/'], guess: 70, limit: 30, card: true, bare: guides('--no-draw') },
  tools: { run: node('tools', 'tools/agent/test/start.test.mjs', 'tools/agent/test/share.test.mjs', 'tools/agent/test/release.test.mjs'), of: ['*', 'README.md', '.github/'], guess: 15 },
  // The web site can be built: its page names every package, and what it is made of is there.
  site: { run: ['sh', '-c', 'o=build/site-test; rm -rf $o; tools/build-site.sh $o >$o.log 2>&1; r=$?; [ $r = 0 ] || cat $o.log; rm -rf $o; exit $r'], of: ['*', 'site/'], guess: 2 },
  mcp: { run: node('mcp'), of: [...played, 'games/starter', 'tools/bones', 'tools/browser.mjs', 'tools/build-web.sh'], guess: 45, card: true },
  world: { run: node('world'), of: ['tools/agent', 'start_world'], guess: 40 },
  // Sixteen players in one room by one link, through an HTTPS proxy: browsers and native games, late, hidden and gone. Then two people with real keys and a thumb.
  share: { run: ['sh', '-c', 'tools/blood build relay.main -o build/relay && tools/blood build start_party.main -o build/start_party && tools/build-web.sh start_party && node tools/net-share.mjs 16 && exec node tools/net-person.mjs'], of: ['lobby', 'net', 'rtc', 'start_party', 'relay', 'engine/rhi/web', 'tools/agent/share.mjs', 'tools/net-share.mjs', 'tools/net-person.mjs'], guess: 140, extra: true, card: true },
  // The game for the web site, by real keys, mouse and thumb: alone, by a link carried by hand and without any server, by one link for all, and with native games.
  dogfight: { run: ['sh', '-c', 'tools/blood build relay.main -o build/relay && tools/blood build dogfight.main -o build/dogfight && tools/build-web.sh dogfight && exec node tools/net-dogfight.mjs'], of: ['dogfight', 'lobby', 'net', 'rtc', 'relay', 'engine/rhi/web', 'tools/agent/share.mjs', 'tools/net-dogfight.mjs'], guess: 200, extra: true, card: true },
  // What a machine without a screen and a graphics card can do; then every kind of `bones new`, playtested as it is made.
  bare: { run: node('bare'), of: [...played, 'terrain_demo', 'town_demo', 'hotload', 'tools/dev.sh', 'tools/play.sh'], guess: 60 },
  kinds: { run: node('kinds'), of: [...played, 'engine/kit', 'games/start_'], guess: 170, extra: true },
  library: { run: node('library'), of: [...played, 'library/', 'games/studio'], guess: 40, card: true },
  make: { run: node('make'), of: [...played, 'games/studio'], guess: 40, card: true },
  font: { run: node('font'), of: ['letters', 'font_tool', 'assets_tool', 'tools/web-fonts.mjs', 'tools/pack.sh', 'tools/pack-assets.sh', 'tools/font-licences.mjs', 'tools/agent/font.mjs', 'tools/agent/cli.mjs'], guess: 5 },
  'hot-art': { run: ['node', 'tools/test/hot-art.mjs'], of: ['art', 'show_sprites', 'show_sprites_art', 'tools/test/hot-art.mjs'], guess: 15, card: true },
  // The same input, the same game, whatever the quality.
  tiers: { run: ['node', 'tools/test/tiers.mjs'], of: ['engine/app', 'engine/kit', 'engine/agent', 'show_isle', 'show_worlds', 'start_third', 'start_race', 'start_boat', 'start_tiles', 'tools/test/tiers.mjs'], guess: 60, card: true },
  snippets: { run: ['node', 'tools/recipes.mjs', '--check'], of: ['recipes', 'docs/RECIPES.md', 'tools/recipes.mjs'], guess: 1 },
  playtest: { run: node('playtest'), of: played, guess: 150, card: true },
  same: { run: ['tools/same.sh'], of: ['same', 'tools/same.sh'], guess: 60, extra: true },
  // The kits as browsers fetch them, against the sizes they had.
  size: { run: ['node', 'tools/test/size.mjs'], of: ['engine/', 'games/start', 'games/show_players', 'games/show_cast', 'tools/wasm', 'tools/build-web.sh', 'tools/test/size.mjs'], guess: 45 },
  // Games on several threads in browsers: the same bits, and every way back to one thread.
  threads: { run: ['sh', '-c', 'for g in same phys_demo; do tools/build-web.sh $g || exit 1; done; node tools/test-threads.mjs && exec node tools/test-web-threads.mjs'], of: ['par', 'engine/rhi/web', 'tools/wasm'], guess: 60, extra: true, card: true, alone: true },
  // A guest in Chromium without the host's graft: turned away, gets it through the relay, and plays the same bits.
  'graft-room': { run: ['sh', '-c', `tools/blood build relay.main -o build/relay && tools/blood build start_coop.main -o build/start_coop && BONES_THREADS=0 tools/build-web.sh start_coop && tools/graft.sh build gusty_night &&
    BONES_GRAFTS=$PWD/build/grafts/gusty_night.graft BONES_ASSETS=$PWD/games/start_coop/assets exec node tools/net-web.mjs start_coop 600 "80 10 2 1"`], of: ['start_coop', 'graft', 'net'], guess: 90, extra: true, card: true },
  native: { run: ['tools/check-all.sh', 'native'], of: [], guess: 200, extra: true, card: true, alone: true },
  web: { run: ['tools/check-all.sh', 'web'], of: [], guess: 201, extra: true, card: true, alone: true }
}

// What to run.
let some = [...pkgs.values()].filter(p => p.tests.length), others = Object.keys(suites).filter(s => !suites[s].extra)
if (names.length && !names.includes('all')) {
  const known = n => suites[n] || pkgs.has(n.split('/').pop()) && (!n.includes('/') || pkgs.get(n.split('/').pop()).dir === n), odd = names.filter(n => !known(n))
  if (odd.length) stop(`no package or suite "${odd.join('", "')}". Suites: ${Object.keys(suites).join(', ')}, all`)
  others = names.filter(n => suites[n]); some = names.filter(n => pkgs.get(n.split('/').pop())?.tests.length || !suites[n]).map(n => pkgs.get(n.split('/').pop())); some = [...new Set(some)]   // a package and a suite may share a name
  const empty = some.filter(p => !p.tests.length); if (empty.length && !flags['no-gpu']) stop(`no tests in ${empty.map(p => p.dir).join(', ')}`); some = some.filter(p => p.tests.length)
} else if (names.includes('all')) others = Object.keys(suites)
let whole = !names.length || names.includes('all')
if (flags.changed) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean)
  let base; for (const r of flags.changed === true ? ['origin/main', 'main'] : [flags.changed]) try { base ??= git('merge-base', 'HEAD', r)[0] } catch { }
  if (!base) stop(`cannot compare with ${flags.changed === true ? 'main' : flags.changed}`)
  const moved = [...git('diff', '--name-only', base), ...git('ls-files', '-o', '--exclude-standard')], all = moved.some(f => /^(package\.lock|workspace\.blood|tools\/(blood|test\.(sh|mjs)))$/.test(f))
  const near = closure([...pkgs.values()].filter(p => moved.some(f => f.startsWith(p.dir + '/') && !f.endsWith('.md'))).map(p => p.name), users)
  if (!all) { whole = false; some = some.filter(p => near.has(p.name)); others = others.filter(s => suites[s].of.some(o => o === '*' ? near.size || moved.some(f => f.startsWith('tools/')) : near.has(o) || moved.some(f => f.startsWith(o)))) }
}
if (flags['no-gpu']) { others = others.filter(s => !suites[s].card || suites[s].bare); for (const s of others) if (suites[s].bare) Object.assign(suites[s], { run: suites[s].bare, card: false }) }
if (!some.length && !others.length) { console.log('nothing to test'); process.exit(0) }

// How many compilers: each keeps about four cores busy and takes up to 2 GB.
const memory = process.platform === 'darwin' ? totalmem() / 2 : freemem(), room = Math.max(1, Math.min(Math.floor(availableParallelism() / 4), Math.floor(memory / (3 * GB))))
const width = flags.jobs ? +flags.jobs : room; if (!(width >= 1)) stop('--jobs needs a number from 1')

// Deals the packages to `n` compilers by the time their tests take: longest first, to whoever has least. A package's tests run beside each other.
// A time is only replaced when it is far off, so that packages stay with the compiler that has built them before.
const timesFile = join(OUT, 'times.json'); let times = {}; try { times = JSON.parse(readFileSync(timesFile, 'utf8')) } catch { }
const cost = p => { const t = p.tests.map(n => times[n] ?? (drawing.has(n) ? 2000 : 300)); return 500 + Math.max(...t, t.reduce((a, b) => a + b, 0) / 6) }
function deal(list, n, label) {
  // Blood reports results at the end of the invocation. Give large suites separate logs and deadlines
  // even on a machine with room for only one compiler. Keep each package together.
  const groups = Math.max(n, Math.ceil(list.reduce((sum, p) => sum + p.tests.length, 0) / (WIN ? 200 : 550)))
  const lanes = Array.from({ length: Math.min(groups, list.length) }, () => ({ ms: 0, list: [] }))
  for (const p of list.toSorted((a, b) => cost(b) - cost(a) || (a.name < b.name ? -1 : 1))) { const l = lanes.reduce((a, b) => b.ms < a.ms ? b : a); l.ms += cost(p); l.list.push(p) }
  return lanes.map((l, i) => { const tests = l.list.flatMap(p => p.tests); return { name: `${label}${i + 1}`, tests, guess: 6 + l.ms / 1000, says: l.list.map(p => p.name).join(' '),
    run: ['tools/blood', 'test', '--release', '--exact', '--timeout', '120', '--slowest', '9999', ...tests.flatMap(t => ['-k', t])], card: l.list.some(p => p.gpu), judge: judged } })
}
const drawn = some.filter(p => p.gpu), plain = some.filter(p => !p.gpu), lanes = width < 4 ? 1 : 2
const jobs = [...(width === 1 ? deal(some, 1, 'cpu') : [...deal(drawn, lanes, 'gpu'), ...deal(plain, drawn.length ? width - lanes : width, 'cpu')]), ...others.map(name => ({ name, says: '', ...suites[name] }))].sort((a, b) => b.guess - a.guess)
// The compiler's own list, against tests that were overlooked above.
if (some.length) jobs.push({ name: 'list', says: '', run: ['tools/blood', 'test', '--list'], guess: 5, judge: () => '' })
/// After how many minutes a job is stopped. Others may hold the graphics card.
const minutes = j => Math.max(j.limit ?? (j.tests ? 30 : 15), j.extra || j.card ? 40 : 0)
if (flags.list) { for (const j of jobs) console.log(`${j.name}${flags.v ? ` (at most ${minutes(j)} minutes)` : ''}${j.tests ? `: ${j.tests.length} tests of ${j.says}` : ''}`); process.exit(0) }

mkdirSync(OUT, { recursive: true }); const lock = join(OUT, 'running'), alive = p => { try { process.kill(p, 0); return true } catch { return false } }
try { const p = +readFileSync(lock, 'utf8'); if (p && alive(p)) stop(`process ${p} is testing in this checkout already`) } catch { }
writeFileSync(lock, `${process.pid}`); process.on('exit', () => rmSync(lock, { force: true }))

const read = j => { try { return readFileSync(j.log, 'utf8').replaceAll('\r\n', '\n') } catch { return '' } }, passed = new Set(), tail = (s, n) => s.trim().split('\n').slice(-n).map(l => l.slice(0, 300)).join('\n')
/// What is wrong with a run of `blood test`, or ''. Every test must have been run and passed.
function judged(j) {
  // A few tests pretend several threads and take their steps in turn, which only Blood's virtual machine can do. It refuses them here and names them, so they get a run of their own.
  const s = read(j), bad = [], ran = new Set(), turns = new Set([...s.matchAll(/^refused (.+): the test runs VM fibers .*--engine vm/gm)].map(m => m[1])); for (const m of s.matchAll(/^ *(\d+) ms  (.+)$/gm)) { const was = times[m[2]], now = +m[1]; if (was === undefined || Math.abs(now - was) > 500 && (now > was * 3 || now < was / 3)) times[m[2]] = now; ran.add(m[2]) }
  for (const b of s.split(/^(?=.+ \(depth \d+, \w+\) \w+$)/m).slice(1)) {
    const name = b.slice(0, b.indexOf(' (depth ')), body = b.slice(b.indexOf('\n') + 1).split(/^(?:ok )?listed=/m)[0].trim()
    if (/^pass\b/.test(body)) continue
    ran.delete(name); if (turns.has(name)) continue
    bad.push(`${name}\n    ${body.split('\n').filter(l => l.trim() && !/^\s*(#\d+ |backtrace:)/.test(l)).slice(0, 8).map(l => l.trim().slice(0, 300)).join('\n    ')}`)
  }
  for (const n of ran) passed.add(n)
  // The compiler leaves out a name it does not know without a word.
  const fine = turns.size ? !new RegExp(`refused=(?!${turns.size}$)`, 'm').test(s) && /^listed=.* failed=0 /m.test(s) : !j.code && /^ok listed=/m.test(s)
  if (turns.size) { const tests = [...turns]; queue.push({ name: `${j.name}-vm`, db: WIN ? undefined : j.name, says: 'steps in turn', tests, guess: 60, run: ['tools/blood', 'test', '--engine', 'vm', '--exact', '--timeout', '120', '--slowest', '9999', ...tests.flatMap(t => ['-k', t])], judge: judged }) }
  const lost = bad.length || !fine ? [] : j.tests.filter(t => !ran.has(t) && !turns.has(t)); if (lost.length) return `these did not run: ${lost.join('; ')}`
  return bad.length ? bad.join('\n') : fine ? '' : tail(s, 12)
}
/// Lint exits with 1 for advice too. A finding is an error when it says so; the rest is counted.
function lint(j) { const s = read(j).split('\n').filter(l => /: (error|warning|advice) lint\[/.test(l) && !l.includes('.blood/pkgs')), bad = s.filter(l => /: error lint\[/.test(l)); j.note = `${s.length} lint findings`; return bad.length ? bad.slice(0, 10).join('\n') : j.code > 1 || j.code && !s.length ? tail(read(j), 12) : '' }

const running = new Set()
/// Stops programs with everything they started; games and browsers lead process groups of their own.
function end(pids) {
  if (WIN) { for (const p of pids) try { execFileSync('taskkill', ['/T', '/F', '/PID', `${p}`], { stdio: 'ignore' }) } catch { } return }
  const kids = execFileSync('ps', ['-A', '-o', 'pid=,ppid='], { encoding: 'utf8' }).trim().split('\n').map(l => l.trim().split(/\s+/).map(Number))
  for (const p of closure(pids, p => kids.filter(k => k[1] === p).map(k => k[0]))) try { process.kill(p, 'SIGKILL') } catch { }
}
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { end([...running].map(j => j.pid)); process.exit(130) })
let failed = 0, slots = width + 2
const run = j => new Promise(done => {
  j.log = join(OUT, `${j.name}.log`); const fd = openSync(j.log, 'w'), at = Date.now()
  const p = spawn(j.run[0], j.run.slice(1), { env: { BONES_HEADLESS: '1', ...process.env, BLOOD_DB: join(ROOT, '.blood/test', j.db ?? j.name), BLOOD_NO_VERDICT_CACHE: '1' }, stdio: ['ignore', fd, fd], detached: true }); closeSync(fd); j.pid = p.pid; running.add(j)
  const timer = setTimeout(() => { j.late = true; end([p.pid]) }, minutes(j) * 60000)
  p.on('error', e => { j.code = 127; writeFileSync(j.log, String(e)) })
  p.on('close', code => {
    clearTimeout(timer); running.delete(j); j.code ??= code ?? 128; j.s = (Date.now() - at) / 1000
    const why = j.late ? `stopped after ${Math.round(j.s)} s\n${tail(read(j), 12)}` : j.judge ? j.judge(j) : j.code ? tail(read(j), 25) : ''
    if (why) { failed++; console.log(`FAIL ${j.name} (all of it in build/test/${j.name}.log)\n${why}`) } else if (flags.v) console.log(`ok   ${j.name} ${j.s.toFixed(0)} s${j.tests ? `, ${j.tests.length} tests of ${j.says}` : ''}`)
    done()
  })
})
// Longest first, and never more than two that open a GPU: opening one takes the driver a third of a second, one program after the other,
// and dozens at once make browsers and games miss their time. The pictures of all demos wait until nothing else runs.
const queue = jobs.filter(j => !j.alone); let cards = 2, testing = width
await new Promise(done => {
  const next = () => {
    for (let k = 0; k < queue.length && slots;) {
      const j = queue[k]
      if (j.card && !cards || j.tests && !testing) { k++; continue }
      if (WIN && j.tests) j.db ??= ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'].find(d => ![...running].some(r => r.db === d))
      queue.splice(k, 1); slots--; if (j.card) cards--; if (j.tests) testing--
      run(j).then(() => { slots++; if (j.card) cards++; if (j.tests) testing++; next() })
    }
    if (!queue.length && !running.size) done()
  }; next()
})
for (const j of jobs.filter(j => j.alone)) await run(j)

if (some.length) {
  const list = jobs.find(j => j.name === 'list'), want = [...read(list).matchAll(/^(.+) \(depth \d+, \w+\) \w+$/gm)].map(m => m[1]), mine = new Set(some.map(p => p.name)), asked = new Set(jobs.flatMap(j => j.tests ?? []))
  const lost = want.filter(n => (whole || mine.has(n.split('.')[0])) && !asked.has(n) && !(flags['no-gpu'] && drawing.has(n))); if (lost.length || !want.length) { failed++; console.log(want.length ? `FAIL these tests did not run: ${lost.join('; ')}` : `FAIL list\n${tail(read(list), 12)}`) }
  writeFileSync(timesFile, JSON.stringify(times))
  if (flags.v) console.log(`slowest: ${[...asked].filter(n => times[n]).sort((a, b) => times[b] - times[a]).slice(0, 10).map(n => `${n} ${(times[n] / 1000).toFixed(1)} s`).join('; ')}`)
}
const longest = jobs.reduce((a, b) => (b.s ?? 0) > (a.s ?? 0) ? b : a), notes = jobs.map(j => j.note).filter(Boolean)
console.log(`${failed ? `FAILED (${failed})` : 'ok'}: ${passed.size} of ${jobs.reduce((n, j) => n + (j.tests?.length ?? 0), 0)} tests in ${some.length} packages, ${others.length} other suites${others.length ? ` (${others.join(' ')})` : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s, longest ${longest.name}${notes.length ? `; ${notes.join(', ')}` : ''}`)
process.exit(failed ? 1 : 0)
