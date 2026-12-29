// The creation loops: models, materials, sounds, effects, land, towns, scenes and films. Every one is used the same way:
// bones TOOL ACTION WHAT, with --say for words, --save for the file to keep and --out for the picture.
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, copyFileSync, renameSync, statSync, realpathSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, dirname, basename, relative } from 'node:path'
import { ROOT, Refusal, exec, sleep, inside, ours, output, rel, game, slashed, bare, lock } from './core.mjs'
import { build, native, inNode, inPage } from './build.mjs'
import { blocksOf } from './organ.mjs'
import { STYLE, choiceFile } from './style.mjs'
import { doubts, shapes, sizes } from './scale.mjs'
import { start, forget, wholeLog, reason } from './link.mjs'
import { driver, NO_DRIVER } from '../browser.mjs'; import { files } from '../files.mjs'

const LIB = { model: ['models', '.txt'], sculpt: ['sculpts', '.txt'], vfx: ['effects', '.vfx'], mat: ['materials', '.mat'], sound: ['sounds', '.sfx'], tune: ['tunes', '.tune'] }
const act = (choices, about) => ({ type: 'string', pos: 0, required: true, choices, about })
const what = about => ({ type: 'string', pos: 1, about })
const SAY = { type: 'string', about: 'what you want, in words' }
const SAVE = { type: 'string', about: 'a file in games/NAME/assets/, library/ or build/' }
const OUT = { type: 'string', about: 'a PNG under build/' }
const need = (a, k, about) => { if (a[k] === undefined || a[k].trim() === '') throw new Refusal(`"${a.do}" needs ${k}: ${about}`); return a[k] }

