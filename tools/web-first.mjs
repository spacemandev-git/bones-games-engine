// tools/web-first.mjs DIR: writes DIR/game.first, the list of pipelines that the first picture of the game in DIR is drawn with on a phone, and its name into DIR/host.js. An iPhone's browser makes
// pipelines one after the other, and that is nearly all of a first visit there: with the list host.js begins them while the game is still on its way, and the game finds them made. What comes after the first picture stands in a second part, for the hidden frames that make shaders beside the page.
// The finished page is played once with a card that makes nothing (tools/wasm/stage.mjs), so the texts are those that a phone's card would get, to the letter. One that a phone asks for differently is made
// as without a list. Only phones fetch the file: an iPhone on a first visit, one with Chrome on every visit, for there the game asks for a third of these only when its world stands. BONES_BAKE=0 leaves it out. A fault here stops no build.
import { createHash } from 'node:crypto'; import { readFileSync, rmSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { gzipSync } from 'node:zlib'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { stage } from './wasm/stage.mjs'
const LINE_OF = /^const FIRST = '\w*'$/m, STAGES = ['vertex', 'fragment', 'compute']
/** The file's words: each line of a shader once, a text as numbers of lines, a layout and a text by number. `pipes` is what the first picture was drawn with, in the order it was asked for,
 *  and `after` what stood in the pictures behind it and was left out of the first, as a wood or the clouds. */
export const pack = made => { const lines = new Map(), texts = new Map(), lays = new Map(), nth = (m, k) => { if (!m.has(k)) m.set(k, m.size); return m.get(k) }
  const told = after => made.filter(e => e.drawn && !e.after === !after && e.layout !== 'auto').map(e => { const o = { ...e, layout: e.layout.map(l => nth(lays, JSON.stringify(l))) }; delete o.drawn; delete o.after; delete o.late; for (const k of STAGES) if (e[k]) { o[k] = { ...e[k], text: nth(texts, e[k].code) }; delete o[k].code } return o }), pipes = told(false), after = told(true)
  return { layouts: [...lays.keys()].map(l => JSON.parse(l)), texts: [...texts.keys()].map(t => t.split('\n').map(l => nth(lines, l))), lines: [...lines.keys()], pipes, after } }
const play = dir => new Promise((yes, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { first: dir } }), bell = setTimeout(() => { w.terminate(); no(Error('it took more than a minute')) }, 60000), end = f => x => { clearTimeout(bell); w.terminate(); f(x) }; w.once('message', end(yes)); w.once('error', end(no)) })

if (!isMainThread && workerData?.first) { const send = parentPort.postMessage.bind(parentPort), { made, shown, bad } = await stage(workerData.first); if (!shown) throw Error(bad ?? 'the game showed no picture'); send(made) }
else if (import.meta.main ?? process.argv[1]?.endsWith('web-first.mjs')) { const dir = process.argv[2], file = join(dir, 'game.first'), page = join(dir, 'host.js'), tell = name => { const h = readFileSync(page, 'utf8'); if (!LINE_OF.test(h)) throw Error('host.js has no place for the name of game.first any more'); writeFileSync(page, h.replace(LINE_OF, `const FIRST = '${name}'`)) }
  rmSync(file, { force: true }); tell('')
  if (process.env.BONES_BAKE !== '0') try { const all = pack(await play(dir))
    if (all.pipes.length) { const b = gzipSync(JSON.stringify(all), { level: 9 }); writeFileSync(file, b); tell(createHash('sha256').update(b).digest('hex').slice(0, 12)); console.log(`game.first: ${all.pipes.length} pipelines of the first picture on a phone and ${all.after.length} that come after it, ${Math.round(b.length / 1024)} KB`) }
  } catch (e) { rmSync(file, { force: true }); tell(''); console.error(`tools/web-first.mjs: ${String(e.message ?? e).split('\n')[0]}; phones begin the shaders when the game asks for them`) } }
