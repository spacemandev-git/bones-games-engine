// Why a game in a browser stands still, and where in its code: it trapped, or it turns in a loop for ever. Used by web-host.mjs and web-start.mjs; the reading of names is apart, so that it can be tested without a browser.
import { home } from '../browser.mjs'

/// Seconds without an answer after which a place is looked for, and those after which the game counts as hanging. A big level may be built in one picture on a slow machine.
export const SOON = 8, OVER = 20
const TRAP = { bounds_check: 'an index past the end', overflow: 'a number too large or too small for its type', div_by_zero: 'a division by zero', unreachable: 'a place that was thought impossible' }
/// The functions of Blood among the names of a wasm stack, innermost first: `blood$ui_ui.Ui.look_at$1f…` is `ui.Ui.look_at`.
export const functions = names => names.flatMap(n => { const m = /blood\$(\w+?)_(\1\.\S+?)(?:_e[0-9a-f]{30,})?\$[0-9a-f]{16,}/.exec(n) ?? /blood\$()(\S+?)\$[0-9a-f]{16,}/.exec(n); return m ? [m[2]] : [] })
const chain = all => { const l = all.filter((n, i) => n !== all[i - 1]); return l.length ? `in ${l[0]}${l.length > 1 ? `, called from ${l.slice(1, 6).join(' < ')}` : ''}` : '' }
/// The trap of an error on the page with its place, or '' where the build tells no names, as one for players.
export function trapped(e) {
  const lines = String(e.stack ?? '').split('\n'), kind = /__blood_trap_(\w+?)(?:_id)?\b/.exec(lines.join('\n'))?.[1], at = chain(functions(lines))
  return at && /^(RuntimeError: )?(unreachable|memory access|integer|divide|call_indirect|null function|table index|indirect call|Maximum call)/i.test(e.message ?? '') ? `${kind ? TRAP[kind] ?? kind.replaceAll('_', ' ') : e.message} ${at}` : ''
}
/// What a stopped game says to whoever waits for it.
export const stoppedIn = (why, frames) => `the game stopped IN THE BROWSER, in picture ${frames}: ${why}. If it goes on natively: in a browser files come some pictures later, so what they fill is still empty at first, a second screen or level too`
export const hangsIn = (where, seconds, frames) => `the game hangs IN THE BROWSER: picture ${frames} has taken ${seconds} s and is not done${where ? `. It is ${where}` : ''}. Look there for a loop that never ends`

const within = (p, ms) => { let t; return Promise.race([Promise.resolve(p).catch(() => undefined), new Promise(ok => { t = setTimeout(ok, ms) })]).finally(() => clearTimeout(t)) }
/// Where the code of the page is just now, or that of its workers when the page itself has nothing to do; '' when nobody tells. The debugger comes for this moment only, for with it a game is slower.
export async function place(page) {
  const c = await within(page.context().newCDPSession(page), 3000); if (!c) return ''
  let n = 0, found; const seen = new Promise(ok => { found = ok }), take = p => { const at = chain(functions(p.callFrames.map(f => f.functionName))); if (at) found(at) }
  // A worker answers through the session of its page.
  const send = (sessionId, method) => c.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: ++n, method }) }).catch(() => {})
  c.on('Debugger.paused', p => { take(p); c.send('Debugger.resume').catch(() => {}) })
  c.on('Target.attachedToTarget', e => { if (e.targetInfo.type === 'worker') { send(e.sessionId, 'Debugger.enable'); send(e.sessionId, 'Debugger.pause') } })
  c.on('Target.receivedMessageFromTarget', e => { const m = JSON.parse(e.message); if (m.method === 'Debugger.paused') { take(m.params); send(e.sessionId, 'Debugger.resume') } })
  for (const [m, a] of [['Debugger.enable'], ['Debugger.pause'], ['Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false }]]) c.send(m, a).catch(() => {})
  const at = await within(seen, 4000) ?? ''; await within(c.detach(), 1000); return at
}
/// Resolves to why the game hangs, once its thread has answered nobody for `over` seconds; `say` hears of it after `soon`. Resolves to '' when `done` says that nobody asks any more. A game that waits for the graphics card or for files answers.
export async function hangs(page, { done, say = () => {}, soon = SOON, over = OVER, where = place, thread = home }) {
  for (;;) {
    if (done()) return ''; let at = '', from = Date.now(), frames = '?'
    // The page knows the number of pictures; it does not answer either where the game runs on it.
    const f = await within(page.evaluate(() => window.bones?.frames ?? -1), 1000); if (f !== undefined) frames = f
    let back = false; const asked = Promise.resolve(f === undefined ? page.evaluate(() => 1) : thread(page).then(t => t?.evaluate(() => 1))).then(() => { back = true }, () => { back = true })
    for (let told = false; !back && !done();) {
      await within(asked, 1000); const s = Math.round((Date.now() - from) / 1000); if (back) break
      if (s >= soon && !told) { told = true; at = await where(page); if (!back) say(`no answer from the game in the browser for ${s} s, in picture ${frames}${at ? `: it is ${at}` : ''}`) }
      if (s >= over) return hangsIn(await where(page) || at, s, frames)
    }
    await new Promise(ok => setTimeout(ok, 1000))
  }
}
