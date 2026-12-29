// node tools/wasm/evening.mjs GAME index.html: the picture that a page shows while it loads gets the hour and weather of the game's own sky, and the loading picture
// itself (engine/rhi/web/loading.js) where the page says `/*loading*/`. tools/pack.sh does it with the page of a release.
// With a folder for index.html only the picture that the game names in `App.loading` goes there, for a release keeps the other files in one, which nobody opens so early.
// Which one that is stands in the game: `sky look=moonlit` of a scene, or `sky.Look.named("moonlit")`. A game that names none keeps the evening.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

/// Four colours of the sky from above to the horizon, the sun or moon and its glow, the ground and two hills, and how strong the lamp in the middle is.
export const HOURS = {
  evening: '2c3f66 6d7fa3 d8b49c e9b98a ffd9a0 f0a870 1a2418 27351f 1d2a1c b3',
  night: '060a16 0d1730 1b2a4a 2b3b5c dbe6ff 6f8fd0 070b12 0c131f 090f19 b3',
  dawn: '4a5c86 9aa3c0 e3b9b4 f4cfae ffe6c4 f2b9a0 27332a 35443a 2b392f 00',
  day: '3f78bd 77a8d8 b3d2e8 d9e6e6 fff6dd fff0cc 38502a 4c6a38 40592f 00',
  grey: '6b747e 8a939c a5acb1 b7bbbc d3d6d6 b9bdbe 2c332f 3b443e 323a35 00',
  snow: '7f8d9f a3b0bf c3ccd5 dce1e6 f3f5f7 dfe5ea c9d1d8 dde3e8 d2d9e0 00',
  sand: '7d7a72 b39c7c d3b183 e2bf8c ffe9bd efc78c 7a5c3a 93704a 866542 00',
}
const LOOKS = { night: 'moonlit misty_night dark_night night noir blue_hour', dawn: 'dawn', day: 'fair spring tropical clear', grey: 'overcast rain storm fog mist rainy_dusk', snow: 'snowfall winter snow', sand: 'desert dust' }
export const hour = look => Object.keys(LOOKS).find(k => LOOKS[k].split(' ').includes(look)) ?? 'evening'
/// The first look that the game names: in its scenes, else in its code.
export function look(dir) {
  const of = (d, end, re) => { for (const f of existsSync(d) ? readdirSync(d).filter(f => f.endsWith(end)).sort() : []) { const m = re.exec(readFileSync(join(d, f), 'utf8')); if (m) return m[1] } }
  return of(join(dir, 'assets'), '.scene', /^\s*sky\b[^#\n]*\blook=(\w+)/m) ?? of(dir, '.blood', /^(?!\s*\/\/).*\bLook\.named\("(\w+)"\)/m)
}
/// What the game says of the loading picture: "bones" where it says nothing, "none", or a picture among its assets: `App.loading("cover.png")` in its code.
export const loading = dir => { for (const f of existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.blood') && !/tests?\.blood$/.test(f)).sort() : []) { const m = /^(?!\s*\/\/).*\bApp\.loading\("([^"]*)"\)/m.exec(readFileSync(join(dir, f), 'utf8')); if (m) return m[1] || 'none' } return 'bones' }
const script = () => readFileSync(join(import.meta.dirname, '../../engine/rhi/web/loading.js'), 'utf8').replace(/^\s*\/\/.*\n/gm, '').replace(/^ +/gm, '')
const quoted = s => encodeURI(s).replace(/[&"'<>#?]/g, c => '%' + c.charCodeAt(0).toString(16))
/// A picture of the game's own stands in the middle, and the thin bar goes on as it is.
export const paint = (html, dir) => { const l = loading(dir), page = html.replace(HOURS.evening, HOURS[hour(look(dir))]); if (l === 'bones') return page.replace('/*loading*/', script); if (l === 'none') return page
  const img = css => `<img src="./${quoted(l)}" alt="" style="max-width:80vw;max-height:60vh;${css}">`; return page.replace('<canvas></canvas><i></i>', s => s.replace('<i>', img('position:absolute;inset:0;margin:auto') + '<i>')).replace('<div id="bar">', s => img('margin:auto') + s) }
if (process.argv[1] === import.meta.filename) { const [, , game, file] = process.argv, dir = join(process.env.BONES_PLACE || join(import.meta.dirname, '../..'), 'games', game), own = loading(dir), to = file.endsWith('.html') ? dirname(file) : file; if (to !== file) writeFileSync(file, paint(readFileSync(file, 'utf8'), dir))
  if (!['bones', 'none'].includes(own)) { const from = join(dir, 'assets', own); if (!existsSync(from)) { console.error(`App.loading("${own}"): there is no ${from}`); process.exit(1) } if (!existsSync(join(to, own))) { mkdirSync(dirname(join(to, own)), { recursive: true }); copyFileSync(from, join(to, own)) } } }
