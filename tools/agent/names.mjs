// Names that a game's code and scenes point with: sounds, effects, marks, gestures, faces, looks, files, places of a scene, materials in words. The engine puts something in the place
// of one that is not there and says so in a log. `bones check` says it before the game runs, and only where it is certain: a name put together while the game runs is not guessed at.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join, sep } from 'node:path'
import { ROOT, rel, nearest } from './core.mjs'
import { find } from './search.mjs'

const read = f => { try { return readFileSync(f, 'utf8') } catch { return '' } }
const walk = d => { try { return readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]) } catch { return [] } }
const OPEN = '\u0002', LIT = /\u0001(\d+)\u0001/, once = f => { let v; return () => v ??= f() }

/// The source without comments, with `\u0001N\u0001` for the Nth text in quotes. A hole in a text is OPEN, and `holes` has what stands in it, itself without texts of its own.
export function scan(src) {
  let out = '', i = 0; const lits = []
  const quote = line => {
    const tall = src.startsWith('"""', i), l = { text: '', holes: [], line }; i += tall ? 3 : 1
    while (i < src.length && !(tall ? src.startsWith('"""', i) : src[i] === '"')) {
      if (src[i] === '\\') { l.text += { n: '\n', t: '\t', '"': '"', '\\': '\\', $: '$' }[src[i + 1]] ?? ''; i += 2; continue }
      if (src[i] === '$' && src[i + 1] === '{') { let deep = 1, a = i += 2; while (deep && i < src.length) { if (src[i] === '"') { quote(line); i++; continue } if (src[i] === '{') deep++; else if (src[i] === '}') deep--; i++ } l.text += OPEN; l.holes.push(src.slice(a, i - 1).trim()); continue }
      const v = src[i] === '$' && /^\$([a-z_]\w*)/i.exec(src.slice(i, i + 60)); if (v) { l.text += OPEN; l.holes.push(v[1]); i += v[0].length; continue }
      l.text += src[i++]
    }
    i += tall ? 2 : 0; return l
  }
  let line = 1
  while (i < src.length) {
    const c = src[i]
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (c === "'") { const m = /^'(\\.|[^\\'])'/.exec(src.slice(i, i + 4)); out += m ? '0' : ' '; i += m ? m[0].length : 1; continue }
    if (c === '"') { const a = i, l = quote(line); i++; const n = src.slice(a, i).split('\n').length - 1; out += `\u0001${lits.push(l) - 1}\u0001` + '\n'.repeat(n); line += n; continue }
    if (c === '\n') line++; out += c; i++
  }
  return { code: out, lits }
}
const PAIR = { '(': ')', '[': ']', '{': '}' }
/// The place behind the bracket that closes the one at `i`.
function close(s, i) { let deep = 0; for (; i < s.length; i++) { if (PAIR[s[i]]) deep++; else if (s[i] === ')' || s[i] === ']' || s[i] === '}') { if (!--deep) return i + 1 } } return s.length }
/// What stands between the commas of a list; the end of a line parts as well, unless the thing goes on in the next.
function parts(s) { const out = []; let a = 0; for (let i = 0; i <= s.length; i++) { if (PAIR[s[i]]) { i = close(s, i) - 1; continue } if (i === s.length || s[i] === ',' || s[i] === '\n' && !/^\s*([.?&|+*\/<>=-]|else\b)/.test(s.slice(i, i + 80)) && !/[=+&|*\/<>:?-]\s*$/.test(s.slice(a, i))) { if (s.slice(a, i).trim()) out.push(s.slice(a, i).trim()); a = i + 1 } } return out }
const NAME = '[A-Za-z_]\\w*'

