// node tools/test/record.mjs: records a little of a game with the command of docs/WORLD_DATA.md, checks it, plays it again and compares.
// And the same keys give the same game, whether every picture is drawn, the last one or none.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { Session } from '../agent/core.mjs'
import { build } from '../agent/build.mjs'
import { start, using, discard } from '../agent/link.mjs'
import { proof } from '../agent/playtest.mjs'
const out = 'build/test/record', again = 'build/test/record_again', t0 = Date.now()
const clean = () => { for (const d of [out, again]) rmSync(d, { recursive: true, force: true }) }
function run(...args) {
  const r = spawnSync('tools/bones', ['record', ...args], { encoding: 'utf8', timeout: 240000 }), text = r.stdout + r.stderr
  if (r.status !== 0) { console.error(`tools/bones record ${args.join(' ')} ended with ${r.status ?? r.signal}:\n${text.slice(-3000)}`); clean(); process.exit(1) }
  return text
}
const fail = why => { console.error(why); clean(); process.exit(1) }
// A trainer as engine/episode/README.md writes it is killed in the middle: its game must go too.
async function orphan() {
  const code = /```python\n(import json[^]*?class Live[^]*?)```/.exec(readFileSync('engine/episode/README.md', 'utf8'))[1]
  const p = spawn('python3', ['-u', '-c', `${code}\ng = Live("build/record-show_worlds", 1, 7)\ng.step("1:26:0:0")\nprint(g.game.pid)\ntime.sleep(60)`], { env: { ...process.env, BONES_ASSETS: 'games/show_worlds/assets' }, stdio: ['ignore', 'pipe', 'inherit'] })
  const pid = await new Promise(done => { p.stdout.once('data', d => done(Number(d))); p.once('exit', () => done(0)) })
  if (!pid) fail('the trainer of engine/episode/README.md does not run')
  const alive = () => { try { return !/^State:\s+Z/m.test(readFileSync(`/proc/${pid}/status`, 'utf8')) } catch { return existsSync('/proc') ? false : spawnSync('kill', ['-0', `${pid}`]).status === 0 } }
  if (!alive()) fail('the game ended before its trainer')
  p.kill('SIGKILL')
  for (const t = Date.now(); alive() && Date.now() - t < 45000;) await new Promise(r => setTimeout(r, 50))
  if (alive()) { process.kill(pid, 'SIGKILL'); fail('the trainer was killed, and its game still runs after 45 s') }
}
/// Plays `keys` (from tick, to tick, code) for `ticks` ticks.
async function drawn(game, what, keys, ticks) {
  const ctx = { session: new Session('test-drawn') }, exe = await build(ctx, game, false), ev = keys.flatMap(([a, b, code]) => [[a, 1], [b, 2]].map(([t, kind]) => ({ t, kind, code, x: 0, y: 0 }))), ends = []
  for (const draw of ['all', 'last', 'none']) {
    const s = start(ctx.session, game, { exe, size: '320x180', paused: true })
    // In pieces, so that `last` draws some.
    try { ends.push(await using(s.r, async l => { let r; for (let t = 0; t < ticks; t += 60) r = await l.play(ev, t + 60, { from: t, draw }); return proof(r) + r.heading })) } finally { discard(s.r) }
  }
  if (new Set(ends).size > 1) fail(`${game}, ${what}: with every picture drawn, the last one or none it ends differently:\n${ends.join('\n')}`)
}
clean()
run('show_worlds', '--episodes', '2', '--length', '2', '--size', '128x128', '--layers', 'rgb,depth,ids,classes,normals,flow', '--jobs', '2', '--out', out)
const list = d => readFileSync(`${d}/episodes.jsonl`, 'utf8').trim().split('\n').map(l => JSON.parse(l)).sort((a, b) => a.id < b.id ? -1 : 1)
const first = list(out)
if (first.length !== 2 || first.some(e => e.frames < 20)) fail(`not two whole episodes: ${JSON.stringify(first.map(e => [e.id, e.frames]))}`)
run('--again', out, '--out', again)
const second = list(again), last = e => JSON.stringify(e.hash)
for (const [i, e] of first.entries()) if (!second[i] || second[i].id !== e.id || last(second[i]) !== last(e)) fail(`${e.id} went another way when it was played again`)
await orphan()
const said = run('--check', out, '--with', again)
if (!/no fault/.test(said)) fail(said)
// Without pictures nothing is drawn, and the cameras must be the same all the same: `--check --with` compares them.
const frames = first.reduce((n, e) => n + e.frames, 0)
clean()
run('start_third', '--episodes', '1', '--length', '2', '--size', '128x128', '--layers', 'none', '--jobs', '1', '--out', out)
run('--again', out, '--layers', 'rgb', '--out', again)
const cameras = new Set(readFileSync(`${out}/${list(out)[0].shard}`, 'latin1').match(/"camera":\{"pos":\[[^\]]*\]/g))
if (cameras.size < 10) fail('without pictures the camera stands still')
const blind = run('--check', out, '--with', again)
if (!/no fault/.test(blind)) fail(blind)
// Several views in one picture: what is on the screen comes back, and layers, which are of one view, are refused with the reason.
clean()
run('start_split', '--episodes', '1', '--length', '2', '--size', '128x128', '--layers', 'rgb', '--jobs', '1', '--out', out)
const views = run('--check', out)
if (!/no fault/.test(views) || list(out)[0].frames < 20) fail(`start_split: ${list(out)[0].frames} pictures\n${views}`)
clean()
const no = spawnSync('tools/bones', ['record', 'start_split', '--episodes', '1', '--length', '2', '--size', '128x128', '--layers', 'rgb,depth', '--jobs', '1', '--out', out], { encoding: 'utf8', timeout: 240000 })
if (no.status === 0 || !/several views/.test(no.stdout + no.stderr)) fail(`start_split gave depth for several views, or no reason why not:\n${(no.stdout + no.stderr).slice(-600)}`)
await drawn('show_worlds', 'nobody plays', [], 960)
const F = 9, W = 26, ENTER = 40
await drawn('show_worlds', 'on from a future', [[10, 14, F], [100, 110, W], [140, 144, ENTER]], 360)
console.log(`ok: ${frames} pictures recorded, played again and checked in ${((Date.now() - t0) / 1000).toFixed(0)} s\n${said.trim()}`)
clean()
process.exit(0)
