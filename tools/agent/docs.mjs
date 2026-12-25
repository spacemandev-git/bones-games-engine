// Offline search over the guides (*.md) and every public item with its `///` comment.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, rel } from './core.mjs'
import { libs } from '../libs.mjs'

let index
const walk = (d, ext, out = []) => { if (existsSync(d)) for (const e of readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!/^(third_party|assets|node_modules|build|target|\.git)$/.test(e.name)) walk(join(d, e.name), ext, out) } else if (e.name.endsWith(ext) && !e.name.endsWith('_tests.blood')) out.push(join(d, e.name)) } return out }

/// Public items of one source file: { name, kind, sig, doc, body, file, line }.
export function items(text, file) {
  const out = [], lines = text.split('\n'); let ns = '', doc = [], inText = false
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], was = inText; if ((l.split('"""').length - 1) % 2) inText = !inText; if (was) continue
    const n = /^namespace ([\w.#]+)/.exec(l); if (n) { ns = n[1]; doc = []; continue }
    if (l.startsWith('///')) { doc.push(l.slice(3).trim()); continue }
    const m = /^(?:@\w+(?:\([^)]*\))? )*pub (?:shareable |extern |linear )*(fn|struct|enum|const|service|type|trait|layer) ([\w.]+)/.exec(l)
    if (!m) { if (!/^@/.test(l)) doc = []; continue }
    const [, kind, name] = m; let sig = l.replace(/^(?:@\w+(?:\([^)]*\))? )*pub /, ''), body = ''
    if (kind === 'fn') { while (!/[{;]\s*$|\{.*\}\s*$/.test(sig) && i + 1 < lines.length && !/^\S/.test(lines[i + 1] || 'x')) sig += ' ' + lines[++i].trim(); if (/^\)/.test(lines[i + 1] || '') && !sig.includes(')')) sig += lines[++i]; sig = cut(sig) }
    else if (kind === 'const') {
      if (/\[\s*$/.test(l)) while (++i < lines.length) { sig += ' ' + lines[i].trim(); if (/^\]/.test(lines[i])) break }
      sig = sig.replace(/"""[\s\S]*$/, '"""…"""').slice(0, 900)
    }
    else if (!/\}\s*$/.test(l)) { const b = []; let note = []; while (++i < lines.length && !/^\}/.test(lines[i])) if (/^\s*\/\/\//.test(lines[i])) note.push(lines[i]); else { if (/^\s*(pub |fn |[A-Z]\w*[,({]?)/.test(lines[i])) b.push(...note, lines[i].replace(/^( *)pub /, '$1')); note = [] } body = b.join('\n'); sig = sig.replace(/\s*\{\s*$/, '') }
    out.push({ name: ns ? `${ns}.${name}` : name, kind, sig, doc: doc.join(' '), body, file, line: i + 1 }); doc = []
  }
  return out
}
/// A function's text without its body: up to the "{" that opens it, which is the first one outside brackets that does not
/// follow `needs`, `fails`, `from` or `provide`.
function cut(s) {
  let d = 0; for (let i = 0; i < s.length; i++) { if ('(['.includes(s[i])) d++; else if (')]'.includes(s[i])) d--; else if (s[i] === '{' && !d) { if (/(needs|fails|from)\s*$/.test(s.slice(0, i))) i = s.indexOf('}', i); else return s.slice(0, i).trim() } } return s.trim()
}
/// A file's text; '' for one that somebody took away since the folder was read, as a test does with its game.
const textOf = f => { try { return readFileSync(f, 'utf8') } catch (e) { if (e.code === 'ENOENT') return ''; throw e } }
function build() {
  const all = []
  for (const f of [...walk(join(ROOT, 'engine'), '.blood'), ...walk(join(ROOT, 'organs'), '.blood'), ...walk(join(ROOT, 'games'), '.blood')]) if (!f.endsWith('package.blood')) all.push(...items(textOf(f), rel(f)))
  for (const l of libs(ROOT)) if (l.here) for (const f of walk(l.dir, '.blood')) if (!f.endsWith('package.blood')) all.push(...items(textOf(f), 'library').map(x => ({ ...x, lib: true })))
  const text = []
  for (const f of [join(ROOT, 'AGENTS.md'), ...walk(join(ROOT, 'docs'), '.md'), ...walk(join(ROOT, 'engine'), '.md'), ...walk(join(ROOT, 'organs'), '.md'), ...walk(join(ROOT, 'games'), '.md')]) {
    let head = '', from = 1, buf = [], code = false; const flush = () => { const t = buf.join('\n').trim(); if (t) text.push({ head, text: t, file: rel(f), line: from }); buf = [] }
    textOf(f).split('\n').forEach((l, i) => { if (l.startsWith('```')) code = !code; if (!code && /^#+ /.test(l)) { flush(); head = l.replace(/^#+ /, ''); from = i + 1 } else buf.push(l) }); flush()
  }
  return { all, text }
}
const get = () => index ??= build()
const last = n => n.split('.').at(-1)
/// The signature of the one public function this name can mean, or ''.
export function signature(name) {
  if (!name) return ''; const fns = get().all.filter(x => x.kind === 'fn'), exact = fns.filter(x => x.name === name || x.name.endsWith('.' + name)), hit = exact.length ? exact : name.includes('.') ? fns.filter(x => !x.lib && x.name.split('.').length > 2 && last(x.name) === last(name)) : []
  // In `g.app.end(…)` the word before the method usually names the type.
  const of = name.split('.').at(-2)?.toLowerCase(), near = hit.filter(x => x.name.split('.').at(-2).toLowerCase() === of), l = near.length ? near : hit
  return l.length && new Set(l.map(x => x.sig)).size === 1 ? l[0].sig : ''
}
const show = (x, full) => `${x.name}  (${x.file}${x.lib ? '' : ':' + x.line})\n  ${x.sig}${x.doc ? `\n  ${x.doc}` : ''}${full && x.body ? '\n' + x.body.split('\n').slice(0, 60).join('\n') : ''}`
/// Answers with signatures first. An exact name gives everything about it, with its methods.
export function search(query, limit = 8) {
  const { all, text } = get(), q = query.trim(), exact = all.filter(x => x.name === q || x.name.toLowerCase().endsWith('.' + q.toLowerCase()))
  const own = exact.filter(x => !x.lib), pick = (own.length ? own : exact).slice(0, 6), out = []
  if (pick.length) { for (const x of pick) { out.push(show(x, true)); if (x.kind !== 'fn') { const m = all.filter(y => y.kind === 'fn' && y.name.startsWith(x.name + '.')); if (m.length) out.push('  methods:\n' + m.slice(0, 40).map(y => '    ' + y.sig + (y.doc ? '  // ' + y.doc.split(/(?<=\.) /)[0].slice(0, 110) : '')).join('\n')) } } if (own.length) return out.join('\n') }
  // A package name lists what the package offers.
  const members = all.filter(x => !x.lib && x.name.startsWith(q + '.') && x.file.startsWith('engine/')); if (members.length && !pick.length) out.push(`${q} offers:\n` + members.slice(0, 60).map(x => '  ' + x.sig.slice(0, 160)).join('\n') + `\n  … all of it, with fields and comments: bones api ${q}`)
  const words = q.toLowerCase().split(/[^a-z0-9_]+/).filter(w => w.length > 1 && !/^(how|to|do|does|the|an?|is|are|in|on|of|for|and|or|with|what|can|my|it|use|using|i)$/.test(w)).map(w => w.length > 4 ? w.replace(/(ing|es|s|ed)$/, '') : w), score = (name, body) => { let s = 0, n = 0; for (const w of words) { const a = name.toLowerCase().includes(w), b = body.toLowerCase().split(w).length - 1; if (a || b) n++; s += (a ? 4 : 0) + Math.min(b, 4) } return n === words.length ? s + 6 : n > words.length / 2 ? s * n / words.length : 0 }
  const rank = (l, f) => l.map(x => [f(x), x]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, x]) => x)
  if (!pick.length && !members.length) out.push(...rank(all.filter(x => !x.lib), x => score(x.name, x.doc + ' ' + x.sig)).slice(0, limit).map(x => show(x)))
  out.push(...rank(text, x => score(x.head, x.text)).slice(0, 3).map(x => { const l = x.text.split('\n'), i = Math.max(0, l.findIndex(s => words.some(w => s.toLowerCase().includes(w)))); return `${x.file}:${x.line} ${x.head}\n` + l.slice(Math.max(0, i - 1), i + 7).map(s => '  ' + s).join('\n') }))
  if (!own.length && !members.length && !pick.length) out.push(...rank(all.filter(x => x.lib), x => score(x.name, x.doc)).slice(0, 4).map(x => show(x)))
  return out.join('\n')
}
