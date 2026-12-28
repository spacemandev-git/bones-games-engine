// The numbers of one model, from the pictures `shoot` wrote.
import { pic, YAWS } from './shots.mjs'
import { detail, colour, outline, painted } from './measure.mjs'

export function numbers(dir, facts) {
  const o = { facts, detail: {}, colour: null, outlines: YAWS.map(y => outline(pic(dir, `turn-${y}`))) }
  for (const m of ['full', 'clay', 'relief', 'colour']) {
    const two = ['', '-back'].map(s => { const p = pic(dir, m + s), b = p.box(); return detail(p, b ? Math.max(b[2] - b[0], b[3] - b[1]) : p.w) })
    o.detail[m] = Object.fromEntries(['fine', 'middle', 'large', 'busy', 'rest'].map(k => [k, (two[0][k] + two[1][k]) / 2]))
    o.detail[m].spread = two[0].spread.map((x, i) => (x + two[1].spread[i]) / 2)
  }
  o.colour = colour(pic(dir, 'colour'))
  o.painted = painted([pic(dir, 'colour'), pic(dir, 'colour-back')], [pic(dir, 'normal'), pic(dir, 'normal-back')])
  return o
}
