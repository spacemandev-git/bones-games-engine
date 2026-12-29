// Keep the strongest instance of a problem. A repeated menu or ten night views
// must not use all five places. Intent affects aesthetics, never text collisions.
import { limits } from './eye-measure.mjs'

const pct = n => Math.round(n * 100) + '%'
const limit = k => limits[k][0]
export function judge(info, frames) {
  const best = new Map(), plain = info.intent.includes('plain'), dark = info.intent.includes('dark')
  const find = re => info.rows.find(r => re.test(r.text))?.at
  const code = info.kit ?? info.rows[0]?.at
  const camera = find(/\bcamera:\s*"/) ?? code
  for (const f of frames) {
    const add = (rule, weight, problem, line, change) => {
      if (!(weight > (best.get(rule)?.weight ?? 0))) return
      best.set(rule, { rule, weight, frame: f.name, problem, line, change })
    }
    const ui = f.menu && f.menu !== 'play', study = f.name.endsWith(' study')
    const { hero: h, ground: g } = f
    for (const msg of f.problems ?? []) {
      const words = [...msg.matchAll(/"([^"]+)"/g)].map(m => m[0])
      const word = words[/overlap by/.test(msg) ? 1 : 0] ?? words[0]
      const row = word ? info.rows.findIndex(r => r.text.includes(word)) : -1
      const area = row >= 0 && info.rows.slice(0, row + 1).findLast(r => /ui\.Area\s*\{/.test(r.text))
      const at = (/overlap by/.test(msg) && area?.at) || info.rows[row]?.at || find(/ui\.Area\s*\{/) || code
      if (/overlap by/.test(msg)) add('overlap', 98, msg, at, 'on the second floating ui.Area set yields: true')
      if (/leaves the .* screen|does not fit|has no room|needs height|sticks out of/.test(msg))
        add('cut', 96, msg, at, /does not fit|needs height/.test(msg) ? 'wrap the line with u.text(words)' : 'move the ui.Area inside with anchor: .Center, dx: 0.0, dy: 0.0')
      if (/:1, needs/.test(msg)) add('words', 95, msg, at, 'use u.scene_text(words, 22.0) for outlined text over the scene')
    }
    if (f.unseen) add('unseen', 90, 'the camera never shows ' + f.unseen, camera, 'move it out from behind that, turn it to the camera, or take a steeper pitch')
    if (!study && !dark && f.black > limit('black') && f.centreBlack > limit('black') && (!ui || f.black > 0.96)) add('black', 80 + f.black * 12, pct(f.black) + ' of the view is nearly black', code,
      info.kit ? 'after Kit.open try k.frame.post.auto_exposure = 1.0' : 'before drawing try frame.post.auto_exposure = 1.0')
    if (!study && !plain && f.white > limit('white')) add('white', 80 + f.white * 12, pct(f.white) + ' of the view is nearly white', code,
      info.kit ? 'after Kit.open try k.frame.post.highlights = 0.4' : 'before drawing try frame.post.highlights = 0.4')
    if (ui && !plain && !dark && f.empty > limit('empty') && (f.menu === 'title' || f.menu === 'over'))
      add('empty', 50 + 10 * f.empty, pct(f.empty) + ' of the backdrop has little detail' + (f.colours < limit('colours') ? ', almost one colour' : ''), code,
        f.menu === 'title' ? 'give KitDesc a goal in tagline: "Find the way home"' : 'give k.over a result row such as [ui.Score { label: "Time", value: ui.clock(k.ticks.to_f32() / 60.0) }]')
    if (ui || f.name === 'close') continue
    if (!plain && info.terrain && !info.cover && g?.bare > limit('bare') && g.even > limit('even'))
      add('bare', 60 + g.bare * 20 + (f.nearby?.length < limit('kinds') ? 3 : 0), g.where + ', ' + pct(g.bare) + ' of the view is smooth ground with no cover block', info.terrain,
        'under terrain try cover ' + (/sand|desert/.test(info.kind) ? 'sand' : 'meadow'))
    // A lamp or a painted edge at night will not respond to a wider sun.
    const sunUp = Number(f.varied?.sun ?? info.sunHeight ?? 38) > 0 && f.name !== 'night study'
    if (sunUp && !plain && !dark && g?.share > 0.1 && g.hardness > limit('hardness') && g.darkness > limit('darkness') && info.sun)
      add('shadows', 45 + g.darkness * 8, 'ground has abrupt dark edges, possibly shadows (' + pct(g.darkness) + ' darker)', info.sun, 'on sun try width=3')
    if (!study && !plain && info.faces.length > limit('faces'))
      add('faces', 44, 'check the HUD, source names ' + info.faces.join(', '), info.rows.findLast(r => /\.(?:wear|face)\("|font:\s*ui\./.test(r.text))?.at ?? code, 'reuse the theme body with font: u.theme.body')
    for (const [fault, tick] of f.camera?.faults ?? []) {
      if (fault === 'gone') add('gone', 91, 'the camera lost the player at tick ' + tick, camera, 'in the camera recipe try lead 0')
      if (fault === 'hidden' || fault === 'walled') add('hidden', 92, 'something blocked the camera at tick ' + tick, camera, 'in the camera recipe try radius 0.35 and pass walls to k.follow')
    }
    if (!h || !/^(orbit|shoulder|chase)\b/.test(info.camera)) continue
    const distance = Number(/\bdistance ([\d.]+)/.exec(info.camera)?.[1])
    if (h.cut) add('cut', 84, h.where + ', player touches the edge', camera, 'in the camera recipe try lead 0')
    if (h.height < limit('height') && distance > 2)
      add('height', 78, h.where + ', player is only ' + pct(h.height) + ' as tall as the view', camera, 'in the camera recipe try distance ' + (distance * 0.65).toFixed(1))
    if (!dark && h.contrast && h.contrast < limit('contrast'))
      add('contrast', 72 - h.contrast, h.where + ', median contrast at the player outline is ' + h.contrast + ':1', code, 'try k.frame.post.shadows = 0.4 and check the silhouette again')
  }
  return [...best.values()].sort((a, b) => b.weight - a.weight).slice(0, 5)
}
