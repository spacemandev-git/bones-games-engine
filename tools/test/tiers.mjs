// node tools/test/tiers.mjs [GAME…]: the same input gives the same game on every quality. Plays each game on Low, on High and on Ultra with one list of keys,
// draws, and compares what its state says ten times. An error of the graphics card fails it too, for a game that draws nothing has the same state as well. Builds what is not built; with NO_BUILD=1 it takes build/GAME as it is. Needs a graphics card.
import { Session } from '../agent/core.mjs'
import { build } from '../agent/build.mjs'
import { start, using, discard } from '../agent/link.mjs'
import { proof } from '../agent/playtest.mjs'

const games = process.argv.slice(2); if (!games.length) games.push('start_third', 'start_race', 'start_boat', 'start_tiles', 'show_isle', 'show_worlds')
const KEYS = [26, 4, 7, 22, 44, 8], TICKS = 360, PARTS = 10, ctx = { session: new Session('test-tiers') }
// Keys go down and up again by a rule of their own, so that every run has the same.
const events = []; let x = 7
for (let t = 5; t < TICKS - 30; t += 12) { x = (x * 1103515245 + 12345) % 2147483648; const code = KEYS[x % KEYS.length]; events.push({ t, kind: 1, code, x: 0, y: 0 }, { t: t + 6 + x % 20, kind: 2, code, x: 0, y: 0 }) }
events.sort((a, b) => a.t - b.t)

let bad = 0; const wrong = []
async function play(game, exe, tier) {
  const s = start(ctx.session, game, { exe, size: '320x180', paused: true, env: { BONES_QUALITY: `${tier}` } })
  try {
    return await using(s.r, async l => {
      const seen = []
      for (let i = 0; i < PARTS; i++) { const [from, to] = [i, i + 1].map(k => k * TICKS / PARTS); seen.push(proof(await l.play(events, to, { from, draw: 'last' }))) }
      const { gpuErrors } = await l.ask('state'); if (gpuErrors) wrong.push(`${game} on ${['low', '', 'high', 'ultra'][tier]}: ${gpuErrors} errors of the graphics card, its log names them`)
      return seen
    })
  } finally { discard(s.r) }
}
for (const g of games) {
  const exe = process.env.NO_BUILD ? `build/${g}` : await build(ctx, g, false), runs = await Promise.all([0, 2, 3].map(t => play(g, exe, t))), at = runs[0].findIndex((p, i) => runs.some(r => r[i] !== p))
  const still = new Set(runs[0]).size < 3
  if (at >= 0) { bad++; console.log(`${g}: another game on another quality by tick ${(at + 1) * TICKS / PARTS}\n${runs.map((r, i) => `  ${['low', 'high', 'ultra'][i]}: ${r[at].slice(0, 400)}`).join('\n')}`) }
  else if (still) { bad++; console.log(`${g}: nothing happened in it, so this says nothing`) } else console.log(`${g}: the same on low, high and ultra`)
}
for (const w of wrong) console.log(w)
process.exit(bad || wrong.length ? 1 : 0)
