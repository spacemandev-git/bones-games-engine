// What a package offers, read from its source at the moment of asking: `bones api`.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, rel, summary } from './core.mjs'
import { SMALL, circles, stem } from './search.mjs'
import { topicFor } from './guide.mjs'
import { core } from './parts.mjs'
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
      if (kind === 'fn') {
        stop = body(text, at + whole.length); x.sig = flat(text.slice(start, stop)); const end = text[stop] === '{' ? close(text, stop) : stop
        // It says nothing itself, or only "See `Actor.ready`", and passes on to the same call of a part: `h.look.equip(..)`. `weigh` gives it that one's words.
        if (name.includes('.') && (!doc.length || /^See `[\w.]+`\.?$/.test(doc.join(' '))) && new RegExp(`\\w\\.\\w+\\.${name.split('.').pop()}\\(`).test(text.slice(stop, end))) x.passes = true
        stop = end
      }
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
/// what is filled in by hand, `pkg.Name {field` with which fields.
/// Which names a source uses: `.name`, `first.name`, `first.name.next`, and `before>name` for a name with what stands before its dot.
/// `holds` learns what a name is said to be: `k: kit.Kit` and `let l = kit.Level.open(` make `k` a name for kit.Kit and `l` one for kit.Level.
function uses(text, into, holds, pkg) {
  const seen = new Set(); for (const m of text.matchAll(/(?<![\w.])(\w+)?((?:\.[A-Za-z_]\w*)+)/g)) { const parts = m[2].slice(1).split('.'); let before = m[1]; for (const p of parts) { seen.add('.' + p); if (before) seen.add(before + '>' + p); before = p } if (m[1]) { seen.add(m[1] + '.' + parts[0]); if (parts[1]) seen.add(`${m[1]}.${parts[0]}.${parts[1]}`) } } for (const m of text.matchAll(/(?<![\w.])(\w+\.[A-Z]\w*) \{/g)) { seen.add(m[1] + ' {'); const at = m.index + m[0].length; for (const { text: t } of members(text.slice(at, close(text, at - 1) - 1))) { const f = /^\w+(?=:)/.exec(t); if (f) seen.add(`${m[1]} {${f[0]}`) } }
  for (const k of seen) into.set(k, (into.get(k) ?? 0) + 1)
  if (holds) for (const m of text.matchAll(/\b([a-z_]\w*)(?:: (?:mut |move )?| = )((?:[a-z]\w*\.)?[A-Z]\w*)\b/g)) { const t = m[2].includes('.') ? m[2] : pkg ? `${pkg}.${m[2]}` : ''; if (t) { if (!holds.has(t)) holds.set(t, new Set()); holds.get(t).add(m[1]) } }
}
let read
/// The engine, its organs and the libraries, by the name that stands before their names in code: { NAME: { name, folders, about, items } }.
export function all() {
  if (read) return read; const by = Object.create(null), games = new Map(), engine = new Map(), guides = new Map(), holds = new Map()
  const add = (name, folder, items, lib) => { const p = by[name] ??= { name, folders: [], items: [], lib }; if (!p.folders.includes(folder)) p.folders.push(folder); p.items.push(...items) }
  for (const top of ['engine', 'organs']) for (const f of walk(join(ROOT, top), '.blood')) {
    if (/(_tests|[/\\]package)\.blood$/.test(f)) continue; const t = textOf(f), file = rel(f), folder = file.split(/[/\\]/).slice(0, 2).join('/'), p = parse(t), [name, ...part] = p.ns.split('.'); if (!name) continue
    for (const x of p.items) { x.pkg = name; x.file = file; if (part.length) { x.sub = part.join('.') + '.'; x.name = x.sub + x.name } } add(name, folder, p.items)
    if (!engine.has(folder)) engine.set(folder, new Map()); uses(t, engine.get(folder), holds, name)
  }
  for (const l of libs(ROOT)) if (l.here && !by[l.name]) for (const f of walk(l.dir, '.blood')) { if (/(_tests|[/\\]package)\.blood$/.test(f)) continue; const p = parse(textOf(f)), [name, ...part] = p.ns.split('.'); if (name !== l.name) continue; for (const x of p.items) { x.pkg = name; x.file = `library ${name}`; if (part.length) { x.sub = part.join('.') + '.'; x.name = x.sub + x.name } } add(name, 'library ' + name, p.items, true) }
  const own = readdirSync(join(ROOT, 'games')).filter(g => !TESTS.test(g)).flatMap(g => walk(join(ROOT, 'games', g), '.blood')).filter(f => !f.endsWith('_tests.blood') || /[/\\]start(?:er|_\w+)[/\\]/.test(f)).map(f => [rel(f), textOf(f)]), games_of = end => own.filter(([f]) => f.endsWith(end))
  for (const [f, t] of own) if (!/[/\\]package\.blood$/.test(f)) uses(t, f.endsWith('_tests.blood') ? guides : games, holds)
  const deps = {}; for (const [, t] of games_of('package.blood')) for (const m of t.matchAll(/Dep \{ name: "(\w+)"[^}]*\}/g)) { const d = deps[m[1]] ??= {}; d[m[0]] = (d[m[0]] ?? 0) + 1 }
  for (const f of [join(ROOT, 'docs'), join(ROOT, 'skills'), join(ROOT, 'engine'), join(ROOT, 'organs')].flatMap(d => walk(d, '.md'))) uses(textOf(f), guides)
  for (const p of Object.values(by)) weigh(p, games, guides, engine, holds)
  return read = { by, deps, games }
}
/// How often games use each name, and which names only other packages of the engine use so far.
function weigh(p, games, guides, engine, holds) {
  const types = new Map(p.items.filter(x => x.kind !== 'fn' && x.kind !== 'const').map(x => [x.name, x])), others = [...engine].filter(([f]) => !p.folders.includes(f)).map(([, m]) => m)
  // A call is counted where it is made on a name that is said to be its type: `.take` of a level is no use of `Kit.take`. Bare, a name
  // that many types share made the rare one of them look as used as the common one. A type that no source names so keeps the bare count.
  const on = (m, n, o) => { const bare = m.get('.' + n) ?? 0, h = holds.get(`${p.name}.${o}`); if (!h) return bare; let sum = 0; for (const i of h) sum += m.get(`${i}>${n}`) ?? 0; return Math.min(sum, bare) }
  const count = (m, x) => { const n = last(x.name), o = ownerOf(x); return o && types.has(o) ? Math.max(on(m, n, o), m.get(`${p.name}.${x.name}`) ?? 0) : m.get(`${p.name}.${n}`) ?? 0 }
  // A call that only passes on to the same call of a part it holds (`Hero.equip` to `Actor.equip` of its `look`) is told in the words of that one.
  for (const x of p.items) if (x.passes) { const see = /^See `(\w+\.\w+)`/.exec(x.doc)?.[1], parts = types.get(ownerOf(x))?.fields.map(f => f.type) ?? [], from = p.items.filter(y => y.kind === 'fn' && y.doc && !y.passes && (see ? y.name === see : last(y.name) === last(x.name) && parts.includes(ownerOf(y)))); if (from.length === 1) x.doc = from[0].doc }
  for (const x of p.items) { x.games = count(games, x); x.use = x.games * 3 + count(guides, x) + 6 * (games.get(`${p.name}.${x.name} {`) ?? 0); x.inside = !x.use && !p.lib && others.some(m => count(m, x)) }
  // A struct that no game writes out (`kit.Kit` comes from `Kit.open`) holds state: a field that games read a tenth as often as its most read one, or less, is told by name.
  for (const x of p.items) if (x.kind === 'struct' && holds.has(`${p.name}.${x.name}`) && !(games.get(`${p.name}.${x.name} {`) || guides.get(`${p.name}.${x.name} {`))) { for (const f of x.fields) f.read = on(games, f.name, x.name) + on(guides, f.name, x.name); const most = Math.max(0, ...x.fields.map(f => f.read)); for (const f of x.fields) f.dim = f.read * 10 <= most }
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
/// True when the first sentence of a comment says no more than the name and its owner do: "Creates a hero" on `Hero.new`.
const EMPTY = new Set('a an the of to for in on at its it this that is are and or with from by as new make makes create creates return returns give gives get gets set sets one value'.split(' '))
function echo(x) { const have = new Set(`${x.name} ${x.pkg}`.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem)); const said = first(x.doc).toLowerCase().split(/[^a-z0-9]+/).filter(w => w && !EMPTY.has(w)); return said.every(w => have.has(stem(w))) }
/// What the page of a game kind shows in use, by the last part of its name: such a call is only named in the answer about its type.
/// That page is the short one: a call that stands only in a part of the whole game comes with its signature, as nobody may have asked for that part.
const PAGES = ['third', 'first', 'side'], HOLDER = { Kit: 'k', Level: 'level', Hero: 'hero|friend', Ui: 'ui', Being: 'b', Actions: 'actions', Agent: 'agent', Look: 'dusk|night' }
let shown
function onPage(x) {
  if (x.kind !== 'fn' || !ownerOf(x)) return false
  shown ??= PAGES.map(k => core(k)).join('\n')
  const o = last(ownerOf(x)), n = last(x.name); return new RegExp(`\\b(?:${o}${HOLDER[o] ? '|' + HOLDER[o] : ''})\\.${n}\\(`).test(shown)
}
/// One item in a list: 1 its name, 2 with its signature or fields, 3 with comments.
function row(x, level, before = '', alone = false) {
  if (level === 1) return last(x.name)
  const note = level > 2 && x.doc && !echo(x) ? '  // ' + first(x.doc) : ''
  if (x.kind === 'fn') return call(x, alone) + note
  if (x.kind === 'const') return constant(x) + note
  const shown = x.fields.filter(f => f.pub)
  if (x.kind === 'enum') return `${before}${x.name}: ${shown.map(f => f.text).join(' | ')}${note}`
  const out = [`${before}${x.name}${x.kind === 'struct' ? '' : ` (${x.kind})`}${note}`]; let plain = []; const flush = () => { out.push(...packed(plain, '    ')); plain = [] }
  for (const f of shown) if (f.dim) continue; else if (level > 2 && f.doc) { flush(); out.push(`    ${field(f)}  // ${first(f.doc)}`) } else plain.push(field(f)); flush()
  if (shown.some(f => f.dim)) out.push(...packed(shown.filter(f => f.dim).map(f => f.name), '    also: ')); return out.join('\n')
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
const dependency = p => named(p.lib ? p.name : p.folders[0].split('/')[1], p.lib)
/// How a package.blood names the package in that folder, with the capabilities it asks for: as most of ours do.
export const named = (folder, lib = !!all().by[folder]?.lib) => Object.entries(all() && read.deps[folder] || {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? `Dep { name: "${folder}"${lib ? ', source: .Blood' : ''} }`
/// Most letters of a package's list: with --more, and with --all.
const PAGE = 5000, ALL = 6500
const line = p => p.lib ? `a library of Blood that Bones uses` : p.folders.map(f => summary(f)).join('\n  and ')
export function list(p, every, most = every ? ALL : PAGE) {
  const mine = p.items.filter(x => every || !x.inside), left = p.items.filter(x => !every && x.inside), level = new Map(mine.map(x => [x, 1])), all = groups(mine); let size = mine.reduce((n, x) => n + last(x.name).length + 2, 0) + left.reduce((n, x) => n + x.name.length + 2, 0) + all.length * 12
  // What games use most is told most fully. Signatures of all come before the comments of any.
  const by = [...mine].sort((a, b) => b.use - a.use); let short = 0
  for (const to of [2, 3]) for (const x of by) if (level.get(x) === to - 1) { const more = row(x, to).length + 3 - row(x, to - 1).length; if (size + more <= most) { level.set(x, to); size += more } else short++ }
  const dep = dependency(p)
  const out = [`${p.name}: ${line(p)}`, `In package.blood: ${dep}. ${p.lib ? '' : `By example: ${p.name === 'kit' ? 'bones guide third, one whole game; ' : ''}bones guide ${p.folders[0].split('/')[1]}. `}In full: bones api ${p.name}.NAME …`, `.f(x) is called on a value of the type above it; T.f(x), f(x), T {} from outside are ${p.name}.T.f(x), ${p.name}.f(x), ${p.name}.T {}.${/\[[RPT]+\]$/m.test(all.flatMap(g => g.items).filter(x => x.kind === 'fn').map(x => call(x)).join('\n')) ? ' [RPT]: whoever calls it says needs { rhi.Host, plat.Plat, std.tasks.Tasks }.' : ''}`]
  if (short) out.push(`To fit one reading, what games use most is told most fully and the rest by name: ask for one by its name.`)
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
  // A free function stands in the list of its package below the type that it makes: `ui.Color.rgb` is `ui.rgb`.
  if (/^[A-Z]/.test(parts.at(-2) ?? '')) return own(items.filter(x => x.kind === 'fn' && x.name === parts.at(-1) && (parts.length < 3 || x.pkg === parts.at(-3)) && new RegExp(`-> [^{]*\\b${parts.at(-2)}\\b`).test(x.sig)))
  if (parts.length < 2 || by[parts[0]]) return []
  // `g.k.ui.title_screen`: the word before the method usually names the type or the package.
  const of = parts.at(-2).toLowerCase(), hit = own(items.filter(x => last(x.name) === parts.at(-1))), near = hit.filter(x => [ownerOf(x), x.pkg].some(t => t.toLowerCase() === of)), used = hit.filter(x => x.use); return near.length ? near : used.length ? used : hit
}
const clean = name => name.replace(/\(.*$/, '').replace(/^\.+|[.\s]+$/g, '')
const own = l => l.some(x => !all().by[x.pkg].lib) ? l.filter(x => !all().by[x.pkg].lib) : l
const note = {
  'kit.TICK': 'Seconds in one fixed simulation step, 1/60',
  'kit.Actor.new': 'Build a clothed figure for drawing in this batch',
  'kit.Actor.draw': 'Draw the figure at a world transform',
  'kit.Country.new': 'Prepare terrain from a map for the game',
  'kit.Film.seconds': 'Return the duration of the first sequence, or zero for an empty film',
  'kit.Hero.draw': 'Add the hero to the current frame',
  'kit.Ride.draw': 'Draw the car with its current wheel positions',
  'kit.Menu': 'Which menu or playing state the game is in',
  'kit.Goal': 'A destination with a name and a world position',
  'agent.Agent.goal': 'Something the player must achieve, told every tick: `bones playtest` walks to the marker of the same name, so things to gather need that marker at the nearest one that is left',
  'agent.Agent.marker': 'A named place for `bones playtest` to walk to, told every tick: a goal is reached by way of the marker that has its name',
  'kit.Split': 'Set how local players share the screen and where the dividers go',
  'kit.Kit.add_sound': 'Register a mixer recipe to play later by name',
  'kit.Kit.play': 'Play a registered sound with custom mixer settings',
  'kit.Kit.add_effect': 'Register a particle effect to start later by name',
  'kit.Kit.burst_as': 'Start a named effect at a place and return its playback handle',
  'kit.Kit.cast_shadows': 'Draw the shadow passes for the frame',
  'kit.Kit.just_left': 'Return the local players who left this frame',
  'kit.Kit.hud_end': 'Finish drawing in a single player’s part of the screen',
  'kit.Level.hit': 'Strike breakable scenery in a direction with energy in joules',
  'kit.Level.ignite': 'Set fire to flammable pieces within the radius',
  'kit.Level.douse': 'Put out burning pieces within the radius',
  'kit.Pools.new': 'Prepare water rendering for this frame layout',
  'kit.Pools.equip': 'Create the water pipeline if it is missing',
  'kit.Voxels.new': 'Prepare a block world and its renderer',
  'kit.Voxels.solids': 'Draw opaque blocks during the solid pass',
  'kit.Voxels.late': 'Draw the blocks that belong in the late pass',
  'kit.Wrecks.new': 'Prepare destructible scenery in the physics world',
  'kit.Wrecks.after': 'Update debris and fire after the physics step',
  'kit.Kit': 'Run the frame loop, input, camera, sound and menus through one Kit per game',
  'kit.Kit.open': 'Open the window, menus, camera and sound before binding controls',
  'kit.Kit.playing': 'True during a round while no menu is open',
  'kit.Hero.step': 'Move for one tick along a vector of length at most 1 (for a side view use only X)',
  'kit.Hero.new': 'Add a walking person to the physics world at pos facing yaw radians',
  'kit.Ride.step': 'Drive for one tick against the surfaces in the world',
  'kit.Ride.new': 'Build a car with its wheels and paint ready to draw',
  'kit.Ride.reset': 'Return the car to its initial pose with the engine and wheels reset',
  'kit.Chaser.new': 'Make a pursuer in the level at pos, with dimensions in metres',
  'sprite.Tiles.walkable': 'Can a walker enter this cell of the map?',
  'kit.Level.take': 'Take pickups within reach in metres and return their names, values and positions',
  'app.App.log': 'Queue a line for the terminal or browser console at the end of this frame',
}
const usesOf = x => all().by[x.pkg].items.filter(y => y !== x && !y.inside && (x.kind === 'fn' && ownerOf(x) ? ownerOf(y) === ownerOf(x) : ownerOf(y) === x.name || y.sig.includes(last(x.name)))).sort((a, b) => (a.part !== x.part) - (b.part !== x.part) || b.use - a.use)
const qualified = x => x.name.startsWith(x.pkg + '.') ? x.name : x.pkg + '.' + x.name
function description(x, context) {
  const words = last(x.name).replaceAll('_', ' ').toLowerCase()
  if (x.kind === 'const') {
    if (x.name.startsWith('PAD_')) return 'Use this gamepad button in Kit.bind'
    if (x.name.startsWith('KEY_')) return 'Use this key code in a keyboard binding'
    return 'The ' + words + ' constant in ' + context
  }
  if (x.kind === 'fn') {
    if (words === 'new') return 'Create a ' + ownerOf(x) + ' with these initial values'
    return words + ' (' + context + ')'
  }
  return 'The ' + x.kind + ' for ' + words + ' in ' + context
}
export const readField = f => 'let _ = value.' + f.name
/// A comment as one paragraph, all of it up to 1,500 letters: what is over ends with the last whole sentence and says that there is more.
const whole = doc => { const t = flat(doc); if (t.length <= 1500) return t; const cut = t.slice(0, 1500), end = cut.search(/[.?!] (?=[A-Z`])[^]*$/); return (end > 600 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '')) + ' …' }
function short(x, query, lean = false) {
  const name = qualified(x), part = last(clean(query)).toLowerCase()
  const f = last(x.name).toLowerCase() !== part && x.fields.find(f => f.pub && f.name?.toLowerCase() === part)
  const sig = f ? field(f) : x.kind === 'const' ? 'const ' + constant(x, 1500) : x.sig.replace(/^pub /, '')
  const doc = f ? f.doc || (x.kind === 'enum' ? 'One of the choices for ' : 'The ' + f.name.replaceAll('_', ' ') + ' of ') + name : note[name] || x.doc
  const context = x.part || ownerOf(x) || x.pkg
  // A field asked for by its name is told whole: its type shows only the first sentence of each. So is a call asked for alone or with one or two
  // others: what its arguments mean and what it gives back stand in the later sentences (`shown` of `dialogue` is seconds). Among many, the first.
  const what = f && f.doc ? flat(f.doc).slice(0, 1500).replace(/\.$/, '') : doc ? (lean ? first(doc, 210).split(/(?<=[.?!]) (?=[A-Z`])/)[0] : whole(doc)).replace(/\.$/, '') : description(x, context)
  const near = new Set()
  for (const [, pkg, type] of sig.matchAll(/(?<![\w.])(?:([a-z]\w*)\.)?([A-Z]\w*)/g)) {
    const p = pkg ?? x.pkg
    if (p + '.' + type !== name && all().by[p]?.items.some(y => y.name === type)) near.add(p + '.' + type)
  }
  for (const y of usesOf(x).slice(0, 5)) near.add(qualified(y))
  const fields = x.fields.filter(f => f.pub).map(f => f.name)
  if (f) near.add(name)
  if (!f && fields.length) for (const n of fields.slice(0, 5)) near.add(name + '.' + n)
  const e = f && x.kind === 'struct' ? { code: readField(f) } : sample(x, f)
  const out = ['# ' + name + (f ? '.' + f.name : ''), sig, what.replace(/^[a-z]/, c => c.toUpperCase()) + (/[?!…]$/.test(what) ? '' : '.'), (e.entry ? 'Program entry point. Check: ' : 'Example: ') + e.code]
  // Asked for with others, a call whose example only repeats the names of its signature is told without it: `l.find(name)` says nothing new.
  if (lean && !e.entry && x.kind === 'fn' && !f && /^[a-z]\w*\.\w+\((?:[a-z_]\w*(?:, [a-z_]\w*)*)?\)$/.test(e.code) && !/\b(true|false)\b/.test(e.code)) out.pop()
  if (!near.size) near.add(x.pkg)
  // Asked for with others, a name is told alone: what stands near it is one more question away.
  if (!lean) out.push('Near: ' + [...near].slice(0, 7).join(', '))
  if (x.kind !== 'fn' && x.kind !== 'const') out.push('The whole type: bones api ' + name)
  return out.join('\n')
}

/// A map by type, with the methods most used in games. The full index is
/// still available even for a package with thousands of names.
function mapOf(p) {
  const out = [p.name + ': ' + line(p), dependency(p), 'Ask for ' + p.name + '.NAME, or bones api ' + p.name + ' --more for signatures, --all for every comment.']
  if (p.name === 'kit') out.push(
    'A game: bones guide third. Order: Kit.open, bind, ready, begin, tick, drawing, show.',
    'View and light: KitDesc.camera, KitDesc.sun. Controls: Kit.bind, Kit.move_stick, Kit.move_world.',
    'Sound: Kit.sound, Kit.hear. Feedback: Kit.caption, Kit.burst. End: Kit.ended, Kit.over.'
  )
  for (const g of groups(p.items.filter(x => !x.inside))) {
    const head = g.items[0], rest = g.items.filter(x => x.name !== g.title).sort((a, b) => b.use - a.use)
    const names = rest.slice(0, 8).map(x => ownerOf(x) === g.title ? '.' + last(x.name) : (x.kind === 'fn' ? p.name + '.' : '') + x.name).join(', ')
    const doc = note[qualified(head)] ?? head.doc
    const row = g.title + (g.title === head.name && doc ? ' — ' + first(doc, 70) : '') + (names ? '\n  ' + names : '')
    if (out.join('\n').length + row.length > 1900) { out.push('Other types and calls: bones api ' + p.name + ' --more'); break }
    out.push(row)
  }
  return out.join('\n')
}
/// What stands in a signature or a field, of any package: choices of an enum, fields of a small struct.
function beside(x, texts) {
  const { by } = all(), seen = new Set([`${x.pkg}.${x.name}`, `${x.pkg}.${ownerOf(x)}`]), out = []
  for (const m of texts.join(' ').matchAll(/(?<![\w.])(?:([a-z]\w*)\.)?([A-Z]\w*)/g)) { const k = `${m[1] ?? x.pkg}.${m[2]}`, t = by[m[1] ?? x.pkg]?.items.find(y => y.name === m[2] && y.kind !== 'fn'); if (!t || seen.has(k) || by[t.pkg].lib) continue; seen.add(k); if (t.kind === 'enum' || x.kind === 'fn' && t.kind === 'struct' && t.fields.some(f => f.pub)) { const r = row(t, 3, t.pkg + '.'); out.push(r.length <= 1600 ? r : `${row(t, 2, t.pkg + '.').slice(0, 1600)}${row(t, 2).length > 1600 ? ' …' : ''}`) } }
  return out
}
/// Most letters that one name in full may take: a type with a hundred calls is told as far as games use it, the rest by name.
const MORE = 'A call or field in full: bones api '
const FULL = 2700, CALL = 4300
/// A type with few calls, asked for alone, gets this much: `kit.Hero` has 28, and a fifth more room lets each keep its signature and the new ones their sentence.
/// A type with a hundred is cut anyway, and stays at FULL.
const FEW = 40, ROOMY = 3300
function full(x, most = FULL) {
  const p = all().by[x.pkg], put = d => d.trim().split('\n').map(l => '/// ' + l.trim()).join('\n'), name = `${x.pkg}.${x.name}`, out = [`# ${name}${p.lib ? ' (a library of Blood)' : ''}`]; if (x.doc) out.push(put(x.doc))
  let cut = false, paged = []
  if (x.kind === 'fn') out.push(x.sig.replace(/^pub /, ''))
  else if (x.kind === 'const') out.push(x.sig.length > 2500 ? x.sig.slice(4, 2500) + ' …' : x.sig.slice(4))
  else {
    const shown = x.fields.filter(f => f.pub), every = groups(p.items).find(g => g.items[0] === x)?.items.filter(y => y.kind === 'fn') ?? [], fns = every.filter(y => !onPage(y)).sort((a, b) => b.games - a.games || b.use - a.use)
    paged = every.filter(onPage); if (most === FULL && every.length && every.length <= FEW) most = ROOMY
    const whole = f => f.text ?? `${f.name}: ${f.type}${f.def === undefined ? '' : ' = ' + f.def}`, wide = shown.reduce((n, f) => n + whole(f).length + (f.doc ? f.doc.length + 14 : 2), 0) + fns.reduce((n, y) => n + row(y, 3).length + 3, 0)
    // In full when it fits. Else what games use most keeps its comment, in the order of the source, and the rest is told shortly: fields a third, calls the rest.
    cut = wide + out.join('\n').length > most; const told = new Set(), level = new Map(fns.map(y => [y, cut ? 1 : 3]))
    if (cut) {
      const { games } = all(), often = f => (games.get(`${name} {${f.name}`) ?? 0) * 1000 + (games.get('.' + f.name) ?? 0); let size = shown.reduce((n, f) => n + (f.dim ? f.name : field(f, 24)).length + 2, 0)
      for (const f of [...shown].filter(f => f.doc && !f.dim).sort((a, b) => often(b) - often(a))) { const more = first(f.doc, 90).length + 12; if (size + more > (every.length ? most / 3 : most - 400)) break; told.add(f); size += more }
      size = out.join('\n').length + size + fns.reduce((n, y) => n + last(y.name).length + 2, 0)
      const by = [...fns].sort((a, b) => b.games - a.games || b.use - a.use), raise = (l, to) => { for (const y of l) { const more = row(y, to).length + 3 - (to === 2 ? last(y.name).length + 2 : row(y, 2).length + 3); if (level.get(y) === to - 1 && size + more <= most - 300) { level.set(y, to); size += more } } }
      // What games call comes first, with its sentence. Then what no game calls yet, the newest calls among them: its signature, and its sentence as far as there is room.
      raise(by.filter(y => y.games), 2); raise(by, 3); raise(by, 2); raise(by, 3)
    }
    out.push(`${x.sig.replace(/^pub /, '')} {${shown.length ? '' : x.fields.length ? ' /* its fields are its own: make it with a function below */ }' : ' }'}`)
    if (shown.length) { let plain = []; const flush = () => { out.push(...packed(plain, '    ')); plain = [] }; for (const f of shown) { if (cut) { if (f.dim) continue; if (told.has(f)) { flush(); out.push(`    ${field(f, 24)}  // ${first(f.doc, 90)}`) } else plain.push(field(f, 24)) } else if (f.doc) { flush(); out.push(`    ${whole(f)}  // ${first(f.doc, 90)}`) } else plain.push(whole(f)) } flush(); if (cut && shown.some(f => f.dim)) out.push(...packed(shown.filter(f => f.dim).map(f => f.name), '    // also: ')); out.push('}') }
    const rows = fns.filter(y => level.get(y) > 1), names = fns.filter(y => level.get(y) === 1)
    if (rows.length) out.push('With it:', ...rows.map(y => '  ' + row(y, fns.length > 60 && !y.use ? Math.min(2, level.get(y)) : level.get(y))))
    if (names.length) out.push(...packed(names.map(y => last(y.name)), '  also: '))
    if (paged.length) out.push('  on the page with its use (bones guide third, first or side):', ...packed(paged.map(y => last(y.name)), '    '))
  }
  const near = beside(x, x.kind === 'fn' ? [x.sig.slice(4)] : x.fields.filter(f => f.pub).map(f => f.type ?? f.text)); let size = out.join('\n').length; for (const n of near) if (size + n.length < most) { out.push(n); size += n.length }
  const e = sample(x); out.push(e.entry ? 'Program entry point. Check: ' + e.code : 'In a game: ' + e.code)
  if (cut || paged.length) out.push(MORE + name + '.NAME')
  return out.join('\n')
}

// Finding by what a thing does
const ALIKE = circles(['jump leap hop', 'hurt damage hit harm', 'save store keep load slot', 'score points counter count results', 'follow chase track pursue', 'menu screen title pause page', 'sound noise hear audio', 'song music', 'light lamp sun torch', 'button key press control', 'press pressed hit held down', 'place position point at', 'open load read', 'text words label write letters', 'picture image texture', 'speed fast faster velocity quick quicker', 'collide collision hit touch overlap', 'random seed dice chance', 'timer clock countdown seconds', 'person character people human actor hero npc', 'camera view look film', 'shake rumble', 'spawn create make add', 'delete remove clear destroy', 'path way route find walk', 'health hearts lives life bar', 'explosion blast burst boom', 'move walk run step', 'dark night shadow', 'ground land terrain height', 'win over end finish', 'car vehicle ride drive', 'talk dialogue say speak conversation', 'mouse pointer cursor click', 'gamepad pad controller', 'multiplayer online net together coop room', 'tile tiles map grid', 'animation clip pose', 'colour color tint', 'door gate slide', 'smoke fire particles effect', 'grass plants trees foliage', 'block voxel cell cube', 'pick pickup take collect', 'turn rotate spin yaw angle', 'big bigger large larger scale size grow', 'fall gravity drop', 'raycast ray cast line', 'draw paint canvas', 'screen interface canvas ui hud', 'high higher highest height tall taller', 'overlap touch inside contains boxes', 'pause stop', 'language languages translate', 'settings options choices', 'level scene world', 'enemy monster chaser foe', 'sprite picture frame', 'friends invite lobby', 'countdown timer cooldown', 'throw push shove impulse', 'weather rain snow fog', 'wait after later timer', 'inventory slot bag', 'quest facts', 'checkpoint goal gate', 'tooltip tip hint explain', 'cooldown recharge reload'].map(l => l.split(' ')))
// Phrases that the public names alone cannot distinguish, such as a
// camera shake and a gamepad shake. Search them as part of the name.
const purpose = {
  'logic.save': 'save progress slot checkpoint',
  'kit.KitDesc': 'change time of day sun height daylight first person camera orbit view bird eye overhead',
  'kit.Level.open': 'load a level from its scene file',
  'kit.Chaser.step': 'enemy follows player pursue',
  'kit.Kit.pointer': 'aim with mouse click screen ray',
  'seq.Shake.add': 'shake the camera',
  'sprite.Tiles.cell_at': 'detect click on square grid cell',
  'app.App.log': 'print to browser console log',
  'kit.Hero.step': 'lock movement to one axis side walk jump',
  'kit.Kit.ended': 'end finish round win lose',
  'kit.Kit.hear': 'play sound bell coin after pickup',
  'kit.Ride.step': 'steer drive car accelerate brake',
  'kit.Voxels.dig': 'remove dig block',
  'kit.Level.take': 'collect pick up coins touch detect collision coin',
  'logic.Timer.of': 'time limit countdown',
  'logic.Actions.pressed': 'key was pressed once',
  'ui.Canvas.rect': 'draw rectangle',
  'ui.Ui.scene_text': 'text on screen during play',
  'net.Online.open': 'multiplayer online coop play together friends room',
  'realm.Realm': 'multiplayer mmo server many players strangers shared world',
  'phys.CharacterDesc': 'jump higher lower floaty heavy how the hero moves',
  'phys.World.ray': 'raycast shoot bullet gun projectile hitscan what a shot hits in front',
  'kit.Level.hides': 'line of sight can the enemy see the player hidden behind a wall',
  'logic.Rng.new': 'random number chance roll dice',
  'kit.Kit.playing': 'is the game paused or the round running',
  'ui.Pause': 'pause menu',
  'kit.Kit.hearts': 'health lives hearts',
  'ui.Ui.bar': 'health bar stamina progress',
  'kit.Kit.wear': 'day night cycle evening falls weather changes over time',
  'kit.Level.slide': 'open a door gate move a platform lift',
  'ui.Ui.hint': 'tooltip explain a widget when the pointer rests on it hover',
  'anim.quat_of': 'quaternion rotation turn from three axes basis',
  'logic.Cooldown': 'cooldown ability wait until ready again',
  'app.Input': 'mouse pointer cursor where it is on the screen pixels button held finger',
  'ui.Ui.rect_of': 'where a widget is on the screen its box',
}
/// What is easier as words of a screen's text file than as the calls that a wish finds.
const TEXTS = [
  [/\bcool[- ]?downs?\b|\babilit(y|ies)\b|\bhot ?bar\b|\b(tool|weapon|radial|choice)s? (wheel|menu)|\bhealth bars?\b.*\b(over|above|foe|enem|thing|head)|\bbars? (over|above)\b|\bskill tree\b/i, 'abilities with cool-downs, a wheel, health bars and marks over things, a skill tree', 'abilities'],
  [/\bdrag(ging|ged)?\b(?! of\b)|\binventory\b|\bbag\b|\bshop\b|\bwindow\b|\bhud\b/i, 'an inventory with dragging, a shop, a display', 'screens'],
]
export const texts = text => TEXTS.filter(([ask]) => ask.test(text)).map(([, what, topic]) => `As a text file, for every screen, finger and pad: ${what}: bones guide ${topic}`)
const pieces = t => t.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem)
let index
function find(text, limit = 12, among) {
  text = text.replace(/\b([a-z]+)-([a-z]+)\b/gi, (m, a, b) => ALIKE.has(stem((a + b).toLowerCase())) ? a + b : m)
  const words = [...new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w && !SMALL.has(w) && !/^(how|does|do|there|add|when|player|game|show|or|all|check|if|me|every|one|let|off|its|his|her|their|not|am)$/.test(w)).map(stem))], ask = words.length ? words : pieces(text); if (!ask.length) return []
  index ??= Object.values(all().by).filter(p => !p.lib).flatMap(p => p.items.filter(x => !x.inside || purpose[qualified(x)]).map(x => ({ x, name: new Set(pieces(last(x.name) + ' ' + (purpose[qualified(x)] ?? ''))), owner: new Set(pieces(`${ownerOf(x)} ${x.pkg}`)), doc: new Set(pieces(first(x.doc, 400))), sig: new Set(pieces(x.kind === 'fn' ? x.sig.slice(x.sig.indexOf('(')) : x.fields.filter(f => f.pub).map(f => f.name ?? '').join(' '))), more: new Set(pieces(`${x.doc} ${x.fields.map(f => f.doc).join(' ')}`)) })))
  // A setting is often what is wished for (`jump height`): each public field of a struct stands for itself, a little behind a call of the same words.
  if (!index.fields) { index.fields = true; index.push(...Object.values(all().by).filter(p => !p.lib).flatMap(p => p.items.filter(x => !x.inside && x.kind === 'struct').flatMap(x => x.fields.filter(f => f.pub && f.name && !f.text).map(f => ({ x, f, name: new Set(pieces(f.name)), owner: new Set(pieces(`${last(x.name)} ${x.pkg}`)), doc: new Set(pieces(first(f.doc ?? '', 400))), sig: new Set(), more: new Set() }))))) }
  const worth = (e, k) => e.name.has(k) ? 8 : e.owner.has(k) ? 4 : e.doc.has(k) ? 4 : e.sig.has(k) ? 3 : e.more.has(k) ? 1.5 : 0, score = new Map(), met = new Map(), same = new Map()
  for (const k of ask) { const near = [...(ALIKE.get(k) ?? [])].filter(x => x !== k), got = index.map(e => [e, Math.max(worth(e, k), ...near.map(n => 0.55 * worth(e, n)))]).filter(([, s]) => s > 0); for (const [e, s] of got) { score.set(e, (score.get(e) ?? 0) + s * Math.log(1 + index.length / got.length)); met.set(e, (met.get(e) ?? 0) + 1) } }
  // All words of a wish count for more than one of them many times; and what games use comes before what nobody has tried.
  return [...score].filter(([e]) => !among ? true : !e.f && among.includes(e.x)).filter(([e]) => !e.f || [...e.name].every(k => ask.includes(k) || ask.some(a => ALIKE.get(a)?.has(k)))).map(([e, s]) => [e.f ? { field: e.f, of: e.x } : e.x, s * (e.f ? 0.9 : 1) * (0.35 + 0.65 * met.get(e) / ask.length) * (1 + Math.min(e.x.games, 12) / 16) * (e.x.pkg === 'kit' ? 1.35 : e.x.kind === 'fn' && !ownerOf(e.x) ? 1.25 : 1), e.f ? e.f.name : last(e.x.name)]).sort((a, b) => b[1] - a[1]).filter(([, , n]) => (same.set(n, (same.get(n) ?? 0) + 1).get(n) <= 3)).slice(0, limit).map(([x]) => x)
}
const told = x => { if (x.field) return `${qualified(x.of)}.${field(x.field, 60)}${x.field.doc ? '  // ' + first(x.field.doc, 160) : ''}`; const r = x.kind === 'fn' ? row(x, 3, '', true) : row(x, x.kind === 'enum' || x.kind === 'const' ? 3 : 2).split('\n')[0] + (x.doc && x.kind !== 'enum' && x.kind !== 'const' ? '  // ' + first(x.doc) : ''); return `${x.pkg}.${r}` }
/// Edit distance, counting adjacent letters in the wrong order as one slip.
function distance(a, b) {
  let prior, row = [...Array(b.length + 1).keys()]
  for (let i = 0; i < a.length; i++) {
    const next = [i + 1]
    for (let j = 0; j < b.length; j++) {
      let d = Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (a[i] !== b[j]))
      if (i && j && a[i] === b[j - 1] && a[i - 1] === b[j]) d = Math.min(d, prior[j - 1] + 1)
      next.push(d)
    }
    prior = row
    row = next
  }
  return row[b.length]
}
/// Two names that say the same in other words, as a distance: a shared word in another form (`translate`, `from_translation`; `len`,
/// `length`) is nearer than a slip of two letters, words that `--find` holds for alike (`remove`, `delete`) a little further. 9: no kin.
function kin(a, b) {
  const A = a.split('_').filter(w => w.length > 2), B = b.split('_').filter(w => w.length > 2), extra = (A.length + B.length - 2) * 0.25; let best = 9
  for (const x of A) for (const y of B) {
    let c = 0; while (c < x.length && x[c] === y[c]) c++
    const short = Math.min(x.length, y.length), long = Math.max(x.length, y.length)
    // The whole of a short word begins the long one, and is half of it or more: `len` and `length`, `dist` and `distance`. Nearer than a slip.
    if (c === short && short * 2 >= long) best = Math.min(best, 1 + extra + (1 - c / long) * 0.5)
    else if (c >= Math.max(4, Math.ceil(short * 0.7))) best = Math.min(best, 1.25 + extra + (1 - c / long) * 0.5)
    else if (ALIKE.get(stem(x))?.has(stem(y))) best = Math.min(best, 2 + extra)
  }
  return best
}
/// Prefer a correction on the same type, then the same package. If the
/// package or type itself is misspelled the rest of the name still counts.
function ranked(name, libs = false) {
  const parts = clean(name).toLowerCase().split('.'), n = parts.pop().slice(0, 128), owner = parts.at(-1)
  const pkg = parts.length > 1 ? parts[0] : undefined
  // One other letter in a word of four is another word (`dist`, `list`), so it counts for two.
  const out = [], far = t => { const d = distance(t, n); return d && Math.min(t.length, n.length) < 5 ? d + 1 : d }, slip = (t, d) => d <= Math.max(1, Math.floor(Math.max(t.length, n.length) / 3))
  for (const p of Object.values(all().by)) {
    if (p.lib && p.name !== (pkg ?? owner) && !libs) continue
    if (!owner) out.push([{ use: Infinity }, distance(p.name, n), p.name, false])
    for (const x of p.items) {
      const t = last(x.name).toLowerCase()
      if (owner === t && (!pkg || pkg === x.pkg)) {
        for (const f of x.fields) if (f.pub && f.name) { const d = Math.min(far(f.name.toLowerCase()), kin(n, f.name.toLowerCase())); out.push([x, d, qualified(x) + '.' + field(f), kin(n, f.name.toLowerCase()) < 9 || slip(f.name, d)]) }
      }
      const where = !owner || ownerOf(x).toLowerCase() === owner || !pkg && p.name === owner ? 0 : 3
      const k = kin(n, t), d = Math.min(t.length > 2 && n.startsWith(t) ? Math.min(2, n.length - t.length) : far(t), k)
      out.push([x, d + where + (pkg && x.pkg !== pkg ? 4 : 0), undefined, !where && (k < 9 || slip(t, d))])
    }
  }
  return out.sort((a, b) => a[1] - b[1] || (b[0].use ?? 0) - (a[0].use ?? 0))
}
const likely = name => ranked(name).slice(0, 3).map(([x, , label]) => label ?? told(x))
/// For `check`: what is nearest to a name that is not there, at most two, and nothing that is far: a slip of the finger or another form of
/// the word. `owner` is the type the compiler names; null when that is a type of the game's own or of the standard library.
export function near(name, owner) {
  const o = owner?.replace(/[<\[ ].*$/, ''); if (o && (!o.includes('.') || !meant(o).some(x => x.kind !== 'fn' && x.kind !== 'const'))) return null
  // Without a type, what most games write comes first: the kit and the vectors, and of those the ones in f32.
  const home = x => !['kit', 'math'].includes(x.pkg) ? 0 : /^(math\.)?D(Vec|Mat|Quat|Affine)/.test(x.name) ? 1 : 2, l = ranked(o ? `${o}.${name}` : name, !o).filter(r => r[3] && (o || name.length > 3 && r[1] < 2))
  return (o ? l : l.sort((a, b) => a[1] - b[1] || home(b[0]) - home(a[0]))).slice(0, 2).map(([x, , label]) => label ?? told(x))
}
const packs = () => Object.values(all().by).filter(p => !p.lib).sort((a, b) => b.items.reduce((s, x) => s + (x.games > 0), 0) - a.items.reduce((s, x) => s + (x.games > 0), 0))
/// The programmatic index retains full entries by default. The CLI and MCP
/// request the map or the short answer unless given --more or --all.
/// A type asked for by its own name is told as one writes with it: its fields with their defaults and the calls on it. A call or a field is short.
const type = (x, query) => x.kind !== 'fn' && x.kind !== 'const' && last(x.name).toLowerCase() === last(clean(query)).toLowerCase()
export function api(names = [], every = false, more = true) {
  const { by } = all()
  if (!names.length && !more && !every) return 'Ask for a map with bones api kit, a call with bones api kit.Hero.step or a search with bones api --find WORDS. Descriptions: bones api --more.\n' + packs().map(p => p.name).join(', ')
  if (!names.length) return `Packages, those that games use most first. What one offers: bones api kit; a name in full: bones api kit.KitDesc Ui.title_screen; a name by what it does: bones api --find draw a line\n${packs().map(p => `  ${p.name.padEnd(10)} ${first(line(p).split('\n')[0], 100)}`).join('\n')}\nLibraries of Blood: ${Object.values(by).filter(p => p.lib).map(p => p.name).join(', ')}; its standard library: tools/blood guide std`
  const out = [], bad = []
  for (const n of names) {
    const folder = n.replace(/^(engine|organs)\//, ''), p = by[n.toLowerCase()] ?? Object.values(by).find(p => p.folders.some(f => f.split('/')[1] === folder))
    if (p) { out.push(more || every ? list(p, every) : mapOf(p)); continue }
    const hit = meant(n); if (!hit.length) { bad.push(n); continue }
    if (hit.length > 3) out.push(`${n} is the name of ${hit.length} things; ask for one of them:\n${hit.sort((a, b) => b.use - a.use).slice(0, 20).map(x => '  ' + told(x)).join('\n')}`); else out.push(...hit.map(x => more || every || type(x, n) ? { x } : short(x, n, names.length > 3)))
  }
  for (const n of bad) {
    const why = `there is no public name "${n}"`
    const std = /^std\b/.test(n) ? 'for the standard library: tools/blood guide std. ' : ''
    const todo = std + 'take one of these, or: bones api --find WORDS\n  ' + likely(n).join('\n  ')
    if (!out.length && bad.length === 1) throw new Refusal(why, todo)
    out.push(`${why}\nDo: ${todo}`)
  }
  // One call is one reading: the short answers first, and the types share what is left of it.
  const types = out.filter(o => typeof o !== 'string'), left = CALL - out.reduce((n, o) => n + (typeof o === 'string' ? o.length + 2 : 0), 0), each = Math.max(700, Math.min(FULL, Math.floor(left / Math.max(1, types.length))))
  // What every type would say at its end is said once.
  const said = out.map(o => typeof o === 'string' ? o : full(o.x, each)), end = new RegExp('\\n' + MORE + '\\S+$'), ends = said.filter(t => end.test(t)).length
  return (ends > 1 ? said.map(t => t.replace(end, '')) : said).join('\n\n') + (ends > 1 ? '\n\n' + MORE + 'TYPE.NAME' : '')
}
/// Names that fit a wish in plain words.
/// What a wish finds, as it is: calls and types, and settings as { field, of }. `told` makes a line of each.
export const found = (text, limit = 6) => find(text, limit)
export { told }
export function finds(text, limit) {
  const l = find(text, limit), no = texts(text)
  if (!l.length && !no.length) throw new Refusal(`nothing fits "${text.trim()}"`, 'try other words for what it does, or list a package: bones api kit')
  const way = topicFor(text); return [...no, ...(no.length && l.length ? ['Names with these words:'] : []), ...l.map(told), ...(way ? [`The way as a whole: bones guide ${way}`] : []), ...(l.length ? ['Example: bones api NAME'] : [])].join('\n')
}
/// So many names one call answers.
const MOST = 20
/// The operation of `tools/bones` and of the MCP server.
export const apiOp = {
  about: 'A map (api kit), a type with its fields, defaults and calls (api kit.Hero), a signature and call (api kit.Hero.step), a field with all its choices (api kit.KitDesc.theme), several names at once, or a search by purpose (api --find "shake the camera"). What games use most is told first.',
  args: { names: { type: 'string', pos: 0, rest: true, about: 'packages or names, with spaces between; nothing lists the packages' }, find: { type: 'string', many: true, about: 'what it should do, in plain words, such as: draw a line' }, more: { type: 'boolean', about: 'a package with signatures, a name with related fields, defaults, methods and comments' }, all: { type: 'boolean', about: 'the whole list with every comment, and what so far only the engine itself uses' } },
  run: (ctx, a) => { if (a.find !== undefined) return { text: finds([a.find, a.names ?? ''].join(' ').slice(0, 300), a.more || a.all ? 12 : 6) }; const l = (a.names ?? '').split(/[\s,]+/).filter(Boolean), late = l.splice(MOST); return { text: api(l, a.all, !!a.more) + (late.length ? `\n\nNot answered, for one call takes ${MOST} names: bones api ${late.join(' ')}` : '') } }
}
// A call in the scope of the signature. These same expressions go in the
// compiler test, including names that no shipped game has used yet.
const examples = {
  'graft.Shelf.new': 'graft.Shelf.new<A>(game, root)',
  'seq.Shake.add': 's.add(0.5)',
  'kit.KitDesc': 'kit.KitDesc { title: "Ridge", sun: 18.0, camera: "orbit distance 6" }',
  'kit.Kit.open': 'kit.Kit.open(kit.KitDesc { title: "Ridge" })',
  'kit.Kit.bind': 'k.bind("jump", "Jump", app.KEY_SPACE, kit.PAD_A)',
  'kit.Kit.caption': 'k.caption("3 left")',
  'kit.Kit.ended': 'k.ended("Home", "All gates passed", true, [])',
  'kit.Kit.over': 'k.over("Home", 3, [])',
  'kit.Kit.sound': 'k.sound("gate", "soft bright bell")',
  'kit.Kit.hear': 'k.hear("gate")',
  'kit.Kit.hear_at': 'k.hear_at("gate", pos)',
  'kit.Kit.hearts': 'k.hearts(2, 3)',
  'ui.Ui.bar': 'u.bar("health", 0.7, .Heart, .Danger, "70", 220.0)',
  'ui.Ui.gauge': 'u.gauge("fuel", 0.68, .Bolt, .Accent, "68", 78.0)',
  'ui.Ui.progress': 'u.progress("loading", 0.4)',
  'agent.Agent.goal': 's.goal("all coins", done)',
  'agent.Agent.marker': 's.marker("all coins", pos)',
  'kit.Level.open': 'kit.Level.open(k, "world")',
  'kit.Level.take': 'l.take(who, 0.8)',
  'kit.Hero.step': 'h.step(mut w, go, true, jump, true)',
  'kit.Hero.new': 'kit.Hero.new(mut k, mut w, anim.HumanDesc {}, pos, 0.0)',
  'kit.Chaser.step': 'c.step(mut l, goal, 3.5)',
  'kit.Ride.step': 'r.step(w, vehicle.Drive { throttle: 0.8, steer: -0.2 })',
  'vehicle.Drive': 'vehicle.Drive { throttle: 0.8, steer: -0.2 }',
  'sprite.Camera': 'sprite.Camera { min_w: 288.0, min_h: 162.0, glide: true }',
  'sprite.Sky': 'sprite.Sky { open: ui.rgb(0xffdfbd) }',
  'app.App.log': 'a.log("jump")',
  'ui.Ui.title_screen': 'u.title_screen("Ridge", "Beat the clock", ["Play", "Quit"], "")',
  'geo.Material': 'geo.Material { albedo: math.Vec3.new(0.8, 0.5, 0.2), rough: 0.4 }',
  'math.Vec3': 'math.Vec3.new(0.0, 1.0, 0.0)',
}
// These parameter types are absent from the public index. Use a real
// caller as the scope. The test finds the line there and checks that file.
const callers = {
  'cast.Drape.tick': ['engine/figure/actor.blood', 'd.tick(a.cast.rig, mut a.world, at, a.time, dt, skirt)'],
  'tester.Seat.sit': ['games/show_players/table.blood', 'p.seat.sit(t.model, "near", t.seed, 1280.0, 720.0)'],
  'tester.Seat.rise': ['games/show_players/table.blood', 'p.seat.rise(p.body)'],
  'tester.Body.ready': ['games/show_players/table.blood', 'p.body.ready({ q => .Ok(s.ask(q)) }, mut p.seat, false)?'],
  'tester.Team.tell': ['games/show_players/table.blood', 't.team.tell(mut p.seat, p.body, told, if last { "the time of this round is up" } else { "" })'],
}
// The wrapper supplies the values named in the example. The caller sees just
// the expression, except where a declaration itself shows how a type is used.
export function sample(x, variant) {
  const name = qualified(x), given = examples[name]
  if (x.kind === 'fn') {
    if (last(x.name) === 'main') return { code: 'tools/blood check ' + x.file, entry: x.file }
    if (callers[name]) return { code: callers[name][1], caller: callers[name][0] }
    const s = x.sig, at = s.indexOf('('), end = close(s, at), tail = s.slice(end)
    // Parameter names are the only words followed by a colon here. Ignore
    // braces in default expressions and commas inside callback types.
    const args = [...s.slice(at + 1, end - 1).matchAll(/(?:^|,)\s*((?:mut |move )?\w+)\s*:/g)].map(m => m[1])
    const method = call(x).startsWith('.') && !args[0]?.startsWith('move ')
    const what = method ? args.shift().replace(/^mut /, '') + '.' + last(x.name) : name
    const code = given ?? what + '(' + args.join(', ') + ')' + (/\bfails\b/.test(tail) ? '?' : '')
    return { code, scope: s.slice(s.indexOf('fn ') + 3 + x.name.length - (x.sub?.length ?? 0)) }
  }
  if (x.kind === 'const') return { code: 'let _ = ' + name, scope: '()' }
  if (x.kind === 'trait') return { code: 'fn use_it<T: ' + name + '>(x: T) {}' }
  if (x.kind === 'bundle' || x.kind === 'layer') return { code: 'pub bundle Services = { ' + name + ' }' }
  if (x.kind === 'service') return { code: 'fn use_it() needs { ' + name + ' } {}' }
  const generic = x.sig.slice(x.sig.indexOf(last(x.name)) + last(x.name).length)
  if (generic) {
    const params = [...generic.matchAll(/[<,]\s*(\w+)/g)].map(m => m[1])
    const bounds = generic.replace(/(?<![\w.])([A-Z]\w*)/g, word => all().by[x.pkg].items.some(t => t.kind === 'trait' && t.name === word) ? x.pkg + '.' + word : word)
    return { code: 'fn use_it' + bounds + '(value: ' + name + '<' + params.join(', ') + '>) {}' }
  }
  if (given) return { code: given, scope: '() -> ' + name }
  if (x.kind === 'enum') {
    const simple = variant && variant.name === variant.text ? variant : x.fields.find(f => f.text === f.name)
    if (simple) return { code: name + '.' + simple.name, scope: '() -> ' + name }
  }
  if (x.kind === 'struct' && x.fields.some(f => !f.pub)) {
    const make = all().by[x.pkg].items.find(y => y.kind === 'fn' && (y.name === x.name + '.new' || y.name === x.name + '.open'))
    if (make) return sample(make)
  }
  if (x.kind === 'struct' && x.fields.every(f => f.pub)) {
    const need = x.fields.filter(f => f.def === undefined)
    if (need.length <= 6) return { code: name + (need.length ? ' { ' + need.map(f => f.name).join(', ') + ' }' : ' {}'), scope: '(' + need.map(f => 'move ' + f.name + ': ' + f.type).join(', ') + ') -> ' + name }
  }
  return { code: 'fn use_it(value: ' + name + ') {}' }
}
