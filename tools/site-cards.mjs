// tools/site-cards.mjs OUT [--without-demos]: writes into OUT/index.html what stands in lists: the gallery (site/demos.txt, and it gives each demo in OUT/demo its page),
// the features (site/features.tsv), what came when (site/versions.txt) and the packages (site/packages.txt).
// Called by tools/build-site.sh. --without-demos: the demos are not there, and their buttons show films. Pictures that have a
// small copy in site/img/small (tools/site-pictures.mjs) get a srcset.
import { cpSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { stamp, version } from './web-version.mjs'
import { picture, read } from './site-features.mjs'
import { paint } from './wasm/evening.mjs'
const out = process.argv[2], films = process.argv[3] === '--without-demos', repo = 'https://github.com/spacemandev-git/bones-games-engine', page = join(out, 'index.html')
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const bytes = d => readdirSync(d, { recursive: true }).map(f => join(d, f)).filter(f => statSync(f).isFile()).reduce((n, f) => n + statSync(f).size, 0)
const size = n => n < 995e3 ? `${Math.ceil(n / 1e3)} KB` : `${(n / 1e6).toFixed(1)} MB`
const small = existsSync('site/img/small') ? readdirSync('site/img/small').filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)) : []
const demos = []; let kind = '', plants = false
for (const line of readFileSync('site/demos.txt', 'utf8').split('\n')) {
  kind = /^# kind: (.+)$/.exec(line)?.[1] ?? kind
  plants ||= line === '# plants'
  if (!line.trim() || line.startsWith('#')) continue
  const grows = plants; plants = false
  const [folder, name, what, keys = '', touch = ''] = line.split('|').map(s => s.trim()), id = basename(folder), build = join(out, 'demo', id), still = join(folder, 'still.webp')
  if (!what) throw Error(`site/demos.txt: "${line}" needs a folder, a name and what one does there`)
  if (!films && !existsSync(join(build, 'game.wasm.gzip'))) throw Error(`${id} is not among the demos: node tools/site-demos.mjs make`)
  if (!existsSync(still) || statSync(still).size > 400 * 1024) throw Error(`${id} needs ${still}, 1920 x 1080 and not over 400 KB`)
  const part = f => existsSync(join(build, f)) ? statSync(join(build, f)).size : 0, film = part('film.mp4')
  const n = bytes(build) - part('small.webp') - film - part('film.webp')
  if (film > 2.5e6) throw Error(`the film of ${id} is over 2.5 MB`)
  const d = { id, kind, folder, name, what, keys, touch, n, film, plants: grows, still }
  // "Run: ShiftLeft" is a button for the thumb; any other text says what fingers do in a demo that listens to them itself.
  const key = /^([^:]{1,12}): *([A-Z][A-Za-z0-9]+)$/.exec(touch); if (key) { d.button = `${key[1]}:${key[2]}`; d.touch = '' }
  // Without a 3D scene a demo runs in browsers without WebGPU too: demo/webgl.js and demo/wgsl.wasm, one copy for all.
  d.flat = !/name: "gfx"/.test(readFileSync(join(folder, 'package.blood'), 'utf8'))
  if (!films) {
    // Every file of the demo is asked for with the mark of its build. An import map takes a name only as it is written, so it holds the two that lie beside the demos both ways.
    const v = version([...['host.js', 'game.wasm.gzip'].map(f => join(build, f)), join(out, 'demo/webgl.js'), join(out, 'demo/wgsl.wasm.gzip'), 'engine/rhi/web/perf.js', 'engine/rhi/web/perf-overlay.js'])
    const map = JSON.stringify({ imports: Object.fromEntries(['webgl.js', 'perf.js'].flatMap(f => ['', v].map(q => [`./${f}${q}`, `../${f}${v}`]))) }), player = readFileSync('site/player.html', 'utf8')
    if (!/<script type="importmap">.*<\/script>/.test(player)) throw Error('site/player.html has no import map')
    // What the player must know of its files: how much of each is sent, and how much comes before the game starts.
    const packed = { 'game.wasm': join(build, 'game.wasm.gzip'), 'wgsl.wasm': join(out, 'demo/wgsl.wasm.gzip') }, sent = Object.fromEntries(Object.entries(packed).map(([n, f]) => [n, statSync(f).size / gunzipSync(readFileSync(f)).length]))
    const mark = 'const SENT = {}, ALL = 0,'; if (!player.includes(mark)) throw Error('site/player.html does not say what is sent any more')
    const page = player.replace(mark, `const SENT = ${JSON.stringify(sent)}, ALL = ${part('host.js') + part('game.wasm.gzip')},`).replace(/(<script type="importmap">).*(<\/script>)/, (_, a, z) => a + map + z)
    writeFileSync(join(build, 'index.html'), stamp(paint(page, folder), v))
    // In Chrome such a game runs in a worker, where the page's import map does not hold: there this line leads to the one copy.
    if (d.flat) writeFileSync(join(build, 'webgl.js'), `export * from '../webgl.js${v}'\n`)
  }
  console.log(`${id.padEnd(16)} ${size(n).padStart(8)}${film ? `, film ${size(film)}` : '   no film: tools/film-demo.sh ' + id}`); demos.push(d)
  cpSync(still, join(build, 'still.webp'))
  // The README of a demo may show the prompt or the recipes that made it.
  const readme = join(folder, 'README.md'), head = existsSync(readme) && readFileSync(readme, 'utf8').split('\n').find(l => /^#+ .*(prompt|recipe)/i.test(l))
  if (head) d.made = [/prompt/i.test(head) ? 'The prompt' : 'The recipes', `${repo}/blob/main/${readme}#${head.replace(/^#+ /, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')}`]
}
// The first stands large beside the next two, then come rows of three; the last rows hold two where three do not come out even. So every row is full.
// The trailer is the last card: site/trailer.txt holds the address of a YouTube video, or nothing. Nothing is asked of YouTube before the press (site.js).
const film = (() => {
  const line = readFileSync('site/trailer.txt', 'utf8').split('\n').map(l => l.trim()).find(l => l && !l.startsWith('#')) ?? '', id = /^(?:https:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/))?([\w-]{11})(?:[?&#].*)?$/.exec(line)?.[1]
  if (line && !id) throw Error(`site/trailer.txt: "${line}" is no address of a YouTube video`)
  return id
})()
const cards = [...demos]; if (film) cards.push({ id: 'trailer', film })
const span = d => { const i = cards.indexOf(d), n = cards.length, rest = n > 2 ? n - 3 : n - 1, twos = rest % 3 === 0 ? 0 : rest % 3 === 2 ? 2 : Math.min(4, rest); return i < 1 ? 1 : i >= n - twos ? 2 : 3 }
const card = d => {
  if (d.id === 'trailer') return `<li class="demo of${span(d)}" id="trailer"><div class="still"><img src="img/trailer.webp" width="1600" height="900" loading="lazy" alt="Three low-poly heroes: one draws a bow, one lifts a sword, one holds a staff with a blue flame"></div>
      <p class="kind">All of it in four minutes</p><h3>The trailer</h3><p>Filmed in the engine, the music too. It plays from YouTube, which hears of you only when you press Watch.</p>
      <div class="go"><a class="main" href="https://www.youtube.com/watch?v=${film}" data-video="${film}">Watch</a></div></li>`
  const small = existsSync(join('site/demo', d.id, 'small.webp')), src = `demo/${d.id}/still.webp`, wide = { 1: '(min-width: 62rem) 62vw, 100vw', 2: '(min-width: 47.5rem) 48vw, 100vw', 3: '(min-width: 62rem) 32vw, (min-width: 47.5rem) 48vw, 100vw' }[span(d)]
  const pic = s => `<img ${s}src="${src}"${small ? ` ${s}srcset="demo/${d.id}/small.webp 960w, ${src} 1920w" sizes="${wide}"` : ''} width="1920" height="1080" alt="${esc(d.name)}: a frame of the demo">`
  return `<li class="demo of${span(d)}" id="demo-${d.id}"><div class="still">${pic('data-')}<noscript>${pic('')}</noscript></div>
      <p class="kind">${esc(d.kind)}</p><h3>${esc(d.name)}</h3><p>${esc(d.what)}.</p>
      <div class="go"><button type="button" class="main" data-live="${d.id}" data-into="stage" aria-label="Play ${esc(d.name)}">Play</button><span class="size">${size(d.n)}</span><a href="${repo}/tree/main/${d.folder}" aria-label="Source of ${esc(d.name)}">Source</a>${d.made ? `<a href="${d.made[1]}" aria-label="${d.made[0]} that made ${esc(d.name)}">${d.made[0]}</a>` : ''}</div></li>`
}
let html = readFileSync(page, 'utf8')
const fill = (mark, text) => { if (!html.includes(mark)) throw Error(`site/index.html has no ${mark}`); html = html.replace(mark, () => text) }
fill('<!-- @PLAY@ -->', cards.length ? `<ul class="demos${cards.length > 2 ? ' long' : ''}">
    ${cards.map(card).join('\n    ')}
    </ul>` : '')
fill('<!-- @GRAFTS@ -->', existsSync('site/part/grafts.html') ? readFileSync('site/part/grafts.html', 'utf8').split('\n').slice(1).join('\n') : '')
{
  const id = film
  // For search engines and for previews of links. The picture that is shared stays the still.
  fill('<!-- @TRAILER-META@ -->', id ? `<meta property="og:video" content="https://www.youtube.com/embed/${id}"><meta property="og:video:type" content="text/html"><meta property="og:video:width" content="1280"><meta property="og:video:height" content="720">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoObject', name: 'Bones: the trailer', description: 'Four minutes from the Bones game engine. Every picture and every sound is made by it.', thumbnailUrl: /og:url" content="([^"]+)"/.exec(html)[1] + `img/trailer.webp`, uploadDate: '2026-12-23', duration: 'PT4M19S', embedUrl: `https://www.youtube.com/embed/${id}`, url: `https://www.youtube.com/watch?v=${id}` })}</script>` : '')
  if (id) fill('This page loads nothing from other sites and', 'This page loads nothing from other sites, but for the trailer when you press Watch, and')
}
// The features: a group is folded and shows three of its pictures; opened, what has a picture comes first. The name of each leads to its guide.
const groups = read(), guide = r => `${repo}/blob/main/${r.guide}`
{
  const thumb = r => `<img src="img/thumb/${picture(r).name}.webp" width="320" height="180" loading="lazy" alt="">`
  // A picture with a film of the same name in site/reel plays it.
  const shown = r => existsSync(`site/reel/${r.shows}.mp4`) ? `<span class="reel">${thumb(r)}<a class="main" href="reel/${r.shows}.mp4" data-reel="${esc(r.name)}" aria-label="Play a film of it: ${esc(r.name)}">Play</a></span>` : thumb(r)
  const item = r => `<li${r.shows ? ' class="pic"' : ''}>${r.shows ? shown(r) : ''}<h4><a href="${guide(r)}">${esc(r.name)}</a></h4><p>${r.what} <small>${r.since}</small></p></li>`
  fill('<!-- @FEATURES@ -->', groups.map(g => { const seen = g.rows.filter(r => r.shows), rest = g.rows.filter(r => !r.shows)
    return `<details class="feat" id="f-${g.key}" data-words="${esc(g.name.toLowerCase() + ' ' + g.words)}"><summary><span class="strip">${seen.slice(0, 3).map(thumb).join('')}</span><h3>${esc(g.name)} <span>${g.rows.length}</span></h3><p>${esc(g.about)}</p></summary>
      ${[seen, rest].filter(l => l.length).map(l => `<ul>\n      ${l.map(item).join('\n      ')}</ul>`).join('')}</details>` }).join('\n    '))
  html = html.replaceAll('@FEATURES@', groups.reduce((n, g) => n + g.rows.length, 0)).replaceAll('@GROUPS@', groups.length)
}
// What came when.
{
  const list = readFileSync('site/versions.txt', 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|').map(s => s.trim())), rows = groups.flatMap(g => g.rows), most = Math.max(...list.map(l => +l[2]))
  const known = new Set(list.map(l => l[0])); for (const r of rows) for (const v of r.since.match(/0\.\d+/g)) if (!known.has(v)) throw Error(`site/versions.txt has no ${v}, but "${r.name}" came with it`)
  // The day of a version is told by CHANGELOG.md, and one that has none is not out.
  const dated = v => { const d = new RegExp(`^## \\[${v.replace('.', '\\.')}\\.0\\] - (\\d+)-(\\d+)-(\\d+)`, 'm').exec(readFileSync('CHANGELOG.md', 'utf8')); return d ? new Date(Date.UTC(d[1], d[2] - 1, d[3])).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'Not out yet' }
  const count = readdirSync('engine').filter(d => existsSync(`engine/${d}/package.blood`)).length; if (+list[0][2] !== count) throw Error(`site/versions.txt says ${list[0][2]} packages in its first line, and engine/ has ${count}`)
  fill('<!-- @WHEN@ -->', list.map(([v, date, packages, what]) => { const day = date === '@DAY@' ? dated(v) : date; const fresh = rows.filter(r => new RegExp(`^${v.replace('.', '\\.')}(?!\\d)`).test(r.since) ).length, better = rows.filter(r => r.since.endsWith(`better in ${v}`)).length
    return `<li style="--w:${(packages / most).toFixed(3)}"><span class="bone"></span><h3>${v}</h3><p><b>${esc(what)}.</b> <span>${day}, ${packages} packages. <a href="#features" data-find="${v}">${fresh} new features${better ? `, ${better} better` : ''}</a></span></p></li>` }).join('\n      '))
}
// What the page counts, it counts here. Every package stands in the list.
{
  const packages = readdirSync('engine').filter(d => existsSync(`engine/${d}/package.blood`)), regions = []
  for (const l of readFileSync('site/packages.txt', 'utf8').split('\n').filter(l => l && l[0] !== '#')) { const [a, b] = l.split(' | '); if (a[0] === '@') regions.push([a.slice(1), b, []]); else regions.at(-1)[2].push([a, b]) }
  const told = regions.flatMap(r => r[2].map(p => p[0])), odd = [...packages.filter(p => !told.includes(p)), ...told.filter((b, i) => !packages.includes(b) || told.indexOf(b) !== i)]
  if (odd.length) throw Error(`site/packages.txt and engine/ do not agree about ${odd.join(', ')}`)
  fill('<!-- @PACKAGES@ -->', regions.map(([name, about, list]) => `<h3>${name} <span>${list.length}</span></h3><p>${esc(about)}</p>
      <ul>${list.map(([n, t]) => `<li><b><a href="${repo}/${existsSync(`engine/${n}/README.md`) ? `blob/main/engine/${n}/README.md` : `tree/main/engine/${n}`}">${n}</a></b> ${esc(t)}</li>`).join('')}</ul>`).join('\n      '))
  const entries = JSON.parse(readFileSync('library/index.json', 'utf8')).entries.filter(e => e.kind !== 'tunes'), n = k => entries.filter(e => e.kind === k).length
  for (const [mark, v] of [['PACKAGES', packages.length], ['THINGS', entries.length], ['MODELS', n('models')], ['MATERIALS', n('materials')], ['DECALS', n('decals')], ['EFFECTS', n('effects')], ['SOUNDS', n('sounds')]]) html = html.replaceAll(`@${mark}@`, v)
}
fill('@VERSION@', JSON.parse(readFileSync('package.json', 'utf8')).version)
html = html.replace(/@SIZE (\w+)@/g, (_, id) => films ? '? MB' : size(demos.find(d => d.id === id).n))
html = html.replace(/(<button[^>]* data-live="([^"]+)")/g, (all, tag, id) => {
  const d = demos.find(d => d.id === id); if (!d) throw Error(`the page has a button for ${id}, which has no build`)
  return `${tag} data-name="${esc(d.name)}" data-bytes="${d.n}" data-size="${size(d.n)}" data-keys="${esc(d.keys)}" data-touch="${esc(d.touch)}"${films ? ' data-film-only' : ''}${d.flat ? ' data-flat' : ''}${d.plants ? ' data-plants' : ''}${d.button ? ` data-button="${esc(d.button)}"` : ''}${d.film ? ` data-film="demo/${id}/film.mp4" data-film-size="${size(d.film)}" data-poster="demo/${id}/film.webp"` : ` data-poster="demo/${id}/still.webp"`}`
})
// Phones take the small copy: twice as many pixels as they are wide are plenty.
html = html.replace(/<img ([^>]*)src="img\/([\w-]+)\.webp"([^>]*)>/g, (all, a, name, b) => {
  if (!small.includes(name) || /srcset/.test(all)) return all
  const full = +/width="(\d+)"/.exec(all)[1], third = /class="half"/.test(all) ? '(min-width: 62rem) 24rem, 50vw' : '(min-width: 87rem) 52rem, 60vw'
  return `<img ${a}src="img/${name}.webp" srcset="img/small/${name}.webp 800w, img/${name}.webp ${full}w" sizes="(max-width: 760px) 66vw, ${third}"${b}>`
})
if (small.includes('hero-tall')) html = html.replace('srcset="img/hero-tall.webp"', 'srcset="img/small/hero-tall.webp 720w, img/hero-tall.webp 900w" sizes="(max-width: 500px) 55vw, 100vw"')
// A browser may keep a file for ten minutes and longer: with these marks a new page never runs with the script or the style of the last one.
for (const f of ['site.css', 'site.js']) fill(`"${f}"`, `"${f}${version([join('site', f)])}"`)
writeFileSync(page, html)
