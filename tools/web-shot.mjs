// node tools/web-shot.mjs GAME OUT.png [frames] [query]: runs a web build in headless Chromium, fails on any GPU error. LOG=1 also prints what the page logs.
import { join } from 'node:path'
import { launch, shoot, serve } from './browser.mjs'
const [game, out, frames = '30', query = ''] = process.argv.slice(2), srv = await serve(join('build/web', game))
const b = await launch(query.includes('gpu=webgl2'))
let bad = 0, anew = false, died = false
try { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', m => { anew ||= m.text().includes('the page loads itself once more'); died ||= m.text().includes('external Instance reference'); if (m.type() === 'error' && !m.text().includes('404')) { bad++; console.error('[page]', m.text()) } else if (process.env.LOG) console.log('[page]', m.text()) }); p.on('pageerror', e => { bad++; console.error('[page]', e.message) })
  await p.goto(`${srv.home}?BONES_WHOLE=1&${query}`); // The page says so itself when the game cannot start or go on: no use in waiting then.
  // On a crowded machine a browser may wait half a minute for its graphics card. That is not the game's time, which begins when the card is there.
  const wait = (n, seconds, what) => p.waitForFunction(n => window.bones && window.bones.frames >= n || document.getElementById('m')?.style.display === 'grid', n, { timeout: seconds * 1000 }).catch(async () => { throw Error(`${what} after ${seconds} s, ${await p.evaluate(() => window.bones?.frames ?? 'no')} frames`) })
  await wait(0, 120, 'no graphics card'); await wait(+frames, 45, 'the picture is not there')
  if (!await p.evaluate(n => window.bones?.frames >= n, +frames)) throw Error('stopped: ' + await p.evaluate(() => document.getElementById('m').textContent))
  if (!await shoot(p, out)) { bad++; console.error('the picture is one flat colour') } console.log(JSON.stringify({ frames: await p.evaluate(() => bones.frames), gpuErrors: await p.evaluate(() => bones.errors()), threads: await p.evaluate(() => bones.threads()) }))
  // Dawn's words for a graphics process that is gone. The picture is there all the same, but a player saw the page begin twice, so the game stays wrong here.
  if (anew) console.error(`${died ? 'the GPU process crashed' : 'the GPU went away'}, the page came back`) } catch (e) { bad++; console.error(String(e.message)) } finally { await b.close(); srv.close() }
process.exit(bad ? 1 : 0)
