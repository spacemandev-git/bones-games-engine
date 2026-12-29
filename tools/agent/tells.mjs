// What the source of a game says about telemetry: its TELLS, and the calls that tell. `bones check` compares the two, and the phone tools ask whether a game sends anything.
// The text itself is read by the engine's own reader (engine/telemetry/tells.blood) in the program `studio`, see recipes.mjs.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { files as walk } from '../files.mjs'
import { ROOT, rel } from './core.mjs'
import { literals } from './recipes.mjs'

const CALL = 'event|error|count|measure|gauge|begin', esc = t => t.replace(/[^\w]/g, '\\$&')
const sources = g => within(join(ROOT, 'games', g)), within = d => walk(d).sort().filter(f => f.endsWith('.blood') && !/(_tests|\/package)\.blood$/.test(f.replaceAll('\\', '/'))).map(f => ({ f, src: readFileSync(f, 'utf8') }))
/// The texts that a game hands over as its TELLS: { text, at(line), to, children, names: name to facts }. A text of that name counts too, so that one that is not handed over yet is read.
export function tellsOf(g, all = sources(g)) {
  const handed = new Set(['TELLS']); for (const { src } of all) for (const m of src.matchAll(/\b(?:tells:|Telemetry\.open\()\s*(?:[a-z_]\w*\.)*([A-Z][A-Z0-9_]*)\b/g)) handed.add(m[1])
  return all.flatMap(({ f, src }) => literals(src).filter(l => /\btells:\s*$|\bTelemetry\.open\(\s*$/.test(l.before) || handed.has(/\bconst\s+(\w+)\b[^=]*=\s*$/.exec(l.before)?.[1])).map(l => {
    const lines = l.text.split('\n').map(t => t.trim()).filter(t => t && !t.startsWith('//')), names = new Map(lines.map(t => t.split(/ {2,}/)[0].split(' ')).filter(([n]) => !/^(to|version|for)$/.test(n)).map(([n, ...facts]) => [n, facts]))
    return { ...l, at: n => `${rel(f)}:${l.line + (l.tall && n ? n - 1 : 0)}`, to: lines.find(t => /^to\s/.test(t))?.split(/\s+/)[1] ?? '', children: lines.some(t => /^for(\s|$)/.test(t)), names }
  }))
}
/// Whether a build of the game may send anything: { tells, unread }. `tells`: it has an address, and is not for children. `unread`: places where it hands over a TELLS that cannot be read here, for only the
/// running game knows it. `folders` are those of the packages it is built on; the engine's own hold no address and need not be among them.
export function sending(g, folders = []) {
  if (!existsSync(join(ROOT, 'games', g))) return { tells: false, unread: [] }
  const all = [...sources(g), ...folders.flatMap(within)], texts = tellsOf(g, all), known = new Set(all.flatMap(({ src }) => literals(src)).map(l => /\bconst\s+(\w+)\b[^=]*=\s*$/.exec(l.before)?.[1]).filter(Boolean)), unread = new Set()
  for (const { f, src } of all) for (const [i, l] of src.split('\n').entries()) {
    const code = l.replace(/(^|\s)\/\/.*/, ''), at = `${rel(f)}:${i + 1}`
    // `tells: TELLS`, `Telemetry.open(TELLS, …)`, `d.tells = TELLS`; and `tells` alone, which hands over a value of that name. A type, a yes or no and an empty text are none.
    for (const [, x] of code.matchAll(/(?:\btells:|\bTelemetry\.open\(|\.tells\s*=(?!=))\s*([^,}\s][^,}]*)/g)) if (!/^("|(str|bool|true|false|[iuf]\d+|Option|Vec|Tells|telemetry\.Tells)\b|\.(Some|None)\b|\d)/.test(x) && !known.has(/^(?:[a-z_]\w*\.)*([A-Z][A-Z0-9_]*)\s*\)?\s*$/.exec(x)?.[1])) unread.add(at)
    if (/\bKitDesc\s*\{(.*[,\s])?tells\s*(,|\}|$)/.test(code) || /^\s*tells\s*,?\s*$/.test(code) && /\bKitDesc\s*\{/.test(src)) unread.add(at)
  }
  for (const t of texts) if (t.open && !t.to && !t.children) unread.add(t.at(1))
  return { tells: texts.some(t => t.to && !t.children), unread: [...unread] }
}
/// For the check of an app: which places hand over something that nobody can read before the game runs.
export const unread = a => `${a.unread.join(', ')} hand${a.unread.length > 1 ? '' : 's'} over a TELLS that cannot be read here (write it as one text: const TELLS)`
/// The names that the engine tells by itself, with their facts. A game that sets its own telemetry up without `kit` says some of them.
const own = () => { const f = join(ROOT, 'engine/telemetry/names.blood'); return new Map(existsSync(f) ? literals(readFileSync(f, 'utf8')).filter(l => l.tall).flatMap(l => l.text.split('\n').map(t => t.split(/ {2,}/)[0].split(' '))).filter(w => w[0]).map(([n, ...facts]) => [n, facts]) : []) }

/// What the calls of a game say that its TELLS does not, and where a value is what a player typed: { wrong, notes }. Both are lines with their place.
export function untold(g) {
  const all = sources(g), tells = tellsOf(g, all), named = new Map(tells.flatMap(t => [...t.names])), ours = own(), wrong = [], notes = [], told = new Set(); let blind = false
  // Fields of the interface that a player fills in, by the place where the text is kept: `u.field("Your name", mut g.name, …)`.
  const typed = new Set(all.flatMap(({ src }) => [...src.matchAll(/\.(?:any_field|field|secret|code_field)\((?:"(?:[^"\\\n]|\\.)*"|[\w.]+),\s*mut\s+([a-z_][\w.]*)/g)].map(m => m[1])))
  for (const { f, src } of all) {
    // The names that telemetry has in this file: `k.tell`, and whatever `Telemetry.open` was given to.
    const held = ['tell', ...[...src.matchAll(/\b([a-z_]\w*)\s*(?::[^=\n]*)?[=:]\s*(?:move\s+)?(?:telemetry\.)?Telemetry\.(?:open|serve)\(/g)].map(m => m[1])], who = `\\b(?:${tells.length ? [...new Set(held)].join('|') : 'k\\.tell'})\\.`, lines = src.split('\n')
    const call = new RegExp(`${who}(${CALL})\\(\\s*$`), second = new RegExp(`${who}(${CALL})\\(\\s*"([^"]*)"\\s*,\\s*(?:facts:\\s*)?$`), any = new RegExp(`${who}(?:${CALL})\\(\\s*(?!["\\s])`)
    if (lines.some(l => any.test(l.replace(/\/\/.*/, '')))) blind = true
    // A text that was typed keeps being one under another name: `let who = g.name.trim()`.
    const theirs = new Set(typed); for (const m of src.matchAll(/\blet\s+(?:mut\s+)?([a-z_]\w*)\s*(?::[^=\n]*)?=\s*([a-z_]\w*(?:\.[a-z_]\w*(?!\w*\())*)(?:\.(?:clone|trim|to_lower|to_upper|to_str)\(\))*\s*$/gm)) if (typed.has(m[2])) theirs.add(m[1])
    for (const l of literals(src)) {
      const at = `${rel(f)}:${l.line}`; let m = call.exec(l.before)
      if (m) {
        told.add(l.text); if (l.open) { blind = true; continue }
        if (!tells.length) wrong.push(`${at} telemetry: \`${l.text}\` is told, but the game has no TELLS, so it is never sent. KitDesc { tells: TELLS }, and in TELLS a line: ${l.text}  what it tells the player`)
        else if (!named.has(l.text) && !ours.has(l.text)) wrong.push(`${at} telemetry: TELLS does not name \`${l.text}\`, so it is never sent. Write there: ${l.text}  what it tells the player`)
        continue
      }
      m = second.exec(l.before); if (!m || !/^(event|error|begin)$/.test(m[1])) continue
      const has = named.get(m[2]) ?? ours.get(m[2]); if (has) for (const [, k] of l.text.matchAll(/(?:^|\s)([^\s=\u0002]+)=/g)) if (!has.includes(k)) wrong.push(`${at} telemetry: TELLS gives \`${m[2]}\` no fact \`${k}\`, so it is left out. Write there: ${[m[2], ...has, k].join(' ')}  what it tells the player`)
      // Only the text as it is shown: how long it is, or that there is one, tells nothing of what it says.
      if (l.open) for (const t of theirs) if (shows(lines[l.line - 1].slice(l.before.length), t)) wrong.push(`${at} telemetry: \`${t}\` is what a player typed. That may be a name or an address: tell its length, or that there was one`)
    }
  }
  if (tells.length && !blind) for (const t of tells) for (const n of t.names.keys()) if (!told.has(n) && /^[a-z][a-z0-9_]*$/.test(n)) notes.push(`${t.at(t.text.split('\n').findIndex(l => l.trim().split(' ')[0] === n) + 1)} TELLS names \`${n}\`, but nothing tells it: players would read that it is sent`)
  if (tells.length && !all.some(({ src }) => /\btells:|\bTelemetry\.(open|serve)\(/.test(src))) notes.push(`${tells[0].at(0)} TELLS is handed to nobody: KitDesc { tells: TELLS }`)
  return { wrong: [...new Set(wrong)], notes }
}
/// Whether a text with `${…}` in it shows this value, as it stands or trimmed and in other letters.
const shows = (code, t) => new RegExp(`\\$\\{\\s*${esc(t)}(?:\\.(?:clone|trim|to_lower|to_upper|to_str)\\(\\))*\\s*\\}|\\$${esc(t)}(?!\\w)`).test(code)
