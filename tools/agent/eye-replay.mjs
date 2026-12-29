// A linked game records "last round" and restarts immediately. Replay those inputs
// with the link off to see the page a person gets. Use a private save in both cases.
import { writeFileSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { Refusal } from './core.mjs'
import { start, forget, reason } from './link.mjs'
import { toFile } from './script.mjs'
import { started, reached } from './web-start.mjs'
import { launch, serve, shoot } from '../browser.mjs'

export async function finish(ctx, game, build, size, { input, env, offset }, file) {
  const frames = input.frames + offset + 36, script = toFile(input.events.map(e => ({ ...e, t: e.t + offset })))
  if (!build.web) {
    const path = join(file, '..', 'replay.txt')
    writeFileSync(path, script)
    const p = start(ctx.session, game, { ...build, size, env: { ...env, BONES_LINK: '' }, frames, script: path, shot: file })
    const stop = () => forget(p.r), timer = setTimeout(stop, 240000)
    ctx.signal?.addEventListener('abort', stop)
    try {
      await p.exited
      if (p.code !== 0 || !existsSync(file)) throw new Refusal('ending replay failed: ' + reason(p.r))
    } finally {
      clearTimeout(timer); ctx.signal?.removeEventListener('abort', stop); stop(); rmSync(path, { force: true })
    }
    return
  }
  const [width, height] = size.split('x').map(Number), srv = await serve(build.web)
  let browser
  const stop = () => browser?.close().catch(() => {})
  try {
    browser = await launch(process.env.GPU === 'webgl2')
    ctx.signal?.addEventListener('abort', stop)
    const page = await browser.newPage({ viewport: { width, height } })
    const query = new URLSearchParams({ ...env, BONES_HEADLESS: '1', BONES_FRAMES: String(frames), BONES_SCRIPT: 'bones-script' })
    if (process.env.GPU === 'webgl2') query.set('gpu', 'webgl2')
    await page.route(srv.home + 'bones-script', r => r.fulfill({ body: script }))
    await page.goto(srv.home + '?' + query, { waitUntil: 'commit' })
    const failed = await started(page)
    if (failed) throw new Refusal(failed)
    await page.waitForFunction(reached, [frames + 1, true], { timeout: 240000 })
    if (await page.evaluate(() => window.bones.errors())) throw new Refusal('GPU error during ending replay')
    await shoot(page, file)
  } catch (e) { throw new Refusal('ending replay failed: ' + e.message) }
  finally { ctx.signal?.removeEventListener('abort', stop); await stop(); srv.close() }
}
