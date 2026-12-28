// "Can it …?": a question about what the engine can do is answered at its own size, with the sentences that state it and the page
// each stands on. No model: the words of the question are compared with every bullet, row and paragraph of the pages that state
// limits. What no page states is said to be unstated, and never guessed.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './core.mjs'
import { SMALL } from './search.mjs'

/// The pages that say what Bones can and cannot do, the page of limits first; then the `## Limits` of every package.
const PAGES = ['skills/bones/references/limits.md', 'skills/bones/references/web.md', 'skills/bones/references/shared-worlds.md', 'docs/PHONES.md', 'docs/PHONES_ANDROID.md', 'docs/WINDOWS.md', 'docs/CONTROLLERS.md', 'docs/RAY_TRACING.md']
/// Does a text ask what the engine can do, and not how something is done?
export const asks = text => /^(can|could|does|do|is|are|will|may|how (many|much|large|big|long|far|fast|small)|what (is|are) the (limit|limits|most|largest|biggest|maximum)|which (browsers?|platforms?|systems?|machines?|devices?))\b/i.test(text.trim()) && !/^(can|could|do|does|may) (i|we|you|one) (make|do|add|write|get|put|let|have|give|change|set|turn|move|draw|show|play)\b/i.test(text.trim())
/// Words that say nothing about the subject of a question.
const EMPTY = new Set([...SMALL, ...'can could does do is are will may how many much large big long far fast small what which bones engine game games it its run runs running use used using work works support supports supported have has there on in at once own most limit limits possible able any also than then they them their when where who why not no yes one two make made making makes still after before real really'.split(' ')])
/// Other words for the same thing: a question says `phone`, a page says `iPhone`.
const SAME = [['phone', 'phones', 'iphone', 'ipad', 'ios', 'android', 'mobile', 'tablet'], ['browser', 'browsers', 'web', 'chrome', 'chromium', 'safari', 'firefox', 'edge', 'webgpu', 'webgl'],  ['update', 'updates', 'version', 'versions', 'upgrade', 'upgrades'],
  ['players', 'player', 'people', 'multiplayer', 'online', 'strangers', 'friends', 'crowd'], ['windows'], ['mac', 'macos', 'apple'], ['linux', 'vulkan', 'nvidia'], ['gamepad', 'gamepads', 'controller', 'controllers', 'pad', 'joystick'],
  ['voice', 'voices', 'speech', 'speak', 'talk', 'lip'], ['vr', 'headset', 'headsets'], ['bodies', 'body', 'physics', 'rigid'], ['raytracing', 'ray', 'tracing', 'rays'], ['size', 'megabytes', 'mb', 'bytes', 'download', 'large'], ['mod', 'mods', 'graft', 'grafts'],
  ['language', 'languages', 'arabic', 'hindi', 'thai', 'japanese', 'chinese', 'korean', 'translate', 'translation'], ['save', 'saves', 'replay', 'replays', 'snapshot', 'snapshots'], ['world', 'worlds', 'km'], ['video', 'videos', 'film', 'films', 'movie', 'movies', 'mp4', 'webm', 'cutscene', 'cutscenes']]