/// A game as its functions, calls, constants and fields.
export function book(files) {
  const b = { files: [], fns: [], calls: [], consts: new Map(), fields: new Map(), structs: new Map(), types: new Map(), compared: new Set() }
  for (const f of files) {
    const { code, lits } = scan(read(f)), me = { f, code, lits, lines: [0] }; b.files.push(me); for (let i = 0; i < code.length; i++) if (code[i] === '\n') me.lines.push(i + 1)
    const typed = (n, t) => { const m = [...t.matchAll(/([A-Za-z_][\w.]*)/g)].flatMap(x => [x[1], x[1].split('.').at(-1)]); if (!b.types.has(n)) b.types.set(n, new Set()); for (const x of m) b.types.get(n).add(x) }
    for (const m of code.matchAll(new RegExp(`\\bfn\\s+(${NAME}(?:\\.${NAME})?)\\s*(?:<[^>(]*>)?\\s*\\(`, 'g'))) {
      const a = m.index + m[0].length - 1, z = close(code, a), ps = parts(code.slice(a + 1, z - 1)).map(p => { const q = /^(?:(?:mut|move|view)\s+)?(\w+)\s*:\s*([\s\S]*)$/.exec(p); if (q) typed(q[1], q[2]); return q?.[1] ?? '' })
      let i = z; for (; i < code.length; i++) if (code[i] === '{') { if (!/(needs|fails|from)\s*$/.test(code.slice(Math.max(0, i - 12), i))) break; i = close(code, i) - 1 } else if (/^\n\s*(pub |fn |struct |const )/.test(code.slice(i, i + 12))) break
      b.fns.push({ name: m[1].split('.').at(-1), of: m[1].includes('.') ? m[1].split('.')[0] : '', params: ps, file: me, from: i, to: code[i] === '{' ? close(code, i) : i })
    }
    for (const m of code.matchAll(new RegExp(`\\bconst\\s+(${NAME})\\s*:[^=\\n]*=\\s*`, 'g'))) { const a = m.index + m[0].length, z = PAIR[code[a]] ? close(code, a) : code.indexOf('\n', a); b.consts.set(m[1], { file: me, code: code.slice(a, z < 0 ? undefined : z), at: a }) }
    for (const m of code.matchAll(new RegExp(`\\bstruct\\s+(${NAME})[^{\\n]*\\{`, 'g'))) { const a = m.index + m[0].length - 1; for (const p of code.slice(a + 1, close(code, a) - 1).matchAll(/(?:^|[\n,{])\s*(?:pub\s+|priv\s+)?(\w+)\s*:\s*([^\n=,]*)/g)) { typed(p[1], p[2]); if (!b.structs.has(p[1])) b.structs.set(p[1], new Set()); b.structs.get(p[1]).add(m[1]) } }
    for (const m of code.matchAll(/\blet\s+(?:mut\s+)?(\w+)\s*(?::[^=\n]+)?=\s*(?:try\s+)?((?:[a-z_]\w*\.)?[A-Z]\w*)\b/g)) typed(m[1], m[2])
    for (const m of code.matchAll(new RegExp(`((?:[\\w.]|\\[[^\\]\\n]*\\])*?)(${NAME})\\s*\\(`, 'g'))) {
      if (/\bfn\s+[\w.]*$/.test(code.slice(Math.max(0, m.index - 60), m.index + m[1].length)) || /^(if|for|while|match|in|return|fn|needs|catch|assert)$/.test(m[2])) continue
      const a = m.index + m[0].length - 1, z = close(code, a); b.calls.push({ name: m[2], on: m[1].replace(/\.$/, ''), args: parts(code.slice(a + 1, z - 1)).map(x => x.replace(/^(mut|move)\s+/, '')), file: me, at: m.index })
    }
    // `field: value` in a struct that is being made.
    for (const m of code.matchAll(/[{,\n]\s*(\w+)\s*:\s*/g)) { const a = m.index + m[0].length, v = /^(\u0001\d+\u0001|if\b[^\n]*|match\b)/.exec(code.slice(a, a + 400)); if (v) { if (!b.fields.has(m[1])) b.fields.set(m[1], []); b.fields.get(m[1]).push({ code: v[0] === 'match' ? code.slice(a, close(code, code.indexOf('{', a))) : v[0].replace(/,\s*\w+:[\s\S]*$/, ''), file: me, at: a }) } }
    for (const m of code.matchAll(/(?:[!=]=\s*|contains\()\u0001(\d+)\u0001|\u0001(\d+)\u0001\s*[!=]=/g)) b.compared.add(lits[+(m[1] ?? m[2])].text)
  }
  // What stands in tests is no game: they write mistakes on purpose.
  const tests = b.files.map(f => [f, [...f.code.matchAll(/\btest\s+\u0001\d+\u0001[^{]*\{/g)].map(m => [m.index, close(f.code, m.index + m[0].length - 1)])]); b.calls = b.calls.filter(c => !tests.find(t => t[0] === c.file)[1].some(([a, z]) => a < c.at && c.at < z))
  for (const c of b.calls) c.in = b.fns.filter(f => f.file === c.file && f.from < c.at && c.at < f.to).at(-1)
  return b
}
const lineOf = (file, at) => { let a = 0, z = file.lines.length; while (z - a > 1) { const m = a + z >> 1; if (file.lines[m] <= at) a = m; else z = m } return a + 1 }

/// The texts that `code` can be: { all: [{ text, file, line }], whole }. `whole` is false where some of them are only known when the game runs.
function values(b, code, file, at, fn, deep = 0, seen = new Set()) {
  const none = { all: [], whole: false }, join_ = l => ({ all: l.flatMap(x => x.all), whole: l.length > 0 && l.every(x => x.whole) }); code = code.trim().replace(/\.(clone|to_owned|view_of)\(\)$/, ''); if (deep > 5) return none
  const lit = /^\u0001(\d+)\u0001$/.exec(code), at_ = x => values(b, x, file, at, fn, deep + 1, seen)
  if (lit) {
    const l = file.lits[+lit[1]]; if (!l.holes.length) return { all: [{ text: l.text, file, line: l.line }], whole: true }
    // A text with holes is known where all that goes into them is.
    let all = [{ text: '', file, line: l.line, of: [] }], whole = true; const bits = l.text.split(OPEN)
    for (const [i, t] of bits.entries()) { all = all.map(x => ({ ...x, text: x.text + t })); if (i < l.holes.length) { const v = at_(l.holes[i]); whole &&= v.whole; all = all.flatMap(x => v.all.map(y => ({ text: x.text + y.text, file: y.file, line: y.line, of: [...x.of, y.text, ...y.of ?? []] }))).slice(0, 400) } }
    return { all, whole }
  }
  const taken = (c, k, n) => { // what a list holds: itself, or the Nth part of each
    const inner = /^\[([\s\S]*)\]$/.exec(c.code.trim()); if (!inner) return none
    return join_(parts(inner[1]).map(p => { if (k === undefined) return values(b, p, c.file, c.at, undefined, deep + 1, seen); const t = /^\(([\s\S]*)\)$/.exec(p); return t && parts(t[1])[k] ? values(b, parts(t[1])[k], c.file, c.at, undefined, deep + 1, seen) : none }))
  }
  if (/^(if|match)\b/.test(code)) { const v = [...code.matchAll(/(?:\{|=>)\s*(\u0001\d+\u0001)(?!\s*(?:=>|\|))/g)].map(m => at_(m[1])); return { ...join_(v), whole: false } }
  const cell = /^([A-Z][A-Z0-9_]*)(?:\[[^\]]*\])?(?:\.(\d+))?$/.exec(code); if (cell && b.consts.has(cell[1])) { const c = b.consts.get(cell[1]); return /^\u0001/.test(c.code) ? values(b, c.code, c.file, c.at, undefined, deep + 1, seen) : taken(c, cell[2]) }
  const v = /^([a-z_]\w*)(?:\.(\d+))?$/.exec(code)
  if (v && fn) {
    const before = file.code.slice(fn.from, at), loops = [...before.matchAll(/\bfor\s+(?:mut\s+)?(\([^)]*\)|\w+)\s+in\s+/g)].reverse()
    for (const m of loops) {
      const names = m[1][0] === '(' ? parts(m[1].slice(1, -1)) : [m[1]], k = names.indexOf(v[1]); if (k < 0) continue
      const a = fn.from + m.index + m[0].length, end = file.code[a] === '[' ? close(file.code, a) : a + /^[\w.]*/.exec(file.code.slice(a, a + 200))[0].length, list = file.code.slice(a, end), c = list[0] === '[' ? { code: list, file, at: a } : b.consts.get(list)
      return c ? taken(c, m[1][0] === '(' ? k : v[2]) : none
    }
    const p = fn.params.indexOf(v[1])
    if (p >= 0 && v[2] === undefined) {
      const key = `${fn.name}/${p}`; if (seen.has(key)) return none; const more = new Set(seen).add(key), same = b.fns.filter(f => f.name === fn.name); if (same.length > 1) return none
      return { ...join_(callsOf(b, fn).map(c => { const x = c.args[p - c.shift]; return x === undefined ? none : values(b, x, c.file, c.at, c.in, deep + 1, more) })) }
    }
    const l = [...before.matchAll(new RegExp(`\\blet\\s+(?:mut\\s+)?${v[1]}\\s*(?::[^=\\n]+)?=\\s*([^\\n]+)`, 'g'))].at(-1); if (l) return values(b, l[1], file, fn.from + l.index, fn, deep + 1, seen)
  }
  // A field that only one struct has: what every such struct is made with.
  const field = /\.([a-z_]\w*)$/.exec(code)?.[1]; if (field && b.structs.get(field)?.size === 1 && !new RegExp(`\\.${field}\\s*=[^=]`).test(b.files.map(f => f.code).join('\n'))) { const all = (b.fields.get(field) ?? []).map(x => values(b, x.code, x.file, x.at, undefined, deep + 1, seen)); return { ...join_(all), whole: false } }
  return none
}
/// The calls of a function of the game. `shift` is 1 where its first parameter stands in front of the dot.
function callsOf(b, fn) {
  return b.calls.filter(c => c.name === fn.name).flatMap(c => { const dot = !!c.on, type = c.on.split('.').at(-1); if (fn.of) return dot ? [{ ...c, shift: type === fn.of ? 0 : 1 }] : []; return !dot || /^[a-z_]\w*$/.test(c.on) && c.args.length === fn.params.length ? [{ ...c, shift: 0 }] : [] })
}
const IS = { kit: 'Kit', level: 'Level', hero: 'Hero', shelf: 'Shelf' }
/// Whether a call stands on something of that type: by its name where the game declares it, or by the short name that every starter has.
function on(b, c, type) {
  const own = c.on.replace(/\[[^\]]*\]/g, '').split('.').at(-1); if (own === type) return true
  if (b.types.get(own)?.has(type)) return true; if (type === 'Kit' && own === 'k' || type === 'Level' && own === 'l') return !b.types.has(own)
  const loop = own && c.in && new RegExp(`\\bfor\\s+(?:mut\\s+)?${own}\\s+in\\s+(?:mut\\s+)?([\\w.]+)`).exec(c.file.code.slice(c.in.from, c.at)); return !!loop && !!b.types.get(loop[1].split('.').at(-1))?.has(type)
}

export { nearest }

/// What people say for a word the engine has: { kind: { said: the engine's word } }. By meaning, where the nearest by letters misleads (`sunset` is not `dust`).
/// Small on purpose: only words that many use. A test holds every right side to what the engine knows.
const SAID = {
  look: { golden_hour: 'sunset sundown dusk evening afternoon golden', blue_hour: 'twilight nightfall gloaming', dawn: 'sunrise morning daybreak', fair: 'day daytime noon midday sunny clear daylight summer bright default', overcast: 'cloudy clouds grey gray dull', mist: 'fog foggy haze hazy misty', snowfall: 'snow snowy snowing blizzard', rain: 'rainy raining drizzle wet', storm: 'thunder thunderstorm lightning stormy', moonlit: 'moon moonlight full_moon', dark_night: 'midnight dark black pitch_black', night: 'evening_dark nighttime starry stars', autumn: 'fall', tropical: 'jungle beach island', dust: 'sandstorm dusty', desert: 'hot arid dunes', noir: 'black_and_white monochrome film_noir' },
  shape: { box: 'cube block cuboid rect rectangle square crate brick', sphere: 'ball orb globe round', cylinder: 'pillar column pole disc disk rod barrel', cone: 'spike pyramid', capsule: 'pill', dome: 'hemisphere half_sphere', wedge: 'ramp slope incline', tube: 'pipe ring hollow', rock: 'stone boulder' },
  cover: { meadow: 'heather moor field flowers prairie', grass: 'green turf', dry: 'savanna steppe parched', forest: 'woods woodland', earth: 'dirt mud soil', sand: 'beach desert dunes', snow: 'ice winter frost', stones: 'rock rocks gravel pebbles rocky', none: 'bare nothing empty off' },
  camera: { distance: 'dist zoom range far back', height: 'up above y_offset', pitch: 'tilt angle elevation', yaw: 'heading turn_to rotation', fov: 'field_of_view zoom_fov lens', side: 'offset shoulder_offset x_offset', follow: 'lag smooth smoothing damping', recenter: 'recentre auto_center', wide: 'ortho orthographic size' },
  rig: { orbit: 'third third_person follow behind', first: 'fps first_person eyes', top: 'topdown top_down overhead above birdseye', iso: 'isometric', side: 'sidescroller side_scroller 2d platformer', chase: 'car vehicle racing', shoulder: 'over_shoulder over_the_shoulder aim', fly: 'free freecam noclip spectator', fixed: 'static still' },
  sound: { bell: 'ding chime ring gong_small', coin: 'pickup collect pling plink', explosion: 'boom blast bang kaboom', whoosh: 'swoosh swish woosh', blip: 'beep bleep tick', click: 'tap press button', hurt: 'ouch pain damage hit_taken', powerup: 'levelup level_up upgrade fanfare win victory', error: 'wrong fail denied buzz buzzer lose', splash: 'water plop', growl: 'bark roar snarl', punch: 'hit thud smack whack', sword: 'slash clang blade', door: 'gate', creak: 'squeak', land: 'landing', jump: 'hop leap', laser: 'pew shot_scifi', gunshot: 'shot gun fire_gun', sparkle: 'magic twinkle shimmer', applause: 'clap cheer', horn: 'honk', zap: 'electric shock spark', pop: 'bubble plop_small', crickets: 'night_insects', birds: 'birdsong chirp tweet', wind: 'breeze gust', fire: 'flames campfire crackle', stream: 'river brook creek', waves: 'sea ocean surf', drum: 'beat', alarm: 'warning', heartbeat: 'pulse' },
  creature: { horse: 'unicorn pony donkey mule zebra', hound: 'dog puppy', cat: 'kitten kitty', stag: 'deer elk moose reindeer', bull: 'cow ox bison buffalo', boar: 'pig hog', hare: 'rabbit bunny', caiman: 'crocodile alligator croc', songbird: 'bird sparrow robin', raptor: 'eagle hawk falcon', heron: 'crane stork', tiger: 'panther leopard jaguar', dragon: 'wyvern drake' },
  move: { roll: 'backflip flip somersault tumble', dodge: 'dash sidestep evade', punch: 'attack strike slash swing', death: 'die dead', dance_step: 'dance', cheer: 'celebrate victory', pick_up: 'pickup grab take collect', wave: 'greet hello', crouch: 'duck sneak', hit: 'hurt flinch', cower: 'scared afraid', think: 'ponder wonder' },
  // A block of a scene by another name, and a field of one: only told where the block has the right word.
  block: { light: 'lamp lantern torch bulb pointlight point_light spotlight', model: 'gltf glb object prop', spawn: 'start player_start spawnpoint spawn_point playerstart', sound: 'audio sfx', effect: 'particles particle vfx fx emitter', terrain: 'ground land landscape heightmap', plants: 'trees tree foliage forest vegetation bushes', water: 'lake sea pond river ocean', pickup: 'coin item collectible collectable', npc: 'person villager character human', trigger: 'zone area sensor', goal: 'finish exit target', sky: 'weather atmosphere skybox', sun: 'moon daylight sunlight', building: 'house hut', decal: 'sticker stain', path: 'road trail street', camera: 'view cam', body: 'collider physics rigidbody collision', cover: 'grass', vehicle: 'car truck' },
  field: { offset: 'at pos position place translate', color: 'colour col tint', size: 'scale dimensions dims extents', rot: 'rotation rotate angle', range: 'radius reach distance', power: 'intensity brightness strength', glow: 'emissive emission', alpha: 'opacity transparency', rough: 'roughness', metal: 'metallic metalness', say: 'text words says line', who: 'name character person', file: 'path src source' }
}
const MEANT = Object.fromEntries(Object.entries(SAID).map(([k, t]) => [k, new Map(Object.entries(t).flatMap(([right, said]) => said.split(' ').map(w => [w, right])))]))
/// The engine's word for what was said, or nothing: `meant('look', 'sunset')` is `golden_hour`. Spaces, dashes and case do not count.
export const meant = (kind, word) => MEANT[kind]?.get(String(word).trim().toLowerCase().replace(/[\s-]+/g, '_'))
/// The engine's own words of a kind, as `check` reads them: `listed('look')`.
export const listed = kind => LISTS[kind]?.() ?? []
/// A colour by its everyday name, as the six signs a recipe takes.
export const COLOURS = { red: '#d32f2f', green: '#3f9b3f', blue: '#2f6fd3', yellow: '#f2d024', orange: '#f28c1e', purple: '#8e44ad', violet: '#8e44ad', pink: '#f48fb1', white: '#ffffff', black: '#111111', grey: '#808080', gray: '#808080', brown: '#7b4a26', cyan: '#22c3d6', magenta: '#d62fb0', gold: '#e3b23c', silver: '#c0c4c8', beige: '#d9c7a3', teal: '#1f8f8a', navy: '#1c2f5e', lime: '#9bd62f', maroon: '#7a1f2b', olive: '#6b7a2a', turquoise: '#2fc7b8', tan: '#c8a36b', cream: '#f3e9cf' }
/// The right words of a kind that the table knows: `rights('shape')` is box, sphere, cylinder …
export const rights = kind => Object.keys(SAID[kind] ?? {})
/// Every pair of the table, for its test: [kind, said, right].
export const meanings = () => Object.entries(MEANT).flatMap(([k, m]) => [...m].map(([said, right]) => [k, said, right]))
/// The nearest by meaning first, then those by letters.
const close_ = (kind, word, list) => { const m = meant(kind, word); return m && list.includes(m) ? [m, ...nearest(word, list).filter(x => x !== m)].slice(0, 3) : nearest(word, list) }

// What the engine knows by name, read from where it says so.
const engine = f => read(join(ROOT, 'engine', f)), quoted = t => [...t.matchAll(/"([^"\n]+)"/g)].map(m => m[1])
const LISTS = {
  look: once(() => [...(/const LOOKS[^=]*= \[([\s\S]*?)\n\]/.exec(engine('sky/look.blood'))?.[1] ?? '').matchAll(/^ {4}\("(\w+)"/gm)].map(m => m[1])),
  move: once(() => [...engine('anim/moves.blood').matchAll(/^ {4}\("(\w+)", (?:"|[A-Z])/gm)].map(m => m[1])),
  shake: once(() => quoted(/const SHAKES[^\n]*/.exec(engine('input/pads.blood'))?.[0] ?? '')),
  face: once(() => (/const FACES: str = """\n([\s\S]*?)"""/.exec(engine('ui/faces.blood'))?.[1] ?? '').split(/\s+/).filter(Boolean)),
  effect: once(() => [...(/const PRESETS[^\n]*/.exec(engine('vfx/presets.blood'))?.[0] ?? '').matchAll(/\("(\w+)"/g)].map(m => m[1])),
  creature: once(() => [...`${engine('figure/creature.blood').match(/const CREATURES[^\n]*/)?.[0]}${/const BEASTS[^=]*= \[([\s\S]*?)\n\]/.exec(engine('figure/wild_names.blood'))?.[1]}`.matchAll(/\("(\w+)",/g)].map(m => m[1])),
  car: once(() => walk(join(ROOT, 'engine/vehicle')).flatMap(f => [...read(f).matchAll(/\bCarDesc \{\s*name: "([^"]+)"/g)].map(m => m[1].replace(/[ -]/g, '_')))),
  plant: once(() => quoted(/const PRESETS[^\n]*/.exec(engine('foliage/recipe.blood'))?.[0] ?? '')),
  rig: once(() => quoted(/const RIG_KINDS[^\n]*/.exec(engine('seq/rig.blood'))?.[0] ?? '')),
  rigField: once(() => quoted(/const RIG_FIELDS[^\n]*/.exec(engine('seq/rig.blood'))?.[0] ?? ''))
}
/// Words for stuff that the library of materials lacks, with the two it has that come nearest in kind. A word near in letters is found without this.
const KIN = [
  [/chrom|alumin|silver|tin\b|titan|nickel|zinc|pewter|platinum|mercury|metal/, ['steel', 'foil']], [/brass|bronz/, ['bronze', 'gold']], [/lead\b|cast iron|wrought/, ['iron', 'steel']],
  [/bamboo|rattan|straw|thatch|reed|cane|hay/, ['wicker', 'burlap']], [/oak|pine|maple|walnut|mahogany|teak|cedar|ebony|plywood|wood|log\b|driftwood/, ['planks', 'timber']],
  [/ivory|bone|porcel|china\b|enamel|pearl|shell/, ['ceramic', 'marble']], [/crystal|quartz|diamond|gem|jewel|sapphire|ruby|emerald|amber|resin|acrylic|perspex/, ['glass', 'ice']],
  [/sandstone|limestone|basalt|cliff|boulder|flint|chalk|stone/, ['rock', 'castle stone']], [/cement|stucco|clay|adobe|mortar|drywall/, ['plaster', 'concrete']], [/tarmac|road|bitumen|tar\b/, ['asphalt', 'gravel']],
  [/cotton|linen|canvas|cloth|fabric|felt|tweed|flannel|carpet|rug\b|fur\b|hessian|sack/, ['wool', 'burlap']], [/satin|lace|nylon|polyester|chiffon/, ['silk', 'velvet']], [/suede|hide\b|pelt/, ['leather', 'black leather']],
  [/dirt|dust|ash\b|peat|clay soil|turf/, ['soil', 'mud']], [/frost|glacier|slush/, ['ice', 'snow']], [/magma|ember|molten|coal|charcoal|soot/, ['lava', 'obsidian']],
  [/vinyl|latex|silicone|foam|neoprene|candy|toy/, ['plastic', 'rubber']], [/chip\b|pcb|electronic|screen|tech/, ['circuit', 'plastic']], [/tile|porcelain tile|bathroom/, ['ceramic', 'mosaic']], [/shingle|slate roof|thatch roof/, ['roof tiles', 'slate']],
  [/lizard|snake|dragon|fish|reptile/, ['scales', 'leather']], [/flesh|meat|organic/, ['skin', 'leather']], [/lichen|algae|leaf|leaves|hedge|ivy/, ['moss', 'grass']], [/parchment|papyrus|vellum|card\b/, ['paper', 'cardboard']]
]
const akin = text => { const w = text.toLowerCase(); return KIN.find(([words]) => new RegExp(`\\b(?:${words.source})`).test(w))?.[1] ?? [] }
/// Whether this run of `names` has printed all the names of materials already.
let toldAll = false
/// The words that name a material: { word: material }, a word of two parts under both ways to write it.
const stuffs = once(() => { const out = new Map(), one = w => w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w; for (const m of engine('mat/library.blood').matchAll(/^== ([^=\n]+?)(?:=([^=\n]*?))?\s*(?:==)?$/gm)) { const n = m[1].trim(); out.set(n.split(/[\s_]+/).map(one).join(' '), n); for (const w of (m[2] ?? '').split(/\s+/).filter(Boolean)) out.set(one(w), n) } return { out, one } })
/// Whether a word of the text names a material, as `mat.Material.describe` reads it.
export function stuff(text) { const { out, one } = stuffs(), w = text.toLowerCase().split(/[^a-z0-9\u0080-\uffff]+/).filter(Boolean).map(one); return w.some((x, i) => out.has(x) || i + 1 < w.length && (out.has(x + w[i + 1]) || out.has(`${x} ${w[i + 1]}`)) || i + 2 < w.length && out.has(w.slice(i, i + 3).join(' '))) }
const shelf = once(() => { try { return JSON.parse(read(join(ROOT, 'library/index.json'))).entries } catch { return [] } })

/// The blocks of a scene file: { word, line, of (its entity), get(field) }.
function blocks(f) {
  const out = []; let of = ''
  for (const [i, raw] of read(f).split('\n').entries()) {
    const l = raw.replace(/(^|\s)(\/\/|#(?![0-9a-fA-F]{3})).*$/, ''), m = /^\s*([a-z_]\w*)\b(.*)$/.exec(l); if (!m) continue
    const get = Object.fromEntries([...m[2].matchAll(/([a-z_]\w*)=("[^"]*"|'[^']*'|\S+)/g)].map(x => [x[1], x[2].replace(/^(["'])([\s\S]*)\1$/, '$2')])); if (m[1] === 'entity' || m[1] === 'prefab') of = /^\s*([^\s=]+)(?=\s|$)/.exec(m[2])?.[1] ?? ''
    out.push({ word: m[1], line: i + 1, of, get, f })
  }
  return out
}
const MAKES = { sound: 'k.sound("NAME", "words")', effect: 'k.effect("NAME", "words")', decal: 'k.add_decal("NAME", recipe)', gesture: 'h.learn("NAME", recipe)' }
/// The actions every `kit.Kit` has before a game binds its own.
const ACTIONS = ['forward', 'back', 'left', 'right', 'move_x', 'move_y', 'look_x', 'look_y']
/// What is wrong with the words of a camera, and the text put right where that is certain: { why, write }.
export function camera(text) {
  const kinds = LISTS.rig(), fields = LISTS.rigField(), w = text.trim().split(/\s+/).filter(Boolean); if (!kinds.length || !fields.length) return
  if (!w.length) return { why: `a camera starts with its kind: ${kinds.join(', ')}` }
  const fix = [...w]; let why = ''
  if (!kinds.includes(w[0])) { const n = close_('rig', w[0], kinds); why = `there is no camera "${w[0]}"; ${n.length ? 'near it: ' + n.join(', ') : 'there are ' + kinds.join(', ')}`; if (!n.length) return { why }; fix[0] = n[0] }
  for (let i = 1; i < w.length; i += 2) {
    if (!fields.includes(w[i])) { const n = close_('camera', w[i], fields); why ||= `a${/^[aeio]/.test(fix[0]) ? 'n' : ''} ${fix[0]} camera has no "${w[i]}"; ${n.length ? 'near it: ' + n.join(', ') : 'it has ' + fields.slice(0, 12).join(', ') + ' …'}`; if (!n.length) return { why }; fix[i] = n[0] }
    if (w[i + 1] === undefined || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(w[i + 1])) return { why: why || `"${w[i]}" needs a number after it${w[i + 1] === undefined ? '' : `, not "${w[i + 1]}"`}` }
  }
  return why ? { why, write: fix.join(' ') } : undefined
}
/// The names in a game that point to nothing: one line each, `FILE:LINE KIND: what is not there; what there is, or what makes it`.
export const lost = g => names(g).lost
/// The same, and the people it names, whom the engine's own reader knows: { lost, people: [{ text, at }] }.
export function names(g) {
  toldAll = false
  const dir = join(ROOT, 'games', g), assets = join(dir, 'assets'), all = walk(dir), code = all.filter(f => f.endsWith('.blood') && !/(_tests|package)\.blood$/.test(f)).sort(); if (!code.length) return { lost: [], people: [] }
  const b = book(code), files = all.filter(f => f.startsWith(assets + sep)).map(f => f.slice(assets.length + 1).replaceAll('\\', '/')), scenes = all.filter(f => f.endsWith('.scene')).flatMap(blocks), out = new Map()
  const say = (file, line, kind, what) => { const at = `${rel(file)}:${line}`, k = `${kind}: ${what}`; if (!out.has(k)) out.set(k, []); if (!out.get(k).includes(at)) out.get(k).push(at) }
  const words = once(() => { const n = new Map(), add = t => { for (const w of t.split(/[^\w-]+/)) if (w) n.set(w, (n.get(w) ?? 0) + 1) }; for (const f of b.files) for (const l of f.lits) add(l.text); for (const f of all) if (/\.(txt|scene|film|csv|json|level|pieces|style)$/.test(f)) add(read(f)); return n })
  /// How often a text stands in the code as a name of this kind; if it stands somewhere else too, somebody may make it there.
  const holed = once(() => b.files.flatMap(f => f.lits).filter(l => l.holes.length && l.text.replaceAll(OPEN, '').trim().length > 1 && l.text.length < 80).map(l => new RegExp(`^${l.text.split(OPEN).map(t => t.replace(/[^\w ]/g, '\\$&')).join('.+')}$`)))
  const elsewhere = (text, uses) => holed().some(r => r.test(text)) || (words().get(/[^\w-]/.test(text) ? text.split(/[^\w-]+/).filter(Boolean).at(-1) : text) ?? 0) > uses
  const asked = {}, ask = (kind, v) => { for (const x of v.all) if (x.text && !x.text.includes(OPEN) && ![x.text, ...x.of ?? []].some(t => b.compared.has(t))) (asked[kind] ??= []).push(x) }
  const known = {}, open = {}, teach = (kind, v) => { (known[kind] ??= []).push(...v.all.map(x => x.text)); if (!v.whole) open[kind] = true }
  const val = (c, i) => c.args[i] === undefined ? { all: [], whole: false } : values(b, c.args[i], c.file, c.at, c.in)
  for (const c of b.calls) {
    const n = c.name, kit = () => on(b, c, 'Kit'), level = () => on(b, c, 'Level'), hero = () => on(b, c, 'Hero')
    if (!c.on) continue
    if (n === 'bind' && c.args.length === 4 || n === 'add' && c.args.length === 2 && /(^|\.)(actions|acts|a)$/.test(c.on)) teach('action', val(c, 0))
    else if (['pressed', 'held', 'released', 'buffered', 'consume'].includes(n) && c.args.length === 1 && /\.actions$/.test(c.on) && on(b, { ...c, on: c.on.replace(/\.actions$/, '') }, 'Kit')) ask('action', val(c, 0))
    else if (n === 'parse' && /(^|\.)RigDesc$/.test(c.on)) ask('camera', val(c, 0))
    else if (n === 'sound' || n === 'add_sound') teach('sound', val(c, 0)); else if (n === 'effect' || n === 'add_effect') teach('effect', val(c, 0)); else if (n === 'add_decal') teach('decal', val(c, 0))
    else if ((n === 'hear' || n === 'hear_at' || n === 'play') && kit()) ask('sound', val(c, 0))
    else if ((n === 'burst' || n === 'burst_as') && kit()) ask('effect', val(c, 0)); else if (n === 'mark' && kit()) ask('decal', val(c, 0)); else if (n === 'track' && c.args.length === 2 && (hero() || on(b, c, 'Ride'))) ask('decal', val(c, 1))
    else if ((n === 'learn' || n === 'learn_whole') && c.args.length > 1) { teach('gesture', val(c, 0)); if (n === 'learn_whole' && hero()) for (const x of val(c, 1).all) if (/^\w+$/.test(x.text)) ask('move', { all: [x] }) }
    else if (n === 'learn_file') { teach('gesture', val(c, 1)); ask('file', val(c, 2)) } else if (n === 'recorded' && kit()) ask('file', val(c, 0))
    else if (n === 'act' && hero()) ask('gesture', val(c, 0)); else if (n === 'shake' && kit()) ask('shake', val(c, 0))
    else if ((n === 'play' || n === 'hold') && c.args.length > 1 && ['kit.Actor', 'cast.Actor', 'figure.Actor'].some(t => on(b, c, t))) ask('move', val(c, 0))
    else if (['play', 'again', 'then'].includes(n) && c.args.length === 1 && on(b, c, 'sprite.Actor') || n === 'new' && /(^|\.)sprite\.Actor$/.test(c.on)) ask('clip', val(c, 0))
    else if (n === 'cast' && /(^|\.)Hero$/.test(c.on)) ask('person', val(c, 2)); else if (['make', 'begin', 'make_once'].includes(n) && /^(cast|figure)$/.test(c.on)) ask('person', val(c, 0)); else if (n === 'creature' && /^(cast|figure)$/.test(c.on)) ask('creature', val(c, 0))
    else if (n === 'face' && /canvas$/.test(c.on) || n === 'wear' && /(^|\.)(ui|u)$/.test(c.on)) ask('face', val(c, 0))
    else if ((n === 'open' || n === 'open_with') && /(^|\.)Level$/.test(c.on)) ask('file', { all: val(c, 1).all.map(x => ({ ...x, text: x.text + '.scene' })) }); else if (n === 'open' && /(^|\.)Film$/.test(c.on)) ask('file', { all: val(c, 1).all.map(x => ({ ...x, text: x.text + '.film' })) })
    else if ((n === 'look' || n === 'look_with' || n === 'map') && on(b, c, 'Shelf') || n === 'ask' && /(^|\.)Png$/.test(c.on) && !/\.path\(/.test(c.args[0] ?? '') || n === 'shader_file' || n === 'path' && kit() || n === 'load_now') ask('file', { all: val(c, 0).all.filter(x => /\.(png|gif|webp|jpe?g|bmp|qoi|aseprite|ase|tmx|tmj|sfx|wav|ogg|qoa|vfx|mat|glb|gltf|fbx|obj|stl|ply|bvh|scene|film|level|pieces|ttf|otf|wgsl)$/i.test(x.text)) })
    else if (n === 'model' && level() && c.args.length === 1) ask('stock', val(c, 0)); else if (['at_goal', 'slide', 'route', 'camera', 'find', 'spawn_of'].includes(n) && level()) ask('place', val(c, 0)); else if (n === 'spawn' && hero()) ask('place', val(c, 1))
    else if (n === 'preset' && /(^|\.)vfx$/.test(c.on)) ask('preset', val(c, 0)); else if (n === 'preset' && /(^|\.)foliage$/.test(c.on)) ask('plant', val(c, 0)); else if (n === 'named' && /(^|\.)sky\.Look$/.test(c.on)) ask('look', val(c, 0)); else if (n === 'describe' && /(^|\.)mat\.Material$/.test(c.on)) ask('material', val(c, 0))
  }
  for (const m of b.files) for (const d of m.code.matchAll(/\bKitDesc\s*\{/g)) { const a = d.index + d[0].length - 1; for (const p of parts(m.code.slice(a + 1, close(m.code, a) - 1))) { const q = /^(look|letters|camera)\s*:\s*([\s\S]*)$/.exec(p); if (q) ask({ look: 'look', letters: 'face', camera: 'camera' }[q[1]], values(b, q[2], m, a)) } }
  // What a scene teaches, by the names `kit.Level` gives: its own, or else the file or the words.
  const plain = x => x && !x.includes('$')
  for (const s of scenes) {
    const { name, file, say: said } = s.get, call = name ?? (s.word === 'decal' ? file?.replace(/\.(mat|png)$/, '') : file ?? said)
    if (['sound', 'effect', 'decal'].includes(s.word) && call) teach(s.word, { all: [{ text: call }], whole: plain(call) })
    if (['sound', 'effect', 'decal', 'model', 'material', 'standee'].includes(s.word) && plain(file) && !file.startsWith('/')) ask('file', { all: [{ text: file, file: { f: s.f }, line: s.line, kind: s.word }] })
    if (s.word === 'material' && plain(said) && !file) ask('material', { all: [{ text: said, file: { f: s.f }, line: s.line }] })
    if (s.word === 'npc' && plain(s.get.who)) ask('person', { all: [{ text: s.get.who, file: { f: s.f }, line: s.line }] })
    if (s.word === 'vehicle' && plain(name)) ask('car', { all: [{ text: name, file: { f: s.f }, line: s.line }] })
    if (s.word === 'plants' && plain(s.get.kinds)) for (const q of s.get.kinds.split(',')) ask('plant', { all: [{ text: q.trim().split(/\s+/)[0], file: { f: s.f }, line: s.line }] })
  }
  const deps = read(join(dir, 'package.blood')); for (const o of existsSync(join(ROOT, 'organs')) ? readdirSync(join(ROOT, 'organs')) : []) if (new RegExp(`name: "${o}"`).test(deps)) for (const f of walk(join(ROOT, 'organs', o))) for (const m of read(f).matchAll(/\.(sound|effect)\("([^"]+)"/g)) teach(m[1], { all: [{ text: m[2] }, { text: `${o}.${m[2]}` }], whole: true })
  const near = (w, list, lead = 'near it: ') => { const n = nearest(w, list); return n.length ? `; ${lead}${n.join(', ')}` : '' }, few = l => [...new Set(l)].filter(x => x && !x.includes(OPEN))
  const each = (kind, f) => { for (const x of asked[kind] ?? []) f(x, asked[kind].filter(y => y.text === x.text).length) }
  for (const kind of ['sound', 'effect', 'decal', 'gesture']) each(kind, (x, uses) => {
    const k = few(known[kind] ?? []); if (k.includes(x.text) || / /.test(x.text) && /^(voxel|wreck) /.test(x.text)) return; if (open[kind] && elsewhere(x.text, uses)) return
    const end = { sound: '.sfx', effect: '.vfx', decal: '.mat' }[kind], have = end && shelf().some(e => e.name === x.text && e.kind === kind + 's'), n = nearest(x.text, k)
    say(x.file.f, x.line, kind, `no ${kind} is called "${x.text}"${n.length ? `; near it: ${n.join(', ')}` : k.length ? `; there are ${k.slice(0, 6).join(', ')}${k.length > 6 ? ` and ${k.length - 6} more` : ''}` : ''}. ${have && kind === 'effect' ? `The library has one: k.effect("${x.text}", "${x.text}")` : have ? `The library has one: bones assets use "${kind} ${x.text}" ${g}` : `Make it: ${MAKES[kind].replace('NAME', x.text)}`}`)
  })
  for (const [kind, list] of [['look', LISTS.look()], ['move', LISTS.move()], ['shake', LISTS.shake()], ['preset', LISTS.effect()], ['plant', LISTS.plant()], ['car', LISTS.car()], ['creature', LISTS.creature()]]) if (list.length) each(kind, x => { if (!list.includes(kind === 'car' ? x.text.replace(/[ -]/g, '_') : x.text)) { const n = close_(kind, x.text, list); say(x.file.f, x.line, kind === 'preset' ? 'effect' : kind, `there is no ${kind} "${x.text}"; ${n.length ? 'near it: ' + n.join(', ') : 'there are ' + list.join(', ')}`) } })
  // An action that nobody bound is never pressed: the game runs, and the key does nothing.
  if ((known.action ?? []).length) each('action', (x, uses) => {
    const k = few([...known.action, ...ACTIONS]); if (k.includes(x.text) || open.action && elsewhere(x.text, uses)) return
    const n = nearest(x.text, k); say(x.file.f, x.line, 'action', `no action is called "${x.text}"; ${n.length ? 'near it: ' + n.join(', ') : 'there are ' + k.slice(0, 8).join(', ')}. Bind it before k.ready(): k.bind("${x.text}", "${x.text[0].toUpperCase()}${x.text.slice(1).replaceAll('_', ' ')}", app.KEY_E, kit.PAD_X)`)
  })
  each('camera', x => { const c = camera(x.text); if (c) say(x.file.f, x.line, 'camera', c.why + (c.write ? `. Write: "${c.write}"` : '')) })
  each('face', x => { const own = files.filter(f => /^fonts\/.*\.ttf$/.test(f)).map(f => basename(f, '.ttf')); if (!LISTS.face().includes(x.text) && !own.includes(x.text)) say(x.file.f, x.line, 'font', `there is no fonts/${x.text}.ttf in the game's assets, nor a face of that name; ${nearest(x.text, [...own, ...LISTS.face()]).length ? 'near it: ' + nearest(x.text, [...own, ...LISTS.face()]).join(', ') : 'there are ' + [...own, ...LISTS.face()].join(', ')}`) })
  // Where all pictures come from files, a clip has its name from there: it stands in there, in the name of a file or somewhere in the code.
  const drawn = once(() => files.join('\n') + files.filter(f => /\.(json|aseprite|ase|atlas|txt|tsj|tsx|tmx|tmj|draw)$/i.test(f)).map(f => readFileSync(join(assets, f), 'latin1')).join('\n'))
  const painted = b.files.some(f => /\b(Doll|Look|Easel|Painter|Sheet)\b/.test(f.code)), pictured = files.some(f => /\.(png|webp|gif|aseprite|ase|json|atlas)$/i.test(f)) && b.files.some(f => /\bShelf\b/.test(f.code))
  each('clip', (x, uses) => { if (pictured && !painted && !drawn().includes(x.text) && !elsewhere(x.text, uses)) say(x.file.f, x.line, 'clip', `no file of the game has a clip "${x.text}". Which there are: bones sprite show FILE`) })
  each('material', x => { if (x.text.trim() && !stuff(x.text)) { const own = shelf().find(e => e.kind === 'materials' && e.name === x.text.trim().replaceAll(' ', '_')); if (own) return say(x.file.f, x.line, 'material', `"${x.text}" is a file of the library, not words: bones assets use "material ${own.name}" ${g}, then material file=${own.name}.mat`); const all = [...new Set(stuffs().out.values())], n = nearest(x.text, all), kin = n.length ? [] : akin(x.text).filter(k => all.includes(k)), more = n.length ? n : kin.length ? kin : find(shelf().filter(e => e.kind === 'materials'), x.text.replaceAll('_', ' ')).slice(0, 3).map(h => h.entry.name)
    // Nothing near in letters or in kind: the names themselves, once in a run, so that nobody needs a second call to choose one.
    const list = more.length || toldAll ? '' : (toldAll = true, `; the ${all.length} there are: ${all.join(', ')}`)
    say(x.file.f, x.line, 'material', `no word in "${x.text.slice(0, 60)}" names a material${more.length ? `; ${kin.length ? 'nearest in kind' : 'near it'}: ${more.join(', ')}` : list}. ${more.length ? `Write one of them, with words of your own beside it: material say="${more[0]}, ${x.text.slice(0, 30).trim()}". All: bones mat list` : list ? 'A word beside the name colours it: material say="old mossy brick, wet"' : 'All of them: bones mat list'}`) } })
  // A game that does not say where its files are is given them by whoever runs it.
  const homed = b.files.some(f => /\bassets\s*:/.test(f.code))
  each('file', x => {
    if (!homed && !x.kind) return
    const f = x.text.replace(/^\.\//, ''); if (/^\/|^\w+:/.test(f) || f.includes('..') || files.includes(f) || existsSync(join(ROOT, 'games', g, f))) return
    const name = basename(f).replace(/\.\w+$/, ''), end = /\.\w+$/.exec(f)?.[0], like = files.filter(q => q.endsWith(end)), kinds = { '.txt': ['models'], '.sfx': ['sounds'], '.vfx': ['effects'], '.mat': x.kind === 'decal' ? ['decals'] : ['materials', 'decals'] }[end] ?? [], shelved = shelf().filter(e => kinds.includes(e.kind)), have = shelved.find(e => e.name === name)
    const n = nearest(f, like), m = n.length || have ? [] : find(shelved, name.replaceAll('_', ' ')).slice(0, 3).map(h => h.entry.name)
    say(x.file.f, x.line, x.kind ?? 'file', `there is no assets/${f}${n.length ? '; near it: ' + n.join(', ') : ''}${have ? `. The library has it: bones assets use ${kinds.length > 1 || kinds[0] !== 'models' ? `"${kinds[0] === 'materials' && have.kind === 'decals' ? 'decal' : have.kind.slice(0, -1)} ${name}"` : name} ${g}` : m.length ? `. In the library: ${m.join(', ')} (bones assets use NAME ${g})` : ''}`)
  })
  if (scenes.length) {
    const texts = once(() => all.filter(f => f.endsWith('.scene')).map(read).join('\n'))
    each('stock', (x, uses) => { if (texts().includes(x.text) || elsewhere(x.text.replace(/\.\w+$/, ''), uses)) return; say(x.file.f, x.line, 'model', `no scene names the model ${x.text}, so there is none to draw${near(x.text, few(scenes.filter(s => s.word === 'model').map(s => s.get.file ?? '')))}. To load it: entity NAME tags=stock, below it: model file=${x.text}`) })
    each('place', (x, uses) => { const last = x.text.split(/[./]/).filter(p => !/^\d*$/.test(p)).at(-1)?.replace(/_?\d+$/, '') ?? ''; if (!last || new RegExp(`(^|[^A-Za-z0-9])${last.replace(/[^\w-]/g, '.')}`, 'm').test(texts()) || elsewhere(x.text, uses)) return; say(x.file.f, x.line, 'scene', `nothing in the game's scenes is called "${x.text}"${near(x.text, few(scenes.flatMap(s => [s.of, s.get.name, s.get.who])))}`) })
  }
  const place = at => { const [, f, n] = /^(.*):(\d+)$/.exec(at); return [f, +n] }, order = (a, b) => { const [f, n] = place(a), [h, m] = place(b); return f < h ? -1 : f > h ? 1 : n - m }
  const people = [...new Map((asked.person ?? []).map(x => [x.text, { text: x.text, at: `${rel(x.file.f)}:${x.line}` }])).values()]
  return { people, lost: [...out].map(([what, at]) => [what, at.sort(order)]).sort((a, b) => order(a[1][0], b[1][0])).map(([what, at]) => `${at[0]} ${what}${at.length > 1 ? ` (also ${at.slice(1, 4).map(a => a.replace(/^.*\//, '')).join(', ')}${at.length > 4 ? ` and ${at.length - 4} more` : ''})` : ''}`) }
}
