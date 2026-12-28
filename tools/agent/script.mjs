// The input language: "hold W 2s, press Space, look left 90" compiled to timed events and to BONES_SCRIPT text.
import { Refusal } from './core.mjs'

// USB HID codes, as in engine/input, whose README has the table of both.
export const KEYS = { enter: 40, return: 40, escape: 41, esc: 41, backspace: 42, tab: 43, space: 44, minus: 45, equals: 46, comma: 54, period: 55, slash: 56, insert: 73, home: 74, pageup: 75, delete: 76, end: 77, pagedown: 78, right: 79, left: 80, down: 81, up: 82, ctrl: 224, shift: 225, alt: 226, command: 227, rctrl: 228, rshift: 229, ralt: 230, rcommand: 231 }
for (let i = 0; i < 26; i++) KEYS[String.fromCharCode(97 + i)] = 4 + i
for (let i = 0; i < 10; i++) KEYS[i] = i ? 29 + i : 39
for (let i = 1; i <= 12; i++) KEYS['f' + i] = 57 + i
export const keyName = code => { const n = Object.keys(KEYS).find(k => KEYS[k] === code); return n ? n[0].toUpperCase() + n.slice(1) : `key ${code}` }
export const EV = { down: 1, up: 2, move: 3, delta: 4, press: 5, release: 6, wheel: 7, touch: 11, drag: 12, lift: 13, text: 14, pad: 15, axis: 16 }
/// Gamepad buttons and axes in the order of `logic.Pad`. The second pad's codes start at 256, the third's at 512.
export const PADS = ['a', 'b', 'x', 'y', 'back', 'guide', 'start', 'l3', 'r3', 'l1', 'r1', 'up', 'down', 'left', 'right']
export const padName = b => PADS[b % 256] ? PADS[b % 256][0].toUpperCase() + PADS[b % 256].slice(1) : `button ${b}`
export const LOOK = 0.0025
const MAX = 60 * 60 * 30
export const HELP = `Steps run one after another, separated by commas or new lines. Time is 2s, 500ms or 30f (frames; 60 per second).
wait 1s | hold W 2s | hold W+Shift 2s | press Space, or the key alone: Space, Enter | down W ... up W (overlap other steps) | look left 90 [0.5s] | look up 20 | shot NAME (a picture here, with screenshot and playtest --keys)
click [left|right|middle] [x y] | move x y | wheel -1 | tap x y [0.5s] | type "text" | 3x(press Space, wait 0.5s) | # comment
drag x y to x y [0.5s] | drag finger x y to x y [0.5s] (rests first, so that the thing is taken up) | mouse down [left|right|middle] [x y] ... move x y ... mouse up
gamepad: pad A [0.5s] | pad down A ... pad up A | stick left 0,1 2s (right, ahead: -1 to 1) | trigger right 1 1s | pad2 to pad4, stick2 to stick4, trigger2 to trigger4 are the other pads
buttons: A B X Y L1 R1 L3 R3 Back Start Guide Up Down Left Right`
/// The numbers of a gamepad in such a file, for the help of `play`.
export const PAD_NUMBERS = `In such lines kind 15 is a button (x 1 down, 0 up), 16 an axis. Buttons: ${PADS.map((_, i) => `${padName(i)} ${i}`).join(', ')}. Axes: left stick 0 (right 1) and 1 (ahead -1), right stick 2 and 3, triggers 4 and 5 (0 to 1). Add 256 for the second pad, 512 for the third, 768 for the fourth`

