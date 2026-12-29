// What a script can notice of a game that is dull: nobody can lose, nothing happens, a press has no answer, no reason for another round.
// Never a fault: a puzzle may leave out the danger, a garden the clock. `playtest` adds these lines once the goals are reached; the rules they come from: `bones guide play`.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, busy } from './core.mjs'
import { keyName } from './script.mjs'
import { Lab, Run } from './lab.mjs'

const secs = t => (t / 60).toFixed(t < 600 ? 1 : 0) + ' s', STEP = 30
/// Game time that somebody who does nothing is watched for, and how long nothing may happen to one, in ticks.
export const IDLE = 180 * 60, QUIET = 30 * 60, SHORT = 25 * 60
/// What a game made to be heard or seen so far: how often each sound, blow and effect was called. Steps are the player's own.
const calls = s => Object.entries(s.cues ?? {}).filter(([n]) => !/step|foot/i.test(n)).reduce((n, [, c]) => n + c[0], 0)
const lost = s => /(, lost|, 0 stars)$/.test(s.notes?.['last round'] ?? ''), ended = s => s.notes?.['last round']
const places = s => JSON.stringify([s.player?.slice(0, 3).map(x => x?.toFixed(1)), Object.values(s.markers ?? {}).map(m => m.slice(0, 3).map(x => x?.toFixed(1)))])

