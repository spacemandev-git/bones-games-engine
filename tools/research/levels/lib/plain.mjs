// The plain form every level of the bench has, whoever made it, and how a level of Bones' `gen` becomes one.
//   { id, maker, view: 'top'|'side', w, h, rows, start, goal, things: [[what, x, y]], path? }
// Letters: # solid  . open  , rubble (slow)  ~ shallow water (slow)  + door  = plank (side)  ^ hurts
//          % deep water (solid)  T trees (solid)  M mountain or stone (solid)  H house (solid)  " grass  : soil  _ road
// Things: foe guard key gate oneway loot coin light mark (a checkpoint)
import fs from 'node:fs'
export const SOLID = '#%TMH', SLOW = ',~'
export const solid = ch => SOLID.includes(ch)
export const lines = f => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))
const letter = (name, flags) => {
  const n = name.toLowerCase(), has = (...w) => w.some(x => n.includes(x))
  if (flags & 16) return '+'; if (flags & 8) return '^'; if (flags & 2) return '='
  if (flags & 1) return has('water', 'sea', 'lake') ? '%' : has('tree', 'wood') ? 'T' : has('mountain', 'stone') ? 'M' : has('house') ? 'H' : '#'
  if (has('water')) return '~'; if (has('rubble')) return ','; if (has('grass')) return '"'; if (has('soil')) return ':'; if (has('road', 'path')) return '_'
  return flags & 4 ? ',' : '.'
}
/// One line of levels_dump as a plain level. `more` keeps what only Bones knows (rooms, picks, what was left out), for the counting of faults, never for a judge.
export function fromBones(b) {
  const map = Object.fromEntries(b.kinds.map(([l, name, f]) => [l, letter(name, f)]))
  const rows = b.rows.map(r => [...r].map(c => map[c] ?? '#').join(''))
  const things = []
  for (const [role, name, x, y] of b.spots) {
    // Barrels and plants are dress only: no other maker has them, and a judge would know Bones by them.
    const what = role === 'foe' ? (/guard|king/.test(name) ? 'guard' : /barrel/.test(name) ? null : 'foe') : role === 'item' && /key/.test(name) ? 'key' : role === 'coin' || role === 'sweet' ? 'coin' : role === 'light' ? 'light' : role === 'bell' ? 'mark' : ['loot', 'chest', 'spawn', 'item', 'shrine'].includes(role) ? 'loot' : null
    if (what) things.push([what, x, y])
  }
  for (const [x, y, key, way] of b.doors) if (key) things.push(['gate', x, y]); else if (way) things.push(['oneway', x, y, way])
  return { id: `${b.recipe}-${b.seed}`, maker: `bones:${b.recipe}`, view: b.view, w: b.w, h: b.h, rows, start: b.start, goal: b.goal, things, path: b.path,
    more: { seed: b.seed, tries: b.tries, mends: b.mends, picks: b.picks, rooms: b.rooms, left_out: b.left_out, notes: b.notes, steps: b.steps, presses: b.presses, spots: b.spots } }
}
