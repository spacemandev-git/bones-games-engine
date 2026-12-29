// tools/web-version.mjs DIR: writes into DIR/index.html which build this is, so that a browser never puts a new page together with files of an older build from its
// cache. The page asks for host.js?v=…, and host.js hands the same on to all it loads itself. `v` stands for the content of every file named here.
// Before that it writes into DIR/host.js whether there is a game.pack, so that a game does not wait for the answer that there is none.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const FILES = ['host.js', 'game.wasm', 'game.pack', 'game.kept', 'game.first', 'webgl.js', 'wgsl.wasm', 'perf.js', 'perf-overlay.js', 'video.js']
/** What stands for the content of these files, those that are not there left out: "?v=" and twelve letters and digits. */
export const version = files => { const h = createHash('sha256'); for (const f of files) if (existsSync(f)) h.update(createHash('sha256').update(readFileSync(f)).digest()); return '?v=' + h.digest('hex').slice(0, 12) }
/** The page `html` that asks for the build `v`. A build made twice keeps one mark. */
export const stamp = (html, v) => { const out = html.replace(/'\.\/(host\.js|game\.wasm)(\?v=\w*)?'/g, (_, f) => `'./${f}${v}'`); if (!out.includes(`'./host.js${v}'`) || !out.includes(`'./game.wasm${v}'`)) throw Error('the page does not name ./host.js and ./game.wasm any more'); return out }
/** The host.js that knows whether there is a game.pack. */
export const packed = (host, there) => { const line = /^const PACKED = \w+$/m; if (!line.test(host)) throw Error('host.js has no place for the pack any more'); return host.replace(line, `const PACKED = ${there}`) }
if (import.meta.main ?? process.argv[1]?.endsWith('web-version.mjs')) { const d = process.argv[2], f = join(d, 'index.html'), h = join(d, 'host.js'); writeFileSync(h, packed(readFileSync(h, 'utf8'), existsSync(join(d, 'game.pack')))); writeFileSync(f, stamp(readFileSync(f, 'utf8'), version(FILES.map(n => join(d, n))))) }
