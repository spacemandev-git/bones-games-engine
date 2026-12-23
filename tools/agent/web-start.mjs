// Waits for a game in a browser to start. Used by web-host.mjs; apart from it, so that it can be tested without a browser.
import { availableParallelism, loadavg } from 'node:os'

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
