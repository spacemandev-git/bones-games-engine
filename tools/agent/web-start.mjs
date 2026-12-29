// Waits for a game in a browser to start. Used by web-host.mjs; apart from it, so that it can be tested without a browser.
import { availableParallelism, loadavg } from 'node:os'
import { shoot, MACHINE } from '../browser.mjs'
import { EV } from './script.mjs'
import { join } from 'node:path'
import { trapped, hangs } from './web-fault.mjs'
import { writeFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'

/// How long a page may take, in ms. A big game on a full machine needs more than one minute.
export const PATIENCE = 240000
/// Resolves to '' once the game runs, or to why it will not: at once when the page reports an error or dies, else after `limit` ms.
export async function started(page, limit = PATIENCE, every = 100) {
  let over = false, timer; const ends = [
    new Promise(ok => { page.once('pageerror', e => ok(e.message)); page.once('crash', () => ok('the page has died. It may have run out of memory: close other programs and try again')); page.once('close', () => ok('the page was closed')) }),
    new Promise(ok => { timer = setTimeout(() => ok(`the game has not started within ${Math.round(limit / 1000)} s (load ${loadavg()[0].toFixed(0)} on ${availableParallelism()} cores). ${loadavg()[0] > availableParallelism() ? 'The machine is busy: wait until other work is done, then try again' : 'The machine is not busy, so look for something endless in init'}`), limit) }),
    (async () => { while (!over) { const s = await page.evaluate(() => window.bones ? { up: true } : { said: document.getElementById('m')?.textContent }); if (s.up) return ''; if (s.said) return s.said; await new Promise(ok => setTimeout(ok, every)) } })().catch(e => new Promise(ok => setTimeout(ok, 200, `the page is gone: ${e.message}`)))   // its own last word, if there is one, comes first
  ]
  try { return await Promise.race(ends) } finally { over = true; clearTimeout(timer) }
}

/// Resolves to '' as soon as the game has answered a tool, or to why it never will: it goes on drawing and reads nothing. `frames` gives the pictures so far, or null while shaders are made; a game that stands still may be loading.
/// So may one that draws: as long as it shows a loading screen it reads nothing (`Agent.loading`), and with five pages at once on a full machine that takes far more than ten seconds.
export async function unheard(frames, heard, wait = 60000, every = 250) {
  for (let from = await frames(), t0 = Date.now(); ;) {
    if (heard()) return ''; await new Promise(ok => setTimeout(ok, every)); if (Date.now() - t0 < wait) continue
    const now = await frames(); if (heard()) return ''
    if (from !== null && now - from >= 30) return `this game draws, but nothing in it has read what tools ask for ${Math.round(wait / 1000)} s: does it reach Kit.open or Agent.open, and then k.begin or agent.begin in every frame? Or does it call k.loading() or agent.loading for ever?`
    from = now; t0 = Date.now()
  }
}

/** Runs in the page: opens its link, or says why there is none. Requests come many at once and are answered in turn, so `todo` says of each that waits whether it is ticks of which nobody sees more
 *  than the last: as long as such a one is next the page plays as fast as it can, not one tick for each picture of the screen. */
export const opened = () => { const l = window.bones.link; if (!l) return window.bones.noLink || 'this game has no link'; l.todo = []; l.send = t => { if (t.startsWith('scene ')) return void window.bonesReply(t); const was = l.todo.shift(); l.fast = !!l.todo[0]?.fast; if (was?.step && !l.todo.length) l.hold = true; window.bonesReply(t) }; return '' }
/** Runs in the page: hands it one request. */
export const pass = line => { const l = window.bones.link; l.in.push(line); l.hold = false; const step = /^\d+ step /.test(line); l.todo.push({ step, fast: step && /^\d+ step \d+ (none|last)/.test(line) }); l.fast = l.todo[0].fast }

/** Runs in the page: whether picture `n` is there, or the last one of a game that BONES_FRAMES has ended. The page counts pictures that were shown, and a game's first frames run ahead of
 * its picture, so such a game may stand still for good some fifteen short of its number. It has ended when no picture came for eight times the longest wait between two, 0.7 s at least. */
export const reached = ([n, ends]) => { const b = window.bones, now = performance.now(), w = b.waited ??= { frames: -1, at: now, longest: 0 }
  if (b.frames >= n) return true; if (b.busy()) { w.at = now; return false }
  if (b.frames !== w.frames) { if (w.frames > 0) w.longest = Math.max(w.longest, now - w.at); w.frames = b.frames; w.at = now; return false }
  return ends && b.frames > 0 && now - w.at > Math.max(700, 8 * w.longest) }

/// DOM names of the key codes games know (USB usages).
const DOM = { 40: 'Enter', 41: 'Escape', 42: 'Backspace', 43: 'Tab', 44: 'Space', 45: 'Minus', 46: 'Equal', 54: 'Comma', 55: 'Period', 56: 'Slash', 79: 'ArrowRight', 80: 'ArrowLeft', 81: 'ArrowDown', 82: 'ArrowUp', 224: 'ControlLeft', 225: 'ShiftLeft', 226: 'AltLeft', 229: 'ShiftRight' }
export const dom = k => DOM[k] ?? (k >= 4 && k < 30 ? 'Key' + String.fromCharCode(61 + k) : k >= 30 && k < 40 ? 'Digit' + (k - 29) % 10 : k >= 58 && k < 70 ? 'F' + (k - 57) : null)

// These are wall clock steps. Nothing pauses the game and there is no link to its simulation.
async function act(page, { kind, code, x, y }) {
  if (kind === EV.down || kind === EV.up) return page.keyboard[kind === EV.down ? 'down' : 'up'](dom(code))
  if (kind === EV.move) return page.mouse.move(x, y)
  if (kind === EV.wheel) return page.mouse.wheel(0, -100 * y)
  return page.mouse[kind === EV.press ? 'down' : 'up']({ button: ['left', 'middle', 'right'][code - 1] })
}

/** One visit to the files as delivered. The subdirectory catches even a relative ../ or a root-relative URL.
 * Storage, workers and cookies go away along with the context. Only the browser itself can be used again. */
export async function visit(browser, serve, { dir, steps, out, folder, query }) {
  const prefix = '/game/', srv = await serve(dir, null, prefix), base = 'http://127.0.0.1:' + srv.address().port + prefix
  const t = performance.now(), ms = () => Math.round(performance.now() - t), log = [], images = []
  let context, over = false, first, preview = false, errors = 0, warnings = 0, outside = 0, gpu = 0, issue
  let failed
  const failure = new Promise(done => { failed = done })
  const note = (kind, text) => {
    const line = '+' + ms() + 'ms ' + kind + ' ' + String(text).replaceAll(base, './')
    if (kind === 'error') { errors++; issue ??= line; failed() }
    if (kind === 'warning') warnings++
    log.push(line)
  }
  const away = url => { outside++; note('error', 'outside the folder: ' + url) }
  try {
    // The engine's own isolate.js only sets headers on navigation. A supplied worker could hide requests from routing.
    context = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: folder ? 'block' : 'allow', acceptDownloads: false })
    await context.route('**/*', route => {
      const url = route.request().url()
      if (url.startsWith(base) || /^(data|blob):/.test(url)) return route.continue()
      away(url); return route.abort()
    })
    await context.routeWebSocket('**/*', socket => { away(socket.url()); return socket.close() })
    context.on('response', r => {
      if (r.status() >= 400) {
        // A scene looks for its optional bake before making the same things itself.
        const optional = r.status() === 404 && new URL(r.url()).pathname.endsWith('.scene.baked')
        note(optional ? 'info' : 'error', r.status() + ' ' + r.url())
      }
    })
    context.on('console', m => {
      // Keep the URL from the response, instead of counting the browser's second report of the same 404.
      if (/^Failed to load resource:.*\b404\b/.test(m.text()) || outside && m.text() === 'Failed to load resource: net::ERR_FAILED') return
      note(MACHINE.test(m.text()) ? 'info' : m.type(), m.text())
    })
    context.on('weberror', e => note('error', trapped(e.error() ?? {}) || (e.error()?.message ?? e.error())))
    const page = await context.newPage()
    page.on('crash', () => note('error', 'page crashed'))
    page.setDefaultTimeout(30000)
    await page.goto(base + (query ? '?' + query : ''), { waitUntil: 'load', timeout: PATIENCE })
    preview = folder && await page.evaluate(() => getComputedStyle(document.body, ':after').content.includes('QUICK PREVIEW ONLY'))
    if (preview) note('warning', 'QUICK PREVIEW ONLY. DO NOT SHIP.')
    const bones = await page.evaluate(() => !!(window.bones || window.bonesGame || document.querySelector('#w[role=progressbar]')))
    if (bones) {
      const ready = page.waitForFunction(() => document.querySelector('#m')?.textContent || (window.bones?.frames > 0 && !document.querySelector('#w')), null, { timeout: PATIENCE })
      if (!await Promise.race([ready, failure])) throw Error('page failed before its first picture')
      const problem = await page.evaluate(() => document.querySelector('#m')?.textContent)
      if (problem) throw Error(problem)
    }
    const painted = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
    await painted(); first = ms(); note('info', 'first picture')
    // A game that turns in a loop for ever leaves its page as it is, and no step would tell.
    const hung = new Promise((_, no) => { if (bones) hangs(page, { done: () => over, say: t => note('warning', t) }).then(why => { if (why) no(Error(why)) }, () => {}) }); hung.catch(() => {})
    await Promise.race([hung, (async () => { for (const step of steps) {
      const start = performance.now(), until = async frame => { const left = start + frame * 1000 / 60 - performance.now(); if (left > 0) await wait(left) }
      if (step.shot) {
        await painted()
        const file = join(out, step.shot + '.png')
        if (bones) await shoot(page, file)
        else await page.screenshot({ path: file })
        images.push(file); note('shot', step.shot)
      } else {
        for (const event of step.events) { await until(event.t); await act(page, event) }
        await until(step.frames)
      }
    } await painted() })()])
    if (bones) gpu = await page.evaluate(() => window.bones.errors())
  } catch (e) { if (!issue || first !== undefined) note('error', e.message) }
  finally { over = true; await context?.close().catch(() => {}); srv.close(); srv.closeAllConnections() }
  const file = join(out, 'console.txt')
  writeFileSync(file, log.join('\n') + '\n')
  return { first, errors, warnings, outside, gpu, images, file, preview, issue: issue?.slice(0, 500) }
}