const secs = (t, d) => { if (t === undefined) return d; const m = /^(\d+(?:\.\d+)?)(s|ms|f)?$/.exec(t); if (!m) throw new Refusal(`"${t}" is not a time`, 'write 2s, 500ms or 30f'); return Math.max(1, Math.round(m[2] === 'f' ? +m[1] : m[2] === 'ms' ? m[1] * 0.06 : m[1] * 60)) }
const keys = t => (t || '').split('+').map(k => { const c = KEYS[k.toLowerCase()]; if (!c) throw new Refusal(`"${k}" is not a key`, k.toLowerCase() === 'mouse' ? 'write: mouse down 400 300, move 600 300, mouse up; or drag 400 300 to 600 300' : 'use letters, digits, Space, Shift, Ctrl, Alt, Enter, Escape, Tab, Up, Down, Left, Right, F1 to F12; join with +'); return c })
const button = t => { const b = PADS.indexOf((t || '').toLowerCase()); if (b < 0) throw new Refusal(`"${t ?? ''}" is not a gamepad button`, `use ${PADS.map((_, i) => padName(i)).join(', ')}`); return b }
const BUTTONS = { left: 1, middle: 2, right: 3 }
const num = (t, what) => { const x = Number(t); if (t === undefined || t === '' || !Number.isFinite(x)) throw new Refusal(`${what} needs a number, not "${t ?? ''}"`); return x }
/// Splits at commas and line ends outside quotes, brackets and pairs of numbers such as 0,1.
export function split(text) {
  const out = []; let cur = '', depth = 0, q = false
  text = text.replace(/#.*$/gm, ''); let i = -1
  for (const c of text) { i += c.length; if (c === '"') q = !q; if (!q) { if (c === '(') depth++; if (c === ')' && --depth < 0) throw new Refusal('there is a ")" too many') } if (!q && !depth && (c === ',' && !/^\d,[-.\d]/.test(text.slice(Math.max(0, i - 1), i + 2)) || c === ';' || c === '\n')) { out.push(cur); cur = '' } else cur += c }
  if (q || depth) throw new Refusal(q ? 'a quote is not closed' : 'a "(" is not closed'); out.push(cur); return out.map(s => s.trim()).filter(Boolean)
}
/// { events: [{ t, kind, code, x, y }], frames }. `look` is the game's radians per pixel of mouse movement.
export function compile(text, { look = LOOK } = {}) {
  if (typeof text !== 'string' || text.length > 20000) throw new Refusal('a script is a text of at most 20000 characters', HELP)
  const events = [], shots = []; let t = 0, mx = 0, my = 0
  const ev = (kind, code = 0, x = 0, y = 0) => { events.push({ t, kind, code, x, y, ui: true }); if (events.length > 100000) throw new Refusal('the script has more than 100000 events') }
  const go = n => { t += n; if (t > MAX) throw new Refusal('the script is longer than 30 minutes') }
  const run = (s, deep) => {
    const rep = /^(\d+)\s*x\s*\(([\s\S]*)\)$/.exec(s); if (rep) { if (+rep[1] > 10000 || deep > 8) throw new Refusal('too many repeats'); const inner = split(rep[2]); for (let i = 0; i < +rep[1]; i++) for (const x of inner) run(x, deep + 1); return }
    const quoted = /^type\s+"([^"]*)"$/i.exec(s); if (quoted) { for (const c of quoted[1]) { ev(EV.text, c.codePointAt(0)); go(2) } return }
    const w = s.split(/\s+/), v = w[0].toLowerCase()
    // A key alone is pressed, as `playtest --keys` writes it: Enter, Space, W+Shift. `up` and `down` with a key after them are the steps of that name.
    if (w[0].split('+').every(k => Object.hasOwn(KEYS, k.toLowerCase())) && (w.length === 1 || w.length === 2 && /^\d+(\.\d+)?(s|ms|f)$/.test(w[1]))) { const k = keys(w[0]); for (const c of k) ev(EV.down, c); go(secs(w[1], 4)); for (const c of k) ev(EV.up, c); go(2); return }
    if (v === 'shot') { if (!/^[\w-]{1,60}$/.test(w[1] ?? '') || w.length > 2) throw new Refusal(`"${s}" is not a shot`, 'write: shot finish (letters, digits, - and _)'); if (shots.some(x => x.name.toLowerCase() === w[1].toLowerCase())) throw new Refusal('give every shot a different name: ' + w[1]); shots.push({ t, name: w[1] }); return }
    if (v === 'wait') go(secs(w[1], 60))
    else if (v === 'hold') { const k = keys(w[1]); for (const c of k) ev(EV.down, c); go(secs(w[2], 60)); for (const c of k) ev(EV.up, c) }
    else if (v === 'press') { const k = keys(w[1]); for (const c of k) ev(EV.down, c); go(secs(w[2], 4)); for (const c of k) ev(EV.up, c); go(2) }
    else if (v === 'down') for (const c of keys(w[1])) ev(EV.down, c)
    else if (v === 'up') for (const c of keys(w[1])) ev(EV.up, c)
    else if (v === 'look') {
      const side = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[w[1]?.toLowerCase()]; if (!side) throw new Refusal(`"${s}" is not a look`, 'write: look left 90, look right 45 1s, look up 10')
      const n = secs(w[3], 15), px = num(w[2], 'look') * Math.PI / 180 / look / n; for (let i = 0; i < n; i++) { ev(EV.delta, 0, side[0] * px, side[1] * px); go(1) }
    } else if (v === 'click') { const at = w.slice(1), b = BUTTONS[at[0]?.toLowerCase()]; if (b) at.shift(); const x = at.length ? num(at[0], 'click') : 0, y = at.length ? num(at[1], 'click') : 0; if (at.length) ev(EV.move, 0, x, y); ev(EV.press, b || 1, x, y); go(4); ev(EV.release, b || 1, x, y); go(2) }
    else if (v === 'move') { [mx, my] = [num(w[1], 'move'), num(w[2], 'move')]; ev(EV.move, 0, mx, my); go(1) }
    else if (v === 'wheel') { ev(EV.wheel, 0, 0, num(w[1], 'wheel')); go(1) }
    else if (v === 'tap') { const x = num(w[1], 'tap'), y = num(w[2], 'tap'); ev(EV.touch, 1, x, y); go(secs(w[3], 4)); ev(EV.lift, 1, x, y); go(2) }
    else if (v === 'mouse') {
      const at = w.slice(2), b = BUTTONS[at[0]?.toLowerCase()], a = w[1]?.toLowerCase(); if (b) at.shift(); if (a !== 'down' && a !== 'up') throw new Refusal(`"${s}" is not a step`, 'write: mouse down 400 300, move 600 300, mouse up')
      if (at.length) [mx, my] = [num(at[0], 'mouse'), num(at[1], 'mouse')]; if (at.length) { ev(EV.move, 0, mx, my); go(1) } ev(a === 'down' ? EV.press : EV.release, b || 1, mx, my); go(2)
    } else if (v === 'drag') {
      // As a hand does it: down, a rest where a finger takes the thing up, over in steps, a rest above the place, up.
      const finger = w[1]?.toLowerCase() === 'finger', q = w.slice(finger ? 2 : 1); if (q[2]?.toLowerCase() !== 'to') throw new Refusal(`"${s}" is not a drag`, 'write: drag 400 300 to 600 300, or drag finger 400 300 to 600 300 1s')
      const [x0, y0, x1, y1] = [q[0], q[1], q[3], q[4]].map(n => num(n, 'drag')), n = secs(q[5], 30), at = (kind, x, y) => ev(kind, finger ? 1 : kind === EV.move ? 0 : 1, x, y)
      if (finger) at(EV.touch, x0, y0); else { at(EV.move, x0, y0); go(2); at(EV.press, x0, y0) } go(finger ? 30 : 4)
      for (let i = 1; i <= n; i++) { at(finger ? EV.drag : EV.move, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); go(1) }
      go(6); at(finger ? EV.lift : EV.release, x1, y1); [mx, my] = [x1, y1]; go(2)
    }
    else if (/^(pad|stick|trigger)[2-4]?$/.test(v)) {
      const base = (+(/\d$/.exec(v)?.[0] ?? 1) - 1) * 256, kind = v.replace(/\d$/, ''), a = w[1]?.toLowerCase()
      if (kind === 'pad') { if ((a === 'down' || a === 'up') && w[2] && !/^\d/.test(w[2])) ev(EV.pad, base + button(w[2]), a === 'down' ? 1 : 0); else { ev(EV.pad, base + button(w[1]), 1); go(secs(w[2], 4)); ev(EV.pad, base + button(w[1]), 0); go(2) } return }
      const side = ['left', 'right'].indexOf(a); if (side < 0) throw new Refusal(`"${s}" is not a ${kind}`, 'write: stick left 0,1 2s, stick right 1,0 1s, trigger right 1 1s')
      if (kind === 'trigger') { ev(EV.axis, base + 4 + side, Math.min(1, Math.max(0, num(w[2] ?? '1', 'trigger')))); go(secs(w[3], 60)); ev(EV.axis, base + 4 + side, 0); return }
      const to = (w[2] ?? '').split(','), [x, y] = [num(to[0], 'stick'), num(to[1], 'stick')].map(n => Math.min(1, Math.max(-1, n))); ev(EV.axis, base + side * 2, x); ev(EV.axis, base + side * 2 + 1, -y); go(secs(w[3], 60)); ev(EV.axis, base + side * 2, 0); ev(EV.axis, base + side * 2 + 1, 0)
    }
    else throw new Refusal(`"${s}" is not a step`, HELP)
  }
  for (const s of split(text)) run(s, 0)
  // Releases at the very end still need a frame to happen in.
  return { events, frames: events.at(-1)?.t === t ? t + 1 : t, shots }
}
const n = x => +x.toFixed(4)
/// The text engine/app reads.
export const toFile = (events, note = '') => `# ${note.replace(/\n/g, ' ')}\n# for menus: ${[...new Set(events.filter(e => e.ui).map(e => e.t))].join(' ')}\n# frame kind code x y\n` + events.map(e => `${e.t} ${e.kind} ${e.code} ${n(e.x)} ${n(e.y)}\n`).join('')
export function fromFile(text) {
  const events = []
  for (const l of text.split('\n')) { const s = l.trim(); if (!s || s[0] === '#') continue; const f = s.split(/\s+/).map(Number); if (f.length < 2 || f.some(x => !Number.isFinite(x)) || f.slice(0, 3).some(x => x < 0 || !Number.isInteger(x)) || f[1] > 255 || (f[2] || 0) > 0xffffffff) throw new Refusal(`"${s}" is not "frame kind code x y"`); if (f[0] > MAX) throw new Refusal('the script is longer than 30 minutes'); events.push({ t: f[0], kind: f[1], code: f[2] || 0, x: f[3] || 0, y: f[4] || 0 }) }
  const menus = /^# for menus:(.*)$/m.exec(text)?.[1].split(' ').filter(Boolean).map(Number); for (const e of events) if (!menus || menus.includes(e.t)) e.ui = true
  return { events: events.sort((a, b) => a.t - b.t), frames: (events.at(-1)?.t ?? 0) + 1 }
}
export const isFile = text => /^\s*(#[^\n]*\n\s*)*\d+[ \t]+\d+[ \t]+\d+/.test(text)
/// Keys that menus take, besides clicks, fingers and typing: Enter, Escape, Tab, Space and the arrows; on a gamepad every button.
const MENU = new Set([40, 41, 43, 44, 79, 80, 81, 82]), forMenu = e => e.kind >= EV.press && e.kind <= EV.text || e.kind === EV.pad || e.kind === EV.down && MENU.has(e.code)
/// A game lays out its buttons only in frames that are drawn, and tools skip most. The stretches to draw, [from, to), so that input meets them. Only what a person wrote is meant for them (`ui`): the automatic player presses where nothing is drawn, and what it did must repeat to the letter.
export function shown(events) {
  const out = [], add = (a, b) => { const l = out.at(-1); if (l && a <= l[1]) { l[1] = Math.max(l[1], b); l[0] = Math.min(l[0], a) } else out.push([a, b]) }
  let down = null // since when a button or a finger is down: what it drags is seen all the way
  for (const e of events) {
    if (!e.ui) continue
    if (e.kind === EV.press || e.kind === EV.touch) down ??= e.t
    // A pointer that comes to rest brings a tooltip, half a second later.
    if (forMenu(e) || down !== null) add(Math.max(0, (down ?? e.t) - 12), e.t + 7); else if (e.kind === EV.move && !events.some(o => o.kind === EV.press && o.t >= e.t && o.t <= e.t + 2)) add(Math.max(0, e.t - 2), e.t + 45)
    if (e.kind === EV.release || e.kind === EV.lift) down = null
  }
  return out
}
/// The events of a script as `step` requests: [ticks, "kind:code:x:y …"]. A game takes at most 36000 ticks in one.
export function chunks(events, frames, from = 0, cuts = []) {
  const at = new Map(); for (const e of events) if (e.t >= from && e.t < frames) { if (!at.has(e.t)) at.set(e.t, []); at.get(e.t).push(`${e.kind}:${e.code}:${n(e.x)}:${n(e.y)}`) }
  const ts = [...new Set([from, ...at.keys(), ...cuts.filter(t => t > from)])].filter(t => t < frames).sort((a, b) => a - b); return ts.flatMap((t, i) => { const out = []; for (let left = (ts[i + 1] ?? frames) - t; left > 0; left -= 36000) out.push([Math.min(left, 36000), out.length ? '' : (at.get(t) || []).join(' ')]); return out })
}
/// Says in words what a list of events does: "down W 0.0s, up W 2.1s".
export const describe = events => events.filter(e => e.kind !== EV.delta).map(e => `${{ 1: 'down', 2: 'up', 5: 'click', 6: 'release', 7: 'wheel' }[e.kind] || 'event ' + e.kind} ${e.kind < 3 ? keyName(e.code) : e.code} ${(e.t / 60).toFixed(2)}s`).join(', ')
