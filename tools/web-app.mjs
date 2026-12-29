// node tools/web-app.mjs GAME DIR [TITLE]: what a phone's Home Screen needs of a page: DIR/web-app.json with the game's name, its icon where games/GAME/icon.png is one, and the lines in
// DIR/index.html that name both. A game opened from there has the whole screen, with no bars of the browser, which on an iPhone no page gets in another way. `.json`, for every web server knows that.
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
/// The title a game gives itself in its code, else its folder's name in words.
export const title = (dir, name) => { for (const f of existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.blood') && !f.endsWith('_tests.blood')).sort((a, b) => (b === name + '.blood') - (a === name + '.blood')) : []) { const m = /\b(?:KitDesc \{[^}]*?\btitle: |App\.open\()"([^"$\\]+)"/.exec(readFileSync(join(dir, f), 'utf8')); if (m) return m[1] }
  return name.replace(/(^|_)(\w)/g, (_, gap, c) => (gap && ' ') + c.toUpperCase()) }
/// The page with those lines, and the file they name. `icon` is a picture's width and height.
export const app = (html, name, icon) => { const head = '<title>'; if (!html.includes(head)) throw Error('the page has no title any more')
  return [html.replace(head, `<link rel="manifest" href="./web-app.json"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="icon" href="data:,">${icon ? '<link rel="apple-touch-icon" href="./icon.png">' : ''}${head}`),
    JSON.stringify({ name, short_name: name, id: './', start_url: './', scope: './', display: 'fullscreen', background_color: '#0b0b10', theme_color: '#0b0b10', ...icon && { icons: [{ src: './icon.png', sizes: icon.join('x'), type: 'image/png' }] } })] }
if (process.argv[1] === import.meta.filename) { const [, , game, out, named] = process.argv, dir = join(process.env.BONES_PLACE || join(import.meta.dirname, '..'), 'games', game), icon = join(dir, 'icon.png'), page = join(out, 'index.html'); let size
  if (existsSync(icon)) { const b = readFileSync(icon); size = [b.readUInt32BE(16), b.readUInt32BE(20)]; copyFileSync(icon, join(out, 'icon.png')) }
  const [html, json] = app(readFileSync(page, 'utf8'), named || title(dir, game), size); writeFileSync(page, html); writeFileSync(join(out, 'web-app.json'), json) }