/// Where an assistant may keep things: assets of games, the shared library, build/.
export function saving(p, ...ends) {
  const f = inside(p, ROOT, 'file to save'), r = rel(f)
  if (!/^(build\/|library\/|games\/[^/]+\/assets\/)/.test(ours(f) && r)) throw new Refusal(`"${p}" is not a place for assets`, 'use games/NAME/assets/FILE, library/… or build/FILE')
  if (!ends.some(e => f.endsWith(e))) throw new Refusal(`"${p}" must end in ${ends.join(' or ')}`)
  mkdirSync(dirname(f), { recursive: true }); return f
}
/// The file meant by a path or by a name from the shared library; undefined when it is neither.
export function source(kind, w) {
  if (!w) return undefined; const [dir, end] = LIB[kind] ?? []
  if (/[/\\]/.test(w) || end && w.endsWith(end)) { const f = inside(w, ROOT, 'file'); if (!existsSync(f) || !statSync(f).isFile()) throw new Refusal(`there is no file ${w}`, 'check the path; it counts from the workspace'); return f }
  const f = dir && /^[\w-]+$/.test(w) && join(ROOT, 'library', dir, w + end); return f && existsSync(f) ? f : undefined
}
/// Runs a program of ours in a fresh folder of the session, so that sessions never share files. Returns { code, text, made }. The one that draws screens writes only where it is told,
/// and stands in the workspace: from there it finds the letters of the themes, engine/ui/packs, as a game does.
export async function program(ctx, g, args = [], env = {}, timeout = 300000) {
  if (inPage(g)) return paged(ctx, g, env, timeout)
  native(g)
  const exe = await build(ctx, g, false), dir = join(ctx.session.dir, 'work', `${g}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`); mkdirSync(join(dir, 'build'), { recursive: true })
  const clean = Object.fromEntries(Object.keys(process.env).filter(k => /^(BONES_|VFX)/.test(k)).map(k => [k, undefined])), assets = join(ROOT, 'games', g, 'assets')
  const [run, ...first] = inNode(g) ? [process.execPath, join(ROOT, 'tools/node/run.mjs'), exe] : [exe]
  const r = await exec(run, [...first, ...args.map(slashed)], { ...ctx, cwd: g === 'ui_tool' ? ROOT : dir, timeout, env: { ...clean, ...(existsSync(assets) ? { BONES_ASSETS: assets } : {}), ...env } })
  const made = readdirSync(join(dir, 'build')).map(f => join(dir, 'build', f))
  // Pictures move to where all pictures of a session are; the rest of the folder goes.
  const kept = made.map(f => { const to = ctx.session.path('shots', `${basename(dir)}-${basename(f)}`); copyFileSync(f, to); return to }); rmSync(dir, { recursive: true, force: true })
  return { code: r.code, text: bare(r.all.trim()), made: kept, sig: r.sig }
}
/// The settings of `character` that name files: what it reads, where several stand with | between them, and what it writes.
const READS = ['RECIPE', 'FILE', 'MAP', 'LEARN', 'LEARN_MAP'], WRITES = ['OUT', 'EXPORT', 'KEEP']
/// The same for a program that draws, on Windows: in the browser build, as all that is played there. What it reads is laid down for the page, with what lies near a model and is named in it.
export async function paged(ctx, g, env, timeout) {
  if (!driver()) throw new Refusal(...NO_DRIVER)
  const web = await build({ ...ctx, quick: true }, g, true), at = join(ctx.session.dir, 'work', `${g}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), given = [], set = { ...env }; let run
  const lay = (from, to) => { const f = join(at, to); mkdirSync(dirname(f), { recursive: true }); copyFileSync(from, f); given.push(`given/${to}`); return `given/${to}` }
  try {
    for (const k of READS) if (set[k]) set[k] = set[k].split('|').map((f, i) => {
      if (!f || !existsSync(f)) return f; const here = k + i, bytes = /\.(gltf|glb|fbx)$/i.test(f) && readFileSync(f)
      if (bytes) for (const n of files(dirname(f))) if (n !== f && bytes.includes(basename(n))) lay(n, `${here}/${relative(dirname(f), n).replaceAll('\\', '/')}`)
      return lay(f, `${here}/${basename(f)}`) }).join('|')
    for (const k of WRITES) if (set[k]) set[k] = basename(set[k])
    delete set.BONES_SIZE; run = start(ctx.session, g, { web, size: env.BONES_SIZE, given: at, env: { ...set, GIVEN: given.join('|') } })
    const until = Date.now() + timeout, wants = WRITES.filter(k => env[k]), over = () => /^done$/m.test(wholeLog(run.r)), wrong = () => /^wrong\t/m.test(wholeLog(run.r)), broken = () => /^page error|^blood (trap|failure)/m.test(wholeLog(run.r)), there = k => existsSync(join(run.r.save, set[k]))
    while (!wrong() && !(over() && wants.every(there))) {
      if (ctx.signal?.aborted) break
      if (broken() || run.code !== undefined || Date.now() > until) throw new Refusal(`${g} stopped in the browser${!broken() && run.code === undefined ? ` after ${timeout / 1000} s without an answer` : ''}`, `it said:\n${reason(run.r)}`)
      await sleep(50)
    }
    for (const k of wants) if (there(k)) copyFileSync(join(run.r.save, set[k]), env[k])
    return { code: 0, text: bare(wholeLog(run.r).replace(/^done$\n?/m, '').trim()), made: [], sig: null }
  } finally { if (run) forget(run.r); rmSync(at, { recursive: true, force: true }) }
}
const shot = (ctx, name, out) => out ? output(out, '.png') : ctx.session.path('shots', `${name}-${Date.now().toString(36)}-${process.pid.toString(36)}.png`)
const pngs = l => l.filter(f => f.endsWith('.png') && existsSync(f))
/// So long may an answer be. Every kind of block with all its fields is 17,000 letters.
const LONG = 24000
/// The answer of a tool: its words, then the files.
/// One line of a scene for each block: what a maker copies. The program prints every field with its sentence; that is `scene blocks --name light`.
const BLOCK_LINES = {
  mesh: 'mesh box size=2,1,2 color=#c9835a glow=0', model: 'model file=barrel.txt', light: 'light power=20 range=8 kelvin=1900 offset=0,1.4,0', sun: 'sun azimuth=40 height=45', sky: 'sky look=golden_hour',
  body: 'body kind=dynamic mass=10', trigger: 'trigger event=gate size=2,2,2', spawn: 'spawn who=player', goal: 'goal name=exit', sound: 'sound say="crackling camp fire" range=20', effect: 'effect name=fire',
  vehicle: 'vehicle name="city car" color=#c23a2a', water: 'water size=100,100 waves=0.05', terrain: 'terrain size=130 relief=6 scale=30 flat=30 seed=11 color=#4f7049 second=#76734d', camera: 'camera target=0,1,0 fov=50',
  path: 'path points=1,30;0,9;-2,-1 width=1.6 of=stones', script: 'script lift to=6,0,0 period=5', material: 'material say="old mossy brick, wet"', cover: 'cover meadow', plants: 'plants kinds="oak 2, birch 2, bush 5" spacing=6 clear=26',
  style: 'style art=pencil line=3', vary: 'vary', decal: 'decal file=poster.mat lies=front size=0.8', building: 'building kind=inn style=timber', npc: 'npc who=baker-1 does=wander say="Good morning"',
  standee: 'standee coat=#b03030 hat=#303030', pickup: 'pickup what=coin worth=1'
}
/// What the fields alone do not tell, and a maker would otherwise ask for.
const BLOCK_NOTES = {
  mesh: 'It stands on the middle of its base and is solid. wedge rises towards -z, roof has its ridge along x, arch opens along z.',
  light: 'power: candle 1, hand lantern 8, torch 20, lamp on a post 120, street lamp 300. A mesh with glow in the same entity shows the lamp itself.',
  sky: 'look is hour and weather in one word. black=1 for a dark that is meant: then only lamps light.',
  sound: 'With loop=no and name= the game plays it: k.hear(name).', effect: 'With play=no the game plays it: k.burst(name, pos).',
  vehicle: 'name: city car, sports car, rally car, truck, off-road, bus, motorcycle.',
  plants: 'kinds: oak birch pine spruce palm willow cherry dead_tree bush fern reeds flowers maple acacia baobab cypress kapok banana bamboo cactus agave tussock heather mushroom, each with how often it comes.',
  decal: 'file: a .png of the game, or a ready one: bones assets use poster GAME. lies=front is upright, as a poster; floor lies flat.',
  building: 'kind: house inn smithy chapel tower castle. style: timber stone alpine mediterranean temple adobe sky nordic colonial brick. plan, of a castle: court ring wall gate double spur rotunda. People walk in.',
  npc: 'who: ranger explorer knight witch robot fox giant keeper · wayfarer wanderer rambler · baker-1 smith-7 child-3 folk-20 (any number).'
}
/// The blocks of a scene as a table: name, what it is, a line to copy, then every field as name=default with its choices, range and unit. `names` gives those blocks in full instead.
/// Said once and not again: fields that stand side by side and differ only in their names (`skin, eye, hair=color`), a block with the fields of another (`moon` as `planet`),
/// a line to copy that the first sentence already shows, a million as 1e6, a range that is every angle, and `number` where a range says as much: `haze=0..1` has no default.
export function blocksTable(text, names) {
  const parts = text.trimEnd().split(/\n(?=\S)/), want = (names ?? '').split(/[\s,]+/).filter(Boolean)
  if (want.length) { const hit = parts.filter(p => want.includes(p.split(':')[0])); if (!hit.length) throw new Refusal(`no block is called ${want.join(', ')}`, 'take one of: ' + parts.map(p => p.split(':')[0]).join(' ')); return hit.join('\n') + '\n' }
  const out = ['entity NAME at=x,y,z yaw=DEG tags=a,b     then its blocks below it, indented, one a line; several of one kind may stand there', 'prefab NAME … end, then `entity crate_2 of=NAME at=…` for every copy. // starts a comment. Metres, degrees, #rrggbb', '']
  const short = n => n.replace(/(?<!\d)(?<!\d\.)(-?)1(0{6,})(?!\d)(?!\.\d)/g, (_, sign, zeros) => `${sign}1e${zeros.length}`), seen = []
  for (const p of parts) {
    const [head, ...rows] = p.split('\n'), name = head.split(':')[0], about = head.slice(name.length + 1).trim().split(/(?<=[^.\s]{2}\.) /)[0].replace(/\.$/, '')
    const fields = rows.map(r => { const m = /^\s+(\S+) (\S+)(?: \[(\w+(?:\/\w+)?)\])?(?: (-?[\d.]+\.\.-?[\d.]+))?(?: (required))?(?: = (\S+))?/.exec(r); if (!m) return [r.trim(), '', '']; const [, f, type, unit, r0, must, def] = m, range = unit === 'deg' && /^-(180|360)\.\.\1$/.test(r0) ? undefined : r0, choice = type.includes('|'), is = def ?? (choice || range && /^(number|int)$/.test(type) ? '' : must ? type.toUpperCase() : type); return [f, `=${is}${choice ? `(${type})` : ''}${range ? `${is || choice ? ' ' : ''}${short(range)}` : ''}${unit ? ` ${unit}` : ''}`, `=${is}`] })
    out.push(`${name}: ${about}${BLOCK_LINES[name] && !about.includes(BLOCK_LINES[name]) ? `   e.g. ${BLOCK_LINES[name]}` : ''}`)
    // A block that has the fields of an earlier one says so, and how its own differ.
    const like = fields.length >= 8 && seen.find(s => s.fields.length === fields.length && s.fields.every((f, i) => f[0] === fields[i][0]))
    if (like) { const own = fields.filter((f, i) => f[1] !== like.fields[i][1]).map(f => f[0] + f[2]); out.push(`  fields as ${like.name}${own.length ? ', but ' + own.join(' · ') : ''}`) }
    else {
      const told = []; for (const [f, is] of fields) { const last = told.at(-1); if (is && last?.is === is) last.names.push(f); else told.push({ names: [f], is }) }
      let l = ''; for (const f of told.map(t => t.names.join(', ') + t.is)) { if (l && l.length + f.length > 150) { out.push('  ' + l); l = f } else l += (l ? ' · ' : '') + f } if (l) out.push('  ' + l)
    }
    seen.push({ name, fields }); if (BLOCK_NOTES[name]) out.push('  ' + BLOCK_NOTES[name])
  }
  out.push('', 'This is every block and field; name=default, choices in brackets; a, b=x: both are so; deg without a range: any angle. What one block\'s fields mean, in sentences: bones scene blocks --name light,decal')
  return out.join('\n') + '\n'
}
function answer(r, images = [], saved) {
  if (r.sig) throw new Refusal(`the tool crashed (${r.sig})`, `it said:\n${r.text.slice(-2000)}`)
  const pics = pngs(images); return { ok: r.code === 0, text: [r.text.length > LONG ? `${r.text.slice(0, LONG)}\n… cut here: ${r.text.length - LONG} more letters. Ask for less at once` : r.text, saved && existsSync(saved) && `saved ${rel(saved)}`, ...pics.map(rel)].filter(Boolean).join('\n'), images: pics.slice(0, 4) }
}
const HEADLESS = { BONES_HEADLESS: '1' }
/// One picture of a program that draws with the GPU.
async function filmed(ctx, g, env, out, frames = 30, size = '1280x720') {
  const r = await program(ctx, g, [], { ...HEADLESS, BONES_SIZE: size, BONES_FRAMES: String(frames), BONES_SHOT: out, BONES_LAZY: '1', ...env }); if (/\[bones gpu\]/.test(r.text)) r.code = 1; return r
}
/// Runs `work(folder)` with a fresh folder of the session, and when it went well moves all files it left there to `to`. A file that
/// is there under its name is whole, whatever happens on the way.
async function settled(ctx, to, work) {
  const dir = join(ctx.session.dir, 'work', `set-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`); mkdirSync(dir, { recursive: true })
  const part = f => join(to, `.${f}.part`), files = []
  try {
    const r = await work(dir); if (r.sig || r.code) return { r, files: [] }
    files.push(...readdirSync(dir).sort()); mkdirSync(to, { recursive: true })
    for (const f of files) copyFileSync(join(dir, f), part(f)); for (const f of files) renameSync(part(f), join(to, f)); return { r, files }
  } finally { for (const f of files) rmSync(part(f), { force: true }); rmSync(dir, { recursive: true, force: true }) }
}
/// The file of `--variants FILE`.
function listOf(w, guide) { const f = inside(w, ROOT, 'list of variants'); if (!existsSync(f) || !statSync(f).isFile()) throw new Refusal(`there is no file ${w}`, `write a list, one variant a line: NAME key=value …   (${guide})`); return f }
/// Programs that read what a recipe names stay inside the project.
const home = () => ({ BONES_PROJECT: realpathSync(ROOT) })
/// `--variants FILE` of a model: one static sheet of pictures, a folder of .glb files, or a check of all. Several views, or a base in
/// pixels, make a sheet of one model without a list.
async function modelVariants(ctx, a, recipes, set, styled) {
  if (!['view', 'export', 'check'].includes(a.do)) throw new Refusal(`"${a.do}" takes no --variants`, 'view makes a sheet of pictures of them, export a .glb file of each, check says which are sound')
  if (a.list) throw new Refusal('--list is for one file', 'bones model export FILE.glb --list')
  if (recipes.length !== 1) throw new Refusal('a list of variants belongs to one recipe', 'name one recipe file or library name')
  const f = recipes[0], from = a.variants === undefined ? '' : listOf(a.variants, 'bones model guide variants')
  const go = (...x) => program(ctx, 'studio', ['model', ...x], home(), 1200000)
  if (a.do === 'check') { if (a.lods) throw new Refusal('check --variants tells no levels of detail', 'bones model check RECIPE --with "…" --lods "…" tells the cost of one'); return answer(await go('checks', f, from, '', set.join(' '), styled())) }
  if (a.do === 'view') {
    const to = a.save === undefined ? '' : saving(a.save, '.png'), table = a.out === undefined && (to && a.base === undefined) ? '' : shot(ctx, 'model-table', a.out)
    const more = [a.transparent ? 'clear' : '', a.fit === 'each' ? 'each' : '', a.base === undefined ? '' : `base=${a.base}`, table ? `table=${table}` : ''].filter(Boolean)
    const work = d => go('variants', f, from, d ? join(d, basename(to)) : '', set.join(' '), a.view ?? '35 18', String(a.zoom ?? 1), a.size ?? '', ...more, styled(to || undefined))
    const r = to ? (await settled(ctx, dirname(to), work)).r : await work('')
    return r.code || r.sig ? answer(r) : answer(r, [table, to].filter(Boolean), to || undefined)
  }
  const to = inside(need(a, 'save', 'the folder for the files, one NAME.glb for each variant'), ROOT, 'folder'), out = shot(ctx, 'model-export', a.out); ours(to)
  if (/\.\w+$/.test(to) || existsSync(to) && !statSync(to).isDirectory()) throw new Refusal(`"${a.save}" is not a folder`, 'export with --variants writes many files; give a folder such as games/NAME/assets/figures')
  if (!/^(build|library|games\/[^/]+\/assets)\/./.test(rel(to))) throw new Refusal(`"${a.save}" is not a place for assets`, 'use games/NAME/assets/FOLDER, library/… or build/FOLDER')
  const levels = shares(a.lods), { r, files } = await settled(ctx, to, d => go('exports', f, from, d, set.join(' '), levels.join(','), side(a), out, ...(a.light ? ['--light'] : []), ...(a.joined ? ['--joined'] : []), ...how(a), styled(join(to, 'one.glb'))))
  if (r.code || r.sig) return answer(r)
  const old = readdirSync(to).filter(x => x.endsWith('.glb') && !files.includes(x)); r.text += `\nsaved ${files.length} files in ${rel(to)}${old.length ? `\nnote: also there, but not in the list: ${old.slice(0, 20).join(', ')}` : ''}`
  return answer(r, [out])
}
/// How an export bakes and joins, besides --light and --joined.
function how(a) {
  if (a.most !== undefined && !(Number.isInteger(a.most) && a.most > 0)) throw new Refusal(`--most ${a.most} is no number of triangles`, 'write a whole number, such as --most 20000')
  if (a['no-maps'] && a.atlas) throw new Refusal('--no-maps and --atlas are opposites', 'an atlas is a map')
  return [...a.unturned ? ['--unturned'] : [], ...a.for ? ['--web'] : [], ...a['no-maps'] ? ['--bare'] : [], ...['parts', 'shade', 'most'].filter(k => a[k] !== undefined).map(k => `--${k}=${a[k]}`)]
}
const SIDES = [256, 512, 1024, 2048, 4096]
/// The side of the one texture of an export, `fit` for the smallest that is sharp, or nothing without one.
function side(a) {
  if (a.map !== undefined && !a.atlas) throw new Refusal('--map is the side of the one texture of --atlas', 'bones model export RECIPE --atlas --map 512 --save build/x.glb')
  if (a.map !== undefined && !SIDES.includes(a.map)) throw new Refusal(`--map ${a.map} is no size for a map`, `one of ${SIDES.join(', ')}`)
  return a.atlas ? String(a.map ?? (a.for ? 'fit' : 1024)) : ''
}
/// "1,0.4,0.15" as numbers.
const shares = t => { const l = (t ?? '').split(',').filter(x => x.trim()).map(Number); if (l.some(x => !(x > 0 && x <= 1)) || l.length > 8) throw new Refusal(`"${t}" are not shares of triangles`, 'write up to eight numbers from 1 down, such as "1,0.4,0.15,0.05"'); return l }
/// The one page to begin with, as `guide` without a topic prints it: read from the source, so that nothing has to be built before the first word is written.
/// A tool with such a page is `paged`: its description names the page first.
export function page(kind) {
  const t = /^const GUIDE_CARD: str = """\n([\s\S]*?)^"""/m.exec(readFileSync(join(ROOT, 'engine', kind === 'sprite' ? 'draw' : kind, 'guide.blood'), 'utf8'))[1].trim(); return kind === 'model' ? `${t}\n${sizes}` : t
}
const list = kind => { const [dir, end] = LIB[kind], d = join(ROOT, 'library', dir); return existsSync(d) ? readdirSync(d).filter(f => f.endsWith(end)).map(f => f.slice(0, -end.length)).sort() : [] }

/// `name=value` words; quotes hold spaces, as in label="No. 4".
const settings = t => (t ?? '').match(/(?:[^\s"']+|"[^"]*"|'[^']*'|["'])+/g) ?? []
/// A file named after its settings: `crest_{value}.glb` with value=3 is crest_3.glb. What is not set has the recipe's own value.
async function namedBy(go, f, set, save) {
  if (!/\{\w+\}/.test(save ?? '')) return save
  const r = await go('params', f, ...set); if (r.code || r.sig) throw new Refusal(r.text)
  const all = Object.fromEntries(r.text.trim().split('\n').map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^(["'])(.*)\1$/, '$2')]))
  return save.replace(/\{(\w+)\}/g, (_, k) => { if (!(k in all)) throw new Refusal(`"${save}" names {${k}}, and the recipe has no parameter ${k}`, `it has: ${Object.keys(all).join(', ')}`); return all[k].replace(/[^\w.-]+/g, '_').replace(/^\.+/, '') })
}

/// Undo for files a tool rewrites: what they were, newest last. Kept with the session.
const History = {
  file: (s, f) => s.path('undo', createHash('sha1').update(f).digest('hex').slice(0, 16) + '.json'),
  read(s, f) { try { return JSON.parse(readFileSync(this.file(s, f), 'utf8')) } catch { return { done: [], undone: [] } } },
  write(s, f, after, note) { const h = this.read(s, f), before = readFileSync(f, 'utf8'); h.done.push({ before, after, note }); h.done = h.done.slice(-100); h.undone = []; this.keep(s, f, h); writeFileSync(f, after) },
  keep(s, f, h) { const to = this.file(s, f); writeFileSync(`${to}.part`, JSON.stringify(h)); renameSync(`${to}.part`, to) },
  step(s, f, back) {
    const h = this.read(s, f), from = back ? h.done : h.undone, to = back ? h.undone : h.done, e = from.pop(); if (!e) throw new Refusal(`nothing to ${back ? 'undo' : 'redo'} in ${rel(f)}`)
    // As it shall be already: an edit or an undo was cut short between the file and its history.
    const now = readFileSync(f, 'utf8'); if (now !== e.after && now !== e.before) throw new Refusal(`${rel(f)} was changed by somebody else since, so it is not touched`, 'edit it again, or restore it with git')
    writeFileSync(f, back ? e.before : e.after); to.push(e); this.keep(s, f, h); return e.note
  }
}

/// A scene file as folder and name, the way `scene_view` takes them.
const staged = f => ({ SCENES: slashed(dirname(f)), SCENE: basename(f, '.scene') })
const sceneOf = w => { const f = w && !/[/\\]/.test(w) && !w.endsWith('.scene') ? firstScene(w) : inside(w ?? '', ROOT, 'scene'); if (!f || !existsSync(f)) throw new Refusal(`there is no scene ${w}`, 'give a .scene file, or a game that has one in its assets'); if (!f.endsWith('.scene')) throw new Refusal(`${w} is not a .scene file`); return f }
export const scenesOf = g => { const d = join(ROOT, 'games', g, 'assets'); return existsSync(d) ? readdirSync(d, { recursive: true }).filter(f => f.endsWith('.scene')).map(f => join(d, f)).sort() : [] }
const firstScene = g => scenesOf(game(g))[0]
const vec = (s, n) => { const v = s.split(',').map(Number); if (v.length !== n || v.some(x => !Number.isFinite(x))) throw new Refusal(`"${s}" is not ${n} numbers with commas`); return v }

/// Whether a game has a maker of its own that can be looked at: `pub fn survey_of(n: u64) -> survey.World`.
const makerOf = g => readdirSync(join(ROOT, 'games', g)).some(f => f.endsWith('.blood') && /^pub fn survey_of\(/m.test(readFileSync(join(ROOT, 'games', g, f), 'utf8')))
/// Looks at the seeds of a game's own maker: a small program round it, which is taken away again.
const surveyed = (ctx, g, args) => lock(`survey-${g}`, async () => {
  const name = `survey_of_${g}`.slice(0, 40), dir = join(ROOT, 'games', name), put = (f, t) => writeFileSync(join(dir, f), t); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir)
  try {
    put('package.blood', `Package {\n    name: "${name}"\n    entry: "${name}.main"\n    caps: [.Scheduler, .Fs, .Env, .Stdio, .Clock]\n    deps: [Dep { name: "${g}", caps: [.Scheduler, .Fs], allow_ffi: true }, Dep { name: "world_tool", caps: [.Scheduler, .Fs, .Env, .Stdio, .Clock] }, Dep { name: "survey", caps: [.Scheduler] }]\n}\n`)
    put(`main.blood`, `namespace ${name}\n\nfn main() -> u8 {\n    provide { std.sys.Host, std.tasks.PoolTasks } {\n        try { let _ = world_tool.run("${g}", std.os.args(), { _, some => for s in mut some { provide { std.tasks.Tasks.Deterministic } { s.look(${g}.survey_of(s.seed)) } } })? } catch { world_tool.Failed { why } => {\n            std.sys.Stdio.eprintln("error: $why")\n            return 1\n        } }\n        0\n    }\n}\n`)
    return await program(ctx, name, args)
  } finally { rmSync(dir, { recursive: true, force: true }) }
}, { signal: ctx.signal })

/// The demo shows hills when a recipe is wrong; here that is a failure.
const checkedLand = r => { if (/^(mistake: )?terrain: /m.test(r.text)) r.code ||= 1; return r }

/// The 2D art of a game: what is played or drawn as a whole, not the pictures those files name.
const artOf = (g, rest) => {
  const d = join(ROOT, 'games', g, 'assets'), f = existsSync(d) ? readdirSync(d, { recursive: true }).filter(f => /\.(aseprite|ase|clips|atlas|tmx|tmj|gif)$/.test(f)).sort().map(f => join(d, f)) : []
  if (!f.length && !rest) throw new Refusal(`games/${g}/assets has no 2D art`, 'put .aseprite, .clips, .tmx or .gif files there, or name a file: bones sprite show FILE'); return f
}
/// What else lies there and may be broken: the pictures, sheets and tile sets that those name, and what the game reads itself.
const restOf = g => { const d = join(ROOT, 'games', g, 'assets'); return /^[\w-]+$/.test(g) && existsSync(d) ? readdirSync(d, { recursive: true }).filter(f => /\.(png|jpe?g|webp|bmp|qoi|json|tsx|tsj|ldtk)$/i.test(f)).sort().map(f => join(d, f)) : [] }

export const MAKE = {
  model: {
    about: 'Models from text recipes: look (turntable and report; with lods also what each part costs), view, check, sheet, compare, print, params (what can be set), export (.glb or .obj: each part a node with its name and pivot; several recipes into one .glb, a kit), atlas, lods, list, guide.', paged: true,
    args: { do: act(['look', 'view', 'check', 'sheet', 'compare', 'print', 'params', 'export', 'atlas', 'lods', 'list', 'guide'], 'what to do'), what: what('recipe file or library name; look and view: also a finished .glb; check, sheet, export: several with commas, in export as parts of one .glb, with --atlas on one set of maps; guide: topics such as shapes,changes, or nothing for the first page'), with: { type: 'string', about: 'parameters of the recipe: "height=2 wood=dark"; in check and sheet for every file' }, long: { type: 'boolean', about: 'look, check, sheet: every place of every fault, and the sound recipes too; export --list: every node' }, style: STYLE, ink: { type: 'string', about: 'view: as ink on flat colour, "steps=2 line=3 inner=1.5" (widths in pixels), or "paper": soft layers without lines; "": the usual; see guide ink' }, view: { type: 'string', about: 'view, compare: "yaw pitch" in degrees, or front, back, left, right, top, above (like a map, north up); view also several, with names if you like: "35 11; map=35 54"' }, zoom: { type: 'number', about: 'for view' }, transparent: { type: 'boolean', about: 'look, view: the model alone as RGBA, without ground, backdrop and shadow; in look also without names and facts' }, draft: { type: 'boolean', about: 'look, view: a rougher picture in a quarter of the time' }, large: { type: 'boolean', about: 'look: 1680 pixels wide, not 1120' }, clip: { type: 'string', about: 'look, view: a clip and seconds in it: "open 0.8"; without seconds look shows twelve moments, view the middle' }, cut: { type: 'string', about: 'look, view: cut open across x, y or z, in the middle or at "y=0.4" (metres): what is hollow, how thick walls are' }, variants: { type: 'string', about: 'view, export, check: a text file, one variant a line, NAME key=value …: view makes one sheet (--save FILE.png), export NAME.glb of each (--save FOLDER); see guide variants' }, size: { type: 'string', about: 'view: pixels of a side, default 1000; with several variants or views also 200x300, default 256' }, base: { type: 'number', about: 'several variants or views: pixels across the widest base, 38 for a piece on a board; the picture is as large as needed' }, fit: { type: 'string', choices: ['all', 'each'], about: 'several variants or views: all (default): one scale and ground line; each: every picture fits its model' }, ref: { type: 'string', about: 'compare: the reference, a PNG' }, lods: { type: 'string', about: 'look, check, lods, export: the share of triangles of each level of detail: "1,0.4,0.15,0.05"; export puts all into one .glb' }, for: { type: 'string', choices: ['web'], about: 'export .glb: for a page: as --light, pictures as JPEG or PNG, whichever is smaller; says what it weighs and takes on the graphics card' }, atlas: { type: 'boolean', about: 'export .glb: one texture and one material for all' }, map: { type: 'number', about: 'export --atlas: texels a side, 256 to 4096; default 1024, with --for web the smallest that is sharp' }, 'no-maps': { type: 'boolean', about: 'export .glb: no pictures, each material is one colour: for a kit that the game paints itself' }, joined: { type: 'boolean', about: 'export .glb: parts that do not move share one mesh for each material: fewer to draw, but no node, name or pivot for each' }, parts: { type: 'string', about: 'export .glb: as --joined, but these parts and groups, "lid,handle", stay nodes, with all that rides on them' }, shade: { type: 'string', choices: ['corners', 'none'], about: 'export .glb: corners: baked shade without more triangles for it; none: no baked shade' }, unturned: { type: 'boolean', about: 'export .glb: faces -Z as the recipe does, not +Z as glTF files and what Bones loads' }, most: { type: 'number', about: 'export .glb: at most so many triangles; a shape that has more by itself is refused, with what to do' }, list: { type: 'boolean', about: 'export: print the nodes with pivots and materials, of a .glb too; without --save nothing is written' }, light: { type: 'boolean', about: 'export .glb: few bytes, for a file that a game ships: shade from fewer rays, textures of 128 pixels, rounded normals' }, save: { ...SAVE, about: `${SAVE.about}; .glb or .obj for export, .png for look, view, sheet and lods` }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'list') return { text: list('model').join(', ') || 'the library has no models yet' }
      if (a.do === 'guide') return a.what?.trim() ? answer(await program(ctx, 'model_demo', ['guide', a.what]).then(r => { if (/\bshapes\b/.test(a.what)) r.text += '\n' + sizes; return r })) : { text: page('model') }
      if (a.do === 'export' && a.list && /\.glb$/i.test(a.what ?? '')) {
        const file = inside(a.what, ROOT, 'model file'); if (!existsSync(file)) throw new Refusal(`there is no file ${a.what}`, 'name a .glb file, or a recipe')
        return answer(await program(ctx, 'model_demo', ['nodes', file, ...a.long ? ['all'] : []]))
      }
      const files = need(a, 'what', 'a recipe file or a library name').split(',').map(w => source('model', w.trim()) ?? (() => { throw new Refusal(`there is no model "${w.trim()}"`, `write a recipe (bones model guide) or pick one of: ${list('model').join(', ')}`) })()), f = files[0], set = settings(a.with), out = shot(ctx, `model-${a.do}`, a.out)
      if (a.transparent && a.do !== 'look' && a.do !== 'view') throw new Refusal(`"${a.do}" makes no transparent picture`, 'use bones model look or view with --transparent')
      const only = ['list', 'joined', 'parts', 'shade', 'unturned', 'most', 'for', 'map', 'no-maps'].find(k => a[k] !== undefined && a[k] !== false); if (only && a.do !== 'export') throw new Refusal(`"${a.do}" takes no --${only}`, 'bones model export NAME --list')
      // Said and passed over would be worse than an error: the caller looks for a file that is not there.
      if (a.save !== undefined && !['look', 'view', 'sheet', 'lods', 'export'].includes(a.do)) throw new Refusal(`"${a.do}" keeps no file`, 'bones model view RECIPE --save FILE.png keeps a picture, bones model export RECIPE --save FILE.glb the model')
      const more = ['light', 'joined', 'list'].filter(k => a[k]).map(k => `--${k}`).concat(how(a)), atlas = side(a)
      const styled = (save, recipe = f) => `--choice=${choiceFile(ctx, { recipe, save, style: a.style })}`
      const many = a.variants !== undefined || a.do === 'view' && (a.base !== undefined || /[;=]/.test(a.view ?? ''))
      if (a.large && a.do !== 'look') throw new Refusal(`"${a.do}" has no --large`, 'use bones model look with --large, or view with --size')
      if (a.draft && (a.do !== 'look' && a.do !== 'view' || many)) throw new Refusal(many ? 'pictures of several variants or views are small; they have no draft' : `"${a.do}" makes no draft`, 'use bones model look or view with --draft, one picture at a time')
      if (a.ink !== undefined && (a.do !== 'view' || many)) throw new Refusal(a.do === 'view' ? 'pictures of several variants or views take no --ink' : `"${a.do}" does not draw in ink`, 'use bones model view with --ink, one picture at a time, or an art style for all: --style comic-ink')
      if (a.clip !== undefined && (a.do !== 'look' && a.do !== 'view' || many)) throw new Refusal(many ? 'pictures of several variants or views show the model at rest' : `"${a.do}" shows no moment of a clip`, 'use bones model look or view with --clip "NAME SECONDS", one picture at a time')
      if (a.cut !== undefined && (a.do !== 'look' && a.do !== 'view' || many)) throw new Refusal(many ? 'pictures of several variants or views show the model whole' : `"${a.do}" cuts nothing open`, 'use bones model look or view with --cut x, --cut y or --cut z=0.4, one picture at a time')
      if (many) return modelVariants(ctx, a, files, set, styled)
      if (a.base !== undefined || a.fit !== undefined || a.size !== undefined && a.do !== 'view') throw new Refusal('--base and --fit are for pictures of several variants or views, --size for view', 'bones model view RECIPE --variants LIST, or --view "35 11; 35 54"')
      if (a.size !== undefined && !(/^\d+$/.test(a.size) && +a.size >= 16 && +a.size <= 4096)) throw new Refusal(`"${a.size}" is no size for a picture`, 'one picture is square: give its side in pixels, 16 to 4096, such as --size 512')
      // The tools show the whole model beside the coarser ones anyway.
      const levels = shares(a.lods), at = levels.some(x => x < 1) ? [`--lods=${levels.filter(x => x < 1).slice(0, 7).join(',')}`] : []
      const go = (...x) => program(ctx, 'model_demo', /^(print|params|check|sheet)$/.test(x[0]) ? x : [...x, styled(x[0] === 'obj' ? x[2] : keep)], home()), clear = [...a.transparent ? ['--transparent'] : [], ...a.draft ? ['--draft'] : [], ...a.large ? ['--large'] : [], ...a.clip ? [`--clip=${a.clip}`] : [], ...a.cut ? [`--cut=${a.cut}`] : []], long = a.long ? ['--long'] : [], each = files.flatMap(x => [styled(undefined, x), x])
      const keep = a.save !== undefined && a.do !== 'export' ? saving(a.save, '.png') : undefined
      /// A picture, and what `--save` keeps of it: whole under its name, whatever happens on the way.
      const drawn = r => {
        if (!keep || r.code || r.sig) return answer(r, [out])
        const part = join(dirname(keep), `.${basename(keep)}.part`); copyFileSync(out, part); renameSync(part, keep); return answer(r, [...a.out === undefined ? [] : [out], keep], keep)
      }
      /// Sizes that were most likely meant otherwise. They need the place of every part, which the .obj has.
      const sizesOf = async f => { if (!shapes(readFileSync(f, 'utf8')).length) return []; const o = ctx.session.path('work', `sizes-${process.pid}-${Math.random().toString(36).slice(2, 8)}.obj`); try { await program(ctx, 'model_demo', ['obj', f, o, ...set, styled(undefined, f)], home()); return existsSync(o) ? doubts(f, o) : [] } finally { rmSync(o, { force: true }) } }
      const hinted = (r, l, name) => { if (l.length) r.text += (name ? `\n${name}` : '') + '\n' + l.join('\n'); return r }
      switch (a.do) {
        case 'check': {
          const all = async () => { const l = []; for (const f of files) l.push(await sizesOf(f)); return l }, [r, l] = await Promise.all([go('check', ...each, ...set, ...at, ...long), all()])
          files.forEach((f, i) => hinted(r, l[i], files.length > 1 && rel(f))); return answer(r)
        }
        case 'sheet': return drawn(await go('sheet', out, ...each, ...set, ...long))
        case 'print': if (set.length) throw new Refusal('print shows the recipe as it is written, without --with', 'see the model with these settings: bones model look'); return answer(await go('print', f))
        case 'params': return answer(await go('params', f, ...set))
        case 'view': return drawn(await go('view', f, out, a.view ?? '35 18', String(a.zoom ?? 1), ...clear, ...a.size ? [`--size=${a.size}`] : [], ...a.ink !== undefined ? ['--ink', a.ink] : [], ...set))
        case 'atlas': return answer(await go('atlas', f, out, ...set), [out, out.replace('.png', '_model.png')])
        case 'lods': return drawn(await go('lods', f, out, ...set, ...at))
        case 'compare': return answer(await go('compare', f, inside(need(a, 'ref', 'the picture it should look like'), ROOT, 'ref'), a.view ?? 'auto', ...set))
        case 'export': {
          const all = files.join(','); if (files.length > 1 && (a.parts || a.most)) throw new Refusal(`--${a.parts ? 'parts' : 'most'} is for one recipe`, 'leave it out, or export one after another')
          if (a.list && a.save === undefined) return answer(await program(ctx, 'model_demo', ['export', all, '', set.join(' '), levels.join(','), atlas, '', ...more, styled()], home()))
          const to = saving(await namedBy(go, f, set, need(a, 'save', 'the file to write, .glb or .obj; {size} in it stands for the value of the parameter size')), '.glb', '.obj'); if (to.endsWith('.obj')) { if (a.lods || a.atlas || more.length || files.length > 1) throw new Refusal('several recipes in one file, levels of detail, atlases, --for, --no-maps, --light, --joined, --parts, --shade, --unturned, --most and --list need a .glb file'); return answer(await go('obj', f, to, ...set), [], to) }
          return answer(await program(ctx, 'model_demo', ['export', all, to, set.join(' '), levels.join(','), atlas, out, ...more, styled(to)], home()), [out], to)
        }
        default: { const [r, l] = await Promise.all([go('look', f, out, ...clear, ...set, ...at, ...long), sizesOf(f)]); return drawn(hinted(r, l)) }
      }
    }
  },
  sculpt: {
    about: 'Finely detailed figures, ships, buildings and rocks from a text of parts and plates, with painted maps and a skeleton: guide (one page), look (eight pictures and what is wrong), export (.glb), list (examples). For everyday things take model.',
    args: {
      do: act(['guide', 'look', 'export', 'list'], 'what to do'), what: what('a text file or an example; for guide a word such as groove, or words for all; for look also a .glb, and several with commas: one sheet, a row each'),
      view: { type: 'string', about: 'look: the finished thing as a reference picture sees it, without a search for faults: yaw:pitch in degrees, "35:30;0:45", or front, top; yaw 0 is the front, 90 its right side' },
      fov: { type: 'number', about: 'look: the lens of the reference, degrees from lower to upper edge, default 22; a phone has 40 to 55' }, beside: { type: 'string', about: 'look: the reference picture to draw beside it, or one for each view, with commas' },
      fit: { type: 'string', choices: ['all', 'each'], about: 'look: several things: all (default): on one scale; each: as large as it fits' }, size: { type: 'string', about: 'look --view: pixels of one picture, 640 or 960x540' },
      with: { type: 'string', about: 'a state of the text, or numbers for its `param` lines: "wreck tilt=4"; look --view: several with ; between them, a row each' }, at: { type: 'string', about: 'look: one part, close' }, clip: { type: 'string', about: 'look: the stance to show, or a moment of a clip, "attack 0.5"' }, face: { type: 'string', about: 'look: the face of a head that moves, also of a .glb: a feeling or a sound (happy, angry, laugh, blink, talk, ah …), several with commas, or all; one alone comes from three sides' }, near: { type: 'number', about: 'look --face: how near, 1 the whole head, 2 half of it' }, fine: { type: 'boolean', about: 'look: as exported; slower' },
      piece: { type: 'string', about: 'export: only the piece of a line `wear`; several with commas or `all`: a file each, with {piece} in the name of --save' }, for: { type: 'string', choices: ['web'], about: 'export: for a page: one mesh, maps packed harder and no larger than is sharp; says what it weighs and takes on the graphics card' }, shapes: { type: 'boolean', about: 'export: the face also as shapes under the usual names (jawOpen, eyeBlinkLeft …) for other programs; 1 to 3 MB more. Bones needs none' }, exact: { type: 'boolean', about: 'export: maps as PNG, to paint on; else JPEG' }, map: { type: 'number', about: 'texels a side, 256 to 4096; export 2048, with --for web 1024 or less; look 1024, with 512 in half the time' },
      most: { type: 'number', about: 'triangles at most, default 20000' }, save: { ...SAVE, about: 'export: a .glb under build/, library/ or games/NAME/assets/' }, out: OUT
    },
    run: async (ctx, a) => {
      if (a.do === 'list') return { text: list('sculpt').join(', ') }
      if (a.do === 'guide') return a.what?.trim() ? answer(await program(ctx, 'studio', ['sculpt', 'words', a.what === 'words' ? '' : a.what])) : { text: page('sculpt') }
      const one = w => { const f = source('sculpt', w); if (!f) throw new Refusal(`there is no text ${w}`, `write one (bones sculpt guide), or begin from one of: ${list('sculpt').join(', ')}`); return f }
      const all = need(a, 'what', 'a text file or an example').split(',').map(w => w.trim()).filter(Boolean).map(one), f = all[0]
      if (a.do === 'export' && (all.length > 1 || f.endsWith('.glb'))) throw new Refusal('export takes one text', 'bones sculpt export FILE --save build/x.glb')
      for (const k of ['at', 'clip', 'face', 'near', 'fine', 'view', 'fov', 'beside', 'fit', 'size']) if (a[k] !== undefined && a.do !== 'look') throw new Refusal(`"${a.do}" takes no --${k}`, 'bones sculpt look FILE --at PART')
      for (const k of ['save', 'piece', 'exact', 'for', 'shapes']) if (a[k] !== undefined && a.do !== 'export') throw new Refusal(`"${a.do}" takes no --${k}`, k === 'piece' ? 'bones sculpt export FILE --piece helmet --save build/helmet.glb' : 'bones sculpt export FILE --save build/x.glb')
      if (a.map !== undefined && !SIDES.includes(a.map)) throw new Refusal(`--map ${a.map} is no size for a map`, `one of ${SIDES.join(', ')}`)
      if (a.for && a.exact) throw new Refusal('--exact and --for web are opposites', 'maps to paint on are PNG, those for a page are packed')
      if (a.most !== undefined && !(Number.isInteger(a.most) && a.most >= 100 && a.most <= 200000)) throw new Refusal(`--most ${a.most} is no number of triangles`, 'a whole number from 100 to 200000')
      const most = String(a.most ?? 20000)
      if (a.do === 'export') { const to = saving(need(a, 'save', 'the file to write, such as build/x.glb'), '.glb'); const r = await program(ctx, 'studio', ['sculpt', 'make', f, to, String(a.map ?? (a.for ? 0 : 2048)), most, a.piece ?? '', a.exact ? 'exact' : a.for ?? '', a.with ?? '', a.shapes ? 'shapes' : ''], home(), 1200000); r.text = r.text.replace(/^== (\S+)$/gm, (_, p) => `== ${p}: ${rel(to.replace('{piece}', p))}`); return answer(r, [], to) }
      if (a.fov !== undefined && !(a.fov >= 1 && a.fov <= 120)) throw new Refusal(`--fov ${a.fov} is no lens`, 'degrees from 1 to 120; a photo from some way off has 20 to 30')
      if (a.size !== undefined && !/^\d{2,4}(x\d{2,4})?$/.test(a.size)) throw new Refusal(`--size ${a.size} is no size of a picture`, '640 or 960x540')
      const out = shot(ctx, 'sculpt', a.out), map = String(a.map ?? (a.fine ? 2048 : 1024)), seen = ['view', 'fov', 'beside', 'fit', 'size'].some(k => a[k] !== undefined) || all.length > 1 || f.endsWith('.glb') || a.with?.includes(';')
      if (a.face !== undefined) {
        const other = ['at', 'view', 'fov', 'beside', 'fit', 'size'].find(k => a[k] !== undefined)
        if (other || all.length > 1) throw new Refusal(other ? `--face and --${other} do not go together` : '--face shows one thing', 'bones sculpt look FILE --face happy,talk,blink')
        if (a.near !== undefined && !(a.near >= 0.2 && a.near <= 6)) throw new Refusal(`--near ${a.near} is no distance`, '1 shows the whole head, 2 half of it')
        return answer(await program(ctx, 'studio', ['sculpt', 'face', f, out, map, most, a.clip ?? '', a.face.trim() || 'all', String(a.near ?? 1), a.with ?? ''], home(), 1200000), [out])
      }
      if (a.near !== undefined) throw new Refusal('--near goes with --face', 'bones sculpt look FILE --face happy --near 2')
      if (!seen) return answer(await program(ctx, 'studio', ['sculpt', 'look', f, out, map, most, a.clip ?? '', a.at ?? '', a.with ?? ''], home(), 1200000), [out])
      const refs = (a.beside ?? '').split(',').map(p => p.trim()).filter(Boolean).map(p => { const r = inside(p, ROOT, 'beside'); if (!existsSync(r)) throw new Refusal(`there is no picture ${p}`, 'its path counts from the workspace'); return r })
      return answer(await program(ctx, 'studio', ['sculpt', 'view', all.join(','), out, map, most, a.clip ?? '', a.at ?? '', a.view ?? '35:15;215:15', String(a.fov ?? 22), refs.join(','), a.fit ?? 'all', a.size ?? '', a.with ?? ''], home(), 1200000), [out])
    }
  },
  mat: {
    about: 'Materials made by the engine: list, show (ball, slab and textures of a name, a .mat file or words), refine (a name plus --say), print (the recipe), nodes (what recipes are made of).',
    args: { do: act(['list', 'show', 'refine', 'print', 'nodes'], 'what to do'), what: what('library name, .mat file, or words, "wet mossy cobblestone"; a node for nodes'), say: SAY, size: { type: 'number', about: 'texture pixels a side, default 256' }, save: { ...SAVE, about: SAVE.about + ', .mat' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'list' || a.do === 'nodes') { const r = await program(ctx, 'studio', ['mat', a.do, a.what ?? '']); if (a.do === 'list') r.text = r.text.split('\n').join(', '); return answer(r) }
      const w = need(a, 'what', 'a name, a .mat file or words'), f = source('mat', w) ?? w, say = a.do === 'refine' ? need(a, 'say', 'the change, such as "darker, more moss"') : a.say ?? ''
      if (a.do === 'print') return answer(await program(ctx, 'studio', ['mat', 'print', f, say]))
      const out = shot(ctx, 'mat', a.out), to = a.save && saving(a.save, '.mat'); return answer(await program(ctx, 'studio', ['mat', to ? 'save' : 'show', f, say, out, to ?? '', String(a.size ?? 256)]), [out], to)
    }
  },
  sprite: {
    about: 'Your own 2D art: show (every picture of a file, clip by clip, with its events; a map with what is solid), check (what is wrong with files, or with all art of a game, and what to do), pack (many files into one sheet), draw (a text recipe as a transparent picture, or as a sheet of named frames with its .json), guide. Reads .png .webp .jpg .gif .aseprite .json .atlas .clips, and maps as .tmx or .tmj.', paged: true,
    args: { do: act(['show', 'check', 'pack', 'draw', 'guide'], 'what to do'), what: what('the file; check and pack: several with commas; check: also a game; draw: a recipe; guide: topics such as shapes,looks, or nothing for the first page'), with: { type: 'string', about: 'how to cut it: "32x32 gap=1 margin=1 pivot=0.5,1", "only=LAYER", "without=LAYER", "split" (a set for every layer), "whole" (one picture), "static" (stills, no clips: ruby-1 and ruby-3 are two cards; pack takes the other words only with it); draw: params, colours and size of the recipe, "rank=7 ruby=#b01030 size=512"; check, for pixel art (other colours, lonely points, points of two sizes or between places): palette=NAME (or #14261e,#3c6446 or FILE.png), size=16x24, screen (a picture of the screen), pixels' }, style: STYLE, transparent: { type: 'boolean', about: 'draw: --out without the squares and names of the preview, as --save always is' }, draft: { type: 'boolean', about: 'draw: --out is a small preview, a quarter of the pixels' }, variants: { type: 'string', about: 'draw: a text file, one variant a line, NAME key=value …; all come into one static sheet, a recipe with frames as VARIANT-FRAME; see guide variants' }, save: { ...SAVE, about: 'pack and draw: the picture or sheet to write, a .png; its .json goes beside it' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'guide') return a.what?.trim() ? answer(await program(ctx, 'sprite_tool', ['guide', a.what])) : { text: page('sprite') }
      if (a.do === 'draw') {
        const w = need(a, 'what', 'a recipe file; bones sprite guide says how to write one'), f = source('sprite', /[/\\]/.test(w) ? w : './' + w), to = a.save && saving(a.save, '.png'), out = shot(ctx, 'draw', a.out)
        const list = a.variants === undefined ? [] : [`variants=${listOf(a.variants, 'bones sprite guide variants')}`]
        const r = await program(ctx, 'sprite_tool', ['draw', f, a.with ?? '', ...a.transparent ? ['bare'] : a.draft ? ['draft'] : [], ...list, `--choice=${choiceFile(ctx, { recipe: f, save: to, style: a.style })}`, `out=${out}`, ...to ? [`save=${to}`] : []], home()); return r.code ? answer(r) : answer(r, [out], to)
      }
      if (a.variants !== undefined) throw new Refusal(`"${a.do}" takes no --variants`, 'bones sprite draw RECIPE --variants LIST draws a recipe once for each variant')
      const w = need(a, 'what', 'a file such as games/NAME/assets/hero.aseprite'), art = w => /^[\w-]+$/.test(w) && existsSync(join(ROOT, 'games', w)) ? artOf(w, a.do === 'check') : [source('sprite', /[/\\]/.test(w) ? w : './' + w)]
      const files = w.split(',').flatMap(f => art(f.trim())); if (a.do === 'check') { const rest = w.split(',').flatMap(f => restOf(f.trim())); if (!files.length && !rest.length) throw new Refusal(`${w} has no 2D art in its assets`, 'put .aseprite, .clips, .tmx or .png files there'); return answer(await program(ctx, 'sprite_tool', ['check', ...a.with?.trim() ? [`with=${a.with.trim()}`] : [], ...files, ...rest.length ? ['--', ...rest] : []])) }
      if (a.do === 'pack') { const to = saving(need(a, 'save', 'the sheet to write, a .png'), '.png'); const r = await program(ctx, 'sprite_tool', ['pack', to, ...files, ...a.with?.trim() ? ['--', ...a.with.trim().split(/\s+/)] : []]); return r.code ? answer(r) : answer(r, [to], to) }
      if (files.length !== 1) throw new Refusal('show takes one file', 'one after another, or: bones sprite check A,B'); const out = shot(ctx, 'sprite', a.out); const r = await program(ctx, 'sprite_tool', ['show', files[0], out, ...(a.with ?? '').split(/\s+/).filter(Boolean)]); return answer(r, r.code ? [] : [out])
    }
  },
  style: {
    about: 'Art styles for drawings and models, small text files: list, show (the settings of one), sheet (a map, a card and a figure in each style, side by side), check (a .style file, or the styles.txt of a game), guide. A recipe takes one with `style art=NAME`.',
    args: { do: act(['list', 'show', 'sheet', 'check', 'guide'], 'what to do'), what: what('a style for show, also with settings: "comic-ink contour=2"; styles with commas for sheet; `looks` or `cameras` for list; files for check; a topic for guide'), game: { type: 'string', about: 'the game whose own styles count too' }, map: { type: 'string', about: 'sheet: your own drawing for the map' }, card: { type: 'string', about: 'sheet: your own drawing for the card' }, figure: { type: 'string', about: 'sheet: your own model recipe for the figure' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'guide') return answer(await program(ctx, 'style_tool', ['guide', a.what ?? '']))
      if (a.do === 'check') {
        const all = need(a, 'what', 'a .style file or the styles.txt of a game').split(',').map(f => source('', /[/\\]/.test(f.trim()) ? f.trim() : './' + f.trim())), list = all.find(f => !f.endsWith('.style'))
        return answer(await program(ctx, 'style_tool', ['check', ...all, ...list ? [`--choice=${choiceFile(ctx, { recipe: list, styles: true })}`] : []]))
      }
      const own = `--choice=${choiceFile(ctx, { game: a.game && game(a.game) })}`; if (a.do === 'list') return answer(await program(ctx, 'style_tool', ['list', ...a.what ? [a.what] : [], own]))
      if (a.do === 'show') return answer(await program(ctx, 'style_tool', ['show', need(a, 'what', 'a name; bones style list has them'), own]))
      const out = shot(ctx, 'styles', a.out), of = (k, f) => a[k] ? source('', /[/\\]/.test(a[k]) ? a[k] : './' + a[k]) : join(ROOT, 'library/styles/samples', f)
      const r = await program(ctx, 'style_tool', ['sheet', out, of('map', 'map.draw'), of('card', 'card.draw'), of('figure', 'figure.txt'), ...a.what ? [a.what] : [], own], home()); return r.code ? answer(r) : answer(r, [out])
    }
  },
  sound: {
    about: 'Sounds and tunes made by the engine: list, render (with report and spectrogram), print (the recipe, or what a tune is made of), level (measures how loud .tune files are and writes it into them; tells of .sfx files that stick out), analyse (a .wav, .qoa or .ogg file: loudness, length, clicks, silence, the seam of a loop), alike (how much sounds resemble each other), page (the .sfx and .tune files of a folder, to listen to and mark).',
    args: { do: act(['list', 'render', 'print', 'analyse', 'alike', 'level', 'page'], 'what to do'), what: what('preset, .sfx or .tune file, words, "heavy wooden door slams", or a sound file for analyse; several with commas for alike and level; a folder for page and level'), save: { ...SAVE, about: SAVE.about + ', .wav or .sfx; for page .html' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'list') { const r = await program(ctx, 'studio', ['sound', 'list']); r.text = r.text.split('\n').join(', '); return answer(r) }
      const w = need(a, 'what', 'a preset, a file or words')
      const known = s => source(/\.tune$/.test(s) ? 'tune' : 'sound', s) ?? source('tune', s), within = d => existsSync(d) && statSync(d).isDirectory() ? readdirSync(d).filter(f => /\.(sfx|tune)$/.test(f)).sort().map(f => join(d, f)) : []
      if (a.do === 'level') { const dir = within(inside(w, ROOT, 'folder')); return answer(await program(ctx, 'studio', ['sound', 'level', (dir.length ? dir : w.split(',').map(s => known(s.trim()) ?? (() => { throw new Refusal(`there is no sound or tune ${s.trim()}`, 'name a .tune or .sfx file, or a folder of them') })())).join(',')])) }
      if (a.do === 'alike') return answer(await program(ctx, 'studio', ['sound', 'alike', w.split(',').map(s => { const f = s.trim(); return /\.(wav|ogg|qoa)$/i.test(f) ? inside(f, ROOT, 'sound') : known(f) ?? f }).join(',')]))
      if (a.do === 'page') {
        const dir = inside(w, ROOT, 'folder'), list = within(dir)
        if (!list.length) throw new Refusal(`there is no .sfx or .tune file in ${w}`, 'name a folder, such as games/NAME/assets/sounds, library/sounds or library/tunes')
        const to = saving(a.save ?? `build/sounds/${basename(dir)}.html`, '.html'); return answer(await program(ctx, 'studio', ['sound', 'page', list.join(','), rel(dir), to]), [], to)
      }
      // The file to write stands behind --save; taken as words, `door.wav` would sound like anything.
      if (a.do !== 'analyse' && /^\S+\.(wav|ogg|mp3|qoa|flac|m4a)$/i.test(w)) throw new Refusal(`sound ${a.do} wants what is to be heard, not the name of a sound file: "${w}"`, existsSync(inside(w, ROOT, 'sound')) ? `bones sound analyse ${w} looks at that file; a new sound: bones sound render "heavy wooden door slams" --save build/door.wav` : `say it in words and give the file with --save: bones sound render "heavy wooden door slams" --save ${/\.wav$/i.test(w) ? /[/\\]/.test(w) ? w : 'build/' + w : 'build/door.wav'}`)
      const out = shot(ctx, 'sound', a.out)
      if (a.do === 'analyse') { const f = inside(w, ROOT, 'sound'); if (!existsSync(f)) throw new Refusal(`there is no file ${w}`); return answer(await program(ctx, 'studio', ['sound', 'analyse', f, out]), [out]) }
      const f = known(w) ?? w; if (a.do === 'print') return answer(await program(ctx, 'studio', ['sound', 'print', f]))
      const to = a.save && saving(a.save, '.wav', '.sfx'); return answer(await program(ctx, 'studio', ['sound', 'render', f, out, to?.endsWith('.wav') ? to : '', to?.endsWith('.sfx') ? to : '']), [out], to)
    }
  },
  vfx: {
    about: 'Particle effects: describe (--say "the boss lands", gives an effect and its review), refine (an effect plus --say), review (a sheet and what is wrong), gallery, faults (what is wrong with many), list (words it knows), print, compare and fit (against --ref pictures).',
    args: { do: act(['list', 'describe', 'refine', 'review', 'gallery', 'faults', 'print', 'frames', 'compare', 'fit'], 'what to do'), what: what('preset, library name or .vfx file; several with commas for review, gallery and faults'), say: SAY, game: { type: 'boolean', about: 'review: in a game, beside two people, by day and by moonlight' }, style: { type: 'string', about: 'review: the same in an art style, "cel" or "pencil line=3"' }, film: { type: 'string', about: 'review: three seconds as an .avi under build/, or 24 frames one by one as a .png' }, ref: { type: 'string', about: 'reference pictures: one contact sheet, or files with commas' }, times: { type: 'string', about: 'seconds of the reference frames, "0,0.1,0.4"' }, grid: { type: 'string', about: 'columns,rows of a contact sheet' }, tries: { type: 'number', about: 'for fit, default 300' }, save: { ...SAVE, about: SAVE.about + ', .vfx' }, out: OUT },
    run: async (ctx, a) => {
      const env = { ...HEADLESS, BONES_SIZE: '480x270', VFX_DO: a.do, BONES_LAZY: '1', VFX_SHELF: join(ROOT, 'library/effects') }, to = a.save && saving(a.save, '.vfx')
      if (a.do === 'describe') env.VFX_SAY = need(a, 'say', 'the effect in words'); else if (a.do !== 'list' && !(a.do === 'fit' && !a.what)) env.VFX = need(a, 'what', 'a preset, a library name or a .vfx file').split(',').map(w => source('vfx', w.trim()) ?? w.trim()).join(',')
      if (a.do === 'refine') env.VFX_SAY = need(a, 'say', 'the change in words'); if (a.do === 'compare' || a.do === 'fit') env.VFX_REF = need(a, 'ref', 'the reference pictures').split(',').map(f => inside(f.trim(), ROOT, 'ref')).join(',')
      if (a.times) env.VFX_TIMES = a.times; if (a.grid) env.VFX_GRID = a.grid; if (a.tries) env.VFX_TRIES = String(a.tries)
      if ((a.game || a.style || a.film) && a.do !== 'review') throw new Refusal('--game, --style and --film are for review', 'bones vfx review NAME --game')
      if (a.film) { const o = output(a.film, a.film.endsWith('.avi') ? '.avi' : '.png'); const r = await program(ctx, 'vfx_demo', [], { ...env, VFX_DO: 'film', VFX_OUT: o }, 600000); if (/^vfx: cannot/m.test(r.text)) r.code ||= 1; return answer(r, r.code ? [] : [o]) }
      // In a game: the effect as text, whatever it was, and the stage plays it.
      if (a.game || a.style) {
        const one = await program(ctx, 'vfx_demo', [], { ...env, VFX_DO: 'print', VFX: env.VFX.split(',')[0] }); if (one.code || !/^effect /m.test(one.text)) return answer({ ...one, code: 1 })
        const f = ctx.session.path('shots', `stage-${process.pid}-${Math.random().toString(36).slice(2, 8)}.vfx`), o = shot(ctx, 'vfx-game', a.out); writeFileSync(f, one.text.slice(one.text.search(/^effect /m)) + '\n')
        try { const r = await program(ctx, 'vfx_stage', [], { ...HEADLESS, BONES_SIZE: '960x540', BONES_FRAMES: '1500', BONES_LAZY: '1', VFX: f, VFX_OUT: o, ...(a.style ? { BONES_STYLE: a.style } : {}) }); r.text = r.text.split('\n').filter(l => !/^(level|theme) ?\w*:|^theme /.test(l)).join('\n'); return answer(r, [o]) } finally { rmSync(f, { force: true }) }
      }
      const r = await program(ctx, 'vfx_demo', [], env, 600000); if (/cannot|\[bones gpu\]/.test(r.text)) r.code ||= 1
      // The folder it wrote to is gone; the paths stand below.
      r.text = r.text.replace(/^wrote build\/.*\n?/gm, '')
      const made = r.made.find(f => f.endsWith('.vfx')); if (to) { if (made) copyFileSync(made, to); else if (a.do === 'print') writeFileSync(to, r.text + '\n') }
      const pic = r.made.findIndex(f => f.endsWith('.png')); if (a.out && pic >= 0) { const o = output(a.out, '.png'); copyFileSync(r.made[pic], o); r.made[pic] = o } return answer(r, r.made, to)
    }
  },
  terrain: {
    about: 'Land from words or a recipe: look (a picture), map (from above, with rivers and lakes), print (the recipe).',
    args: { do: act(['look', 'map', 'print'], 'what to do'), what: what('words, "alpine valley with a lake", or a recipe file'), camera: { type: 'string', about: 'eye and target, x,y,z,x,y,z in metres' }, save: { ...SAVE, about: SAVE.about + ', .land, for print' }, out: OUT },
    run: async (ctx, a) => {
      const w = need(a, 'what', 'words or a recipe file'), out = shot(ctx, 'terrain', a.out), env = /[/\\]/.test(w) ? { RECIPE: source('', w) } : { LAND: w }; if (a.camera) env.CAM = vec(a.camera, 6).join(',')
      if (a.do === 'look') return answer(checkedLand(await filmed(ctx, 'terrain_demo', env, out, 60)), [out])
      const r = await program(ctx, 'terrain_demo', [], { ...env, MAP: out, ...(a.do === 'print' ? { PRINT: '1' } : {}) }), to = a.save && saving(a.save, '.land'); checkedLand(r); if (to && !r.code) writeFileSync(to, r.text.split('\n').filter(l => !/^built |^cpu |^gpu /.test(l)).join('\n').trim() + '\n'); return answer(r, r.code ? [] : [out], r.code ? undefined : to)
    }
  },
  town: {
    about: 'Towns and villages from words: look (a picture). In scene files use the building block instead.',
    args: { do: act(['look'], 'what to do'), what: what('words: "timber river village with a chapel and a market"'), seed: { type: 'number', about: 'another town of the same kind' }, camera: { type: 'string', about: 'eye and target, x,y,z,x,y,z in metres' }, out: OUT },
    run: async (ctx, a) => { const out = shot(ctx, 'town', a.out), env = { RECIPE: need(a, 'what', 'the town in words') }; if (a.seed !== undefined) env.SEED = String(a.seed); if (a.camera) { const v = vec(a.camera, 6); env.EYE = v.slice(0, 3).join(','); env.AIM = v.slice(3).join(',') } return answer(await filmed(ctx, 'town_demo', env, out, 40), [out]) }
  },
  pieces: {
    about: 'Towns, castles, stations from pieces that fit together, written as text: guide (how to write a set), print (the sets harbour and station, to begin with), check (which side fits nothing, what is missing with the line to add, gaps in the shapes; builds and walks 40), sheet (a picture of all pieces with their sides named), look (what one seed builds), measure (times, and 800 changes as a player makes them).',
    args: { do: act(['guide', 'print', 'check', 'sheet', 'look', 'measure'], 'what to do'), what: what('harbour, station or a .pieces file'), seed: { type: 'number', about: 'look: another town of the same set' }, camera: { type: 'string', about: 'look: eye and target, x,y,z,x,y,z in metres' }, save: { ...SAVE, about: SAVE.about + ', .pieces, for print' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'guide') return { text: readFileSync(join(ROOT, 'engine/pieces/README.md'), 'utf8').trim() }
      const w = need(a, 'what', 'harbour, station or a .pieces file'), set = /^(harbour|station)$/.test(w) ? w : source('', /[/\\]/.test(w) ? w : `./${w}`)
      if (a.do === 'print') { const to = a.save && saving(a.save, '.pieces'), r = await program(ctx, 'pieces_tool', ['print', set]); if (to && !r.code) { writeFileSync(to, r.text + '\n'); r.text = '' } return answer(r, [], to) }
      if (a.do === 'check' || a.do === 'measure') return answer(await program(ctx, 'pieces_tool', [a.do, set]))
      const out = shot(ctx, 'pieces', a.out), env = { SET: set, ...(a.do === 'sheet' ? { SHEET: '1' } : {}) }; if (a.seed !== undefined) env.SEED = String(a.seed)
      if (a.camera) { const v = vec(a.camera, 6); env.EYE = v.slice(0, 3).join(' '); env.AIM = v.slice(3).join(' ') }
      const r = await filmed(ctx, 'pieces_tool', env, out, 40, a.do === 'sheet' ? '1600x1000' : undefined); if (/^fault|^cannot read/m.test(r.text)) r.code ||= 1; return answer(r, [out])
    }
  },
  level: {
    about: 'Levels for 2D games from a short text and a seed, seen from above (roguelike, dungeon, cave, farm, island) or from the side (platformer), each proved by playing it: guide (how to write one), new (a text to begin from), check (faults with line and closest word, then the first levels and what is dull about them), show (one level: letters with row and column, what stands where, what was left out, how it is won, and a picture with that way), many (many seeds: how long, how full, how different, which failed and why, what is dull and what to write instead).',
    args: { do: act(['guide', 'new', 'check', 'show', 'many'], 'what to do'), what: what('a .level file; for new: crypt cave farm isle ridge drawn'), seed: { type: 'string', about: 'show: a number or words, default 1' }, seeds: { type: 'number', about: 'many: how many, default 200' }, hero: { type: 'string', about: 'from the side: the numbers of your sprite.Feel and sprite.Walker, "speed=105 jump=52 w=10 h=14 cell=16"; or a line in the text: // hero: speed=105 …' }, pick: { type: 'string', about: 'decides picks of the text, as a game may with rules.choose: "mood:flooded", several with commas' }, game: { type: 'string', about: 'new: the game whose assets get the text' }, save: { ...SAVE, about: SAVE.about + ', .level, for new' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'guide') return { text: readFileSync(join(ROOT, 'engine/gen/README.md'), 'utf8').trim() }
      const w = need(a, 'what', a.do === 'new' ? 'crypt, cave, farm, isle, ridge or drawn' : 'a .level file')
      if (a.do === 'new') {
        if (a.game && a.save) throw new Refusal('choose one of --game and --save')
        if (a.game) game(a.game); const to = a.game ? join(ROOT, 'games', a.game, 'assets', `${w}.level`) : a.save && saving(a.save, '.level'); if (to && existsSync(to)) throw new Refusal(`${rel(to)} is there already`, 'name another file with --save')
        const r = await program(ctx, 'sprite_tool', ['level', 'text', w]); if (r.code || !to) return answer(r)
        mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, r.text + '\n'); r.text = `next: change it, then bones level check ${rel(to)}; how a game reads it: bones guide levels`; return answer(r, [], to)
      }
      const f = source('', /[/\\]/.test(w) ? w : `./${w}`), more = [...a.hero ? [`hero=${a.hero}`] : [], ...a.pick ? [`pick=${a.pick}`] : []]
      if (a.do === 'show') { const out = shot(ctx, 'level', a.out), r = await program(ctx, 'sprite_tool', ['level', 'show', f, `seed=${a.seed ?? 1}`, ...more, `out=${out}`]); return answer(r, [out]) }
      return answer(await program(ctx, 'sprite_tool', ['level', a.do, f, ...a.do === 'many' ? [`seeds=${a.seeds ?? 200}`] : [], ...more]))
    }
  },
  world: {
    about: 'Many seeds of any maker of 3D worlds beside each other, and in words what is wrong and dull, worst first, each with how many seeds, an example and what to change: ways, stairs, doors, rooms, rivers, roads, trees, dead ends, seeds that look alike. A body walks them.',
    args: { do: act(['many'], 'what to do'), what: what('words ("river village with an inn", "flooded crypt", castle, city), a .scene or .pieces file, a recipe file, or a game with a `survey_of`; without one its first scene'), seeds: { type: 'string', about: 'how many, or which: 24, 100..123, 5,9,12. Default 24' }, seed: { type: 'string', about: 'only this one, in large' }, at: { type: 'string', about: 'with seed: look at this spot, x,y,z as a finding names it' }, maker: { type: 'string', choices: ['dungeon', 'village', 'house', 'castle', 'land', 'city', 'harbour', 'station'], about: 'when the words alone would choose another' }, pair: { type: 'string', about: 'PNG file under build/ for the two seeds most alike, in large' }, body: { type: 'string', choices: ['yes', 'no'], about: 'no: only `nav` looks for ways, quicker' }, out: OUT },
    run: async (ctx, a) => {
      const w = a.what?.trim() ?? ''; if (!w && !a.maker) throw new Refusal('"many" needs what: words, a file or a game', 'bones world many "river village" --seeds 12'); if (a.at && !a.seed) throw new Refusal('--at needs --seed', 'a finding names both')
      const out = shot(ctx, 'world', a.out), pair = a.pair && output(a.pair, '.png'), more = [...a.seed ? [`seed=${a.seed}`] : [`seeds=${a.seeds ?? 24}`], ...a.at ? [`at=${a.at}`] : [], ...a.body === 'no' ? ['body=no'] : [], ...pair ? [`pair=${pair}`] : [], `out=${out}`]
      const g = !a.maker && /^[a-z][a-z0-9_]*$/.test(w) && existsSync(join(ROOT, 'games', w, 'package.blood')) ? w : '', own = g && makerOf(g)
      if (own) return answer(await surveyed(ctx, g, more), [out, pair].filter(Boolean))
      const f = g ? sceneOf(g) : /[/\\]/.test(w) || /\.(scene|pieces)$/.test(w) ? source('', /[/\\]/.test(w) ? w : `./${w}`) : ''
      return answer(await program(ctx, 'world_tool', [...f ? [`file=${f}`] : w ? w.replaceAll('=', ' ').split(/\s+/) : [], ...a.maker ? [`maker=${a.maker}`] : [], ...more], { BONES_PROJECT: ROOT, ...f.endsWith('.scene') ? await blocksOf(ctx, f) : {} }), [out, pair].filter(Boolean))
    }
  },
  scene: {
    about: 'Scene files: check (rules of layout, reachability, missing files), map, outline, near (what is around an entity), view (real picture), bake (static indirect light to --save FILE.bgi), export (the whole scene to --save FILE.glb for other programs: names, pivots, parents, materials, lamps), edit (--say "move crate by 1,0,0"), fix (applies the critic\'s advice), undo, redo, blocks (all that a scene may contain; for a game also those of its organs), guide (edit and place commands). A running game follows the file.',
    args: { do: act(['check', 'map', 'outline', 'near', 'view', 'bake', 'export', 'edit', 'fix', 'undo', 'redo', 'blocks', 'guide'], 'what to do'), what: what('.scene file, or a game: then its first scene'), say: { type: 'string', about: 'edit: one command a line or separated by ;' }, name: { type: 'string', about: 'the entity for near' }, radius: { type: 'number', about: 'metres for near, default 3' }, camera: { type: 'string', about: 'view: eye and target, x,y,z,x,y,z' }, out: OUT,
      save: SAVE, light: { type: 'boolean', about: 'export: a third fewer bytes a corner, for games; programs must know KHR_mesh_quantization' }, center: { type: 'string', about: 'bake: x,y,z in metres, default scene centre' }, spacing: { type: 'number', about: 'bake: finest probe spacing in metres, 0.25 to 4, default 0.75' }, cascades: { type: 'number', about: 'bake: 1 to 4 boxes of 6 MiB each, default 2' } },
    run: async (ctx, a) => {
      if (a.do === 'blocks' && /^[a-z]+(,[a-z]+)*$/.test(a.what ?? '') && !existsSync(join(ROOT, 'games', a.what))) a = { ...a, name: a.name ?? a.what, what: undefined }
      if (a.do === 'blocks' || a.do === 'guide') { const r = await program(ctx, 'studio', ['scene', a.do], a.what ? await blocksOf(ctx, sceneOf(a.what)) : {}); if (a.do === 'blocks' && !r.code) r.text = blocksTable(r.text, a.name); return answer(r) }
      const f = sceneOf(need(a, 'what', 'a .scene file or a game')), out = shot(ctx, 'scene', a.out), env = await blocksOf(ctx, f)
      if (a.do === 'undo' || a.do === 'redo') { const note = History.step(ctx.session, f, a.do === 'undo'); return { text: `${a.do === 'undo' ? 'took back' : 'did again'}: ${note}` } }
      if (a.do === 'view') { const r = await filmed(ctx, 'scene_view', { ...env, ...staged(f), ...(a.camera ? { VIEW: vec(a.camera, 6).join(',') } : {}) }, out, 90); return answer(r, [out]) }
      if (a.do === 'bake') {
        const count = a.cascades ?? 2, spacing = a.spacing ?? 0.75
        if (!Number.isInteger(count) || count < 1 || count > 4) throw new Refusal('cascades must be an integer from 1 to 4')
        if (!Number.isFinite(spacing) || spacing < 0.25 || spacing > 4) throw new Refusal('spacing must be 0.25 to 4 metres')
        const center = a.center === undefined ? [] : vec(a.center, 3)
        if (center.some(x => Math.abs(x) > 1e6) || a.center?.split(',').some(x => !x.trim())) throw new Refusal('center needs three coordinates within a million metres')
        const to = saving(need(a, 'save', 'a .bgi file under the game assets or build/'), '.bgi')
        const r = await program(ctx, 'scene_view', ['bake', String(count), String(spacing), center.join(',')], { ...HEADLESS, BONES_SIZE: '64x64', ...env, ...staged(f) })
        const file = r.made.find(p => p.endsWith('-light.bgi'))
        if (r.code || r.sig || /\[bones gpu\]|^(?:line \d+: )?error:/m.test(r.text) || !file || statSync(file).size !== count * 6291456 + 64) {
          return answer({ ...r, code: 1, text: r.text + '\nNo lighting file saved. Check the scene, static geometry and GPU.' })
        }
        copyFileSync(file, to)
        rmSync(file)
        return answer(r, [], to)
      }
      if (a.do === 'export') {
        const to = saving(need(a, 'save', 'where the .glb goes'), '.glb'), r = await program(ctx, 'scene_view', ['export', ...(a.light ? ['light'] : [])], { ...HEADLESS, BONES_SIZE: '64x64', ...env, ...staged(f) }), file = r.made.find(p => p.endsWith('-level.glb'))
        if (r.code || r.sig || !file) return answer({ ...r, code: 1, text: r.text + '\nNothing saved.' })
        copyFileSync(file, to); rmSync(file); return answer(r, [], to)
      }
      if (a.do === 'edit' || a.do === 'fix') {
        const to = ctx.session.path('scripts', 'edited.scene'), ops = ctx.session.path('scripts', 'edit.txt'); rmSync(to, { force: true }); writeFileSync(ops, a.do === 'fix' ? '' : need(a, 'say', 'commands such as "move crate by 1,0,0" (bones scene guide)').split(';').map(s => s.trim()).join('\n'))
        const r = await program(ctx, 'studio', ['scene', a.do, f, ops, out, to], { ...env, ...home() }); if (existsSync(to)) { const next = readFileSync(to, 'utf8'); if (next !== readFileSync(f, 'utf8')) { History.write(ctx.session, f, next, a.say ?? 'fix'); r.text += `\nwrote ${rel(f)} (bones scene undo ${rel(f)} takes it back)` } } return answer(r, [out])
      }
      return answer(await program(ctx, 'studio', ['scene', a.do === 'map' ? 'check' : a.do, f, a.name ?? '', out, String(a.radius ?? 3)], { ...env, ...home() }), [out])
    }
  },
  seq: {
    about: 'Films of engine/seq in a scene: critic (what is wrong with the shots and how to mend it), shot (one moment), sheet (many moments).',
    args: { do: act(['critic', 'shot', 'sheet'], 'what to do'), what: what('.film file'), scene: { type: 'string', about: '.scene file it plays in; default: the first in the same folder' }, times: { type: 'string', about: 'seconds, "1" for shot, "0.5,2,4" for sheet' }, out: OUT },
    run: async (ctx, a) => {
      const w = need(a, 'what', 'a .film file'), f = inside(w, ROOT, 'film'); if (!existsSync(f) || !f.endsWith('.film')) throw new Refusal(`there is no film ${w}`, 'give a .film file; its language: bones guide films')
      const near = readdirSync(dirname(f)).filter(x => x.endsWith('.scene')).sort()[0], s = a.scene ? sceneOf(a.scene) : near ? join(dirname(f), near) : (() => { throw new Refusal('there is no scene next to the film', 'name one with --scene') })()
      if (dirname(s) !== dirname(f)) throw new Refusal('the film and its scene must be in the same folder'); const env = { ...await blocksOf(ctx, s), ...staged(s), FILM: basename(f, '.film') }
      if (a.do === 'critic') { const r = await program(ctx, 'scene_view', [], { ...HEADLESS, BONES_LAZY: '1', BONES_SIZE: '64x64', ...env, CRITIC: '1' }); return answer(r) }
      const { OPS } = await import('./ops.mjs'); if (a.do === 'sheet') return OPS.sheet.run({ ...ctx, quick: false }, { game: 'scene_view', env, times: a.times ?? '0.5,2,4,6,8,10', size: '640x360', out: a.out })
      const [t] = vec(a.times ?? '1', 1); return OPS.screenshot.run({ ...ctx, quick: false }, { game: 'scene_view', env, frame: Math.max(1, Math.round(t * 60)), size: '1280x720', out: a.out })
    }
  }
}
