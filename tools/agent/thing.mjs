// `click thing 12` among the steps of `bones play`: only the running game knows where a thing is, so this step is worked out while it plays.
import { Refusal, sleep } from './core.mjs'
import { EV, chunks, shown, split } from './script.mjs'

const STEP = /^click\s+(?:(left|middle|right)\s+)?thing\s+(\d+)$/i, BUTTON = { left: 1, middle: 2, right: 3 }
/// The steps as they are, in one text, up to the next thing that is to be clicked: ['press Enter', { id: '12', button: 1 }, 'wait 2s'].
export function parts(text) {
  const out = []
  for (const s of split(text)) {
    const m = STEP.exec(s), last = out.length - 1
    if (m) out.push({ id: String(+m[2]), button: BUTTON[m[1]?.toLowerCase()] ?? 1 }); else if (typeof out[last] === 'string') out[last] += '\n' + s; else out.push(s)
  }
  return out
}

/// Ticks to wait for a thing, looks at one place before the camera turns, ticks of one turn, and turns at most: more than once round.
const WAIT = 600, LOOKS = 3, TURN = 20, TURNS = 20
/// Points at a thing and clicks it once the game says that the pointer is on it. `ask` answers with the state of the game, `go(ticks, events)` plays. Resolves to a line that says what was done.
export async function clickThing(ask, go, { id, button = 1 }) {
  let s = await ask()
  for (let t = 0; !s.things?.[id]; t += 10, s = await ask()) {
    if (t < WAIT) { await go(10, []); continue }
    const menu = s.notes?.menu, all = Object.keys(s.things ?? {})
    throw new Refusal(`there was no thing ${id} for ${WAIT / 60} s${menu && menu !== 'play' ? `: the game shows its menu "${menu}"` : ''}`, menu && menu !== 'play' ? 'begin with the key that starts it: press Enter, wait 1s, click thing …' : all.length ? `there are: ${all.slice(0, 20).join(', ')}` : 'the game names what can be pointed at with g.k.spot(id, box), in every tick or picture')
  }
  const [w, h] = s.size, keys = [s.controls?.turn_left, s.controls?.turn_right], look = s.look || 0
  let met = '', turns = 0, right = true
  // One turn of the camera by a share of its usual 40 degrees to the side, or upwards: with the mouse where it looks round, else with the keys of the game.
  const turn = async (x, y = 0) => {
    if (look) return go(TURN, Array.from({ length: TURN / 2 }, (_, t) => ({ t, kind: EV.delta, code: 0, x: x * 0.7 / look / (TURN / 2), y: y * 0.7 / look / (TURN / 2) })))
    const code = keys[x > 0 ? 1 : 0]; return go(TURN, [{ t: 0, kind: EV.down, code, x: 0, y: 0 }, { t: TURN - 2, kind: EV.up, code, x: 0, y: 0 }])
  }
  for (let looks = 0; ;) {
    const [far, x, y] = s.things?.[id] ?? []; if (far === undefined) throw new Refusal(`thing ${id} went away before it could be clicked`)
    const inside = x > 2 && y > 2 && x < w - 2 && y < h - 2, metres = `${far.toFixed(1)} m away`
    if (inside && looks < LOOKS * (s.pointer.caught ? 4 : 1)) {
      looks++
      // A caught mouse points at the middle: the middle goes to the thing.
      const [px, py] = s.pointer.caught ? [w / 2, h / 2] : [x, y]; if (s.pointer.caught) await turn((x - px) / h * 1.4, (y - py) / h * 1.4); else await go(3, [{ t: 0, kind: EV.move, code: 0, x, y }])
      s = await ask(); if (s.pointer.on !== `thing ${id}`) { met = s.pointer.on || 'nothing'; continue }
      await go(7, [{ t: 0, kind: EV.press, code: button, x: px, y: py }, { t: 4, kind: EV.release, code: button, x: px, y: py }])
      return `thing ${id}: clicked at ${Math.round(px)} ${Math.round(py)}, ${metres}${turns ? `, after ${turns} turn${turns > 1 ? 's' : ''} of the camera` : ''}`
    }
    const why = met ? `the pointer met ${met} where thing ${id} is, ${metres}` : `thing ${id} is not in the picture, ${metres}`
    if (!look && !(keys[0] && keys[1])) throw new Refusal(why, 'go there first, or turn the camera with steps of your own: for this step to do it, the game binds "turn_left" and "turn_right" or has mouse_look')
    if (turns++ === TURNS) throw new Refusal(`${why}, however the camera is turned`, 'go nearer first')
    if (!inside && x !== undefined) right = x > w / 2
    await turn(right ? 1 : -1, look && x !== undefined ? Math.max(-0.4, Math.min(0.4, y / h - 0.5)) : 0); looks = 0; s = await ask()
  }
}

/// Plays as `Link.play` does, but no faster than the clock: in a world that a server shares, the others do not wait.
export async function inTime(l, events, frames, { draw } = {}) {
  const from = Date.now(), lit = shown(events); let t = 0, last
  for (const [n, e] of chunks(events, frames, 0, Array.from({ length: Math.ceil(frames / 6) }, (_, i) => i * 6))) {
    last = await l.ask(`step ${n} ${draw === 'all' || lit.some(([a, b]) => t < b && t + n > a) ? 'all' : 'last'} ${e}`); l.heard?.take(last?.tick ?? 0); t += n
    await sleep(Math.max(0, from + t * 1000 / 60 - Date.now()))
  }
  return last
}
