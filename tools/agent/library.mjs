// The shared library: models, materials, decals, effects, sounds and tunes as small text files under library/, found by words, looked at and copied into games.
// library/words/KIND.txt holds what people say about each ("name | words | one line"); library/index.json and the pictures are made from it and the files.
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, basename, dirname, relative } from 'node:path'
import { ROOT, Refusal, exec, inside, output, rel, game } from './core.mjs'
import { build } from './build.mjs'
import { program, saving } from './make.mjs'
import { choiceFile } from './style.mjs'
import { load, save, sheet, encode } from './png.mjs'
import { KINDS, kindOf, find } from './search.mjs'
export { KINDS, find }

const HOME = join(ROOT, 'library'), INDEX = join(HOME, 'index.json')
const file = (kind, name) => join(HOME, kind, name + KINDS[kind].end), thumb = (kind, name) => join(HOME, 'thumbs', kind, name + '.png')
const title = n => { const t = n.replaceAll('_', ' '); return t[0].toUpperCase() + t.slice(1) }

/// What people wrote about each entry of a kind: { name: { words, about, view } }. `view` is "MOMENT PIXELS" for pictures of effects.
export function written(kind) {
  const out = {}
  for (const l of readFileSync(join(HOME, 'words', kind + '.txt'), 'utf8').split('\n')) { if (!l.trim() || l[0] === '#') continue; const [name, words, about, view] = l.split('|').map(s => s.trim()); if (!about) throw new Refusal(`library/words/${kind}.txt: "${l.slice(0, 60)}" is not "name | words | one line"`); out[name] = { words: words.split(/\s+/), about, view } }
  return out
}
export const index = () => { try { return JSON.parse(readFileSync(INDEX, 'utf8')).entries } catch { throw new Refusal('library/index.json is missing or damaged', 'make it with: bones assets index') } }

const facts = e => [e.size && (Array.isArray(e.size) ? `${e.size.join(' x ')} m` : `${e.size} m ${e.kind === 'decals' ? 'wide' : 'a tile'}`), e.triangles && `${e.triangles} triangles`, e.seconds && `${e.seconds} s`, e.loops && 'loops'].filter(Boolean).join(', ')
const line = e => `${KINDS[e.kind].one} ${e.name}: ${e.about} (${facts(e)})`
/// The entry of that name; `sound blast_small` where two kinds share one.
function named(text) {
  const all = index(), w = text.trim().split(/[\s/]+/), kind = w.length > 1 ? kindOf(w[0].toLowerCase()) : undefined, name = w.at(-1).replace(/\.(txt|mat|vfx|sfx|tune)$/, ''), l = all.filter(e => e.name === name && (!kind || e.kind === kind))
  if (!l.length) { const near = find(all, name).slice(0, 5).map(h => h.entry.name); throw new Refusal(`the library has no "${text}"`, near.length ? `did you mean ${near.join(', ')}? Or search: bones assets search WORDS` : 'search with: bones assets search WORDS') }
  if (l.length > 1) throw new Refusal(`"${name}" is ${l.map(e => `${e.kind === 'effects' ? 'an' : 'a'} ${KINDS[e.kind].one}`).join(' and ')}`, `say which: "${KINDS[l[0].kind].one} ${name}"`); return l[0]
}
/// A model recipe and the files that its lines `use` name, each once: a bare word is another model of the library.
export function usedBy(f, home = HOME, seen = []) {
  if (seen.includes(f)) return seen; seen.push(f)
  for (const m of readFileSync(f, 'utf8').matchAll(/^use\s+(?:"([^"]+)"|'([^']+)'|(\S+))/gm)) {
    const n = m[1] ?? m[2] ?? m[3], bare = /^[\w-]+$/.test(n), at = [join(dirname(f), bare || !/\.\w+$/.test(n) ? n + '.txt' : n), ...bare ? [join(home, 'models', n + '.txt')] : []].find(p => existsSync(p) && !relative(home, p).startsWith('..'))
    if (!at) throw new Refusal(`${rel(f)} uses ${n}, and there is no such file in the library`); usedBy(at, home, seen)
  }
  return seen
}
/// How a game uses a copied entry, in a scene file and in code.
const advice = e => { const f = e.name + KINDS[e.kind].end; return {
  models: `scene file:\n  entity ${e.name} at=0,0,0\n    model file=${f}\nas a mesh for other programs: bones model export ${e.name} --save build/${e.name}.glb`,
  materials: `scene file, on an entity with a mesh or terrain:\n    material file=${f}\nin code: paint.material(baker.bake(mat.compile(text, [], 1)?, 1024, .Fine, 0), false)`,
  decals: `scene file:\n  entity ${e.name} at=0,0,0\n    decal file=${f}\nin code: let d = baker.decal(mut frame, mat.compile(text, [], 1)?, 512), then frame.decals.add(gfx.Decal { at: place, facing: away_from_the_surface, ..d })`,
  effects: e.loops ? `scene file:\n    effect name=${e.name} file=${f}` : `scene file, so that the game knows it:\n    effect name=${e.name} file=${f} play=no\nthen in code: k.burst("${e.name}", pos)`,
  sounds: e.loops ? `scene file:\n    sound file=${f} range=20` : `scene file, so that the game knows it:\n    sound name=${e.name} file=${f} loop=no\nthen in code: k.hear("${e.name}") or k.hear_at("${e.name}", pos)`,
  tunes: `scene file, and it plays:\n    sound name=${e.name} file=${f} loop=no\nthen in code: k.layer("NAME", true) for a layer it has, k.intensity(0.8); its text says which`
}[e.kind] }

