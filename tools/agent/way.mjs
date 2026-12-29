// The way that won last time. A playtest that found no fault keeps its input. The next one plays that first and looks for a way only where it wins no more, for most edits of a game move no goal:
// playing takes a second, looking for a way up to minutes. It is no proof that a goal can be reached but the reaching itself, so a goal that an edit has put out of reach is looked for as ever, and told.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { EVERY, Run } from './lab.mjs'

const file = (ctx, g) => ctx.session.path('playtest', `${g}-way.json`), asked = o => JSON.stringify(o.asked ?? o.env ?? {})  // what was asked for, before a calm world was tried
/// Who gives the input, the gamepad or the strategy, or wants to see every run, wants no way of another.
const own = o => o.script !== undefined || o.pad || o.paths || o.strategy && o.strategy !== 'all'
/// The way that won with these settings, or nothing: { events, t, env, calmed }.
export function lastWay(ctx, g, o) {
  if (!o.again || own(o)) return
  try { const w = JSON.parse(readFileSync(file(ctx, g), 'utf8')); if (w.asked === asked(o)) return w } catch { /* none yet */ }
}
/// Only a playtest without any fault leaves one, and one that looked and found a fault takes the old one away: what it saw on its other ways must not be missed the next time.
export function keepWay(ctx, g, o, ok, way) {
  if (own(o)) return
  if (ok && way.t) writeFileSync(file(ctx, g), JSON.stringify({ asked: asked(o), ...way })); else rmSync(file(ctx, g), { force: true })
}
/// Plays it. What comes back are the ticks at which each goal was met, and what it ended with; `lost` names what went wrong: a goal never met, or what `bad` says of a state. A crash is thrown, with the input so far as `history`.
export async function goAgain(w, way, names, bad) {
  const at = {}, first = way.events.filter(e => e.t < 1), run = await Run.open(w, { events: first, t: 1 }), look = () => { for (const n of run.met) at[n] ??= run.t; for (const [n, done] of Object.entries(run.state.goals)) if (done) at[n] ??= run.t }
  try {
    let lost; await run.follow(way.events.filter(e => e.t >= 1).map(e => ({ ...e, t: e.t - 1 })), way.t - 1, EVERY, s => { look(); lost = bad(s)?.text; return lost })
    lost ??= names.filter(n => at[n] === undefined).map(n => `"${n}"`).slice(0, 3).join(', '); if (!lost) await run.keep()
    return { at, history: run.history, lost }
  } catch (e) { if (e.crash) e.history = run.history; throw e } finally { run.close() }
}
