// The recipes a game holds as text: in its source and as files of its assets. `bones check GAME` has them read by the engine's own readers, so that a wrong word is told
// with its line and the words that exist, and not first by a game that shows flat land.
import { existsSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { ROOT, rel } from './core.mjs'
import { program } from './make.mjs'
import { blocksOf } from './organ.mjs'
import { names } from './names.mjs'
import { brief } from './told.mjs'
import { advised, lookOf, unbuilt } from './wear.mjs'
import { screenNames } from './ui.mjs'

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
  if (/^about \S/.test(first)) return 'material'
  if (/^figure [\w-]+/.test(first)) return 'puppet'
  if (/^look (facet|painted|real)$/.test(first) && /\n\s*(body|face|hair|wear|colours)\b/.test(text)) return 'person'
  if (/^(colours|body) \w+=/.test(first) && /^\s*body \w+=/m.test(text)) return 'person'
  if (/^\d+(\.\d+)?\s+[a-z_]/.test(first) && /[;\n]\s*\d+(\.\d+)?\s+[a-z_]/.test(text)) return 'move'
}
const FILES = { '.land': 'terrain', '.sfx': 'sound', '.vfx': 'effect', '.mat': 'material', '.scene': 'scene', '.level': 'level', '.pieces': 'pieces', '.style': 'style' }
const walk = d => { try { return readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]) } catch { return [] } }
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
  }
  return out
}
/// The mistakes in the recipes of a game, one line each, and how many recipes there are. `lost`: the names in its code and scenes that point to nothing.
export async function misread(ctx, g) {
  const { lost: gone, people } = names(g), lost = [...gone, ...screenNames(g).lost], read = recipesOf(g), all = [...read, ...people.map(p => ({ kind: 'actor', text: p.text, at: () => p.at }))]; if (!all.length) return { count: 0, wrong: [], lost }
  const assets = join(ROOT, 'games', g, 'assets'), file = ctx.session.path('work', `recipes-${process.pid}.txt`), scene = all.find(r => r.scene)?.scene
  writeFileSync(file, all.map(r => `\u0001${r.kind}${r.name ? ' ' + r.name : ''}\n${r.text}`).join('')); let r; try { r = await program(ctx, 'studio', ['recipes', file, assets], { BONES_PROJECT: ROOT, ...scene ? await blocksOf(ctx, scene) : {} }) } finally { rmSync(file, { force: true }) }
  const wrong = r.text.split('\n').map(l => /^(\d+)\t(.*)$/.exec(l)).filter(Boolean).map(([, i, said]) => { let why = said; const x = all[+i], used = x.kind === 'model' && /^(\S+\.txt) line (\d+)(?:, |: )(.*)$/.exec(why), there = used && [join(dirname(join(assets, x.name ?? '')), used[1]), join(assets, used[1]), join(ROOT, used[1])].find(existsSync)
    if (there) return `${rel(there)}:${used[2]} model, used by ${x.at(0)}: ${used[3]}` // the fault lies in a file that the recipe uses
    if (x.kind === 'actor' || x.kind === 'person') why = advised(why, lookOf(x.text))
    const n = +(/\bline (\d+)/i.exec(why)?.[1] ?? 0); const at = x.at(n), told = at !== x.at(0) || n === 1 && !/ words$/.test(x.kind); return `${at} ${x.kind === 'actor' ? 'person' : x.kind.startsWith('screen ') ? 'screen' : x.kind}: ${told && why.match(/\bline \d+/gi).length === 1 ? why.replace(/^line \d+(, |: )/i, '') : brief(why)}` })
  // What a look cannot build the reader finds only when the figure is made. A game with parts of its own may draw that word itself.
  const own = readdirSync(join(ROOT, 'games', g)).some(f => f.endsWith('.blood') && /\bbuild_with\b|\bfrom_text_with\b/.test(readFileSync(join(ROOT, 'games', g, f), 'utf8')))
  if (!own) for (const x of all) if (x.kind === 'actor' || x.kind === 'person') for (const u of unbuilt(x.text)) wrong.push(`${x.at(u.line)} person: ${u.why}`)
  if (r.sig || r.code && !wrong.length) wrong.push(`the recipes could not be read: ${r.text.slice(-400)}`)
  return { count: read.length, wrong: [...new Set(wrong)], lost }
}
