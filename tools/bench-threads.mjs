// node tools/bench-threads.mjs GAME "QUERY" [THREADS=1,4] [ROUNDS=3] [SETTLE=2] [MEASURE=3]: a browser game on one and on several threads, in turns.
// Prints frames per second and the time of the game's code in a frame (median and 95th percentile). Build the game first with tools/build-web.sh.
//   node tools/bench-threads.mjs starter      node tools/bench-threads.mjs same "SCENE=x"
import { existsSync } from 'node:fs'; import { join } from 'node:path'; import { launch, serve } from './browser.mjs'
const [game, query = '', list = '1,4', rounds = 3, settle = 2, measure = 3] = process.argv.slice(2), root = join(import.meta.dirname, '../build/web')
if (!game || !existsSync(join(root, game, 'game.wasm'))) { console.error('usage: node tools/bench-threads.mjs GAME "QUERY" [THREADS] [ROUNDS] [SETTLE] [MEASURE], after tools/build-web.sh GAME'); process.exit(2) }
const srv = await serve(root), out = {}, med = a => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * .95)]] }
for (let k = 0; k < +rounds; k++) for (const n of (k % 2 ? list.split(',').reverse() : list.split(','))) {
  const b = await launch(), p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage()
  await p.addInitScript(() => { const own = requestAnimationFrame; window.cost = []; window.requestAnimationFrame = f => own(t => { const a = performance.now(); f(t); cost.push([a, performance.now() - a]) }) })
  await p.goto(`${srv.home}${game}/?${query}&BONES_WORKER=0&BONES_THREADS=${n}`); await p.waitForFunction(() => window.bones?.frames > 3 && !window.bones.busy(), null, { timeout: 30000 }); await p.waitForTimeout(+settle * 1000)
  const r = await p.evaluate(async ms => { cost.length = 0; const f = bones.frames, t = performance.now(); await new Promise(r => setTimeout(r, ms)); const w = performance.now() - t; return { fps: (bones.frames - f) * 1000 / w, cost: cost.map(c => c[1]), threads: bones.threads(), errors: bones.errors() } }, +measure * 1000)
  const [m, q] = med(r.cost); (out[n] ??= []).push({ m, q, fps: r.fps, threads: r.threads, errors: r.errors }); await b.close()
}
for (const n in out) { const o = out[n], mid = f => med(o.map(f))[0]; console.log(`${game} ${query}, ${o[0].threads} thread${o[0].threads > 1 ? 's' : ''}: ${mid(x => x.fps).toFixed(0)} fps, code ${mid(x => x.m).toFixed(1)} ms a frame (95 %: ${mid(x => x.q).toFixed(1)}), rounds ${o.map(x => x.m.toFixed(1)).join(' ')}, ${o.reduce((a, x) => a + x.errors, 0)} GPU errors`) }
srv.close()