/// The art style that a model names, so that its picture follows a change there.
const styleOf = (kind, name) => { const m = kind === 'models' && /^style\b[^#\n]*?\bart=([a-z0-9-]+)/m.exec(readFileSync(file(kind, name), 'utf8')), f = m && join(HOME, 'styles', m[1] + '.style'); return f && existsSync(f) ? readFileSync(f) : '' }
/// What an entry was drawn from, in twelve letters: another one, and `index` draws it anew.
export const hashOf = (kind, name, view = '') => createHash('sha256').update(readFileSync(file(kind, name))).update(view).update(styleOf(kind, name)).digest('hex').slice(0, 12)

const shot = (ctx, name, out) => out ? output(out, '.png') : ctx.session.path('shots', `assets-${name}-${Date.now().toString(36)}-${process.pid.toString(36)}.png`)
const number = (re, t, what) => { const m = re.exec(t); if (!m) throw new Refusal(`${what} cannot be measured`, `the tool said:\n${t.slice(-600)}`); return m }
/// Draws one entry and measures it. Effects go through `effects` below, several at a time.
const DRAW = {
  models: async (ctx, name, to) => { const r = await program(ctx, 'model_demo', ['thumb', file('models', name), to, '192', `--choice=${choiceFile(ctx, {})}`]), m = number(/size (\S+) (\S+) (\S+) triangles (\d+)/, r.text, name); return { size: [+m[1], +m[2], +m[3]], triangles: +m[4] } },
  materials: async (ctx, name, to) => { const r = await program(ctx, 'studio', ['mat', 'show', file('materials', name), '', to, '', '512', '192']); return { size: +number(/([\d.]+) m a tile/, r.text, name)[1] } },
  decals: async (ctx, name, to) => { const r = await program(ctx, 'studio', ['mat', 'show', file('decals', name), '', to, '', '384', 'decal']); return { size: +number(/([\d.]+) m a tile/, r.text, name)[1] } },
  sounds: async (ctx, name, to) => {
    const r = await program(ctx, 'studio', ['sound', 'render', file('sounds', name), to, '', '', '192']), text = readFileSync(file('sounds', name), 'utf8'), loops = /^sound .*\bloops\b/.test(text), bad = /^ *((?:CLICKS|CLIPPING|SILENT):.*)$/m.exec(r.text)
    if (bad) throw new Refusal(`sound ${name}: ${bad[1]}`, `mend library/sounds/${name}.sfx`); return { seconds: loops ? +number(/ seconds ([\d.]+)/, text, name)[1] : +number(/: ([\d.]+) s,/, r.text, name)[1], ...(loops ? { loops } : {}) }
  },
  tunes: async (ctx, name, to) => { const r = await program(ctx, 'studio', ['sound', 'render', file('tunes', name), to, '', '', '192']), m = number(/ bpm, (?:([\d.]+) s once, then )?([\d.]+) s( a round)?/, r.text, name); return { seconds: Math.round(+(m[1] ?? 0) + +m[2]), ...(m[3] ? { loops: true } : {}) } }
}
/// The third frame and four moments of up to four effects come as one picture: the most telling square of each is cut out.
async function effects(ctx, names) {
  const about = written('effects'), r = await program(ctx, 'vfx_demo', [], { BONES_HEADLESS: '1', BONES_SIZE: '480x270', BONES_LAZY: '1', VFX_DO: 'gallery', VFX: names.map(n => file('effects', n)).join(',') }), all = r.made.find(f => f.endsWith('vfx_gallery.png')); if (!all) throw new Refusal('the effects could not be drawn', r.text.slice(-800))
  const out = []; for (const [i, n] of names.entries()) {
    const [moment, side] = (about[n]?.view ?? '1 250').split(/\s+/).map(Number), text = readFileSync(file('effects', n), 'utf8'), loops = /^loop yes/m.test(text)
    const c = await program(ctx, 'studio', ['crop', all, thumb('effects', n), String(4 + 484 * (moment + 1) + 240 - side / 2), String(26 + 290 * i + Math.max(0, Math.min(270 - side, 150 - side / 2))), String(side), '192']); if (c.code) throw new Refusal(c.text); out.push({ seconds: +number(/^duration ([\d.]+)/m, text, n)[1], ...(loops ? { loops } : {}) })
  }
  rmSync(all, { force: true }); return out
}
/// Writes a picture of few colours again, a quarter smaller.
const squeeze = f => writeFileSync(f, encode(load(f), true))
/// Brings the index up to date: new and changed files are drawn and measured, at most three at a time.
async function reindex(ctx, only) {
  let old = []; try { old = index() } catch {}
  const before = new Map(old.map(e => [`${e.kind}/${e.name}`, e])), entries = [], work = []
  for (const kind of Object.keys(KINDS)) {
    const { end } = KINDS[kind], words = written(kind), names = readdirSync(join(HOME, kind)).filter(f => f.endsWith(end)).map(f => f.slice(0, -end.length)).sort(); mkdirSync(join(HOME, 'thumbs', kind), { recursive: true })
    for (const n of names) if (!words[n]) throw new Refusal(`library/words/${kind}.txt says nothing about ${n}`, `add a line "${n} | words people may use | one line about it"`)
    for (const n of Object.keys(words)) if (!names.includes(n)) throw new Refusal(`library/words/${kind}.txt speaks of ${n}, and there is no library/${kind}/${n}${end}`)
    for (const name of names) {
      const w = words[name], hash = hashOf(kind, name, w.view), was = before.get(`${kind}/${name}`), e = { name, kind, title: title(name), words: w.words, about: w.about, hash }; entries.push(e)
      for (const k of ['size', 'triangles', 'seconds', 'loops']) if (was?.[k] !== undefined) e[k] = was[k]
      if (was?.hash !== hash || !existsSync(thumb(kind, name))) { if (!only || only === kind) work.push(e); else if (was) e.hash = was.hash; else entries.pop() }
    }
  }
  const jobs = [], fx = work.filter(e => e.kind === 'effects'); for (const e of work) if (e.kind !== 'effects') jobs.push([e]); for (let i = 0; i < fx.length; i += 4) jobs.push(fx.slice(i, i + 4))
  // One build each before three processes use the programs.
  if (jobs.length) { if (work.some(e => e.kind === 'models')) await build(ctx, 'model_demo', false); if (work.some(e => e.kind !== 'models')) await build(ctx, 'studio', false); if (fx.length) await build(ctx, 'vfx_demo', false) }
  let done = 0, gpu = Promise.resolve(); const wrong = []
  const one = async l => {
    try { if (l[0].kind === 'effects') { const turn = gpu.then(() => effects(ctx, l.map(e => e.name))); gpu = turn.catch(() => {}); (await turn).forEach((m, i) => Object.assign(l[i], m)) } else Object.assign(l[0], await DRAW[l[0].kind](ctx, l[0].name, thumb(l[0].kind, l[0].name))); for (const e of l) squeeze(thumb(e.kind, e.name)) } catch (e) { if (!e.refusal) throw e; if (ctx.signal?.aborted) throw e; wrong.push(e.message); for (const x of l) entries.splice(entries.indexOf(x), 1) }
    done += l.length; ctx.progress?.(`${done} of ${work.length} drawn`)
  }
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await one(jobs.shift()) }))
  for (const kind of Object.keys(KINDS)) {
    const dir = join(HOME, 'thumbs', kind), l = entries.filter(e => e.kind === kind); for (const f of readdirSync(dir)) if (!l.some(e => e.name + '.png' === f)) rmSync(join(dir, f))
    if (l.length && (work.some(e => e.kind === kind) || !existsSync(dir + '.png'))) { await program(ctx, 'studio', ['sheet', dir + '.png', '10', '112', ...l.map(e => thumb(kind, e.name))]); squeeze(dir + '.png') }
  }
  writeFileSync(INDEX, `{ "about": "Made by: bones assets index. Edit library/words/ and the files instead.",\n  "entries": [\n${entries.map(e => '    ' + JSON.stringify(e)).join(',\n')}\n  ] }\n`)
  return { ok: !wrong.length, text: [`${entries.length} entries: ${Object.keys(KINDS).map(k => `${entries.filter(e => e.kind === k).length} ${k}`).join(', ')}; ${work.length} drawn anew`, ...wrong].join('\n') }
}
/// Model files in and out, by the program behind tools/assets.sh. Runs in the workspace, where its cache is.
async function shelf(ctx, args, to) {
  const r = await exec(await build(ctx, 'assets_tool', false), args, ctx); return { ok: r.code === 0, text: [r.all.trim().replaceAll(ROOT + '/', '').slice(0, 16000), r.code === 0 && to && `saved ${rel(to)}`].filter(Boolean).join('\n') }
}
const there = (p, what) => { const f = inside(p, ROOT, what); if (!existsSync(f)) throw new Refusal(`there is no ${what} ${p}`, 'check the path; it counts from the workspace'); return f }

