// Finding things of the shared library by words. Nothing here needs Node: the web site runs this same file (tools/site-shelf.mjs).
/// Folder, ending, what one is called, and other words for the kind.
export const KINDS = {
  models: { end: '.txt', one: 'model', also: ['object', 'prop', 'mesh', '3d'] },
  materials: { end: '.mat', one: 'material', also: ['texture', 'surface', 'pattern'] },
  decals: { end: '.mat', one: 'decal', also: ['sticker', 'overlay'] },
  effects: { end: '.vfx', one: 'effect', also: ['vfx', 'particle', 'particles'] },
  sounds: { end: '.sfx', one: 'sound', also: ['noise', 'audio', 'sfx', 'ambience', 'jingle'] },
  tunes: { end: '.tune', one: 'tune', also: ['music', 'song', 'melody', 'theme'] }
}
export const kindOf = w => Object.keys(KINDS).find(k => [k, KINDS[k].one, ...KINDS[k].also].some(x => x === w || x + 's' === w))

// Searching. Words are compared without endings; a thesaurus carries plain speech to the words of the library.
export const SMALL = new Set('a an the of for to in on at by with and or some something somebody someone thing things that this it is are be i we you me my our want need needs give make made like looks look sounds find get please can could which what who when where from into as so very kind any one use used up down'.split(' '))
const ALIKE = ['sit seat chair', 'sleep bed rest', 'light lamp glow lit bright illuminate', 'big large huge massive giant', 'small tiny little mini', 'scary spooky haunted horror creepy ghost', 'car vehicle automobile drive', 'boat ship vessel sail', 'plane aircraft airplane fly', 'gun weapon shoot firearm', 'cold ice snow winter frost freeze', 'hot fire flame burn lava', 'explosion blast boom bomb explode', 'money coin gold treasure loot rich', 'stone rock boulder', 'wood wooden timber log plank', 'metal iron steel', 'water sea ocean wet river', 'plant tree flower nature', 'food eat snack hungry meal', 'drink bottle potion soda', 'music instrument melody', 'house home building cottage', 'space scifi futuristic rocket planet', 'medieval castle knight fantasy', 'enemy monster creature beast', 'person people character human man woman', 'animal pet creature', 'win victory success celebrate triumph', 'lose fail defeat death', 'door gate open', 'floor ground path', 'wall facade side', 'cloth fabric textile', 'magic spell enchanted wizard', 'step footstep walk run', 'click button tap press', 'rain storm weather', 'wind breeze gust', 'break smash shatter destroy', 'store storage container box hold', 'road street city traffic', 'farm field barn', 'tool repair build craft', 'beep alarm alert signal', 'heal health cure', 'old ancient vintage antique', 'desert sand dry', 'machine engine motor robot', 'bird fly wing', 'electric lightning thunder shock power', 'hit punch strike impact', 'hurt pain damage wound', 'party birthday celebrate', 'write read book paper'].map(l => l.split(' '))
export const stem = w => { let s = w.replace(/ies$/, 'y'); for (const e of ['ing', 'ed', 'es', 's', 'e', 'y']) if (s.length > e.length + (e === 'e' ? 3 : 2) && s.endsWith(e) && !(e === 's' && s.endsWith('ss'))) { s = s.slice(0, -e.length); break } return s.length > 3 && s.at(-1) === s.at(-2) ? s.slice(0, -1) : s }
/// For every word of some lines those that stand beside it, all by their stems.
export const circles = lines => { const near = new Map(); for (const g of lines) for (const w of g) { const k = stem(w); near.set(k, new Set([...(near.get(k) ?? []), ...g.map(stem)])) } return near }
const NEAR = circles(ALIKE)
/// Whether two words are one slip of the finger apart: a letter wrong, missing, or too many.
export function slip(a, b) { if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++; while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++; return Math.max(a.length, b.length) - i - j <= 1 }
const split = t => t.toLowerCase().replace(/\b(sci|science)[ -]?(fi|fiction)\b/g, 'scifi').split(/[^a-z0-9]+/).filter(Boolean)
/// Entries that fit the words, best first: [{ entry, score }]. Naming a kind ("rain sound") keeps to that kind.
export function find(entries, text) {
  let words = split(text), kinds = new Set(words.map(kindOf).filter(Boolean)); const rest = words.filter(w => !kindOf(w) && !SMALL.has(w)); if (!rest.length && kinds.size) return entries.filter(e => kinds.has(e.kind)).map(entry => ({ entry, score: 1 }))
  const own = e => ({ name: split(e.name).map(stem), words: e.words.map(stem), about: split(e.about).filter(w => !SMALL.has(w)).map(stem) }), all = entries.map(e => [e, own(e)])
  // Beginnings count when they are words of their own: pick and pickup, not crow and crowd.
  const begins = (a, b) => a.length > 3 && b.length > a.length + 1 && b.startsWith(a), fits = (list, k) => list.includes(k) ? 1 : list.some(w => begins(w, k) || begins(k, w)) ? 0.6 : 0
  const worth = (o, k) => Math.max(8 * fits(o.name, k), 6 * fits(o.words, k), 3 * fits(o.about, k)), score = new Map(all.map(([e]) => [e, 0]))
  for (const k of new Set(rest.map(stem))) {
    const near = [...(NEAR.get(k) ?? [])].filter(x => x !== k); let got = all.map(([e, o]) => [e, Math.max(worth(o, k), ...near.map(x => 0.5 * worth(o, x)))]).filter(([, s]) => s > 0)
    if (!got.length) got = all.filter(([, o]) => [...o.name, ...o.words].some(x => slip(k, x))).map(([e]) => [e, 3])
    // A word that fits few entries says more than one that fits many.
    for (const [e, s] of got) score.set(e, score.get(e) + s * Math.log(1 + entries.length / got.length))
  }
  const whole = rest.join('_'); let hits = [...score].filter(([, s]) => s > 0).map(([entry, s]) => ({ entry, score: s * (entry.kind === 'models' ? 1.15 : 1) + (entry.name === whole ? 100 : 0) }))
  if (kinds.size && hits.some(h => kinds.has(h.entry.kind))) hits = hits.filter(h => kinds.has(h.entry.kind))
  hits.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name)); return hits.filter(h => h.score > hits[0].score * 0.3)
}