/// A short word is itself; a longer one is known without its ending, and no further: `cook` is not `cookies`. A number alone names nothing.
const known = w => { if (w.length < 5 || w === 'windows') return w; const t = w.replace(/ies$/, 'y').replace(/(?:sses)$/, 'ss').replace(/(?:ing|ed|es|s)$/, m => w.endsWith('ss') ? m : ''); return t.length > 2 ? t : w }
const words = t => t.toLowerCase().replace(/[`*_]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !EMPTY.has(w) && !/^\d+$/.test(w)).map(known)
let units
/// Every statement: { text, file, head, words }.
function all() {
  if (units) return units; units = []
  const add = (file, head, text, who = '') => { const t = text.replace(/\s+/g, ' ').trim(); if (t.length > 30 && !/^```|^\|\s*-/.test(t)) units.push({ text: who + t, file, head, words: new Set(words(`${who} ${head} ${t}`)) }) }
  const read = (file, only, who) => {
    let head = '', on = !only, fence = false, para = []; const flush = () => { if (para.length && on) add(file, head, para.join(' '), who); para = [] }
    for (const l of readFileSync(join(ROOT, file), 'utf8').split('\n')) {
      if (/^```/.test(l)) { flush(); fence = !fence; continue } if (fence) continue
      const h = /^#+ +(.*)$/.exec(l); if (h) { flush(); head = h[1].trim(); if (only) on = only.test(head); continue }
      if (/^\s*(?:[-*]|\d+\.) /.test(l) || /^\|/.test(l) || !l.trim()) flush()
      if (l.trim()) para.push(l.trim().replace(/^(?:[-*]|\d+\.) /, ''))
    }
    flush()
  }
  for (const f of PAGES) if (existsSync(join(ROOT, f))) read(f)
  for (const d of ['engine', 'organs']) for (const p of existsSync(join(ROOT, d)) ? readdirSync(join(ROOT, d)).sort() : []) { const f = `${d}/${p}/README.md`; if (existsSync(join(ROOT, f))) read(f, /^(Limits|What it does not do|What an organ cannot do)/, `\`${p}\`: `) }
  return units
}
/// The statements that answer a question, the best first: [{ text, file, head }], none when no page states it.
export function facts(question, most = 3) {
  const list = all(), n = list.length, asked = [...new Set(words(question))]; if (!asked.length) return []
  // A word of the question counts with its other names; a rare word weighs more than a common one, and one that no page has weighs most:
  // an answer that leaves the subject of the question out is none. "How many", "how large" ask for a number.
  const groups = asked.map(w => { const same = SAME.find(g => g.map(known).includes(w)); return same ? [...new Set(same.map(known))] : [w] }), number = /^how (many|much|large|big|long|far|fast|small)\b/i.test(question.trim())
  const weights = groups.map(g => { const df = list.filter(u => g.some(w => u.words.has(w))).length; return Math.log(1 + n / Math.max(df, 0.5)) }), whole = weights.reduce((a, b) => a + b, 0)
  const score = u => groups.reduce((s, g, k) => { const hit = g.filter(w => u.words.has(w)).length; return s + (hit ? weights[k] * (1 + 0.5 * Math.min(hit - 1, 2)) : 0) }, 0) * (number && /\d/.test(u.text) ? 1.3 : 1)
  const scored = list.map((u, i) => ({ u, i, s: score(u) })).filter(x => x.s >= whole * 0.5).sort((a, b) => b.s - a.s || a.i - b.i).filter((x, _, l) => x.s >= l[0].s * 0.75)
  return scored.slice(0, most).map(x => ({ text: x.u.text, file: x.u.file, head: x.u.head }))
}
/// The answer to such a question, or null when it is none. `also` are further lines, such as the calls for what was asked.
export function fact(question, also = '') {
  if (!asks(question)) return null
  const hits = facts(question), cut = t => t.length > 440 ? t.slice(0, 420).replace(/\s+\S*$/, '') + ' …' : t, limits = PAGES[0]
  const pages = [...new Set(hits.map(h => h.file))].filter(f => f !== limits)
  const end = `Everything Bones cannot do, on one page (${readFileSync(join(ROOT, limits), 'utf8').length} letters): ${limits}${pages.length ? '; more where these stand: ' + pages.join(', ') : ''}`
  if (!hits.length) return [`No page states this, so do not promise it: "${question.trim().slice(0, 120)}". Ask with other words, or try it in a small game.`, ...(also ? [also] : []), end].join('\n')
  return ['What the pages state about this, word for word; promise no more than they say:', ...hits.map(h => `- ${cut(h.text)}  (${h.file})`), ...(also ? [also] : []), end].join('\n')
}