export const LIBRARY = {
  assets: {
    about: 'The shared library of ready models, materials, decals (marks laid onto surfaces), effects, sounds and tunes: search it with plain words before you make something new, show one, use one in a game, sheet of a whole kind, index (after adding files). Also for model files: check (file and shape: holes, inside out, flicker, size), info, convert, texture (compress), pack.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: ['search', 'show', 'use', 'sheet', 'index', 'check', 'info', 'convert', 'texture', 'pack'], about: 'what to do' },
      what: { type: 'string', pos: 1, rest: true, about: 'search: words such as "something to sit on" or "rain sound"; show: a name; use: a name and a game; sheet and index: models, materials, decals, effects, sounds or tunes; check, info, convert: a model file (.fbx, .glb, .gltf, .obj, .stl, .ply) or motion capture (.bvh); pack: a folder; texture: a model or picture, then bc (desktops), astc (phones, Apple) or etc2 (older phones), and for a picture that is no colour its kind: normal, data or mask, for a model the largest side of its maps: 2048, 1024 or 512' },
      say: { type: 'string', about: 'for search: the words, instead of what' }, save: { type: 'string', about: 'for convert (.glb .fbx .obj .stl .ply), texture (.ktx2 for a picture, .glb for a model) and pack (.pack): the file to write, under games/NAME/assets/, library/ or build/' }, out: { type: 'string', about: 'PNG file under build/ for the picture of search' }
    },
    run: async (ctx, a) => {
      const w = (a.what ?? (a.do === 'search' ? a.say : undefined) ?? '').trim(), must = about => { if (!w) throw new Refusal(`"${a.do}" needs what: ${about}`) }
      switch (a.do) {
        case 'search': {
          must('words'); const hits = find(index(), w).slice(0, 12); if (!hits.length) return { ok: false, text: `nothing in the library fits "${w}"\nDo: try other words, or make it: bones model guide, bones mat show "${w}", bones sound render "${w}", bones vfx describe --say "${w}"` }
          const out = shot(ctx, 'search', a.out), seen = hits.filter(h => existsSync(thumb(h.entry.kind, h.entry.name))); if (seen.length) save(out, sheet(seen.map(h => load(thumb(h.entry.kind, h.entry.name))), seen.map(h => h.entry.name.replaceAll('_', ' ')), 192))
          return { text: [...hits.map(h => line(h.entry)), `take one: bones assets use NAME GAME`, seen.length && rel(out)].filter(Boolean).join('\n'), images: seen.length ? [out] : [] }
        }
        case 'show': { must('a name from the library'); const e = named(w), t = thumb(e.kind, e.name); return { text: [line(e), `words: ${e.words.join(', ')}`, rel(file(e.kind, e.name)), advice(e), rel(t)].join('\n'), images: existsSync(t) ? [t] : [] } }
        case 'use': {
          must('a name from the library and a game, such as "barrel my_game"'); const l = w.split(/\s+/); if (l.length < 2) throw new Refusal('"use" needs a name and a game', `write: bones assets use ${w} GAME`); const g = game(l.pop()), e = named(l.join(' '))
          // What a recipe uses comes along, to the same places beside it.
          const from = file(e.kind, e.name), all = (e.kind === 'models' ? usedBy(from) : [from]).map(f => { const to = join(ROOT, 'games', g, 'assets', e.kind === 'models' ? relative(dirname(from), f) : basename(f)), have = existsSync(to); inside(to, join(ROOT, 'games', g, 'assets'), 'file to copy'); return { f, to, have, same: have && readFileSync(to).equals(readFileSync(f)) } })
          for (const { to, have, same } of all) if (have && !same) throw new Refusal(`${rel(to)} exists and differs from the library's`, 'it was changed for this game: keep it, or delete it first')
          for (const { f, to, same } of all) { mkdirSync(dirname(to), { recursive: true }); if (!same) copyFileSync(f, to) }
          return { text: `${all.map(({ to, same }) => `${same ? 'already there' : 'copied'}: ${rel(to)}`).join('\n')}\n${advice(e)}` }
        }
        case 'sheet': { const k = kindOf(w.toLowerCase()); if (!k) throw new Refusal(`"${w}" is not a kind`, `pick one of: ${Object.keys(KINDS).join(', ')}`); const f = join(HOME, 'thumbs', k + '.png'); if (!existsSync(f)) throw new Refusal(`there is no ${rel(f)} yet`, 'make it with: bones assets index'); return { text: `${index().filter(e => e.kind === k).map(e => e.name).join(', ')}\n${rel(f)}`, images: [f] } }
        case 'index': { const k = w ? kindOf(w.toLowerCase()) : undefined; if (w && !k) throw new Refusal(`"${w}" is not a kind`, `pick one of: ${Object.keys(KINDS).join(', ')}, or none for all`); return reindex(ctx, k) }
        case 'check': must('model files'); return shelf(ctx, ['check', ...w.split(/\s+/).map(f => there(f, 'file'))])
        case 'info': must('a model file'); return shelf(ctx, ['info', there(w, 'file')])
        case 'convert': { must('a model file'); if (!a.save) throw new Refusal('"convert" needs save: the file to write'); const f = there(w, 'file'), to = saving(a.save, '.glb', '.fbx', '.obj', '.stl', '.ply'); return shelf(ctx, ['convert', f, to], to) }
        case 'texture': { must('a model or picture and a family, such as "rock.glb bc"'); if (!a.save) throw new Refusal('"texture" needs save: the file to write'); const l = w.split(/\s+/), f = there(l[0], 'file'), to = saving(a.save, '.ktx2', '.glb'); return shelf(ctx, ['texture', f, to, l[1] ?? 'bc', ...l.slice(2, 3)], to) }
        case 'pack': { must('a folder'); if (!a.save) throw new Refusal('"pack" needs save: the .pack file to write'); const f = there(w, 'folder'), to = saving(a.save, '.pack'); return shelf(ctx, ['pack', f, to], to) }
      }
    }
  }
}
