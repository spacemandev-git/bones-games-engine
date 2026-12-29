// The recipes a game holds as text: in its source and as files of its assets. `bones check GAME` has them read by the engine's own readers, so that a wrong word is told
// with its line and the words that exist, and not first by a game that shows flat land.
import { existsSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { files as walk } from '../files.mjs'
import { ROOT, rel } from './core.mjs'
import { program } from './make.mjs'
import { blocksOf } from './organ.mjs'
import { names, meant, rights, COLOURS } from './names.mjs'
import { find } from './search.mjs'
import { brief } from './told.mjs'
import { advised, lookOf, unbuilt } from './wear.mjs'
import { screenNames } from './ui.mjs'
import { tellsOf, untold } from './tells.mjs'

/// The text literals of a source file: { text, line, tall, before, open }. `line` is the line of the source where the text begins, `tall` says that each line of the text has one of the
/// source, `before` is the code in front of it, and `open` tells that something is filled in while the game runs.
export function literals(src) {
  const out = []; let i = 0, line = 1
  const skip = () => { // From a quote to the end of its literal, with the literals inside `${…}`.
    const tall = src.startsWith('"""', i), at = i, from = line; let text = '', open = false; i += tall ? 3 : 1
    while (i < src.length) {
      if (tall ? src.startsWith('"""', i) : src[i] === '"') { i += tall ? 3 : 1; break }
      if (!tall && src[i] === '\n') break
      if (src[i] === '\\') { const c = src[i + 1]; text += { n: '\n', t: '\t', '"': '"', '\\': '\\', $: '$' }[c] ?? ''; i += 2; continue }
      if (src[i] === '$' && src[i + 1] === '{') { open = true; let deep = 0; i++; do { if (src[i] === '"') { skip.inner = true; skip(); skip.inner = false; continue } if (src[i] === '{') deep++; else if (src[i] === '}') deep--; else if (src[i] === '\n') line++; i++ } while (deep && i < src.length); text += '\u0002'; continue }
      if (src[i] === '$' && /[a-z_]/i.test(src[i + 1] ?? '')) { open = true; i++; while (/\w/.test(src[i] ?? '')) i++; text += '\u0002'; continue }
      if (src[i] === '\n') line++; text += src[i++]
    }
    if (skip.inner) return
    const own = tall && /^[ \t]*\n/.test(text); if (own) { // As the compiler reads it: without the indentation that all its lines share.
      text = text.slice(text.indexOf('\n') + 1); const by = Math.min(...text.split('\n').filter(l => l.trim()).map(l => /^ */.exec(l)[0].length)); if (by > 0 && by < 1e9) text = text.split('\n').map(l => l.slice(by)).join('\n')
    }
    out.push({ text, line: own ? from + 1 : from, tall, open, before: src.slice(src.lastIndexOf('\n', at - 1) + 1, at) })
  }
  while (i < src.length) {
    if (src[i] === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (src[i] === "'") { const m = /^'(\\.|[^\\'])'/.exec(src.slice(i, i + 4)); i += m ? m[0].length : 1; continue }
    if (src[i] === '"') { skip(); continue } if (src[i] === '\n') line++; i++
  }
  return out
}
/// Which reader a text is for, by the call it stands in or by how it begins; nothing for a text that is no recipe.
export function kindOf({ text, before = '', open }) {
  const call = /\.?(\w+)\((?:[^()]*,\s*)?$/.exec(before)?.[1], named = /\.(\w+)\((?:mut \w+, )?"[^"]*",\s*$/.exec(before)?.[1], first = text.split('\n').map(l => l.replace(/(^|\s)#.*/, '').trim()).find(Boolean) ?? ''
  if (!open) {
    if (named === 'sound' && !text.includes('\n')) return 'sound words'
    if (named === 'effect' && !text.includes('\n')) return 'effect words'
    if (/\.actor\($/.test(before)) return 'actor'
    if (/\bTheme\.parse\($/.test(before) || /\btheme:\s*$/.test(before) && text) return 'theme'
  }
  if (call === 'land_from' || /^terrain \w+=/.test(first) || first === 'terrain' && text.includes('\n')) return 'terrain'
  // A text with places to fill in is whole only when the game runs, and says there what is wrong with it. Of a land the lines stand alone, so the others can be read.
  if (open || !text.includes('\n') && !/^\d/.test(first)) return
  if (/^model [\w-]+( [\w-]+=\S+)*$/.test(first)) return 'model'
  if (/^effect [\w-]+$/.test(first)) return 'effect'
  if (/^sound [\w-]+( |$)/.test(first)) return 'sound'
  if (/^tune [\w-]+$/.test(first)) return 'tune'
  if (/^about \S/.test(first)) return 'material'
  if (/^figure [\w-]+/.test(first)) return 'puppet'
  if (/^look (facet|painted|real)$/.test(first) && /\n\s*(body|face|hair|wear|colours)\b/.test(text)) return 'person'
  // An animal begins with its colours as well, and has a body: its reader is another.
  if (/^(colours|body) \w+=/.test(first) && /^\s*body \w+=/m.test(text) && !/^[ \t]*(beast|crawler|fledgling|spirit|brute|plant)\b/m.test(text)) return 'person'
  if (/^\d+(\.\d+)?\s+[a-z_]/.test(first) && /[;\n]\s*\d+(\.\d+)?\s+[a-z_]/.test(text)) return 'move'
}
const FILES = { '.land': 'terrain', '.sfx': 'sound', '.tune': 'tune', '.vfx': 'effect', '.mat': 'material', '.scene': 'scene', '.level': 'level', '.pieces': 'pieces', '.style': 'style' }
/// Everything of a game that is a recipe: { kind, text, at(line) }. Tests are left out: they write mistakes on purpose.
export function recipesOf(g) {
  const dir = join(ROOT, 'games', g), assets = join(dir, 'assets') + sep, out = [], given = screenNames(g)
  for (const f of walk(dir).sort()) {
    const ext = /\.\w+$/.exec(f)?.[0]
    if (ext === '.blood' && !/(_tests|\/package)\.blood$/.test(f.replaceAll('\\', '/'))) {
      for (const l of literals(readFileSync(f, 'utf8'))) { const kind = kindOf(l); if (kind) out.push({ kind, text: kind === 'terrain' ? l.text.replace(/^.*\u0002.*$/gm, '') : l.text, at: n => `${rel(f)}:${l.line + (l.tall && n ? n - 1 : 0)}` }) }
    } else if (ext === '.txt' && f.startsWith(assets)) { const text = readFileSync(f, 'utf8'); if (kindOf({ text }) === 'model') out.push({ kind: 'model', name: f.slice(assets.length).replaceAll('\\', '/'), text, at: n => `${rel(f)}${n ? ':' + n : ''}` })
    } else if (ext === '.ui') out.push({ kind: `screen ${f.slice(assets.length).replaceAll('\\', '/').slice(0, -3)}`, text: `${given.head}\n--\n${readFileSync(f, 'utf8')}`, at: n => `${rel(f)}${n ? ':' + n : ''}` })
    else if (FILES[ext]) out.push({ kind: FILES[ext], text: readFileSync(f, 'utf8'), scene: ext === '.scene' ? f : undefined, at: n => `${rel(f)}${n ? ':' + n : ''}` })
    // The words of a sound or an effect in a scene are words like those in the code. Only words of which nothing was understood are told: a scene that is heard as something is left alone.
    if (ext === '.scene') for (const [i, l] of readFileSync(f, 'utf8').split('\n').entries()) { const m = /^\s*(sound|effect)\b[^/#]*?\bsay=("[^"$]*"|'[^'$]*'|[^\s$]+)(?=\s|$)/.exec(l); if (m && !/\bfile=/.test(l)) out.push({ kind: m[1] + ' words', text: m[2].replace(/^(["'])(.*)\1$/, '$2'), quiet: true, at: () => `${rel(f)}:${i + 1}` }) }
  }
  return out
}
const SCENE = { sky: 'look', mesh: 'shape', cover: 'cover' }
/// A mistake of a scene with the word by meaning where the table of names.mjs has one, and its line put right: { why, line }. `src` is the line as it stands, or as an earlier mistake left it.
export function mended(src, why) {
  const head = /^([\s\S]*?)(?:\.? (?:Did you mean `([^`]+)`\?|Choose from: (.+)))?$/.exec(why), what = head[1], wrong = [...what.matchAll(/`([^`]+)`/g)].at(-1)?.[1]; if (!wrong) return { why, line: src }
  // A value in another shape: a colour by its name, one number where three are wanted.
  const value = /^`(\w+)=([^`]+)` (is not a colour|must be three numbers)/.exec(what)
  if (value) { const [, k, v, which] = value, to = which === 'is not a colour' ? COLOURS[v.toLowerCase()] : /^-?\d+(\.\d+)?$/.test(v) ? `${v},${v},${v}` : undefined; return to && src.includes(`${k}=${v}`) ? { why: `\`${k}=${v}\` ${which}. Write ${k}=${to}`, line: src.replace(`${k}=${v}`, `${k}=${to}`) } : { why, line: src } }
  const choices = head[3]?.split(', '), among = w => w && (!choices || choices.includes(w)) ? w : undefined, put = right => { const at = new RegExp(`(^|[\\s=,;"])${wrong.replace(/[^\w]/g, '\\$&')}(?=$|[\\s=,;"])`).exec(src); return { why: `${what}. Did you mean \`${right}\`?`, line: at ? src.slice(0, at.index) + at[1] + right + src.slice(at.index + at[0].length) : src } }
  // A shape written as a block is a `mesh` of that shape; another block by its meaning: `lamp` is `light`.
  if (/ is not a block /.test(what)) { const shape = meant('shape', wrong) ?? (rights('shape').includes(wrong) ? wrong : undefined); if (shape && among('mesh')) return put(`mesh ${shape}`); const by = among(meant('block', wrong)) ?? head[2]; return by ? put(by) : { why, line: src } }
  // A field by its meaning, where this block has it: `colour` is `color`, `at` inside an entity is `offset`.
  if (/ has no field /.test(what)) { const by = among(meant('field', wrong)) ?? head[2]; return by ? put(by) : { why, line: src } }
  const kind = SCENE[/^\s*(\w+)/.exec(src)?.[1]], by = kind && / is not an? /.test(what) ? meant(kind, wrong) : undefined, right = among(by) ?? head[2]; if (!right) return { why, line: src }
  return put(right)
}
/// What to say for words of a sound that were not understood: the engine's own word for each, and a recorded one of the library.
export function heard(why, text, g) {
  const lost = /not understood: ([^;]*)/.exec(why)?.[1].split(', ') ?? [], own = [...new Set(lost.map(w => meant('sound', w)).filter(Boolean))]
  let shelf = []; try { shelf = JSON.parse(readFileSync(join(ROOT, 'library/index.json'), 'utf8')).entries.filter(e => e.kind === 'sounds') } catch {}
  const ready = lost.length ? find(shelf, lost.join(' ')).filter(h => h.score >= 8).slice(0, 2).map(h => h.entry.name) : []
  return why + (own.length ? `; the engine's word: ${own.join(', ')}` : '') + (ready.length ? `. Recorded in the library: ${ready.join(', ')} (bones assets use "sound ${ready[0]}" ${g})` : '')
}
/// The mistakes in the recipes of a game, one line each, and how many recipes there are. `lost`: the names in its code and scenes that point to nothing.
export async function misread(ctx, g) {
  const { lost: gone, people } = names(g), said = untold(g), lost = [...gone, ...screenNames(g).lost], read = recipesOf(g), all = [...read, ...tellsOf(g).map(t => ({ kind: 'tells', text: t.text.replace(/\u0002/g, 'x'), at: t.at })), ...people.map(p => ({ kind: 'actor', text: p.text, at: () => p.at }))]; if (!all.length) return { count: 0, wrong: [], lost, untold: said.wrong, notes: said.notes }
  const assets = join(ROOT, 'games', g, 'assets'), file = ctx.session.path('work', `recipes-${process.pid}.txt`), scene = all.find(r => r.scene)?.scene
  writeFileSync(file, all.map(r => `\u0001${r.kind}${r.name ? ' ' + r.name : ''}\n${r.text}`).join('')); const env = { BONES_PROJECT: ROOT, ...scene ? await blocksOf(ctx, scene) : {} }; let r; try { r = await program(ctx, 'studio', ['recipes', file, assets], env) } finally { rmSync(file, { force: true }) }
  const lines = r.text.split('\n').map(l => /^(\d+)\t(.*)$/.exec(l)).filter(Boolean)
  // A scene tells all its mistakes at once: each gets its own place, the word by meaning, and below the last of a line that line put right.
  // A line put right is read again by the same reader: what it then says is told and mended too, and only a line that passes is written out.
  const reread = async text => { const f = ctx.session.path('work', `recipes-${process.pid}-again.txt`); writeFileSync(f, `\u0001scene\n${text}`); try { const r = await program(ctx, 'studio', ['recipes', f, assets], env); return r.sig || r.code && !/^\d+\t/m.test(r.text) ? undefined : /^0\t(.*)$/m.exec(r.text)?.[1] ?? '' } finally { rmSync(f, { force: true }) } }
  const scened = async (x, said) => {
    const src = readFileSync(x.scene, 'utf8').split('\n'), now = new Map(), notes = [], bad = new Set(), passed = new Set()
    const take = (said, only) => { for (const p of said.split(/; (?=line \d+: )/)) { const m = /^line (\d+): (?:error: )?([\s\S]*)$/.exec(p); if (!m) { if (!only) notes.push({ n: 0, why: p }); continue } const n = +m[1]; if (only && !only.has(n)) continue
      const was = now.get(n) ?? src[n - 1] ?? '', r = mended(was, m[2]); if (r.line !== was) now.set(n, r.line); else bad.add(n); if (!notes.some(o => o.n === n && o.why === r.why)) notes.push({ n, why: r.why }) } }
    take(said)
    for (let round = 0; round < 4; round++) {
      const open = [...now.keys()].filter(n => !bad.has(n) && !passed.has(n)); if (!open.length) break
      const again = await reread(src.map((l, i) => now.get(i + 1) ?? l).join('\n')); if (again === undefined) break
      const hit = new Set([...again.matchAll(/(?:^|; )line (\d+): /g)].map(m => +m[1])), still = open.filter(n => hit.has(n)); for (const n of open) if (!hit.has(n)) passed.add(n)
      if (!still.length || round === 3) break; take(again, new Set(still))
    }
    return [...new Set(notes.map(o => o.n))].flatMap(n => { const mine = notes.filter(o => o.n === n); return mine.map((o, k) => `${x.at(n)} scene: ${o.why}${n && k === mine.length - 1 && passed.has(n) ? `\n  write: ${now.get(n).trim()}` : ''}`) }) }
  const scenes = new Map(); for (const [, i, said] of lines) if (all[+i].scene && /^line \d+: /.test(said)) scenes.set(+i, await scened(all[+i], said))
  const wrong = lines.flatMap(([, i, said]) => { let why = said; const x = all[+i]; if (scenes.has(+i)) return scenes.get(+i); if (x.quiet) { const lost = /^not understood: ([^;]*)$/.exec(said)?.[1].split(', ') ?? []; if (!lost.length || !x.text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).every(w => lost.includes(w))) return [] } if (x.kind === 'sound words') why = heard(why, x.text, g); const used = x.kind === 'model' && /^(\S+\.txt) line (\d+)(?:, |: )(.*)$/.exec(why), there = used && [join(dirname(join(assets, x.name ?? '')), used[1]), join(assets, used[1]), join(ROOT, used[1])].find(existsSync)
    if (there) return [`${rel(there)}:${used[2]} model, used by ${x.at(0)}: ${used[3]}`] // the fault lies in a file that the recipe uses
    if (x.kind === 'actor' || x.kind === 'person') why = advised(why, lookOf(x.text))
    const n = +(/\bline (\d+)/i.exec(why)?.[1] ?? 0); const at = x.at(n), told = at !== x.at(0) || n === 1 && !/ words$/.test(x.kind); return [`${at} ${x.kind === 'actor' ? 'person' : x.kind === 'tells' ? 'TELLS' : x.kind.startsWith('screen ') ? 'screen' : x.kind}: ${told && why.match(/\bline \d+/gi).length === 1 ? why.replace(/^line \d+(, |: )/i, '') : brief(why)}`] })
  // What a look cannot build the reader finds only when the figure is made. A game with parts of its own may draw that word itself.
  const own = readdirSync(join(ROOT, 'games', g)).some(f => f.endsWith('.blood') && /\bbuild_with\b|\bfrom_text_with\b/.test(readFileSync(join(ROOT, 'games', g, f), 'utf8')))
  if (!own) for (const x of all) if (x.kind === 'actor' || x.kind === 'person') for (const u of unbuilt(x.text)) wrong.push(`${x.at(u.line)} person: ${u.why}`)
  if (r.sig || r.code && !lines.length) wrong.push(`the recipes could not be read: ${r.text.slice(-400)}`)
  return { count: read.length, wrong: [...new Set(wrong)], lost, untold: said.wrong, notes: said.notes }
}
