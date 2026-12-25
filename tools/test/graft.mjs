// node tools/test/graft.mjs [--no-web | --files]: compiled grafts give the same results natively and in Chromium, plain, saved and loaded, rolled back
// every tick and replaced while they run; and a graft that misbehaves is let go of with a sentence that says why, while the game goes on.
// Last, what a browser asks for when a graft gives its files strange names; --files does only that.
import { execFile, execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { createServer } from 'node:http'; import { join } from 'node:path'
process.chdir(join(import.meta.dirname, '../..')); mkdirSync('build/web/graft_lab', { recursive: true }); mkdirSync('build/graft', { recursive: true })
const run = (cmd, ...a) => { try { return execFileSync(cmd, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }) } catch (e) { console.error(`${cmd} ${a.join(' ')}\n${e.stdout}${e.stderr}`); process.exit(1) } }
const web = !process.argv.includes('--no-web'), good = ['ghost_wolf', 'moon_harvest'], HOWS = ['plain', 'saved and loaded', 'rolled back every tick', 'replaced half way']
// What the bad graft hears, and what must be said of it.
const BAD = { loop: 'ran out of time', eat: 'ran out of ', deep: 'has too many calls inside each other', past: 'read past the end of a list or text (tick 6, on Killed', zero: 'divided by zero', count: 'counted past the largest number', assert: 'failed an `assert`', flood: 'ran out of time',
  unknown: 'spawns a `dragon`, and no kind has that name', nan: '', junk: 'without saying `kind`', secret: 'asked for `open_file`, which its graft.toml does not name', huge: 'ran out of time' }
