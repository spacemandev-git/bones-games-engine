// Ordinary words for clothes, jewellery, tools, hair and beards, and what a recipe of a person writes for each in each look: library/words/wear.txt.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, nearest } from './core.mjs'

export const LOOKS = ['facet', 'painted', 'real']
let table
/// { 'hood': { facet: 'hood up=1', painted: …, real: … } }, with "hair curly" and "beard bushy" for what stands behind those words.
export function wear() {
  if (table) return table; table = new Map()
  for (const l of readFileSync(join(ROOT, 'library/words/wear.txt'), 'utf8').split('\n')) {
    if (!l.trim() || l[0] === '#') continue
    const [words, ...rest] = l.split('|').map(s => s.trim()), list = words.split(/\s+/), kind = /^(hair|beard)$/.test(list[0]) ? list.shift() + ' ' : '', of = Object.fromEntries(rest.map(r => /^(\w+): (.*)$/.exec(r).slice(1)))
    for (const w of list) table.set(kind + w, Object.fromEntries(LOOKS.map(k => [k, (of[k] ?? of.any).replace('*', w)])))
  }
  return table
}
const forms = w => { const t = w.toLowerCase().replaceAll('-', '_'); return [t, t.replace(/s$/, ''), t.replace(/e?s$/, ''), t + 's'] }
/// What to write for a word in a look: { line, near, own }: `near` when it is only the nearest there is, `own` when it takes a model of one's own. Nothing when the word is not known,
/// or when the line that was wrong is the very one.
export function meant(word, look, kind = '') {
  for (const f of forms(word)) { const e = wear().get(/^(hair|beard)$/.test(kind) ? `${kind} ${f}` : f)?.[look]; if (e) return { line: e.replace(/^~/, ''), near: e[0] === '~', own: e.startsWith('mesh ') } }
}
/// Looks that write the same are told together; without a look the line holds for all three.
const say = (looks, m) => {
  const l = looks.length === LOOKS.length ? '' : looks.join(' and '); if (m.own) return `${l ? `look ${l} has none` : 'there is none'}: as a model of your own (bones model guide), \`${m.line}\` and its mesh in cast.Options { meshes }`
  return `${m.near ? 'nearest' : 'write'}${l ? ` in look ${l}` : m.near ? '' : ' in every look'}: \`${m.line}\``
}
const each = (word, looks, kinds) => {
  const all = new Map(); for (const k of looks) { const m = kinds.map(x => meant(word, k, x)).find(Boolean); if (m) { const id = m.near + m.line; all.set(id, [[...all.get(id)?.[0] ?? [], k], m]) } }
  return [...all.values()].map(([l, m]) => say(l, m)).join('; ')
}
/// Words for a complaint of the recipe reader about a part, a garment, a thing, a cut or a beard: the engine knows only its own names. `look` is the one of the recipe; without it all three are told.
export function advised(why, look) {
  const m = /nothing builds "(\w+)" in this look|no (part|garment|gear|cut|beard) called "([\w-]+)"|(?:garment|gear|cut|beard) "([\w-]+)" is made for look \w+ alone/.exec(why); if (!m) return spoken(why, look)
  const kind = /\b(cut|beard) (?:called )?"/.exec(m[0])?.[1]?.replace('cut', 'hair') ?? '', said = each(NONE[`${kind} ${m[1] ?? m[3] ?? m[4]}`] ?? m[1] ?? m[3] ?? m[4], look ? [look] : LOOKS, [kind]); if (!said) return why
  // The names the reader offers are near in letters only.
  return `${why.slice(0, m.index + m[0].length)}; ${said}`
}
/// No hair at all is asked for in these words too.
const NONE = { 'hair none': 'bald', 'hair no': 'bald', 'hair hairless': 'bald', 'hair nothing': 'bald' }
const AGE = { baby: 1, toddler: 3, child: 8, kid: 8, boy: 10, girl: 10, teen: 15, teenager: 15, young: 22, adult: 35, grown: 35, middle: 50, old: 72, elderly: 80, ancient: 95 }
/// Ordinary words for what a line of a person says. `key`: other names of a key. `line`: what people write as a key of the face or the body and is a line of its own.
/// `first`: how people ask for the kind of a part, which is its first word or nothing. `value`: by "part key", the choice or the number a word means.
/// tools/agent/test/wear.test.mjs lets the reader of recipes read every line that is made of this.
export const SAID = {
  key: { colour: 'color', colours: 'color', colors: 'color', colr: 'color', col: 'color', tint: 'color', paint: 'color', material: 'of', stuff: 'of', fabric: 'of', cloth: 'of' },
  line: { mood: 'bones character list moods', pose: 'bones character list poses', hair: 'bones character list haircuts', beard: 'bones character list beards', look: 'facet, painted or real', gait: 'bones character words gait' },
  first: ['kind', 'type', 'style', 'name', 'cut', 'shape', 'form', 'sort'],
  value: {
    'mood name': { furious: 'angry', mad: 'angry', cross: 'angry', enraged: 'angry', annoyed: 'angry', grumpy: 'angry', fierce: 'angry', mean: 'angry', evil: 'angry', joyful: 'happy', cheerful: 'happy', glad: 'happy', merry: 'happy', friendly: 'happy', smiling: 'happy', unhappy: 'sad', gloomy: 'sad', depressed: 'sad', crying: 'sad', sorrowful: 'sad',
      afraid: 'scared', frightened: 'scared', terrified: 'scared', fearful: 'scared', nervous: 'scared', anxious: 'scared', exhausted: 'tired', sleepy: 'tired', weary: 'tired', bored: 'tired', arrogant: 'proud', confident: 'proud', noble: 'proud', brave: 'proud', stealthy: 'sneaky', sly: 'sneaky', shifty: 'sneaky', calm: 'neutral', normal: 'neutral', plain: 'neutral', none: 'neutral' },
    'pose name': { standing: 'straight', upright: 'straight', normal: 'relaxed', idle: 'relaxed', casual: 'relaxed', hero: 'heroic', confident: 'heroic', proud: 'heroic', timid: 'shy', fighting: 'ready', combat: 'ready', alert: 'ready', akimbo: 'hands_on_hips' },
    'body build': { fat: 'heavy', chubby: 'heavy', big: 'heavy', large: 'heavy', overweight: 'heavy', plump: 'heavy', thin: 'slim', skinny: 'slim', slender: 'slim', small: 'slim', muscular: 'strong', buff: 'strong', fit: 'athletic', sporty: 'athletic', tall: 'lanky', gangly: 'lanky', normal: 'average', medium: 'average', stocky: 'stout', broad: 'stout' },
    'body sex': { man: 'male', boy: 'male', m: 'male', woman: 'female', girl: 'female', f: 'female', neutral: 'any', other: 'any', none: 'any' },
    'body age': AGE, 'gait age': AGE,
    'body height': { tiny: 1.2, small: 1.5, short: 1.55, average: 1.72, normal: 1.72, medium: 1.72, tall: 1.9, huge: 2.3, giant: 2.6 },
    'hair length': { medium: 'shoulder', verylong: 'long', tiny: 'short', cropped: 'short', bob: 'chin' },
  },
}
const plain = v => v.toLowerCase().replace(/[-_]/g, '')
/// The same for a complaint about a key or a value: what the word means goes before what is near it in letters.
function spoken(why, look) {
  // The engine lists a name once for each look that has it.
  why = why.replace(/; there are ([^;]*)$/, (_, l) => `; there are ${[...new Set(l.split(', '))].join(', ')}`)
  const q = /(?:^|[,:] )"([^"]+)": (.+)$/s.exec(why); if (!q) return why
  const [part, ...rest] = q[1].split(/\s+/), head = why.slice(0, q.index + q[0].length - q[2].length), valueOf = k => rest.find(r => r.startsWith(k + '='))?.slice(k.length + 1) ?? ''
  const none = /^(?:(?:garment|cut|gear|beard) )?[\w-]+ has no "([\w-]+)"(?:; did you mean "([\w-]+)"\?|; there are (.*))?$/s.exec(q[2])
  if (none) {
    const key = none[1], v = valueOf(key), list = none[3]?.split(', '), base = `${head}${/^.* has no "[\w-]+"/.exec(q[2])[0]}`, other = SAID.key[key]
    if (other && (list?.includes(other) || none[2] === other)) return `${base}; write \`${other}=${v}\``
    if (SAID.line[key] && key !== part) { const m = SAID.value[`${key} name`], sure = m?.[plain(v)] ?? (m && Object.values(m).includes(v) ? v : ''), worn = !m && each(NONE[`${key} ${v}`] ?? v, look ? [look] : LOOKS, [key]); return `${base}; \`${key}\` is a line of its own${sure ? `: \`${key} ${sure}\`` : worn ? `; ${worn}` : `: \`${key} NAME\`, ${SAID.line[key]}`}` }
    if (SAID.first.includes(key)) {
      const worn = each(NONE[`${part} ${v}`] ?? v, look ? [look] : LOOKS, [/^(hair|beard)$/.test(part) ? part : '']); if (worn) return `${base}; ${worn}`
      if (/^(hair|beard|wear|gear|pose|mood)$/.test(part)) return `${base}; its name is the first word: \`${part} NAME\`, ${SAID.line[part] ?? `bones character list ${part === 'wear' ? 'wardrobe' : 'gear'}`}`
      return `${base}; \`${part}\` comes in one kind${list ? `; there are ${none[3]}` : `, its keys: bones character words ${part}`}`
    }
    if (list) { const n = nearest(key, list)[0]; if (n) return `${base}; did you mean "${n}"?` }
    return why
  }
  // `face hair=long`: the key is a colour there, and what was meant is a line.
  const hue = /^no colour called "([\w-]+)"/.exec(q[2]), at = hue && rest.find(r => r.endsWith('=' + hue[1]))?.split('=')[0]
  if (at && SAID.line[at] && at !== part) return `${head}\`${at}=\` of ${part} is a colour, and "${hue[1]}" is none; the ${at} itself is a line of its own: \`${at} NAME\`, ${SAID.line[at]}`
  const which = /^say which (\w+): /.exec(q[2]), asked = which && SAID.first.find(k => valueOf(k))
  if (asked) { const worn = each(NONE[`${part} ${valueOf(asked)}`] ?? valueOf(asked), look ? [look] : LOOKS, [/^(hair|beard)$/.test(part) ? part : '']); const v = valueOf(asked); return `${head}${part} has no "${asked}"; ${worn || (/; there are (.*)$/s.exec(q[2])?.[1].split(', ').includes(v) ? `write \`${part} ${v}\`` : '') || `its name is the first word: \`${part} NAME\`${/; there are .*$/.exec(q[2])?.[0] ?? ''}`}` }
  const val = /^([\w-]+)=(\S+?)(; did you mean "[\w-]+"\?|; there are .*| should be .*)$/s.exec(q[2]) ?? /^no (pose)() called "([\w-]+)"(.*)$/s.exec(q[2])?.map((x, i, a) => i === 1 ? 'name' : i === 2 ? a[3] : i === 3 ? a[4] : x)
  if (val) {
    const [, key, value, tail] = val, to = SAID.value[`${part} ${key}`]?.[plain(value)]; if (to === undefined) return why
    const line = key === 'name' ? `${part} ${to}` : `${key}=${to}`, lead = q[2].slice(0, q[2].length - tail.length)
    return typeof to === 'number' ? `${head}${lead}${tail}; ${value} is about \`${line}\`` : `${head}${lead}; by its meaning: \`${line}\`${tail.startsWith('; there are') ? tail : ''}`
  }
  return why
}
/// A line for each of these words that a recipe has another name for.
export const told = (words, look) => words.split(/[\s,]+/).flatMap(w => { const l = each(w, look ? [look] : LOOKS, ['', 'hair', 'beard']); return l ? [`  ${w}: ${l}`] : [] })
/// The look a recipe names.
export const lookOf = text => /^\s*look\s+(facet|painted|real)\b/m.exec(text)?.[1]
/// Lines of a person that are well written, but that its look cannot build: [{ line, why }]. The recipe reader finds these only while it builds the figure.
export function unbuilt(text) {
  const look = lookOf(text); if (!look) return []
  return text.split('\n').flatMap((l, i) => { const w = /^\s*(\w+)/.exec(l)?.[1], e = w && ONE.has(w) && meant(w, look); return e && ONE.get(w).every(k => k !== look) ? [{ line: i + 1, why: advised(`"${l.trim()}": nothing builds "${w}" in this look`, look) }] : [] })
}
/// The parts that only some looks build. tools/agent/test/wear.test.mjs asks the engine for them.
export const ONE = new Map([['necklace', 'ring', 'dagger', 'targe', 'wraps', 'skin'].map(w => [w, ['painted']]), ['sash', 'bodice'].map(w => [w, ['facet', 'painted']]),
  ['bag', 'waistcoat', 'shawl', 'pinafore', 'surcoat', 'sleeves', 'hood', 'braid', 'gauntlets', 'apron', 'shield', 'quiver', 'bow', 'axe', 'hammer', 'staff', 'jerkin', 'shoulders', 'panels', 'bracers', 'harness', 'tabard', 'scar', 'skirt'].map(w => [w, ['facet']])].flat())
/// For a part that only some looks build: which, and what the others write.
export const elsewhere = w => { const of = ONE.get(w); return of ? ` Only in look ${of.join(' and ')}; ${each(w, LOOKS.filter(k => !of.includes(k)), [''])}` : '' }
