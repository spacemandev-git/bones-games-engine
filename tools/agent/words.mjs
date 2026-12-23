// `bones words GAME`: which texts of a game, and of the ready screens, are missing in one of its languages.
import { join } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import { ROOT, game, Refusal } from './core.mjs'

const CODE = /^[a-z]{2,3}([-_][A-Za-z0-9]{2,8})*$/, base = l => l.split(/[-_]/)[0]
/// The tables in a text: { ar: { key: text } }. A table begins with a line such as [ar] and ends with the text in quotes that holds it.
export function tables(text, into = {}) {
  let now = null
  for (const raw of text.split('\n')) {
    const l = raw.trim(), head = /^(?:.*""")?\[([^\]\s]+)\]$/.exec(l), at = l.indexOf('=')
    if (head) { now = CODE.test(head[1]) ? into[head[1]] ??= {} : null; continue }
    if (l.includes('"""')) { now = null; continue }
    if (now && at > 0 && !l.startsWith('#') && /^[\w.-]+$/.test(l.slice(0, at).trim())) now[l.slice(0, at).trim()] = l.slice(at + 1).trim()
  }
  return into
}
const names = t => [...new Set(t.match(/\{\w+\}/g) ?? [])]
/// What `lang` lacks: { all, missing: [[key, English]], lost: [[key, '{name}']] }. `ready` holds the English texts of the engine.
export function lacks(found, ready, lang) {
  const first = Object.keys(found).find(l => base(l) === 'en') ?? Object.keys(found).find(l => l !== lang), want = { ...ready }, here = found[lang] ?? {}
  for (const t of Object.values(found)) for (const [k, v] of Object.entries(t)) want[k] ??= v
  Object.assign(want, found[first]); const all = Object.entries(want), own = k => k in here || base(lang) === 'en' && k in ready
  // A plural form may do without its number: "one fish".
  return { all: all.length, missing: all.filter(([k]) => !own(k)), lost: all.filter(([k, v]) => k in here && !v.includes('|')).flatMap(([k, v]) => names(v).filter(n => !here[k].includes(n)).map(n => [k, n])) }
}
const read = (d, out = {}) => { for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const f = join(d, e.name); if (e.isDirectory()) read(f, out); else if (/\.(blood|txt)$/.test(e.name)) tables(readFileSync(f, 'utf8'), out) } return out }
export const WORDS = {
  words: {
    about: 'The languages of a game: how many texts each has. With lang, the texts it lacks, those of the ready screens (ui.*) too, with the English ones, ready to be translated by somebody who knows the language.',
    args: { game: { type: 'string', pos: 0, required: true, about: 'game name' }, lang: { type: 'string', about: 'one language, such as ar or pt-BR; also one that the game does not have yet' } },
    run: (ctx, a) => {
      game(a.game); const found = read(join(ROOT, 'games', a.game)), ready = Object.fromEntries([...readFileSync(join(ROOT, 'engine/ui/words.blood'), 'utf8').matchAll(/^(ui\.\w+) = (.+)$/gm)].map(m => m.slice(1)))
      if (a.lang !== undefined && !CODE.test(a.lang)) throw new Refusal(`"${a.lang}" is not the code of a language`, 'write it as ar, ja or pt-BR')
      if (a.lang === undefined) {
        const l = Object.keys(found); if (!l.length) return { ok: true, text: `${a.game} has no table of texts: write [en], then key = text, see engine/ui/README.md, "Every language"` }
        return { ok: true, text: l.map(x => { const r = lacks(found, ready, x); return `${x}: ${r.all - r.missing.length} of ${r.all} texts${r.missing.length ? `, ${r.missing.length} missing (bones words ${a.game} --lang ${x})` : ''}` }).join('\n') }
      }
      const r = lacks(found, ready, a.lang), o = [`${a.lang}: ${r.all - r.missing.length} of ${r.all} texts, ${r.missing.length} missing`]
      for (const [k, n] of r.lost) o.push(`PROBLEM ${k} leaves out ${n}`)
      if (r.missing.length) o.push('Put these into the table of the game, translated and without the #. Until then players see the English text. Let somebody who knows the language write or read them.', '', `[${a.lang}]`, ...r.missing.map(([k, v]) => `# ${k} = ${v}`))
      return { ok: !r.missing.length && !r.lost.length, text: o.join('\n') }
    }
  }
}
