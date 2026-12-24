// node tools/profile-web.mjs GAME… [options]: plays web builds in Chrome and says, on one screen each, where the time went and what to try first.
//   --seconds N    how long to play after the start is over (10)       --size WxH   the page, in CSS pixels (1280x720)     --dpr N   pixels of the screen to one of the page (1)
//   --play TEXT    input, as for `tools/bones play`; --script FILE     --query A=B&C=D  settings of the game: BONES_QUALITY=2      --cold    as on a first visit: nothing cached
//   --json FILE    keeps the numbers; --compare FILE finds what got slower since (exit 1)      --trace FILE    for ui.perfetto.dev: page thread, zones, GPU and the browser side by side
//   --browser X    chrome, edge or a path, as CHROME does             --headed     in a window             --build     builds first, which otherwise happens only when there is no build
// GAME is a game in games/, played from build/web/GAME, or a folder with a web build. Several games run one after the other and end in a table. With files for several, FILE is written once for each, as FILE-GAME.
// Chrome may round GPU times to about 0.1 ms; this tool starts it with --enable-webgpu-developer-features, which gives them whole.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { basename, dirname, extname, join } from 'node:path'
import { measure, digest, report, table, trace, compare, keep, told } from './agent/profile-web.mjs'
import { busy, gpuBusy } from './agent/core.mjs'
import { find } from './browser.mjs'

const usage = why => { if (why) console.error(why); console.error(readFileSync(import.meta.filename, 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n')); process.exit(2) }
const o = {}, games = [], flags = ['cold', 'headed', 'build'], values = ['seconds', 'size', 'dpr', 'play', 'script', 'query', 'json', 'compare', 'trace', 'browser']
for (let i = 2; i < process.argv.length; i++) { const m = /^--([a-z]+)(?:=([^]*))?$/.exec(process.argv[i]); if (!m) { games.push(process.argv[i].replace(/\/$/, '')); continue } if (flags.includes(m[1])) o[m[1]] = true; else if (values.includes(m[1])) { o[m[1]] = m[2] ?? process.argv[++i]; if (o[m[1]] === undefined) usage(`--${m[1]} needs a value`) } else usage(m[1] === 'help' ? '' : `there is no --${m[1]}`) }
if (!games.length) usage('which game?')
const seconds = +(o.seconds ?? 10), dpr = +(o.dpr ?? 1); if (!(seconds >= 1 && seconds <= 600)) usage('--seconds goes from 1 to 600'); if (!(dpr > 0 && dpr <= 4)) usage('--dpr goes up to 4'); if (o.size && !/^\d{2,4}x\d{2,4}$/.test(o.size)) usage('--size looks like 1280x720')
if (o.browser) process.env.CHROME = find(o.browser)
const file = (f, g) => { if (games.length > 1) f = join(dirname(f), `${basename(f, extname(f))}-${basename(g)}${extname(f)}`); mkdirSync(dirname(f), { recursive: true }); return f }, rows = []; let bad = 0
for (const g of games) {
  const name = basename(g), dir = existsSync(join(g, 'game.wasm')) ? g : join('build/web', g)
  try {
    if (dir !== g && (o.build || !existsSync(join(dir, 'game.wasm')))) { console.error(`building ${g} for browsers`); execFileSync('tools/build-web.sh', [g], { stdio: ['ignore', 'ignore', 'inherit'] }) }
    const crowded = gpuBusy(), m = await measure(dir, { seconds, size: o.size, dpr, query: o.query, cold: o.cold, headed: o.headed, traced: !!o.trace, play: o.script ? readFileSync(o.script, 'utf8') : o.play }), d = digest(m); rows.push([name, d]); if (m.gpuErrors || m.errors.length) bad++
    console.log(report(d, name)); for (const n of [busy(), crowded].filter(Boolean)) console.log('note: ' + n)
    if (o.compare) { const r = compare(JSON.parse(readFileSync(file(o.compare, g), 'utf8')), d, !crowded, !busy()); console.log(r.text); bad += r.bad }
    if (o.trace) { const f = file(o.trace, g), t = told(m); writeFileSync(f, trace(m, name)); console.log(`trace: ${f}, open it in ui.perfetto.dev${t === null ? '' : `; on average a frame takes ${t.toFixed(2)} ms of the page thread by the browser's own count, ${d.page.avg.toFixed(2)} by this tool's`}`) }
    if (o.json) { const f = file(o.json, g); writeFileSync(f, JSON.stringify({ ...keep(d), game: name, digest: d, frames: m.frames })); console.log(`numbers: ${f}`) }
  } catch (e) { bad++; const why = e.refusal ? e.message : String(e.message ?? e).split('\n')[0]; rows.push([name, why.split('\n')[0]]); console.error(`${name}: ${why}`) }
  if (games.length > 1) console.log('')
}
if (games.length > 1) console.log(table(rows))
process.exit(bad ? 1 : 0)
