// node tools/net_line/browse.mjs ENGINE URL KEY NAME COUNT SECONDS FOLDER: COUNT players in one page of a real browser (chromium or firefox; wschromium, wsfirefox: without direct lines). Writes FOLDER/NAME-i.rows.
import { createServer } from 'node:http'; import { readFileSync, writeFileSync } from 'node:fs'; import { installed } from '../browser.mjs'
const [kind, url, key, name, count, seconds, folder] = process.argv.slice(2), here = import.meta.dirname, build = process.env.LINE_BUILD
const files = { '/': [`${here}/page.html`, 'text/html'], '/?ws': [`${here}/page.html`, 'text/html'], '/line.wasm': [`${build}/line.wasm`, 'application/wasm'] }
const s = createServer((q, r) => { const f = files[q.url]; if (!f) { r.statusCode = 404; return r.end() } r.setHeader('content-type', f[1]); r.end(readFileSync(f[0])) }); await new Promise(r => s.listen(0, '127.0.0.1', r))
const engine = kind.replace(/^ws/, '')
const { chromium, firefox } = await import('playwright-core')
// Without a sandbox, for it runs in a namespace of its own; without the graphics card, for nothing is drawn.
const b = engine === 'firefox' ? await firefox.launch({ headless: true }) : await chromium.launch({ executablePath: installed(), args: ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-software-rasterizer', '--disable-background-networking', '--allow-loopback-in-peer-connection'] })
try {
  const p = await b.newPage({ viewport: { width: 200, height: 100 } }); p.on('pageerror', e => console.error(`${engine}: ${e.message}`)); p.on('console', m => m.type() === 'error' && console.error(`${engine}: ${m.text()}`))
  await p.goto(`http://127.0.0.1:${s.address().port}/${kind === engine ? '' : '?ws'}`); await p.waitForFunction(() => window.go)
  const all = await p.evaluate(a => window.go(...a), [url, key, name, +count, +seconds]); all.forEach((x, i) => writeFileSync(`${folder}/${name}-${i}.rows`, Buffer.from(x, 'base64')))
  console.error(`${engine} ${b.version()}: ${all.length} players, ${await p.evaluate(() => window.direct)} of them on a direct line at the end`)
} finally { await b.close(); s.close(); s.closeAllConnections() }
