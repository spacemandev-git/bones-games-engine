// tools/site-cards.mjs OUT: makes the gallery of the page in OUT/index.html from site/demos.txt, and copies what each demo needs.
// Called by tools/build-site.sh. A demo without a build is not copied; one without a still gets no card. Pictures that have a
// small copy in site/img/small (tools/site-pictures.mjs) get a srcset.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { stamp, version } from './web-version.mjs'
const out = process.argv[2], repo = 'https://github.com/spacemandev-git/bones-games-engine', page = join(out, 'index.html')
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const bytes = d => readdirSync(d, { recursive: true }).map(f => join(d, f)).filter(f => statSync(f).isFile()).reduce((n, f) => n + statSync(f).size, 0)
const size = n => n < 995e3 ? `${Math.ceil(n / 1e3)} KB` : `${(n / 1e6).toFixed(1)} MB`
const small = existsSync('site/img/small') ? readdirSync('site/img/small').filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)) : []
const demos = [], left = []; let kind = ''
for (const line of readFileSync('site/demos.txt', 'utf8').split('\n')) {
  kind = /^# kind: (.+)$/.exec(line)?.[1] ?? kind
  if (!line.trim() || line.startsWith('#')) continue
  const [folder, name, what, keys = '', touch = ''] = line.split('|').map(s => s.trim()), id = basename(folder), build = join('site/demo', id), still = join(folder, 'still.webp')
  if (!what) throw Error(`site/demos.txt: "${line}" needs a folder, a name and what one does there`)
  if (!existsSync(join(build, 'game.wasm.gzip'))) { left.push(`${id}: no build`); continue }
  const part = f => existsSync(join(build, f)) ? statSync(join(build, f)).size : 0, film = part('film.mp4')
  // A visitor loads the game for one thread or the one for several, not both.
  const n = bytes(build) - part('small.webp') - part('game.threads.wasm.gzip') - film - part('film.webp'), to = join(out, 'demo', id)
  if (film > 2.5e6) throw Error(`the film of ${id} is over 2.5 MB`)
  // Every file of the demo is asked for with the mark of its build. An import map takes a name only as it is written, so it holds the two that lie beside the demos both ways.
  const v = version([...['host.js', 'game.wasm.gzip', 'game.threads.wasm.gzip'].map(f => join(build, f)), 'site/demo/webgl.js', 'site/demo/wgsl.wasm.gzip', 'engine/rhi/web/perf.js', 'engine/rhi/web/perf-overlay.js'])
  const map = JSON.stringify({ imports: Object.fromEntries(['webgl.js', 'perf.js'].flatMap(f => ['', v].map(q => [`./${f}${q}`, `../${f}${v}`]))) }), player = readFileSync('site/player.html', 'utf8')
  if (!/<script type="importmap">.*<\/script>/.test(player)) throw Error('site/player.html has no import map')
  // What the player must know of its files: how much of each is sent, and whether there is one for several threads.
  const packed = { ...Object.fromEntries(['game.wasm', 'game.threads.wasm'].map(f => [f, join(build, f + '.gzip')])), 'wgsl.wasm': 'site/demo/wgsl.wasm.gzip' }, sent = Object.fromEntries(Object.entries(packed).filter(([, f]) => existsSync(f)).map(([n, f]) => [n, statSync(f).size / gunzipSync(readFileSync(f)).length]))
  const mark = 'const SENT = {}, THREADS = true,'; if (!player.includes(mark)) throw Error('site/player.html does not say what is sent any more'); mkdirSync(to, { recursive: true }); writeFileSync(join(to, 'index.html'), stamp(player.replace(mark, `const SENT = ${JSON.stringify(sent)}, THREADS = ${!!sent['game.threads.wasm']},`).replace(/(<script type="importmap">).*(<\/script>)/, (_, a, z) => a + map + z), v))
  const d = { id, kind, folder, name, what, keys, touch, n, film, still: existsSync(still) }
  // "Run: ShiftLeft" is a button for the thumb; any other text says what fingers do in a demo that listens to them itself.
  const key = /^([^:]{1,12}): *([A-Z][A-Za-z0-9]+)$/.exec(touch); if (key) { d.button = `${key[1]}:${key[2]}`; d.touch = '' }
  // Without a 3D scene a demo runs in browsers without WebGPU too: demo/webgl.js and demo/wgsl.wasm, one copy for all.
  d.flat = existsSync('site/demo/wgsl.wasm.gzip') && !/name: "gfx"/.test(readFileSync(join(folder, 'package.blood'), 'utf8'))
  // In Chrome such a game runs in a worker, where the page's import map does not hold: there this line leads to the one copy.
  if (d.flat) writeFileSync(join(to, 'webgl.js'), `export * from '../webgl.js${v}'\n`)
  console.log(`${id.padEnd(16)} ${size(n).padStart(8)}${film ? `, film ${size(film)}` : '   no film: tools/film-demo.sh ' + id}${d.still ? '' : '   no still: not in the gallery'}`); demos.push(d)
  if (!d.still) continue
  if (statSync(still).size > 400 * 1024) throw Error(`${still} is over 400 KB`)
  cpSync(still, join(to, 'still.webp'))
  // The README of a demo may show the prompt or the recipes that made it.
  const readme = join(folder, 'README.md'), head = existsSync(readme) && readFileSync(readme, 'utf8').split('\n').find(l => /^#+ .*(prompt|recipe)/i.test(l))
  if (head) d.made = [/prompt/i.test(head) ? 'The prompt' : 'The recipes', `${repo}/blob/main/${readme}#${head.replace(/^#+ /, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')}`]
}
if (demos.some(d => d.flat)) for (const f of ['webgl.js', 'wgsl.wasm.gzip']) cpSync(join('site/demo', f), join(out, 'demo', f))
if (left.length) console.log(`left out: ${left.join(', ')}`)
// The first stands large beside the next two, then come rows of three; the last rows hold two where three do not come out even. So every row is full.
const cards = demos.filter(d => d.still)
const span = d => { const i = cards.indexOf(d), n = cards.length, rest = n > 2 ? n - 3 : n - 1, twos = rest % 3 === 0 ? 0 : rest % 3 === 2 ? 2 : Math.min(4, rest); return i < 1 ? 1 : i >= n - twos ? 2 : 3 }
const card = d => {
  const small = existsSync(join('site/demo', d.id, 'small.webp')), src = `demo/${d.id}/still.webp`, wide = { 1: '(min-width: 62rem) 62vw, 100vw', 2: '(min-width: 47.5rem) 48vw, 100vw', 3: '(min-width: 62rem) 32vw, (min-width: 47.5rem) 48vw, 100vw' }[span(d)]
  const pic = s => `<img ${s}src="${src}"${small ? ` ${s}srcset="demo/${d.id}/small.webp 960w, ${src} 1920w" sizes="${wide}"` : ''} width="1920" height="1080" alt="${esc(d.name)}: a frame of the demo">`
  return `<li class="demo of${span(d)}"><div class="still">${pic('data-')}<noscript>${pic('')}</noscript></div>
      <p class="kind">${esc(d.kind)}</p><h3>${esc(d.name)}</h3><p>${esc(d.what)}.</p>
      <div class="go"><button type="button" class="main" data-live="${d.id}" data-into="stage" aria-label="Play ${esc(d.name)}">Play</button><span class="size">${size(d.n)}</span><a href="${repo}/tree/main/${d.folder}" aria-label="Source of ${esc(d.name)}">Source</a>${d.made ? `<a href="${d.made[1]}" aria-label="${d.made[0]} that made ${esc(d.name)}">${d.made[0]}</a>` : ''}</div></li>`
}
let html = readFileSync(page, 'utf8')
const fill = (mark, text) => { if (!html.includes(mark)) throw Error(`site/index.html has no ${mark}`); html = html.replace(mark, () => text) }
fill('<!-- @PLAY@ -->', cards.length ? `<ul class="demos${cards.length > 2 ? ' long' : ''}">
    ${cards.map(card).join('\n    ')}
    </ul>` : '')
{
  const part = existsSync('site/part/grafts.html') ? readFileSync('site/part/grafts.html', 'utf8').split('\n') : []
  fill('<!-- @GRAFTS-STRIP@ -->', part[1] ?? ''); fill('<!-- @GRAFTS@ -->', part.slice(2).join('\n'))
}
// The trailer: site/trailer.txt holds the address of a YouTube video, or nothing. Nothing is asked of YouTube before the press (site.js).
{
  const line = readFileSync('site/trailer.txt', 'utf8').split('\n').map(l => l.trim()).find(l => l && !l.startsWith('#')) ?? '', id = /^(?:https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/))?([\w-]{11})(?:[?&#].*)?$/.exec(line)?.[1]
  if (line && !id) throw Error(`site/trailer.txt: "${line}" is no address of a YouTube video`)
  const poster = existsSync('site/img/trailer.webp') ? 'trailer' : 'flight'
  fill('<!-- @TRAILER@ -->', id ? `<section class="trailer cut" id="trailer">
  <div class="wrap">
    <h2>The trailer</h2>
    <p class="lead">Four minutes, all of it filmed in the engine, the music too.</p>
    <div class="reel"><img src="img/${poster}.webp" width="1600" height="900" loading="lazy" alt="${poster === 'trailer' ? 'Three low-poly heroes: one draws a bow, one lifts a sword, one holds a staff with a blue flame' : 'A sea of clouds'}"><a class="main" href="https://www.youtube.com/watch?v=${id}" data-video="${id}">Play the trailer</a></div>
    <p class="after">It plays from YouTube, which hears of you only when you press Play. If nothing plays here: <a href="https://www.youtube.com/watch?v=${id}">watch it on YouTube</a>.</p>
  </div>
</section>` : '')
  // For search engines and for previews of links. The picture that is shared stays the still.
  fill('<!-- @TRAILER-META@ -->', id ? `<meta property="og:video" content="https://www.youtube.com/embed/${id}"><meta property="og:video:type" content="text/html"><meta property="og:video:width" content="1280"><meta property="og:video:height" content="720">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoObject', name: 'Bones: the trailer', description: 'Four minutes from the Bones game engine. Every picture and every sound is made by it.', thumbnailUrl: /og:url" content="([^"]+)"/.exec(html)[1] + `img/${poster}.webp`, uploadDate: '2026-12-23', duration: 'PT4M19S', embedUrl: `https://www.youtube.com/embed/${id}`, url: `https://www.youtube.com/watch?v=${id}` })}</script>` : '')
  if (id) fill('This page loads nothing from other sites and', 'This page loads nothing from other sites, but for the trailer when you press Play, and')
}
// What the page counts, it counts here. Every package has its vertebra.
{
  const packages = readdirSync('engine').filter(d => existsSync(`engine/${d}/package.blood`)), bones = [...html.matchAll(/<li data-img[^>]*>.*?<h4><a [^>]*>(\w+)<\/a>/g)].map(m => m[1]), odd = [...packages.filter(p => !bones.includes(p)), ...bones.filter(b => !packages.includes(b))]
  if (odd.length) throw Error(`site/index.html: the spine and engine/ do not agree about ${odd.join(', ')}`)
  const { entries } = JSON.parse(readFileSync('library/index.json', 'utf8')), n = k => entries.filter(e => e.kind === k).length
  for (const [mark, v] of [['PACKAGES', packages.length], ['THINGS', entries.length], ['MODELS', n('models')], ['MATERIALS', n('materials')], ['DECALS', n('decals')], ['EFFECTS', n('effects')], ['SOUNDS', n('sounds')]]) html = html.replaceAll(`@${mark}@`, v)
}
fill('@VERSION@', JSON.parse(readFileSync('package.json', 'utf8')).version)
html = html.replace(/(<button[^>]* data-live="([^"]+)")/g, (all, tag, id) => {
  const d = demos.find(d => d.id === id); if (!d) throw Error(`the page has a button for ${id}, which has no build`)
  return `${tag} data-name="${esc(d.name)}" data-bytes="${d.n}" data-size="${size(d.n)}" data-keys="${esc(d.keys)}" data-touch="${esc(d.touch)}"${d.flat ? ' data-flat' : ''}${d.button ? ` data-button="${esc(d.button)}"` : ''}${d.film ? ` data-film="demo/${id}/film.mp4" data-film-size="${size(d.film)}" data-poster="demo/${id}/film.webp"` : d.still ? ` data-poster="demo/${id}/still.webp"` : ''}`
})
// Phones take the small copy: twice as many pixels as they are wide are plenty.
html = html.replace(/<img ([^>]*)src="img\/([\w-]+)\.webp"([^>]*)>/g, (all, a, name, b) => {
  if (!small.includes(name) || /srcset/.test(all)) return all
  const full = +/width="(\d+)"/.exec(all)[1], third = name === 'flight' ? '100vw' : '(min-width: 87rem) 52rem, 60vw'
  return `<img ${a}src="img/${name}.webp" srcset="img/small/${name}.webp 800w, img/${name}.webp ${full}w" sizes="(max-width: 760px) 66vw, ${third}"${b}>`
})
if (small.includes('hero-tall')) html = html.replace('srcset="img/hero-tall.webp"', 'srcset="img/small/hero-tall.webp 720w, img/hero-tall.webp 900w" sizes="(max-width: 500px) 55vw, 100vw"')
html = html.replace('id="shown-img"', `id="shown-img" data-small="${small.join(' ')}"`)
// A browser may keep a file for ten minutes and longer: with these marks a new page never runs with the script or the style of the last one.
for (const f of ['site.css', 'site.js']) fill(`"${f}"`, `"${f}${version([join('site', f)])}"`)
writeFileSync(page, html)