run('tools/blood', 'build', 'graft_lab.main', '-o', 'build/graft/lab')
process.env.BONES_THREADS = '0'; if (web) run('tools/build-web.sh', 'graft_lab')
const print = g => /print \w+/.exec(run('tools/graft.sh', 'build', g))[0], first = print(good[0]); for (const g of [good[1], 'games/graft_bad']) print(g)
const jobs = process.argv.includes('--files') ? [] : [...good.flatMap(g => HOWS.map((_, how) => [g, how, 900, ''])), ...Object.keys(BAD).map(w => ['graft_bad', 0, 30, w])], lines = s => s.trim().split('\n')
const native = jobs.map(([g, how, n, w]) => lines(run('build/graft/lab', `build/grafts/${g}.graft`, `${how}`, `${n}`, w)))
let bad = 0; const say = (ok, name, why = '') => { bad += !ok; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !why ? '' : ': ' + why}`) }
say(print(good[0]) === first, 'the same source gives the same graft')
{ // Also for somebody else: in another folder, with a game of their own beside it and a store that remembers other things.
  // Each copy has a compiler store of its own, which goes away with it. Blood wants it outside of every checkout.
  const stores = mkdtempSync(join(tmpdir(), 'bones-twins-'))
  const sh = (at, c) => new Promise(r => execFile('sh', ['-c', c], { cwd: at, env: { ...process.env, BLOOD_DB: join(stores, at.replaceAll('/', '-')), BONES_TOOLS_READY: '1' }, maxBuffer: 1 << 26 }, (e, o, x) => r(e ? `failed: ${o}${x}` : o))), g = 'gusty_night'
  const prints = await Promise.all([['b', ''], [process.platform === 'win32' ? 'a_longer_name' : 'somebody_with_a_far_longer_name', 'mine']].map(async ([n, game]) => {
    const to = `build/test/twins/${n}`; rmSync(to, { recursive: true, force: true }); mkdirSync(`${to}/build`, { recursive: true })
    let out = await sh('.', `git ls-files -coz --exclude-standard -- engine games organs grafts tools package.lock workspace.blood ':!*/assets/*' | tar cf - --null -T - | tar xf - -C ${to} && cp build/graft_tool ${to}/build/`)
    if (game) { mkdirSync(`${to}/games/${game}`); writeFileSync(`${to}/games/${game}/package.blood`, `Package {\n    name: "${game}"\n    src: "."\n}\n`); writeFileSync(`${to}/games/${game}/${game}.blood`, `namespace ${game}\npub fn one() -> u32 { 1 }\n`); out += await sh(to, `tools/blood check ${game}`) }
    out += await sh(to, `tools/graft.sh build ${g}`); const p = /print \w+/.exec(out)?.[0] ?? out.slice(-400); rmSync(to, { recursive: true, force: true }); return p
  }))
  rmSync(stores, { recursive: true, force: true }); const here = print(g); say(prints.every(p => p === here), 'the same source gives the same graft in other folders', `${here}, and there ${prints.join(' and ')}`)
}
 const apart = (a, b) => { const i = a.findIndex((l, k) => l !== b[k]); return i >= 0 ? `"${a[i]}" and "${b[i]}"` : a.length === b.length ? '' : 'more lines' }
jobs.forEach(([g, how, , w], i) => {
  const no = native[i].filter(l => l.startsWith('Graft rejected')), last = native[i].filter(l => /^\d+ \d+$/.test(l))
  if (w) return say(BAD[w] ? no.length === 1 && no[0].includes(BAD[w]) && last.length === 3 : !no.length, `a graft that misbehaves: ${w}`, no.join() || 'nothing was said')
  say(!no.length && new Set(last.map(l => l.split(' ')[1])).size === 90, `${g}, ${HOWS[how]}: 90 hashes`, no.join() || 'a hash came twice')
  if (how === 1 || how === 2) { const d = apart(native[i], native[i - how]); say(!d, `${g}, ${HOWS[how]}: as if nothing had been`, d) }
})
if (web) {
  const { launch } = await import('../browser.mjs')
  const srv = createServer((q, r) => { const f = { '/game.wasm': ['build/web/graft_lab/game.wasm', 'application/wasm'] }[q.url] ?? (/^\/\w+\.graft$/.test(q.url) ? [`build/grafts${q.url}`, 'application/octet-stream'] : 0); r.setHeader('content-type', f ? f[1] : 'text/html'); r.end(f ? readFileSync(f[0]) : '<!doctype html><title>grafts</title>') }).listen(0, '127.0.0.1')
  await new Promise(r => srv.once('listening', r)); const b = await launch(), p = await b.newPage(); await p.goto(`http://127.0.0.1:${srv.address().port}/`)
  const got = await p.evaluate(async jobs => {
    const m = await WebAssembly.compileStreaming(fetch('/game.wasm')), none = {}, out = []
    for (const i of WebAssembly.Module.imports(m)) (none[i.module] ??= {})[i.name] = () => { throw Error(`${i.name} is not there`) }
    const X = (await WebAssembly.instantiate(m, none)).exports, files = {}
    for (const [g, how, n, w] of jobs) {
      const bytes = files[g] ??= new Uint8Array(await (await fetch(`/${g}.graft`)).arrayBuffer()), h = X.lab_new(), t = performance.now(); for (const c of bytes) X.lab_put(h, 0, c); for (const c of new TextEncoder().encode(w)) X.lab_put(h, 1, c)
      const count = X.lab_run(h, how, n), l = []; for (let k = 0; k < count; k++) { const s = []; for (let i = 0, c; (c = X.lab_at(h, k, i)); i++) s.push(c); l.push(new TextDecoder().decode(new Uint8Array(s))) }
      X.lab_drop(h); out.push([l, performance.now() - t])
    }
    return out
  }, jobs)
  jobs.forEach(([g, how, , w], i) => { const d = apart(native[i], got[i][0]); say(!d, `${g}, ${w || HOWS[how]}: the same in Chromium, ${(got[i][1] / jobs[i][2]).toFixed(3)} ms a tick`, d) })
  // The shelf itself on the real host.js, in a page of its own: whatever a graft adds to and its scenes name, the browser asks
  // for nothing outside the game's folder. Every request is answered with a file, so that one that got out would show.
  const TRY = ['\t/\t/other.test/x', ' /\t/other.test/x', ' //other.test/x', '%2e%2e/%2e%2e/other/x', '.\t./.\t./other/x', ' /other/x', '\n/other/x', '../../other/x', '/other/x', '\\\\other.test\\x', 'http://other.test/x', 'ht\ntp://other.test/x', 'ok.txt?to=x', 'aux.txt', 'ok.txt']
  const home = 'https://game.test/a/play/', q = await (await b.newContext({ serviceWorkers: 'block' })).newPage(), asked = [], wrong = [], own = { 'grafts/list.txt': 'ghost_wolf.graft', 'grafts/ghost_wolf.graft': readFileSync('build/grafts/ghost_wolf.graft') }
  await q.route('**/*', r => { const u = r.request().url().split(/\?(?:BONES|v=)/)[0]; if (/^(blob|data):/.test(u)) return r.continue(); asked.push(u); const n = u.startsWith(home) ? u.slice(home.length) || 'index.html' : ''; const type = n.endsWith('.html') ? 'text/html' : n.endsWith('.js') ? 'text/javascript' : n.endsWith('.wasm') ? 'application/wasm' : 'text/plain'
    return r.fulfill({ contentType: type, body: own[n] ?? (/^(index\.html|\w+\.js|game\.wasm)$/.test(n) ? readFileSync(join('build/web/graft_lab', n)) : 'x') }) })
  const dead = new Promise((_, no) => { q.on('pageerror', e => no(e)); q.on('crash', () => no(Error('the page crashed'))) })
  const through = Promise.race([dead, q.waitForEvent('console', { predicate: m => m.text().includes('lab: asked for all'), timeout: 240000 })]).then(() => '', e => [...wrong, e.message].join(' ')); q.on('console', m => wrong.push(m.text())); await q.goto(`${home}?${new URLSearchParams({ BONES_TRY: TRY.join('|') })}`)
  const late = await through; await new Promise(r => setTimeout(r, 500)); const out = asked.filter(u => !u.startsWith(home) || !/^(|[\w.]+|grafts\/[\w.]+)$/.test(u.slice(home.length))), kept = asked.filter(u => u === `${home}ok.txt`).length
  say(!late && !out.length && kept === 1, 'files of a graft: the browser asks for nothing outside the game', late || out.map(u => JSON.stringify(u)).join() || `ok.txt was asked for ${kept} times, not once`)
  await b.close(); srv.close()
}
rmSync('build/grafts/graft_bad.graft'); process.exit(bad ? 1 : 0)
