// What a package offers, read from its source at the moment of asking: `bones api`.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, rel, summary } from './core.mjs'
import { SMALL, circles, slip, stem } from './search.mjs'
import { libs } from '../libs.mjs'

/// The next place after a string or comment that begins at `i`, or `i` when none does.
function past(s, i) {
  const c = s[i]
  if (c === '/' && s[i + 1] === '/') { const n = s.indexOf('\n', i); return n < 0 ? s.length : n }
  if (c === "'") { const m = /^'(\\.[^']*|[^'\\])'/.exec(s.slice(i, i + 14)); return m ? i + m[0].length : i }
  if (c !== '"') return i
  if (s.startsWith('"""', i)) { const n = s.indexOf('"""', i + 3); return n < 0 ? s.length : n + 3 }
  const raw = s[i - 1] === 'r' && !/\w/.test(s[i - 2] ?? '')
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === '\\' && !raw) j++
    else if (s[j] === '"' || s[j] === '\n') return j + 1
    else if (s[j] === '$' && s[j + 1] === '{' && !raw) j = close(s, j + 1) - 1
  }
  return s.length
}
/// The place after the bracket that closes the one at `i`.
function close(s, i) {
  for (let d = 0; i < s.length; i++) {
    const n = past(s, i); if (n > i) { i = n - 1; continue }
    if ('([{'.includes(s[i])) d++; else if (')]}'.includes(s[i]) && !--d) return i + 1
  }
  return i
}
/// The members of a body, `{` and `}` left out: each with its comment.
function members(s) {
  const out = []; let doc = [], from = 0, angle = 0
  const end = i => { const t = s.slice(from, i).trim(); if (t) { out.push({ text: t, doc }); doc = [] } from = i + 1; angle = 0 }
  for (let i = 0; i < s.length; i++) {
    if (s.startsWith('//', i)) { const n = past(s, i), t = s.slice(i, n); if (s.slice(from, i).trim()) { s = s.slice(0, i) + ' '.repeat(n - i) + s.slice(n); i = n - 1; continue } if (t.startsWith('///')) doc.push(t.slice(3).trim()); from = n; i = n - 1; continue }
    const n = past(s, i); if (n > i) { i = n - 1; continue }
    if ('([{'.includes(s[i])) { i = close(s, i) - 1; continue }
    // `Map<K, V>` is one type; a comparison has spaces.
    if (s[i] === '<' && /\w/.test(s[i - 1]) && s[i + 1] !== ' ') angle++; else if (s[i] === '>' && angle && !/[-=]/.test(s[i - 1])) angle--
    if (s[i] === ',' && !angle || s[i] === '\n' || s[i] === ';') { if (s[i] === '\n' && /[=(,:|]\s*$|->\s*$/.test(s.slice(from, i)) ) continue; end(i) }
  }
  end(s.length); return out
}
/// Where the body of a function begins: the first `{` outside brackets that no `needs`, `fails`, `from` or the like asks for.
function body(s, i) {
  for (; i < s.length; i++) {
    const n = past(s, i); if (n > i) { i = n - 1; continue }
    if ('(['.includes(s[i])) i = close(s, i) - 1
    else if (s[i] === '{') { if (/\b(needs|fails|from|requires|ensures|decreases)\s*$/.test(s.slice(Math.max(0, i - 40), i))) i = close(s, i) - 1; else return i }
    else if (s[i] === '\n' && /^\n(\S|\s*\n)/.test(s.slice(i, i + 200)) && !/^\n[)\]{]/.test(s.slice(i, i + 2))) return i
  }
  return i
}
const PUB = /^((?:@[\w.]+(?:\([^)\n]*\))? )*)pub (?:(?:shareable|extern|linear|opaque) )*(fn|struct|enum|const|service|type|trait|layer|bundle|effect) ([\w.#]+)/
const flat = s => s.replace(/\s*\n\s*/g, ' ').trim()
/// Every public item of one source file: { name, kind, sig, doc, fields, line, part, text }. `name` has no package in front.
/// A line `//# Sounds` in the source puts what follows it, to the next such line, below that heading in the list; `//#` alone ends it.
export function parse(text) {
  const out = []; let doc = [], head = '', ns = '', part = '', hash = [], at = 0, line = 0
  while (at < text.length) {
    const nl = text.indexOf('\n', at), end = nl < 0 ? text.length : nl, l = text.slice(at, end); line++
    if (l.startsWith('///')) { doc.push(l.slice(3).replace(/^ /, '')); at = end + 1; continue }
    if (l.startsWith('//#')) { part = l.slice(3).trim(); doc = []; at = end + 1; continue }
    if (l.startsWith('namespace ')) { ns = l.slice(10).replace(/[\s;].*$/, ''); head = doc.join('\n'); doc = []; at = end + 1; continue }
    if (/^@[\w.]+(\(.*\))?\s*$/.test(l)) { hash.push(l.trim()); at = end + 1; continue }
    const m = PUB.exec(l)
    if (m) {
      const [whole, marks, kind, name] = m, x = { name, kind, part, doc: doc.join('\n'), line, fields: [], marks: [...hash, marks.trim()].filter(Boolean).join(' ') }; let stop, start = at + marks.length
      if (kind === 'fn') { stop = body(text, at + whole.length); x.sig = flat(text.slice(start, stop)); stop = text[stop] === '{' ? close(text, stop) : stop }
      else if (kind === 'const' || kind === 'type' || kind === 'bundle') { stop = at + whole.length; for (; stop < text.length && text[stop] !== '\n'; stop++) { const n = past(text, stop); if (n > stop) stop = n - 1; else if ('([{'.includes(text[stop])) stop = close(text, stop) - 1 } x.sig = text.slice(start, stop).trim() }
      else {
        const open = text.indexOf('{', at + whole.length); stop = close(text, open); x.sig = flat(text.slice(start, open))
        for (const { text: t, doc } of members(text.slice(open + 1, stop - 1))) {
          if (kind === 'struct') { const f = /^(pub |priv )?(?:linear )?([\w#]+)\s*:\s*([\s\S]*)$/.exec(t); if (!f) continue; const eq = split(f[3]); x.fields.push({ name: f[2], pub: f[1] === 'pub ', type: flat(eq[0]), def: eq[1] === undefined ? undefined : flat(eq[1]), doc: doc.join(' ') }) }
          else x.fields.push({ name: /^(?:pub )?(?:@\S+ )*(?:fn )?([\w#]+)/.exec(t)?.[1] ?? t, pub: true, text: kind === 'enum' ? flat(t) : flat(t.slice(0, body(t, 0))).replace(/ = "\w+"$/, ''), doc: doc.join(' ') })
        }
      }
      x.text = text.slice(start, stop); out.push(x); line += text.slice(at, stop).split('\n').length - 1
      const n = text.indexOf('\n', stop); at = n < 0 ? text.length : n + 1; doc = []; hash = []; continue
    }
    // Anything else: past its strings, so that a line inside of one is no item.
    if (l.trim() && !/^\s*\/\//.test(l)) { doc = []; hash = [] } else if (!l.trim() && doc.length && !head && !out.length) { head = doc.join('\n'); doc = [] }
    let n = l.indexOf('"""'); if (n >= 0 && !/^\s*\/\//.test(l)) { let i = at, e = end; for (; i < e; i++) { const p = past(text, i); if (p > i) { i = p - 1; if (p > e) { e = text.indexOf('\n', p); if (e < 0) e = text.length } } } line += text.slice(at, e).split('\n').length - 1; at = e + 1 } else at = end + 1
  }
  return { head, ns, items: out }
}
/// A field's type and its default.
function split(s) { for (let i = 0; i < s.length; i++) { const n = past(s, i); if (n > i) { i = n - 1; continue } if ('([{'.includes(s[i])) i = close(s, i) - 1; else if (s[i] === '=' && s[i + 1] !== '>') return [s.slice(0, i), s.slice(i + 1)] } return [s] }

// Everything that is there
const SKIP = /^(third_party|assets|node_modules|build|target|\.git)$/
const walk = (d, end, out = []) => { if (existsSync(d)) for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) { if (!SKIP.test(e.name)) walk(join(d, e.name), end, out) } else if (e.name.endsWith(end)) out.push(join(d, e.name)); return out }
/// A file's text; '' for one that somebody took away since the folder was read.
const textOf = f => { try { return readFileSync(f, 'utf8') } catch (e) { if (e.code === 'ENOENT') return ''; throw e } }
const last = n => n.split('.').at(-1), ownerOf = x => x.name.includes('.') ? x.name.slice(0, x.name.lastIndexOf('.')) : ''
/// Games that only test, measure or make things say nothing about what a game needs.
const TESTS = /test|fuzz|bench|_lab|_tool|_api|tables|walkers|visitor|planted|session_cost|^same$|^graft_/
/// Which names a text uses: `.name` for what follows a dot, `pkg.name` for what a package's name stands before, `pkg.Name {` for
/// what is filled in by hand.
function uses(text, into) {
  const seen = new Set(); for (const m of text.matchAll(/(?<![\w.])(\w+)?((?:\.[A-Za-z_]\w*)+)/g)) { const parts = m[2].slice(1).split('.'); for (const p of parts) seen.add('.' + p); if (m[1]) { seen.add(m[1] + '.' + parts[0]); if (parts[1]) seen.add(`${m[1]}.${parts[0]}.${parts[1]}`) } } for (const m of text.matchAll(/(?<![\w.])(\w+\.[A-Z]\w*) \{/g)) seen.add(m[1] + ' {')
  for (const k of seen) into.set(k, (into.get(k) ?? 0) + 1) }
let read
/// The engine, its organs and the libraries, by the name that stands before their names in code: { NAME: { name, folders, about, items } }.
export function all() {
  if (read) return read; const by = {}, games = new Map(), engine = new Map(), lines = []
  const add = (name, folder, items, lib) => { const p = by[name] ??= { name, folders: [], items: [], lib }; if (!p.folders.includes(folder)) p.folders.push(folder); p.items.push(...items) }
  for (const top of ['engine', 'organs']) for (const f of walk(join(ROOT, top), '.blood')) {
    if (/(_tests|[/\\]package)\.blood$/.test(f)) continue; const t = textOf(f), file = rel(f), folder = file.split(/[/\\]/).slice(0, 2).join('/'), p = parse(t), [name, ...part] = p.ns.split('.'); if (!name) continue
    for (const x of p.items) { x.pkg = name; x.file = file; if (part.length) { x.sub = part.join('.') + '.'; x.name = x.sub + x.name } } add(name, folder, p.items)
    if (!engine.has(folder)) engine.set(folder, new Map()); uses(t, engine.get(folder))
  }
  for (const l of libs(ROOT)) if (l.here && !by[l.name]) for (const f of walk(l.dir, '.blood')) { if (/(_tests|[/\\]package)\.blood$/.test(f)) continue; const p = parse(textOf(f)), [name, ...part] = p.ns.split('.'); if (name !== l.name) continue; for (const x of p.items) { x.pkg = name; x.file = `library ${name}`; if (part.length) { x.sub = part.join('.') + '.'; x.name = x.sub + x.name } } add(name, 'library ' + name, p.items, true) }
  const own = readdirSync(join(ROOT, 'games')).filter(g => !TESTS.test(g)).flatMap(g => walk(join(ROOT, 'games', g), '.blood')).filter(f => !f.endsWith('_tests.blood')).map(f => [rel(f), textOf(f)]), games_of = end => own.filter(([f]) => f.endsWith(end))
  for (const [f, t] of own) if (!/[/\\]package\.blood$/.test(f)) { uses(t, games); lines.push([f, t]) }
  const deps = {}; for (const [, t] of games_of('package.blood')) for (const m of t.matchAll(/Dep \{ name: "(\w+)"[^}]*\}/g)) { const d = deps[m[1]] ??= {}; d[m[0]] = (d[m[0]] ?? 0) + 1 }
  const guides = new Map(); for (const f of [join(ROOT, 'docs'), join(ROOT, 'skills'), join(ROOT, 'engine'), join(ROOT, 'organs')].flatMap(d => walk(d, '.md'))) uses(textOf(f), guides)
  for (const p of Object.values(by)) weigh(p, games, guides, engine)
  return read = { by, lines, deps }
}
/// How often games use each name, and which names only other packages of the engine use so far.
function weigh(p, games, guides, engine) {
  const types = new Map(p.items.filter(x => x.kind !== 'fn' && x.kind !== 'const').map(x => [x.name, x])), others = [...engine].filter(([f]) => !p.folders.includes(f)).map(([, m]) => m)
  const count = (m, x) => { const n = last(x.name), o = ownerOf(x); return o && types.has(o) ? Math.max(m.get('.' + n) ?? 0, m.get(`${p.name}.${x.name}`) ?? 0) : m.get(`${p.name}.${n}`) ?? 0 }
  for (const x of p.items) { x.games = count(games, x); x.use = x.games * 3 + count(guides, x) + 6 * (games.get(`${p.name}.${x.name} {`) ?? 0); x.inside = !x.use && !p.lib && others.some(m => count(m, x)) }
  // Of constants that begin alike, such as PAD_A and PAD_B, one that games use keeps the others.
  const row = x => x.name.split('_')[0]; for (const x of p.items) if (x.inside && x.kind === 'const' && p.items.some(y => y.kind === 'const' && y.use && row(y) === row(x))) x.inside = false
  // A type is for games too when something that is for games takes it, gives it or holds it.
  const reach = [...p.items.filter(x => !x.inside && !(ownerOf(x) && types.get(ownerOf(x))?.inside))], seen = new Set(reach)
  while (reach.length) { const x = reach.pop(); for (const w of [x.sig, ...x.fields.filter(f => f.pub).map(f => f.type ?? f.text)].join(' ').matchAll(/[A-Z]\w*/g)) { const t = types.get(w[0]); if (t && !seen.has(t)) { t.inside = false; seen.add(t); reach.push(t) } } }
  for (const x of p.items) if (types.get(ownerOf(x))?.inside) x.inside = true
}

// Writing it down
const NEEDS = { 'rhi.Host': 'R', 'plat.Plat': 'P', 'std.tasks.Tasks': 'T' }
/// The first sentence of a comment, or as much of it as fits.
function first(doc, most = 110) { const t = doc.replace(/\s+/g, ' ').split(/(?<=[^.\s]{2}[.!?]) (?=[A-Z`"$])/)[0].replace(/[.:]$/, ''); return t.length <= most ? t : t.slice(0, most).replace(/[\s,;:]+\S*$/, '') + ' …' }
/// A default. A place or a colour is told as its numbers.
const brief = (s, most = 44) => { if (s === undefined) return ''; const t = s.replace(/^(std\.)?Option\.None$/, '.None').replace(/^[\w.]*[A-Z]\w* \{ ((?:\w+: -?[\d.e-]+(?:, )?){2,4}) \}$/, (_, l) => `(${l.replace(/\w+: /g, '').replace(/\.0\b/g, '')})`); return ' = ' + (t.length > most ? '…' : t) }
/// A function as one calls it: `.push(model: u32)` below its type, with letters for what it needs.
function call(x, alone) {
  let s = x.sig.replace(/^pub (?:\w+ )*?fn /, ''), marks = ''; const sub = x.sub ?? '', o = ownerOf(x).slice(sub.length)
  s = s.replace(/ needs \{([^}]*)\}/, (_, l) => { const rest = []; for (const n of l.split(',').map(t => t.trim()).filter(Boolean)) if (NEEDS[n]) marks += NEEDS[n]; else rest.push(n); return rest.length ? ` needs { ${rest.join(', ')} }` : '' })
  if (o) { s = s.slice(o.length + 1); const m = /^(\w+)(<[^(]*>)?\((mut |move )?\w+: ([\w.]+)(?:<[^,)]*>)?(?:, |(?=\)))/.exec(s); if (m && m[4] === last(o)) s = `${alone ? sub + o : ''}.${m[1]}(${s.slice(m[0].length)}${m[3] === 'move ' ? ' [takes it]' : ''}`; else s = `${sub}${o}.${s}` } else s = sub + s
  return s + (marks ? '  [' + [...marks].sort((a, b) => 'RPT'.indexOf(a) - 'RPT'.indexOf(b)).join('') + ']' : '')
}
const field = (f, most) => f.text ?? `${f.name}: ${f.type}${brief(f.def, most)}`
const constant = (x, most = 30) => { const m = /^pub const (\S+): ([^=]*?)\s*=\s*([\s\S]*)$/.exec(x.sig); return m ? `${m[1]}: ${m[2]}${brief(flat(m[3]), most)}` : flat(x.sig.replace(/^pub (const )?/, '')) }
/// Texts put side by side until a line is full.
function packed(parts, before = '', wide = 120) { const out = []; let l = ''; for (const p of parts) if (l && l.length + p.length > wide) { out.push(before + l); l = p } else l += (l ? ', ' : '') + p; if (l) out.push(before + l); return out }
/// One item in a list: 1 its name, 2 with its signature or fields, 3 with comments.
function row(x, level, before = '', alone = false) {
  if (level === 1) return last(x.name)
  const note = level > 2 && x.doc ? '  // ' + first(x.doc) : ''
  if (x.kind === 'fn') return call(x, alone) + note
  if (x.kind === 'const') return constant(x) + note
  const shown = x.fields.filter(f => f.pub)
  if (x.kind === 'enum') return `${before}${x.name}: ${shown.map(f => f.text).join(' | ')}${note}`
  const out = [`${before}${x.name}${x.kind === 'struct' ? '' : ` (${x.kind})`}${note}`]; let plain = []; const flush = () => { out.push(...packed(plain, '    ')); plain = [] }
  for (const f of shown) if (level > 2 && f.doc) { flush(); out.push(`    ${field(f)}  // ${first(f.doc)}`) } else plain.push(field(f)); flush(); return out.join('\n')
}
const NAME = /(?<![\w.])[A-Z]\w*/g
/// The items of a package in groups by use: a type with what one does with it and what that takes, most used first.
function groups(items) {
  const types = new Map(items.filter(x => x.kind !== 'fn' && x.kind !== 'const').map(x => [x.name, x])), of = new Map([...types.keys()].map(n => [n, []])), free = [], consts = [], named = x => [...`${x.sig} ${x.fields.filter(f => f.pub).map(f => f.type ?? f.text).join(' ')}`.matchAll(NAME)].map(m => m[0]).filter(n => types.has(n))
  for (const x of items) if (x.kind === 'fn') (of.get(ownerOf(x)) ?? free).push(x); else if (x.kind === 'const') consts.push(x)
  // A function that belongs to no type stands with the type it makes.
  for (let i = free.length - 1; i >= 0; i--) { const to = ownerOf(free[i]) ? '' : NAME[Symbol.match](free[i].sig.split('->')[1] ?? '')?.find(n => of.get(n)?.length); if (to) of.get(to).push(...free.splice(i, 1)) }
  const worth = new Map([...of].map(([n, l]) => [n, l.reduce((s, x) => s + Math.min(x.use, 30), types.get(n).use)])), heads = [...types.values()].filter(x => of.get(x.name).length).sort((a, b) => worth.get(b.name) - worth.get(a.name)), done = new Set(heads.map(x => x.name)), out = []
  for (const h of heads) {
    const fns = of.get(h.name).sort((a, b) => (b.file === h.file) - (a.file === h.file)), more = [], take = x => { for (const n of named(x)) if (!done.has(n)) { done.add(n); more.push(types.get(n)); take(types.get(n)) } }; [h, ...fns].forEach(take)
    out.push({ title: h.name, items: [h, ...more, ...fns] })
  }
  if (free.length) out.push({ title: 'Functions', items: free.sort((a, b) => b.use - a.use) }); const rest = [...types.values()].filter(x => !done.has(x.name)).sort((a, b) => b.use - a.use); if (rest.length) out.push({ title: 'More types', items: rest }); if (consts.length) out.push({ title: 'Constants', items: consts }); return out
}
/// As much as fits one reading, in characters.
const PAGE = 20000
const line = p => p.lib ? `a library of Blood that Bones uses` : p.folders.map(f => summary(f)).join('\n  and ')
export function list(p, every, most = PAGE) {
  const mine = p.items.filter(x => every || !x.inside), left = p.items.filter(x => !every && x.inside), level = new Map(mine.map(x => [x, 1])), all = groups(mine); let size = mine.reduce((n, x) => n + last(x.name).length + 2, 0) + left.reduce((n, x) => n + x.name.length + 2, 0) + all.length * 12
  // What games use most is told most fully. Signatures of all come before the comments of any.
  const by = [...mine].sort((a, b) => b.use - a.use); let short = 0
  for (const to of [2, 3]) for (const x of by) if (level.get(x) === to - 1) { const more = row(x, to).length + 3 - row(x, to - 1).length; if (every || size + more <= most) { level.set(x, to); size += more } else short++ }
  const dep = Object.entries(read.deps[p.folders[0].split('/')[1]] ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? (p.lib ? `Dep { name: "${p.name}", source: .Blood }` : `Dep { name: "${p.folders[0].split('/')[1]}" }`)
  const out = [`${p.name}: ${line(p)}`, `In package.blood: ${dep}. ${p.lib ? '' : `By example: bones guide ${p.folders[0].split('/')[1]}. `}In full: bones api ${p.name}.NAME …`, `.f(x) is called on a value of the type above it; T.f(x), f(x), T {} from outside are ${p.name}.T.f(x), ${p.name}.f(x), ${p.name}.T {}.${/\[[RPT]+\]$/m.test(all.flatMap(g => g.items).filter(x => x.kind === 'fn').map(x => call(x)).join('\n')) ? ' [RPT]: whoever calls it says needs { rhi.Host, plat.Plat, std.tasks.Tasks }.' : ''}`]
  if (short) out.push(`To fit one reading the comments of ${short} less used names are left out: ask for them by name, or for all with --all.`)
  for (const g of all) {
    out.push(`\n## ${g.title}`); const names = [], parts = new Map(); for (const x of g.items) if (level.get(x) === 1) names.push(last(x.name)); else { const k = x.kind === 'fn' ? x.part : ''; if (!parts.has(k)) parts.set(k, []); parts.get(k).push(x) }
    for (const [k, l] of [...parts].sort((a, b) => !!a[0] - !!b[0])) { if (k) out.push(`- ${k}:`); let plain = []; const flush = () => { out.push(...packed(plain)); plain = [] }; for (const x of l) if (x.kind === 'const' && !(level.get(x) > 2 && x.doc)) plain.push(constant(x)); else { flush(); out.push(row(x, level.get(x))) } flush() }
    if (names.length) out.push(`also: ${names.join(', ')}`)
  }
  if (left.length) out.push(`\nSo far only the engine itself uses these (--all shows them): ${left.map(x => x.name).join(', ')}`)
  return out.join('\n')
}

// One name in full
/// The items a name can mean: `kit.KitDesc`, `KitDesc`, `Ui.title_screen`, `title_screen`, or a field as `KitDesc.camera`. The end of `g.k.ui.title_screen` counts too.
function meant(name) {
  const n = clean(name), { by } = all(), parts = n.split('.'), items = Object.values(by).flatMap(p => p.items), same = (a, b, low) => low ? a.toLowerCase() === b.toLowerCase() : a === b, holder = parts.slice(0, -1).join('.')
  const ways = parts.length < 2 ? [x => x.name, x => last(x.name)] : [x => `${x.pkg}.${x.name}`, x => x.name, x => `${x.pkg}.${last(x.name)}`]
  for (const low of [false, true]) {
    // A word in small letters is a function or a method, of any type; one with a capital is the type itself.
    if (parts.length < 2 && /^[a-z]/.test(n)) { const hit = items.filter(x => same(last(x.name), n, low)); if (hit.length) return own(hit) }
    for (const w of ways) { const hit = items.filter(x => same(w(x), n, low)); if (hit.length) return own(hit) }
    if (holder) { const hit = items.filter(x => x.kind !== 'fn' && [x.name, `${x.pkg}.${x.name}`].some(t => same(t, holder, low)) && x.fields.some(f => f.pub && same(f.name, parts.at(-1), low))); if (hit.length) return own(hit) }
  }
  if (parts.length < 2 || by[parts[0]] || /^[A-Z]/.test(parts.at(-2))) return []
  // `g.k.ui.title_screen`: the word before the method usually names the type or the package.
  const of = parts.at(-2).toLowerCase(), hit = own(items.filter(x => last(x.name) === parts.at(-1))), near = hit.filter(x => [ownerOf(x), x.pkg].some(t => t.toLowerCase() === of)), used = hit.filter(x => x.use); return near.length ? near : used.length ? used : hit
}
const clean = name => name.replace(/\(.*$/, '').replace(/^\.+|[.\s]+$/g, '')
const own = l => l.some(x => !all().by[x.pkg].lib) ? l.filter(x => !all().by[x.pkg].lib) : l
/// A line of a game or a starter that uses it, when the name can mean nothing else.
function example(x) {
  const { by, lines } = all(), n = last(x.name), o = ownerOf(x), method = o && x.sig.includes(`(${''}`) && call(x).startsWith('.')
  if (x.kind !== 'fn') { if (x.kind !== 'struct') return '' }
  else if (method && Object.values(by).some(p => p.items.some(y => y !== x && last(y.name) === n && y.kind === 'fn'))) return ''
  const want = x.kind === 'struct' ? `${x.pkg}.${x.name} {` : method ? `.${n}(` : `${x.pkg}.${x.name}(`, hits = []
  for (const [f, t] of lines) { const i = t.indexOf(want); if (i < 0 || /\w/.test(t[i - 1] ?? '') && !method) continue; let l = t.slice(t.lastIndexOf('\n', i) + 1, (t.indexOf('\n', i) + 1 || t.length + 1) - 1).trim(); if (l.startsWith('//')) continue; if (l.endsWith('{')) l = flat(t.slice(i, close(t, i + want.length - 1))); hits.push([l.length > 200 ? 9999 + l.length : /recipes|start/.test(f) ? l.length : 300 + l.length, l]) }
  if (!hits.length) return ''; const l = hits.sort((a, b) => a[0] - b[0])[0][1]; if (l.length <= 200) return l
  const i = l.indexOf(want), end = close(l, i + want.length - 1), from = method ? i - /[\w.]*$/.exec(l.slice(0, i))[0].length : i; return end - from <= 400 ? `… ${l.slice(from, end)} …` : ''
}
/// What stands in a signature or a field, of any package: choices of an enum, fields of a small struct.
function beside(x, texts) {
  const { by } = all(), seen = new Set([`${x.pkg}.${x.name}`, `${x.pkg}.${ownerOf(x)}`]), out = []
  for (const m of texts.join(' ').matchAll(/(?<![\w.])(?:([a-z]\w*)\.)?([A-Z]\w*)/g)) { const k = `${m[1] ?? x.pkg}.${m[2]}`, t = by[m[1] ?? x.pkg]?.items.find(y => y.name === m[2] && y.kind !== 'fn'); if (!t || seen.has(k) || by[t.pkg].lib) continue; seen.add(k); if (t.kind === 'enum' || x.kind === 'fn' && t.kind === 'struct' && t.fields.some(f => f.pub)) { const r = row(t, 3, t.pkg + '.'); out.push(r.length <= 1600 ? r : `${row(t, 2, t.pkg + '.').slice(0, 1600)}${row(t, 2).length > 1600 ? ' …' : ''}`) } }
  return out
}
function full(x) {
  const p = all().by[x.pkg], put = d => d.trim().split('\n').map(l => '/// ' + l.trim()).join('\n'), out = [`# ${x.pkg}.${x.name}${p.lib ? ' (a library of Blood)' : ''}`]; if (x.doc) out.push(put(x.doc))
  if (x.kind === 'fn') out.push(x.sig.replace(/^pub /, ''))
  else if (x.kind === 'const') out.push(x.sig.length > 2500 ? x.sig.slice(4, 2500) + ' …' : x.sig.slice(4))
  else {
    const shown = x.fields.filter(f => f.pub); out.push(`${x.sig.replace(/^pub /, '')} {${shown.length ? '' : x.fields.length ? ' /* its fields are its own: make it with a function below */ }' : ' }'}`)
    if (shown.length) { let plain = []; const flush = () => { out.push(...packed(plain, '    ')); plain = [] }; for (const f of shown) { const t = f.text ?? `${f.name}: ${f.type}${f.def === undefined ? '' : ' = ' + f.def}`; if (f.doc) { flush(); out.push(`    /// ${f.doc}`, `    ${t}`) } else plain.push(t) } flush(); out.push('}') }
    const fns = groups(p.items).find(g => g.items[0] === x)?.items.filter(y => y.kind === 'fn' && !y.inside) ?? []; if (fns.length) out.push('With it:', ...fns.map(y => '  ' + row(y, fns.length > 60 && !y.use ? 2 : 3)))
  }
  const near = beside(x, x.kind === 'fn' ? [x.sig.slice(4)] : x.fields.filter(f => f.pub).map(f => f.type ?? f.text)); if (near.length) out.push(...near)
  const e = example(x); if (e) out.push(`In a game: ${e}`); return out.join('\n')
}

// Finding by what a thing does
const ALIKE = circles(['jump leap hop', 'hurt damage hit harm', 'save store keep load slot', 'score points counter count results', 'follow chase track pursue', 'menu screen title pause page', 'sound noise hear audio', 'song music', 'light lamp sun torch', 'button key press control', 'press pressed hit held down', 'place position point at', 'open load read', 'text words label write letters', 'picture image texture', 'speed fast velocity', 'collide collision hit touch overlap', 'random seed dice chance', 'timer clock countdown seconds', 'person character people human actor hero npc', 'camera view look film', 'shake rumble', 'spawn create make add', 'delete remove clear destroy', 'path way route find walk', 'health hearts lives life bar', 'explosion blast burst boom', 'move walk run step', 'dark night shadow', 'ground land terrain height', 'win over end finish', 'car vehicle ride drive', 'talk dialogue say speak conversation', 'mouse pointer cursor click', 'gamepad pad controller', 'multiplayer online net together players', 'tile tiles map grid', 'animation clip pose', 'colour color tint', 'door gate slide', 'smoke fire particles effect', 'grass plants trees foliage', 'block voxel cell cube', 'pick pickup take collect', 'turn rotate spin yaw angle', 'big scale size grow', 'fall gravity drop', 'raycast ray cast line', 'draw paint canvas', 'screen interface canvas ui hud', 'high height tall', 'overlap touch inside contains boxes', 'pause stop', 'language languages translate', 'settings options choices', 'level scene world', 'enemy monster chaser foe', 'sprite picture frame', 'friends invite lobby', 'countdown timer cooldown', 'throw push shove impulse', 'weather rain snow fog', 'wait after later timer', 'inventory slot bag', 'quest facts', 'checkpoint goal gate'].map(l => l.split(' ')))
const pieces = t => t.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem)
let index
function find(text, limit = 12, among) {
  const words = [...new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w && !SMALL.has(w) && !/^(how|does|do|there|add|when|player|game|show|or|all|check|if|me|every|one|let|off|its|his|her|their|not|am)$/.test(w)).map(stem))], ask = words.length ? words : pieces(text); if (!ask.length) return []
  index ??= Object.values(all().by).filter(p => !p.lib).flatMap(p => p.items.filter(x => !x.inside).map(x => ({ x, name: new Set(pieces(last(x.name))), owner: new Set(pieces(`${ownerOf(x)} ${x.pkg}`)), doc: new Set(pieces(first(x.doc, 400))), sig: new Set(pieces(x.kind === 'fn' ? x.sig.slice(x.sig.indexOf('(')) : x.fields.filter(f => f.pub).map(f => f.name ?? '').join(' '))), more: new Set(pieces(`${x.doc} ${x.fields.map(f => f.doc).join(' ')}`)) })))
  const worth = (e, k) => e.name.has(k) ? 8 : e.owner.has(k) ? 4 : e.doc.has(k) ? 4 : e.sig.has(k) ? 3 : e.more.has(k) ? 1.5 : 0, score = new Map(), met = new Map(), same = new Map()
  for (const k of ask) { const near = [...(ALIKE.get(k) ?? [])].filter(x => x !== k), got = index.map(e => [e, Math.max(worth(e, k), ...near.map(n => 0.55 * worth(e, n)))]).filter(([, s]) => s > 0); for (const [e, s] of got) { score.set(e, (score.get(e) ?? 0) + s * Math.log(1 + index.length / got.length)); met.set(e, (met.get(e) ?? 0) + 1) } }
  // All words of a wish count for more than one of them many times; and what games use comes before what nobody has tried.
  return [...score].filter(([e]) => !among || among.includes(e.x)).map(([e, s]) => [e.x, s * (0.35 + 0.65 * met.get(e) / ask.length) * (1 + Math.min(e.x.games, 12) / 16) * (e.x.pkg === 'kit' ? 1.35 : e.x.kind === 'fn' && !ownerOf(e.x) ? 1.25 : 1)]).sort((a, b) => b[1] - a[1]).filter(([x]) => (same.set(last(x.name), (same.get(last(x.name)) ?? 0) + 1).get(last(x.name)) <= 3)).slice(0, limit).map(([x]) => x)
}
const told = x => { const r = x.kind === 'fn' ? row(x, 3, '', true) : row(x, x.kind === 'enum' || x.kind === 'const' ? 3 : 2).split('\n')[0] + (x.doc && x.kind !== 'enum' && x.kind !== 'const' ? '  // ' + first(x.doc) : ''); return `${x.pkg}.${r}` }
/// The names most like one that does not exist: of the package or type that was named, else of all.
function likely(name) {
  const c = clean(name), n = last(c).toLowerCase(), parts = c.split('.'), { by } = all(), every = Object.values(by).filter(p => !p.lib).flatMap(p => p.items).filter(x => !x.inside), of = parts.at(-2), inOwner = every.filter(x => ownerOf(x) === of && (parts.length < 3 || x.pkg === parts[0])), items = inOwner.length ? inOwner : by[parts[0]] && parts.length > 1 ? by[parts[0]].items : every
  const like = x => { const l = last(x.name).toLowerCase(); return l === n ? 9 : slip(l, n) ? 6 : n.length > 3 && l.includes(n) || l.length > 3 && n.includes(l) ? 4 : 0 }, near = l => l.map(x => [x, like(x)]).filter(([, s]) => s).sort((a, b) => b[1] - a[1] || b[0].use - a[0].use).map(([x]) => x), wish = c.replace(/[._]/g, ' ')
  return [...new Set([...near(items).slice(0, 5), ...find(last(c).replace(/_/g, ' '), 3, items), ...(items === every ? [] : near(every).slice(0, 2)), ...find(wish, 3)])].slice(0, 6)
}
const packs = () => Object.values(all().by).filter(p => !p.lib).sort((a, b) => b.items.reduce((s, x) => s + (x.games > 0), 0) - a.items.reduce((s, x) => s + (x.games > 0), 0))
/// What `bones api` prints for some words: packages as lists, names in full.
export function api(names = [], every = false) {
  const { by } = all()
  if (!names.length) return `Packages, those that games use most first. What one offers: bones api kit; a name in full: bones api kit.KitDesc Ui.title_screen; a name by what it does: bones api --find draw a line\n${packs().map(p => `  ${p.name.padEnd(10)} ${first(line(p).split('\n')[0], 100)}`).join('\n')}\nLibraries of Blood: ${Object.values(by).filter(p => p.lib).map(p => p.name).join(', ')}; its standard library: tools/blood guide std`
  const out = [], bad = []
  for (const n of names) {
    const folder = n.replace(/^(engine|organs)\//, ''), p = by[n.toLowerCase()] ?? Object.values(by).find(p => p.folders.some(f => f.split('/')[1] === folder))
    if (p) { out.push(list(p, every)); continue }
    const hit = meant(n); if (!hit.length) { bad.push(n); continue }
    if (hit.length > 3) out.push(`${n} is the name of ${hit.length} things; ask for one of them:\n${hit.sort((a, b) => b.use - a.use).slice(0, 20).map(x => '  ' + told(x)).join('\n')}`); else out.push(...hit.map(full))
  }
  for (const n of bad) { const l = likely(n), std = /^std\b/.test(n); const why = `there is no public name "${n}"`, todo = std ? 'for the standard library: tools/blood guide std' : l.length ? `take one of these, or: bones api --find WORDS\n${l.map(x => '  ' + told(x)).join('\n')}` : 'look for it by what it does: bones api --find WORDS; or list a package: bones api kit'; if (!out.length && bad.length === 1) throw new Refusal(why, todo); out.push(`${why}\nDo: ${todo}`) }
  return out.join('\n\n')
}
/// Names that fit a wish in plain words.
export function finds(text) { const l = find(text); if (!l.length) throw new Refusal(`nothing fits "${text}"`, 'try other words for what it does, or list a package: bones api kit'); return l.map(told).join('\n') + '\nIn full: bones api NAME' }
/// The operation of `tools/bones` and of the MCP server.
export const apiOp = {
  about: 'What the engine offers to code: "api kit" lists all of a package (types, fields, defaults, functions), "api kit.KitDesc Ui.title_screen" tells names in full, "api --find WORDS" finds a name by what it does. Made from the source at this moment. Never search engine/ for a signature.',
  args: { names: { type: 'string', pos: 0, rest: true, about: 'packages or names, with spaces between; nothing lists the packages' }, find: { type: 'string', many: true, about: 'what it should do, in plain words, such as: draw a line' }, all: { type: 'boolean', about: 'the whole list with every comment, and what so far only the engine itself uses' } },
  run: (ctx, a) => { if (a.find !== undefined) return { text: finds([a.find, a.names ?? ''].join(' ').slice(0, 300)) }; return { text: api((a.names ?? '').split(/[\s,]+/).filter(Boolean).slice(0, 20), a.all) } }
}
