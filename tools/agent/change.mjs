// `bones guide --game NAME "what to change"`: the road for a game that exists. One answer says what the game is made of, where the words of the wish stand
// in its own files, which calls and settings of the engine they mean, and how this game reaches each setting: `g.hero.body.d.jump_height`.
// It reads and builds nothing but text; what it cannot tell it leaves out.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, game as gameOf } from './core.mjs'
import { all, found, told } from './api.mjs'
import { SMALL, stem } from './search.mjs'
import { answer } from './idea.mjs'

const walk = d => { try { return readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]) } catch { return [] } }
/// Words that say nothing about where to look.
const DULL = new Set('change make add game want need more less very little bit should would could please when then than that this with into from have has higher lower bigger smaller longer shorter faster slower better give gets let also and but for the its his her their second first one two new now can may must not only'.split(' '))
/// The words of a wish that are worth looking for, as they were said.
export const wanted = text => [...new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !SMALL.has(w) && !DULL.has(w)))]
/// The words of a line by their stems: `jump_height`, `jumpHeight` and `Jumps` all hold `jump`.
const stems = l => new Set(l.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem))

/// A type of the engine by its full name: the struct with its public fields.
function typeOf(name) { const [pkg, ...rest] = name.split('.'), p = all().by[pkg]; return p?.items.find(x => x.kind === 'struct' && x.name === rest.join('.')) }
/// The full name of a field's type as written inside package `pkg`: `Character` is `phys.Character` there. A list gives the type of what it holds, with `[i]`.
function named(type, pkg) { const list = /^(?:Vec|\[)\s*<?\s*([\w.]+)/.exec(type), t = (list ? list[1] : /^[\w.]+/.exec(type)?.[0]) ?? ''; if (!/[A-Z]/.test(t)) return; return { name: t.includes('.') ? t : `${pkg}.${t}`, each: !!list } }
/// How a game reaches a struct of the engine from its own `Game`: `g.hero.body.d`, at most four steps deep; the shortest way, or nothing.
export function reach(fields, target, me = 'g') {
  let now = fields.map(f => ({ path: `${me}.${f.name}${f.each ? '[i]' : ''}`, type: f.type })); const seen = new Set()
  for (let deep = 0; deep < 4 && now.length; deep++) {
    const next = []
    for (const n of now) {
      if (n.type === target) return n.path; if (seen.has(n.type)) continue; seen.add(n.type)
      const t = typeOf(n.type); if (!t) continue
      for (const f of t.fields) { if (!f.pub || !f.name || !f.type) continue; const to = named(f.type, t.pkg); if (to) next.push({ path: `${n.path}.${f.name}${to.each ? '[i]' : ''}`, type: to.name }) }
    }
    now = next
  }
}
/// The fields of the game's own `Game` that are things of the engine: [{ name, type, each }], and the name its functions give the game.
export function own(code) {
  const at = /\bstruct Game\s*\{/.exec(code); if (!at) return { fields: [], me: 'g' }
  let deep = 0, i = at.index + at[0].length - 1, a = i; for (; i < code.length; i++) { if (code[i] === '{') deep++; else if (code[i] === '}' && !--deep) break }
  const fields = [...code.slice(a + 1, i).matchAll(/^\s*(?:pub\s+)?(\w+)\s*:\s*([^=\n/]+)/gm)].map(m => { const t = named(m[2].trim(), ''); return t && { name: m[1], type: t.name.replace(/^\./, ''), each: t.each } }).filter(Boolean)
  return { fields, me: /\bfn Game\.\w+\((?:mut\s+)?(\w+): Game\b/.exec(code)?.[1] ?? 'g' }
}

/// The answer for one game and one wish.
export function change(name, wish) {
  gameOf(name); if (!wish?.trim()) throw new Refusal('say what to change', `bones guide --game ${name} "the jump: higher, and a second one in the air"`)
  const dir = join(ROOT, 'games', name), files = walk(dir).filter(f => /\.(blood|scene|txt|level|pieces|style|sfx|vfx|mat|film)$/.test(f) && !/[\\/]package\.blood$/.test(f)).sort((a, b) => /\.blood$/.test(b) - /\.blood$/.test(a) || a.localeCompare(b))
  const read = f => readFileSync(f, 'utf8'), short = f => f.slice(dir.length + 1).replaceAll('\\', '/'), words = wanted(wish), out = []
  const main = files.find(f => short(f) === `${name}.blood`) ?? files.find(f => /\.blood$/.test(f) && !/_tests\.blood$/.test(f)), code = main ? read(main) : '', { fields, me } = own(code)
  if (!words.length) throw new Refusal(`"${wish.trim().slice(0, 60)}" does not say what to change`, `name the thing: bones guide --game ${name} "the jump: higher, and a second one in the air"`)
  const lead = files.filter(f => /\.(blood|scene)$/.test(f)), rest = files.length - lead.length
  out.push(`games/${name}: ${lead.slice(0, 8).map(f => `${short(f)} ${read(f).trimEnd().split('\n').length} lines`).join(' · ')}${lead.length > 8 ? ` · ${lead.length - 8} more` : ''}${rest ? ` · ${rest} other files in assets` : ''}`)
  const camera = /\bcamera:\s*"([^"]+)"/.exec(code)?.[1], things = fields.filter(f => /^(kit|cast|sprite|vehicle|phys|stage|logic|net|realm)\./.test(f.type))
  if (camera || things.length) out.push(`It has: ${[camera && `camera "${camera}"`, ...things.map(f => `${me}.${f.name}${f.each ? '[i]' : ''}: ${f.type}`)].filter(Boolean).join(' · ')}`)
  // Where the words stand in the game: its own lines first, each once, the code before the scene.
  const want = words.map(stem), lines = []; for (const f of files) for (const [i, l] of read(f).split('\n').entries()) { if (/^\s*(\/\/|#)/.test(l)) continue; const has = stems(l), n = want.filter(w => has.has(w)).length; if (n) lines.push({ at: `${short(f)}:${i + 1}`, l: l.trim(), n, test: /_tests\.blood$/.test(f), own: f === main }) }
  lines.sort((a, b) => a.test - b.test || b.own - a.own || b.n - a.n); const shown = lines.slice(0, 8)
  if (shown.length) out.push('Where your words stand in the game:', ...shown.map(x => `  ${x.at}  ${x.l.length > 150 ? x.l.slice(0, 150) + ' …' : x.l}`), ...(lines.length > 8 ? [`  and ${lines.length - 8} more lines: grep -n "${words[0]}" games/${name}/*.blood`] : []))
  else out.push(`None of these words stands in the game's files yet: ${words.join(', ')}. Read ${main ? short(main) : 'its source'} whole: it is short.`)
  // What the engine has for them: calls and settings, and for a setting the way to it from this game.
  const hits = words.length ? found(words.join(' '), 6) : []
  // A setting or a type that this game holds comes first: it is what a change of this game most likely means.
  const rows = hits.map(h => { const t = h.field ? h.of : h.kind === 'struct' ? h : undefined, way = t && fields.length ? reach(fields, `${t.pkg}.${t.name}`, me) : undefined; const line = told(h), mine = !h.field && t ? t.fields.filter(f => f.pub && f.name && [...stems(f.name)].some(w => want.includes(w))).slice(0, 4).map(f => `${way}.${f.name}${f.def !== undefined && f.def.length < 16 ? ' = ' + f.def : ''}`) : []
    return { way, named: [...stems(line.split('  //')[0])].some(w => want.includes(w)), text: `  ${line}${way ? `\n      in this game: ${mine.length ? mine.join(' · ') : way + (h.field ? '.' + h.field.name : '')}` : ''}` } }).filter(r => r.way || r.named).sort((a, b) => !!b.way - !!a.way)
  if (rows.length) out.push('In the engine:', ...rows.map(r => r.text), '  One of them in full: bones api NAME')
  // What the plan for a new game says about these words holds for a game that exists as well: the calls that are ready, and what is not.
  const kind = { orbit: 'third', shoulder: 'third', first: 'first', side: 'side', top: 'top', iso: 'top', chase: 'race' }[camera?.split(' ')[0]] ?? (/\bsprite\.Tiles\b/.test(code) ? 'tiles' : /\bkit\.Voxels\b/.test(code) ? 'blocks' : undefined)
  try {
    const plan = answer(wish, { kind }).text.split('\n'), part = head => { const a = plan.indexOf(head); if (a < 0) return []; const l = []; for (let i = a + 1; i < plan.length && plan[i].startsWith('- '); i++) if (!plan[i].startsWith('- also ready')) l.push(plan[i].replace(/ \((?:in the starter|see games\/start_\w+): [^)]*\)$/, '')); return l }
    const ready = part('What you asked for'), lacks = part('Nothing ready for')
    if (ready.length) out.push('Ready for it (k is the `kit.Kit`, l the `kit.Level`, h the `kit.Hero`):', ...ready.slice(0, 4))
    if (lacks.length) out.push('Nothing ready for:', ...lacks.slice(0, 3))
  } catch (e) { if (!e.refusal) throw e }
  out.push(`Then: bones check ${name} after every edit · a test for the new rule in ${files.map(short).find(f => /_tests\.blood$/.test(f)) ?? `a new file ${name}_tests.blood`}, bones test ${name} · bones screenshot ${name} --play "…" to see it · bones playtest ${name}`)
  return out.join('\n')
}
