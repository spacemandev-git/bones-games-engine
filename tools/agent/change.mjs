// `bones guide --game NAME "what to change"`: the road for a game that exists. One answer says what the game is made of, where the words of the wish stand
// in its own files, which calls and settings of the engine they mean, and how this game reaches each setting: `g.hero.body.d.jump_height`.
// It reads and builds nothing but text; what it cannot tell it leaves out.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, game as gameOf } from './core.mjs'
import { all, found, told } from './api.mjs'
import { SMALL, stem } from './search.mjs'
import { answer } from './idea.mjs'
import { meant, listed } from './names.mjs'

const walk = d => { try { return readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]) } catch { return [] } }
/// Words that say nothing about where to look.
const DULL = new Set('change make add game want need very little bit should would could please when then than that this with into from have has better give gets let also and but for the its his her their second first one two new now can may must not only too play plays playing background feel feels put set get turn show way much some there right wrong really just instead different other another while during always never still'.split(' '))
/// Words of degree and direction. Alone they name nothing: they turn into the setting they mean for the thing beside them.
const DEGREE = [
  ['close closer near nearer far farther further away zoom zoomed distant', 'distance range reach radius', 'a larger number is further away'],
  ['high higher low lower tall taller', 'height', 'a larger number is higher'],
  ['fast faster slow slower quick quicker quickly slowly speed sluggish', 'speed run walk accel', 'a larger number is faster'],
  ['big bigger small smaller large larger tiny huge giant', 'size scale radius height', 'a larger number is bigger'],
  ['loud louder quiet quieter silent volume', 'volume gain level', 'a larger number is louder'],
  ['bright brighter dim dimmer', 'power exposure glow', 'a larger number is brighter'],
  ['long longer short shorter', 'seconds time length duration left', 'a larger number lasts longer'],
  ['more less fewer many few most', 'count need worth amount left seconds spacing', ''],
  ['strong stronger weak weaker hard harder easy easier', 'strength power damage health hp force', ''],
  ['heavy heavier floaty', 'mass gravity weight', ''],
  ['wide wider narrow narrower', 'fov width wide', 'a larger number is wider'],
  ['steep steeper flat flatter tilt tilted', 'pitch', '']
].map(([says, sets, more]) => ({ says: says.split(' '), sets: sets.split(' '), more }))
const degreeOf = w => DEGREE.find(d => d.says.includes(w))
/// What a small game is made of, in the words of somebody who has not seen the engine: where a game says it (a line of code, a line of a scene),
/// what to write when it says nothing, and what can be written there. One thing has many names: music, song, tune and soundtrack are one.
const PARTS = [
  { name: 'music', said: 'music song songs tune soundtrack melody', code: /\bsong\s*:|play_music|add_stream/, none: 'add `song: .Some(mixer.SongDesc { mood: .Calm })` to the `kit.KitDesc { … }` in `init`', how: 'the piece is written from `mood` (.Calm .Happy .Sad .Tense .Epic .Mystery .Action .Playful .Tavern .Retro .Horror …), `key`, `tempo` and `seed`; `song: .None` is silence; its loudness is a setting of the player, `k.settings.music` from 0 to 1. A file of your own: `k.mix.add_stream("song", bytes)`' },
  { name: 'sky', said: 'night nighttime day daytime evening morning dusk dawn sunset sunrise noon midnight sky weather rain rainy raining snow snowy snowing fog foggy mist misty storm stormy sunny cloudy overcast dark darker moon moonlight stars sun', scene: /^\s*(sky|sun)\b/, code: /\blook\s*:\s*"|sky\.Look\b|\.wear\(|\bdesc\.(sun|bearing|weather)\b|\b(sun|weather)\s*:/, how: 'hour, weather and light are one word, a look' },
  { name: 'camera', said: 'camera view zoom zoomed', code: /\bcamera\s*:\s*"/, none: 'add `camera: "orbit distance 6 pitch -14"` to the `kit.KitDesc { … }` in `init`', how: 'the kind first (orbit, first, top, iso, side, chase, shoulder, fixed), then pairs of a word and a number: `distance` in metres behind, `height` above the feet, `pitch` in degrees (negative looks down), `fov`. `bones check` names a wrong word' },
  { name: 'title', said: 'title name named call called rename tagline', code: /\btitle\s*:\s*"/, how: '`title` and `tagline` stand on the first screen' },
  { name: 'sounds', said: 'sound sounds noise noises sfx', code: /\bk\.sound\(|\.hear(_at)?\(/, scene: /^\s*sound\b/, none: 'add `k.sound("NAME", "words for what one hears")` after `k.ready()`, and `g.k.hear("NAME")` where it happens', how: 'a sound is made once from words (`k.sound("step", "soft footstep on gravel")`) and played by its name: `k.hear("step")`, at a place `k.hear_at("step", pos)`. `bones check` names a word it does not understand' },
  { name: 'keys', said: 'key keys button buttons control controls keyboard gamepad press presses pressed pressing shift space spacebar enter ctrl mouse click', code: /\bk\.bind\(|\.actions\.(pressed|held|released)\(/, none: 'add `k.bind("dash", "Dash", app.KEY_E, kit.PAD_X)` before `k.ready()`, and ask `g.k.actions.pressed("dash")` in `Game.step`', how: '`k.bind(name, label, key, pad button)` before `k.ready()`; asked with `k.actions.pressed(name)`, `held`, `released`' },
  { name: 'hero', said: 'hero player character avatar protagonist', code: /\bHero\.(cast|new)\(|\.hero\.step\(|\bh\.step\(/, how: 'who it is: the name in `kit.Hero.cast` (ranger, explorer, knight, witch, robot …) and `cast.Options { height: 1.2 }`; how it moves: the settings of `phys.CharacterDesc` below' },
  { name: 'things to collect', said: 'coin coins pickup pickups collectible collectibles gem gems star stars item items berry berries', scene: /^\s*pickup\b/, code: /\.take\(/, none: 'add to the scene `entity coin_1 at=0,0,0` with a line `pickup what=coin` below it; `g.level.take(feet, 0.8)` in `Game.step` answers what was taken', how: 'each one is an `entity` of the scene with a `pickup` (often a `prefab`, and `entity NAME of=PREFAB at=x,y,z` for each): one more line is one more to find' },
  { name: 'people', said: 'villager villagers npc npcs people someone somebody talk talks says dialogue', scene: /^\s*npc\b/, code: /\.talker\(|\.dialogue\(/, none: 'add to the scene `entity baker at=3,0,2` with a line `npc who=baker-1 does=wander say="Good morning"` below it', how: 'a person is an `npc` line of the scene: `who` (a ready one, or words), `does` (stand, wander), `say`' },
  { name: 'light', said: 'lamp lamps light lights torch torches lantern lanterns', scene: /^\s*light\b/, code: /\bk\.light\(/, none: 'add to the scene, below an `entity NAME at=x,y,z`, a line `light power=20 range=8 kelvin=1900`', how: 'a lamp is a `light` line of the scene: `power`, `range` in metres, `kelvin` or `color`' },
  { name: 'ground', said: 'ground grass terrain hills hill land meadow sand desert floor', scene: /^\s*(terrain|cover|material|plants)\b/, how: '`terrain` is the shape (`relief` metres of hills, `flat` metres round the middle), `material say=` what it is made of, `cover` what grows (meadow grass dry forest sand snow stones none), `plants` the trees' },
  { name: 'water', said: 'water lake sea river pond ocean', scene: /^\s*water\b/, none: 'add to the scene `entity lake at=0,-0.5,0` with a line `water size=100,100 waves=0.05` below it', how: 'water lies at the height of its entity' },
  { name: 'time', said: 'time timer clock countdown seconds minutes deadline', code: /\b\w*(left|seconds|timer|limit|duration)\w*\s*(?::\s*[\w.]+\s*)?=\s*-?\d|\blogic\.Timer\b|\bticks\s*[<>]=?\s*\d/, none: 'for a round with a limit add a field `left: f32 = 90.0` to `Game`, `g.left -= kit.TICK` in `Game.step`, and end with `g.k.over("The time is up", 0, rows)` when it is 0', how: 'time is counted in ticks: `kit.TICK` is the 1/60 second of one, `g.k.ticks` how many have passed; `logic.Timer.of(seconds)` counts down by itself, and its `step()` is true on the tick it runs out' },
  { name: 'end', said: 'win wins winning lose loses losing goal finish ending over', code: /\bk\.(over|ended)\(/, scene: /^\s*goal\b/, how: '`k.over(title, stars, rows)` or `k.ended(title, sentence, won, rows)` ends the round with its last screen' },
  { name: 'words on the picture', said: 'hud score counter text label display', code: /\bscene_text\(|\bu\.(icon|bar)\(|\.hearts\(/, how: 'what stands on the picture while one plays is written in `Game.hud`: `u.scene_text("…", 28.0)` inside `u.open(name, ui.Area { anchor: .TopLeft })` and `u.close()`' }
].map(p => ({ ...p, said: new Set(p.said.split(' ')) }))
/// The words of a wish that are worth looking for, as they were said.
export const wanted = text => [...new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !SMALL.has(w) && !DULL.has(w) && !degreeOf(w)))]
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

const cut = (l, n = 150) => l.length > n ? l.slice(0, n) + ' …' : l
/// The setting of a degree as a line holds it: `distance 5.2`, `height=33`, `speed: 3.0`.
const setting = (l, d) => { for (const s of d.sets) { const m = new RegExp(`\\b\\w*${s}\\w*\\s*(?::\\s*[\\w.]+\\s*)?[:= ]\\s*-?\\d+(?:\\.\\d+)?`, 'i').exec(l); if (m) return m[0] } }

/// The answer for one game and one wish: what is ready and where this game sets it first, then where the words stand, then the engine.
export function change(name, wish) {
  gameOf(name); if (!wish?.trim()) throw new Refusal('say what to change', `bones guide --game ${name} "the jump: higher, and a second one in the air"`)
  const dir = join(ROOT, 'games', name), files = walk(dir).filter(f => /\.(blood|scene|txt|level|pieces|style|sfx|tune|vfx|mat|film)$/.test(f) && !/[\\/]package\.blood$/.test(f)).sort((a, b) => /\.blood$/.test(b) - /\.blood$/.test(a) || a.localeCompare(b))
  const read = f => readFileSync(f, 'utf8'), short = f => f.slice(dir.length + 1).replaceAll('\\', '/'), out = []
  const said = wish.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), words = wanted(wish), degrees = [...new Set(said.map(degreeOf).filter(Boolean))], parts = PARTS.filter(p => said.some(w => p.said.has(w))).slice(0, 2)
  const main = files.find(f => short(f) === `${name}.blood`) ?? files.find(f => /\.blood$/.test(f) && !/_tests\.blood$/.test(f)), code = main ? read(main) : '', { fields, me } = own(code)
  if (!words.length && !parts.length && degrees.length) throw new Refusal(`"${wish.trim().slice(0, 60)}" says how, but not what`, `name the thing beside it: bones guide --game ${name} "the camera is too close"`)
  if (!words.length && !degrees.length) throw new Refusal(`"${wish.trim().slice(0, 60)}" does not say what to change`, `name the thing: bones guide --game ${name} "the jump: higher, and a second one in the air"`)
  const lead = files.filter(f => /\.(blood|scene)$/.test(f)), rest = files.length - lead.length
  out.push(`games/${name}: ${lead.slice(0, 8).map(f => `${short(f)} ${read(f).trimEnd().split('\n').length} lines`).join(' · ')}${lead.length > 8 ? ` · ${lead.length - 8} more` : ''}${rest ? ` · ${rest} other files in assets` : ''}`)
  const camera = /\bcamera:\s*"([^"]+)"/.exec(code)?.[1], things = fields.filter(f => /^(kit|cast|sprite|vehicle|phys|stage|logic|net|realm)\./.test(f.type))
  if (!parts.length && (camera || things.length)) out.push(`It has: ${[camera && `camera "${camera}"`, ...things.map(f => `${me}.${f.name}${f.each ? '[i]' : ''}: ${f.type}`)].filter(Boolean).join(' · ')}`)
  // Every line of the game that says something, with the prefab of a scene it stands in.
  const rows = files.flatMap(f => { let prefab = ''; return read(f).split('\n').map((raw, i) => { const l = raw.trim(), scene = /\.scene$/.test(f); if (scene) { const m = /^prefab\s+(\S+)/.exec(l); if (m) prefab = m[1]; else if (l === 'end') prefab = '' } return { at: `${short(f)}:${i + 1}`, l, scene, code: /\.blood$/.test(f), test: /_tests\.blood$/.test(f), own: f === main, prefab, file: short(f) } }) }).filter(r => r.l && !/^(\/\/|#)/.test(r.l))
  const shown = new Set(), show = r => { shown.add(r.at); return `  ${r.at}  ${cut(r.l)}` }, open = new Set(degrees)

  // 1. A part of the game that the wish names: where this game says it, or that it says nothing and what to write where.
  const told_ = []
  for (const p of parts) {
    const here = rows.filter(r => !r.test && (r.scene ? p.scene?.test(r.l) : r.code && p.code?.test(r.l))).sort((a, b) => p.scene && p.name !== 'sounds' ? b.scene - a.scene || b.own - a.own : b.own - a.own || b.scene - a.scene)
    if (p.name === 'sky') { told_.push(...sky(here.some(r => r.scene) ? here.filter(r => r.scene) : here.filter(r => r.own), said, rows, show)); continue }
    // What is not there has no number to change: the line to add is the answer.
    if (!here.length) { told_.push(`This game has no ${p.name} yet: ${p.none ?? 'nothing in it says so'}.`, `  ${p.how}.`); open.clear(); continue }
    // The first part is told whole; a second one, and one that holds no number for what was asked, only with its lines.
    const told = p !== parts[0] || degrees.length && !here.some(r => degrees.some(d => setting(r.l, d))) && p.name !== 'camera' ? 2 : 3
    told_.push(`The ${p.name} of this game:`, ...here.slice(0, told).map(show), ...(here.length > told ? [`  and ${here.length - told} more such lines`] : []))
    // Many of one thing are copies of a prefab: one more line is one more of them.
    const copies = [...new Set(here.filter(r => r.prefab).map(r => r.prefab))].flatMap(n => { const c = rows.filter(r => r.scene && new RegExp(`^entity\\s+\\S+\\s+of=${n}\\b`).test(r.l)); return c.length ? [`  ${c.length} of prefab ${n}, the first: ${c[0].at}  ${cut(c[0].l, 80)}`] : [] }); told_.push(...copies)
    if (p.name === 'camera') { const kinds = listed('rig'), k = said.map(w => kinds.includes(w) && w !== (camera ?? '').split(' ')[0] ? w : meant('rig', w)).find(Boolean); if (k) told_.push(`  that is the kind \`${k}\`: write \`"${k}\` at the start of those words, as in \`camera: "${k}${k === 'top' || k === 'iso' ? ' distance 22' : k === 'orbit' || k === 'chase' || k === 'shoulder' ? ' distance 6' : ''}"\`.`) }
    for (const d of degrees) { const m = here.map(r => setting(r.l, d)).find(Boolean); if (m) { told_.push(`  \`${m}\`${d.more ? ': ' + d.more : ' is the number to change'}.`); open.delete(d) } else if (p.name === 'camera' && listed('rigField').includes(d.sets[0])) { told_.push(`  no \`${d.sets[0]}\` there yet: write it behind the kind, as in \`"${(camera ?? 'orbit').split(' ')[0]} ${d.sets[0]} 6"\`${d.more ? '; ' + d.more : ''}.`); open.delete(d) } }
    if (p === parts[0]) told_.push({ how: `  ${p.how}.`, always: told === 3 })
  }
  // 2. A degree without such a part: the number beside the thing in this game's own lines.
  const want = words.map(stem), unmet = open.size > 0
  for (const d of open) { const near = rows.filter(r => !r.test && !shown.has(r.at) && want.some(w => stems(r.l).has(w)) && setting(r.l, d)).sort((a, b) => b.own - a.own).slice(0, 2); if (near.length) { told_.push(`In this game${d.more ? ' (' + d.more + ')' : ''}:`, ...near.map(r => `${show(r)}\n      \`${setting(r.l, d)}\``)); open.delete(d) } }

  // 3. What the plan for a new game says about these words holds for a game that exists as well: the calls that are ready, and what is not.
  const kind = { orbit: 'third', shoulder: 'third', first: 'first', side: 'side', top: 'top', iso: 'top', chase: 'race' }[camera?.split(' ')[0]] ?? (/\bsprite\.Tiles\b/.test(code) ? 'tiles' : /\bkit\.Voxels\b/.test(code) ? 'blocks' : undefined)
  let lacks = [], readyOut = []
  try {
    const plan = answer(wish, { kind }).text.split('\n'), part = head => { const a = plan.indexOf(head); if (a < 0) return []; const l = []; for (let i = a + 1; i < plan.length && plan[i].startsWith('- '); i++) if (!plan[i].startsWith('- also ready')) l.push(plan[i].replace(/ \((?:in the starter|see games\/start_\w+): [^)]*\)$/, '')); return l }
    const ready = part('What you asked for'); lacks = parts.length ? [] : part('Nothing ready for')
    readyOut = ready.length ? ['Ready for it (k is the `kit.Kit`, l the `kit.Level`, h the `kit.Hero`):', ...ready.slice(0, parts.length ? 1 : 3).map(l => cut(l, 420))] : []
  } catch (e) { if (!e.refusal) throw e }

  // 4. What the engine has: only what a word of the wish names, or a setting of the degree that this game reaches. A call that shares letters alone is left out.
  // A setting that this game reaches comes before everything that is only found: it is the line to write.
  const sets = degrees.flatMap(d => d.sets.slice(0, 2)), deps = new Set(['kit', ...[...(files.length ? (() => { try { return readFileSync(join(dir, 'package.blood'), 'utf8') } catch { return '' } })() : '').matchAll(/Dep \{ name: "(\w+)"/g)].map(m => m[1])])
  const answered = parts.length > 0 && !open.size, hits = !answered && (words.length || sets.length) ? found([...words, ...sets].join(' '), 8) : []
  const engine = hits.map(h => {
    const t = h.field ? h.of : h.kind === 'struct' ? h : undefined, way = t && fields.length ? reach(fields, `${t.pkg}.${t.name}`, me) : undefined, line = told(h), own = stems((h.field ? `${h.of.name} ${h.field.name}` : h.name)), thing = want.some(w => own.has(w)), degree = sets.some(w => own.has(stem(w)))
    const mine = !h.field && t ? t.fields.filter(f => f.pub && f.name && [...stems(f.name)].some(w => want.includes(w) || sets.map(stem).includes(w))).slice(0, 4).map(f => `${way}.${f.name}${f.def !== undefined && f.def.length < 16 ? ' = ' + f.def : ''}`) : []
    return { thing, degree, struct: !h.field, owner: t ? `${t.pkg}.${t.name}` : '', keep: way ? thing : thing && deps.has((h.field ? h.of : h).pkg), way, text: `  ${cut(line, 190)}${way ? `\n      in this game: ${mine.length ? mine.join(' · ') : way + (h.field ? '.' + h.field.name : '')}` : ''}` }
  }).filter(r => r.keep)
  // One type is told once: its field that was asked for, not the type again with all its fields of that degree.
  const both = engine.filter(r => r.way && r.thing && r.degree), reached = (both.length ? both : engine.filter(r => r.way)).filter((r, i, l) => !(r.struct && l.some(o => o !== r && o.owner === r.owner))).slice(0, 2), others = reached.length && degrees.length || readyOut.length || parts.length ? [] : engine.filter(r => !r.way).slice(0, 3)
  const set = reached.length ? [`${degrees.length ? 'A setting of the engine that this game reaches' : 'Of the engine, as this game holds it'}${[...open].find(d => d.more) ? ' (' + [...open].find(d => d.more).more + ')' : ''}:`, ...reached.map(r => r.text)] : []
  // A part that holds no number for what was asked stands behind the setting that does.
  const partly = told_.filter(x => typeof x === 'string' || x.always || !set.length).map(x => x.how ?? x)
  out.push(...(unmet && set.length ? [...set, ...partly] : [...partly, ...set]))
  out.push(...readyOut)
  // 5. Where the words stand in the game: its own lines first, each once, the code before the scene. A word of degree is never looked for alone.
  // A word that no part has answered counts first: `spin` in "the coins should spin faster".
  const free = words.filter(w => !parts.some(p => p.said.has(w))).map(stem), lines = []; for (const r of rows) { if (shown.has(r.at)) continue; const has = stems(r.l), n = want.filter(w => has.has(w)).length; if (n) lines.push({ ...r, n, free: parts.length > 0 && free.some(w => has.has(w)) }) }
  lines.sort((a, b) => a.test - b.test || b.free - a.free || b.own - a.own || b.n - a.n); const most = parts.length || reached.length ? 2 : 6, some = lines.slice(0, most)
  if (some.length) out.push(parts.length ? 'Your words stand here as well:' : 'Where your words stand in the game:', ...some.map(show), ...(lines.length > most ? [`  and ${lines.length - most} more lines: grep -n "${words[0]}" games/${name}/*.blood`] : []))
  else if (!parts.length && words.length) out.push(`None of these words stands in the game's files yet: ${words.join(', ')}.${main && lines.length === 0 ? ` Read ${short(main)} whole: it is short.` : ''}`)

  if (others.length) out.push('In the engine:', ...others.map(r => r.text), '  One of them in full: bones api NAME')
  if (lacks.length) out.push('Nothing ready for:', ...lacks.slice(0, 2))
  out.push(`Then: bones check ${name} after every edit · a test for the new rule in ${files.map(short).find(f => /_tests\.blood$/.test(f)) ?? `a new file ${name}_tests.blood`}, bones test ${name} · bones screenshot ${name} --play "…" to see it · bones playtest ${name}`)
  return out.join('\n')
}
/// Hour and weather: where this game sets them, and the line that makes what was asked for. A look is one word for sun, air, weather and grading.
function sky(here, said, rows, show) {
  const looks = listed('look'), look = said.map(w => looks.includes(w) ? w : meant('look', w)).find(Boolean), out = [], scene = rows.find(r => r.scene)?.file
  const has = here.find(r => r.scene && /^sky\b.*\blook=/.test(r.l)), sun = here.find(r => r.scene && /^sun\b/.test(r.l)), desc = here.find(r => r.code && /\blook\s*:\s*"/.test(r.l))
  if (here.length) out.push('Hour and weather of this game:', ...here.slice(0, 3).map(show)); else out.push('This game sets no hour and no weather: it has the fair day that every game begins with.')
  if (look) out.push(has ? `  write \`look=${look}\` in that \`sky\` line.` : desc ? `  write \`look: "${look}"\` there.` : sun ? `  write \`sky look=${look}\` in place of that \`sun\` line: a look is sun, air and weather in one word, and a \`sun\` line beside it counts more than the look.` : `  add \`sky look=${look}\` below an \`entity\` of ${scene ? 'assets/' + scene.replace(/^assets\//, '') : 'the scene'} (\`entity air\` on a line of its own will do), or \`look: "${look}"\` to the \`kit.KitDesc { … }\`.`)
  out.push(`  Looks: ${looks.join(' ')}.${look ? '' : ' One of them after `sky look=` in the scene is hour, weather and light together.'}`)
  return out
}