/// Reads one run in which nobody touches a key: [{ t, s }] → { over, lost, first }: when a round ended, whether it was lost, when something first happened to the player.
export function alone(seen) {
  const from = seen[0], first = seen.find(x => calls(x.s) > calls(from.s) || places(x.s) !== places(from.s) || ended(x.s) !== ended(from.s)), over = seen.find(x => ended(x.s) !== ended(from.s))
  // A clock alone: the first thing that happens is the end.
  return { over: over && over.t - from.t, lost: !!over && lost(over.s), first: first && first.t - from.t, clock: !!over && first === over }
}
/// The longest time without an answer of the game in the best run: [from, to] in ticks.
export function gap(seen) {
  let from = seen[0]?.t ?? 0, best = [from, from], n = calls(seen[0]?.s ?? {}); for (const { t, s } of seen) if (calls(s) !== n) { n = calls(s); if (t - from > best[1] - best[0]) best = [from, t]; from = t }
  const end = seen.at(-1)?.t ?? from; return end - from > best[1] - best[0] ? [from, end] : best
}
/// The keys that do something and are neither heard nor seen to: no sound, blow or effect that would not have come without them. `best` is the key that walks: some work only on the way.
export const mute = (controls, movers, idle, best) => { const louder = (seen, than) => seen?.some((s, i) => i < than.length && calls(s) > calls(than[i])); return controls.filter(c => c.alive && !NOT.test(c.name) && !movers.includes(c) && Math.abs(c.turn ?? 0) < 0.002 && !louder(c.seen, idle) && !(best && louder(c.both?.slice(0, 7), best.seen))) }
const NOT = /^(forward|back|left|right|up|down)$|again|restart|reset|pause/i
/// Rounds that were lost on the way to the win.
export const defeats = seen => seen.filter((x, i) => i && ended(x.s) !== ended(seen[i - 1].s) && lost(x.s)).length
/// What only the sources tell: is a number kept between visits, is there chance?
export function kept(text) { return { best: /\blogic\.save\(|\bstore\.|\bsave_state\b/.test(text), luck: /\bRng\b|\bk\.seed\b|\bseed\.Seed\b|\brule\.(Deck|Offer|Spoil)\b/.test(text) } }
const sources = g => readdirSync(join(ROOT, 'games', g), { recursive: true }).filter(f => f.endsWith('.blood') && !/_tests\.blood$|(^|[\\/])start\.blood$/.test(f)).map(f => readFileSync(join(ROOT, 'games', g, f), 'utf8').replace(/^\s*\/\/.*$/gm, '')).join('\n')

/// The lines of an answer: what was seen, what it does to a player, what to call.
export function told({ idle, run, won, defeats, quiet, keys, sounds, has, moves = false }) {
  const out = [], add = (what, how) => out.push(`${what}. ${how}`)
  // A game of moves waits for the player, and its solution was told to the tester: how long that took says nothing.
  if (moves) { /* nobody comes after the player */ } else if (!idle.over && idle.watched >= IDLE) add(`nobody can lose: who does nothing goes on for ever (watched ${secs(idle.watched)})`, 'Let something come after the player: `kit.Chaser`, a floor that gives way, a rival. In a puzzle count the moves')
  else if ((idle.first ?? idle.watched) > QUIET) add(idle.clock ? `only the clock is against the player: for ${secs(idle.over)} nothing happens to one who stands still` : `for ${secs(idle.first ?? idle.watched)} nothing happens to one who stands still`, 'Somebody or something acts by itself within ten seconds, in sight, and can be escaped')
  if (!moves && won && won < SHORT && !defeats) add(`won at the first try in ${secs(won)} by walking straight from goal to goal`, 'A round is one to three minutes, and the first one is mostly lost: more to do, a danger that rises, a choice between safe and much')
  if (quiet[1] - quiet[0] > QUIET) add(`from ${secs(quiet[0])} to ${secs(quiet[1])} of the best run nothing was heard, hit or found`, 'Put something there, or make the way shorter')
  if (keys.length) add(`no answer to ${keys.map(c => `"${c.name}" (${keyName(c.key)})`).join(', ')}: it works, but nothing is heard or sprayed`, '`k.hear_at(name, feet)` and `k.hit("light", kit.Hit { pos })` in the tick of the press, also when it is refused')
  if (sounds < 3) add(`${sounds ? `${sounds} sound${sounds > 1 ? 's' : ''}` : 'no sound'} in the whole round`, 'Finding, losing, danger that comes near and the end each want their own')
  if (!has.best) add('no number is kept to beat', '`logic.save("best", best, 1)`, and the last screen names it: bones guide third end')
  if (!moves && !has.luck) add('every round is the same', '`logic.Rng.new(k.seed, "places")` for where things stand or who comes; not needed on a race track or where levels follow each other')
  return out
}
/// Watches the game that `w` plays; at most `most` ms of the clock. `base` is where play begins, `best` the run that won.
export async function dull(w, { base, model, best, won, most = 12000 }) {
  const until = Date.now() + most * (busy() ? 2 : 1), see = async (h, ticks, events, world = w) => {
    const r = await Run.open(world, h), seen = [{ t: r.t, s: r.state }]
    try { if (events) await r.follow(events.map(e => ({ ...e, t: e.t - h.t })), ticks, STEP, s => { seen.push({ t: r.t, s }); return Date.now() > until }); else while (r.t < h.t + ticks && Date.now() < until && !(seen.length > 1 && ended(seen.at(-1).s) !== ended(seen[0].s))) { await r.step(STEP); seen.push({ t: r.t, s: r.state }) } } finally { r.close() }
    return seen
  }
  // A world that was calmed for the tester is watched as players have it.
  const calm = w.env.CALM !== undefined, wild = calm ? { ...w, env: { ...w.env, CALM: undefined }, copies: undefined, cues: {}, ends: undefined } : w; if (calm) { delete wild.env.CALM; wild.lab = new Lab(wild, 1) }
  // Side by side.
  const [still, ran] = await Promise.all([see(base, IDLE, null, wild).finally(() => { if (calm) wild.lab.finish() }), see(base, best.t - base.t, best.events.filter(e => e.t >= base.t))]), last = ran.at(-1)?.s.cues ?? {}
  return told({ idle: { ...alone(still), watched: still.at(-1).t - still[0].t }, won: calm ? 0 : won, defeats: defeats(ran), quiet: gap(ran), keys: mute(model.controls, model.movers, model.idle, model.best), sounds: Object.keys(last).length, has: kept(sources(w.game)), moves: byMoves(still[0].s) })
}
/// Whether a game goes by moves: no figure to walk with, and a goal whose note says what to press.
export const byMoves = s => !s.player && Object.keys(s.notes ?? {}).some(n => / by$/.test(n))
/// Under its own head, after the answer of a playtest that passed.
export const dullText = list => list.length ? `\nHow it plays, no fault but what makes a game dull (bones guide play):\n${list.map(l => '- ' + l).join('\n')}` : ''
