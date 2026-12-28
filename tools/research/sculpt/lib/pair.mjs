// Two models that `shoot` has drawn, as one comparison: the sheets and the counts. Used by pair.mjs and planted.mjs.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { Img } from './png.mjs'
import { pic, YAWS } from './shots.mjs'
import { numbers } from './numbers.mjs'
import { clean } from './clean.mjs'
import { overlap, apart, middle, outline } from './measure.mjs'

const BACK = [70, 72, 80, 255], S = 320
/// A model as large as in play: 120 and 60 pixels of picture, in the cell's own pixels.
const play = dir => { const o = new Img(S, S, [0, 0, 0, 0]), w = pic(dir, 'full'), v = pic(dir, 'full-back'); o.paste(w.scaled(120, 120), 20, 40); o.paste(v.scaled(120, 120), 170, 40); o.paste(w.scaled(60, 60), 50, 200); o.paste(v.scaled(60, 60), 200, 200); return o }
const cell = (dir, what) => what === 'play' ? play(dir) : pic(dir, what).scaled(S, S)
const kept = new Map()
/// The numbers of a folder of pictures, worked out once.
export function side(name, dir, from = dir) { if (!kept.has(dir)) { const facts = JSON.parse(fs.readFileSync(`${dir}/facts.json`, 'utf8')); kept.set(dir, { facts, n: numbers(dir, facts) }) } return { name, dir, from, ...kept.get(dir) } }
/// Writes OUT/beside.png, OUT/blind/near.png and far.png, OUT.key/key.txt, OUT/report.json and report.txt; gives the report.
export function compare(out, sides, seed = '1') {
  fs.mkdirSync(out, { recursive: true })
  // Side by side, with names.
  const rows = [['full', 'other', 'full-back'], ['near-full', 'near-other', 'near-clay'], ['clay', 'colour', 'play']]
  const moves = s => s.facts.clips.length > 0 && fs.existsSync(`${s.dir}/move-0.png`), strip = sides.some(moves), H = rows.length * S + (strip ? 160 : 0) + 24
  const beside = new Img(S * 6 + 16, H, BACK)
  sides.forEach((s, i) => {
    const x = i * (S * 3 + 16)
    beside.text(x + 6, 6, s.name, [255, 255, 255, 255], 2)
    rows.forEach((r, j) => r.forEach((what, k) => { beside.paste(cell(s.dir, what), x + k * S, 24 + j * S); beside.text(x + k * S + 6, 30 + j * S, what === 'other' || what === 'near-other' ? 'light from the right' : what, [200, 200, 200, 255], 1) }))
    if (moves(s)) for (let k = 0; k < 6; k++) beside.paste(pic(s.dir, `move-${k}`).scaled(160, 160), x + k * 160, 24 + rows.length * S)
  })
  beside.write(`${out}/beside.png`)
  // Blind: 1 and 2, in an order nobody chose.
  const flip = crypto.createHash('sha256').update(`${seed}|${sides.map(s => s.name).join('|')}`).digest()[0] & 1, order = flip ? [1, 0] : [0, 1]
  fs.mkdirSync(`${out}/blind`, { recursive: true }); fs.mkdirSync(`${out}.key`, { recursive: true })
  const near = new Img(S * 4 + 16, S * 2 + 24, BACK), far = new Img(S * 2 + 16, S + 24, BACK)
  order.forEach((w, i) => {
    const s = sides[w], x = i * (S * 2 + 16)
    near.text(x + 6, 6, String(i + 1), [255, 255, 0, 255], 2); far.text(i * (S + 16) + 6, 6, String(i + 1), [255, 255, 0, 255], 2)
    ;[['full', 'other'], ['near-full', 'near-other']].forEach((r, j) => r.forEach((what, k) => near.paste(cell(s.dir, what), x + k * S, 24 + j * S)))
    far.paste(play(s.dir), i * (S + 16), 24)
  })
  near.write(`${out}/blind/near.png`); far.write(`${out}/blind/far.png`)
  fs.writeFileSync(`${out}.key/key.txt`, order.map((w, i) => `${i + 1} = ${sides[w].name} (${'AB'[w]}: ${sides[w].from})`).join('\n') + '\n')
  // The counts.
  const each = YAWS.map((y, i) => overlap(sides[0].n.outlines[i], sides[1].n.outlines[i])), gaps = YAWS.map((y, i) => apart(sides[0].n.outlines[i], sides[1].n.outlines[i]))
  const moving = sides.every(moves) ? [0, 1, 2, 3, 4, 5].map(k => overlap(...sides.map(s => outline(pic(s.dir, `move-${k}`))))) : []
  const brief = s => ({ name: s.name, triangles: s.facts.triangles, maps: s.facts.maps, material_maps: s.facts.material_maps, bytes: s.facts.bytes, joints: s.facts.joints, clips: s.facts.clips.length, uv_square_covered: s.facts.uv_square_covered,
    detail: Object.fromEntries(Object.entries(s.n.detail).map(([m, d]) => [m, { fine: d.fine, middle: d.middle, large: d.large, busy: d.busy, rest: d.rest }])), colour: s.n.colour, painted_light: s.n.painted, clean: clean(s.dir) })
  const report = { a: brief(sides[0]), b: brief(sides[1]), outline: { sides: Object.fromEntries(YAWS.map((y, i) => [y, each[i]])), middle: middle(each), least: Math.min(...each), apart: { sides: gaps, middle: middle(gaps), most: Math.max(...gaps) } }, outline_in_motion: moving.length ? { moments: moving, middle: middle(moving) } : null }
  fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1))
  const f = x => x.toFixed(3), line = (k, g) => `${k.padEnd(26)} ${String(g(report.a)).padStart(14)} ${String(g(report.b)).padStart(14)}`
  const text = [`${''.padEnd(26)} ${report.a.name.slice(0, 14).padStart(14)} ${report.b.name.slice(0, 14).padStart(14)}`,
    line('triangles', s => s.triangles), line('maps (largest side)', s => `${s.maps.length} (${Math.max(0, ...s.maps.map(m => m[0]))})`), line('relief / roughness maps', s => `${s.material_maps.relief} / ${s.material_maps.orm}`), line('bytes', s => s.bytes), line('joints, clips', s => `${s.joints}, ${s.clips}`),
    line('coordinates in use', s => `${(s.uv_square_covered * 100).toFixed(0)} %`),
    line('detail fine/middle/large', s => `${f(s.detail.full.fine).slice(1)}/${f(s.detail.full.middle).slice(1)}/${f(s.detail.full.large).slice(1)}`), line('  as clay', s => `${f(s.detail.clay.fine).slice(1)}/${f(s.detail.clay.middle).slice(1)}/${f(s.detail.clay.large).slice(1)}`), line('  colour alone', s => `${f(s.detail.colour.fine).slice(1)}/${f(s.detail.colour.middle).slice(1)}/${f(s.detail.colour.large).slice(1)}`),
    line('busy, at rest', s => `${(s.detail.full.busy * 100).toFixed(0)} %, ${(s.detail.full.rest * 100).toFixed(0)} %`), line('saturation, strong colour', s => `${f(s.colour.saturation)}, ${(s.colour.strong * 100).toFixed(0)} %`), line('dark to light', s => `${f(s.colour.dark)} to ${f(s.colour.light)}`),
    line('very dark, very light', s => `${(s.clean.dark * 100).toFixed(1)} %, ${(s.clean.light * 100).toFixed(1)} %`), line('paint on plain surface', s => `${f(s.clean.plainFine).slice(1)} fine ${f(s.clean.plainMiddle).slice(1)} mid`),
    line('left against right', s => f(s.clean.leftRight)), line('outline against its hull', s => s.clean.outlineToHull.toFixed(2)),
    line('painted light left/up/front', s => `${s.painted_light.left.toFixed(2)}/${s.painted_light.up.toFixed(2)}/${s.painted_light.front.toFixed(2)}`),
    '', `outline overlap from eight sides: middle ${f(report.outline.middle)}, least ${f(report.outline.least)}   (${each.map(f).join(' ')})`,
    `outlines apart, in hundredths of the model's size: middle ${(middle(gaps) * 100).toFixed(2)}, most ${(Math.max(...gaps) * 100).toFixed(2)}   (${gaps.map(g => (g * 100).toFixed(1)).join(' ')})`,
    moving.length ? `outline overlap in six moments of the move: middle ${f(middle(moving))}` : 'no move in both'].join('\n')
  fs.writeFileSync(`${out}/report.txt`, text + '\n')
  return { report, text }
}
/// One model alone, without a name: near (whole and close, in both lights) and far (as large as in play). For the question "is this from a released game?".
export function alone(dir) {
  const near = new Img(S * 2, S * 2, BACK), far = new Img(S, S, BACK)
  ;[['full', 'other'], ['near-full', 'near-other']].forEach((r, j) => r.forEach((what, k) => near.paste(cell(dir, what), k * S, j * S)))
  far.paste(play(dir), 0, 0)
  return { near, far }
}
