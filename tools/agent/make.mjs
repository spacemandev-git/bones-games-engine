// The creation loops: models, materials, sounds, effects, land, towns, scenes and films. Every one is used the same way:
// bones TOOL ACTION WHAT, with --say for words, --save for the file to keep and --out for the picture.
import { existsSync, readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, copyFileSync, renameSync, statSync, realpathSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, dirname, basename } from 'node:path'
import { ROOT, Refusal, exec, inside, output, rel, game, slashed, bare } from './core.mjs'
import { build } from './build.mjs'
import { blocksOf } from './organ.mjs'
import { STYLE, choiceFile } from './style.mjs'

const LIB = { model: ['models', '.txt'], vfx: ['effects', '.vfx'], mat: ['materials', '.mat'], sound: ['sounds', '.sfx'] }
const act = (choices, about) => ({ type: 'string', pos: 0, required: true, choices, about })
const what = about => ({ type: 'string', pos: 1, about })
const SAY = { type: 'string', about: 'what you want, in words' }
const SAVE = { type: 'string', about: 'where to keep the result: a file under games/NAME/assets/, library/ or build/' }
const OUT = { type: 'string', about: 'PNG file under build/ to write' }
const need = (a, k, about) => { if (a[k] === undefined || a[k].trim() === '') throw new Refusal(`"${a.do}" needs ${k}: ${about}`); return a[k] }

/// Where an assistant may keep things: assets of games, the shared library, build/.
export function saving(p, ...ends) {
  const f = inside(p, ROOT, 'file to save'), r = rel(f)
  if (!/^(build\/|library\/|games\/[^/]+\/assets\/)/.test(r)) throw new Refusal(`"${p}" is not a place for assets`, 'use games/NAME/assets/FILE, library/… or build/FILE')
  if (!ends.some(e => f.endsWith(e))) throw new Refusal(`"${p}" must end in ${ends.join(' or ')}`)
  mkdirSync(dirname(f), { recursive: true }); return f
}
/// The file meant by a path or by a name from the shared library; undefined when it is neither.
export function source(kind, w) {
  if (!w) return undefined; const [dir, end] = LIB[kind] ?? []
  if (/[/\\]/.test(w) || end && w.endsWith(end)) { const f = inside(w, ROOT, 'file'); if (!existsSync(f) || !statSync(f).isFile()) throw new Refusal(`there is no file ${w}`, 'check the path; it counts from the workspace'); return f }
  const f = dir && /^[\w-]+$/.test(w) && join(ROOT, 'library', dir, w + end); return f && existsSync(f) ? f : undefined
}
/// Runs a program of ours in a fresh folder of the session, so that sessions never share files. Returns { code, text, made }.
export async function program(ctx, g, args = [], env = {}, timeout = 300000) {
  const exe = await build(ctx, g, false), dir = join(ctx.session.dir, 'work', `${g}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`); mkdirSync(join(dir, 'build'), { recursive: true })
  const clean = Object.fromEntries(Object.keys(process.env).filter(k => /^(BONES_|VFX)/.test(k)).map(k => [k, undefined])), assets = join(ROOT, 'games', g, 'assets')
  const r = await exec(exe, args.map(slashed), { ...ctx, cwd: dir, timeout, env: { ...clean, ...(existsSync(assets) ? { BONES_ASSETS: assets } : {}), ...env } })
  const made = readdirSync(join(dir, 'build')).map(f => join(dir, 'build', f))
  // Pictures move to where all pictures of a session are; the rest of the folder goes.
  const kept = made.map(f => { const to = ctx.session.path('shots', `${basename(dir)}-${basename(f)}`); copyFileSync(f, to); return to }); rmSync(dir, { recursive: true, force: true })
  return { code: r.code, text: bare(r.all.trim()), made: kept, sig: r.sig }
}
const shot = (ctx, name, out) => out ? output(out, '.png') : ctx.session.path('shots', `${name}-${Date.now().toString(36)}.png`)
const pngs = l => l.filter(f => f.endsWith('.png') && existsSync(f))
/// The answer of a tool: its words, then the files.
function answer(r, images = [], saved) {
  if (r.sig) throw new Refusal(`the tool crashed (${r.sig})`, `it said:\n${r.text.slice(-2000)}`)
  const pics = pngs(images); return { ok: r.code === 0, text: [r.text.slice(0, 16000), saved && existsSync(saved) && `saved ${rel(saved)}`, ...pics.map(rel)].filter(Boolean).join('\n'), images: pics.slice(0, 4) }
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
  const to = inside(need(a, 'save', 'the folder for the files, one NAME.glb for each variant'), ROOT, 'folder'), out = shot(ctx, 'model-export', a.out)
  if (/\.\w+$/.test(to) || existsSync(to) && !statSync(to).isDirectory()) throw new Refusal(`"${a.save}" is not a folder`, 'export with --variants writes many files; give a folder such as games/NAME/assets/figures')
  if (!/^(build|library|games\/[^/]+\/assets)\/./.test(rel(to))) throw new Refusal(`"${a.save}" is not a place for assets`, 'use games/NAME/assets/FOLDER, library/… or build/FOLDER')
  const levels = shares(a.lods), { r, files } = await settled(ctx, to, d => go('exports', f, from, d, set.join(' '), levels.join(','), a.atlas ? '1024' : '', out, ...(a.light ? ['--light'] : []), ...(a.joined ? ['--joined'] : []), styled(join(to, 'one.glb'))))
  if (r.code || r.sig) return answer(r)
  const old = readdirSync(to).filter(x => x.endsWith('.glb') && !files.includes(x)); r.text += `\nsaved ${files.length} files in ${rel(to)}${old.length ? `\nnote: also there, but not in the list: ${old.slice(0, 20).join(', ')}` : ''}`
  return answer(r, [out])
}
/// "1,0.4,0.15" as numbers.
const shares = t => { const l = (t ?? '').split(',').filter(x => x.trim()).map(Number); if (l.some(x => !(x > 0 && x <= 1)) || l.length > 8) throw new Refusal(`"${t}" are not shares of triangles`, 'write up to eight numbers from 1 down, such as "1,0.4,0.15,0.05"'); return l }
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
  write(s, f, after, note) { const h = this.read(s, f), before = readFileSync(f, 'utf8'); h.done.push({ before, after, note }); h.done = h.done.slice(-100); h.undone = []; writeFileSync(f, after); writeFileSync(this.file(s, f), JSON.stringify(h)) },
  step(s, f, back) {
    const h = this.read(s, f), from = back ? h.done : h.undone, to = back ? h.undone : h.done, e = from.pop(); if (!e) throw new Refusal(`nothing to ${back ? 'undo' : 'redo'} in ${rel(f)}`)
    const now = readFileSync(f, 'utf8'); if (now !== (back ? e.after : e.before)) throw new Refusal(`${rel(f)} was changed by somebody else since, so it is not touched`, 'edit it again, or restore it with git')
    writeFileSync(f, back ? e.before : e.after); to.push(e); writeFileSync(this.file(s, f), JSON.stringify(h)); return e.note
  }
}

/// A scene file as folder and name, the way `scene_view` takes them.
const staged = f => ({ SCENES: dirname(f), SCENE: basename(f, '.scene') })
const sceneOf = w => { const f = w && !/[/\\]/.test(w) && !w.endsWith('.scene') ? firstScene(w) : inside(w ?? '', ROOT, 'scene'); if (!f || !existsSync(f)) throw new Refusal(`there is no scene ${w}`, 'give a .scene file, or a game that has one in its assets'); if (!f.endsWith('.scene')) throw new Refusal(`${w} is not a .scene file`); return f }
export const scenesOf = g => { const d = join(ROOT, 'games', g, 'assets'); return existsSync(d) ? readdirSync(d, { recursive: true }).filter(f => f.endsWith('.scene')).map(f => join(d, f)).sort() : [] }
const firstScene = g => scenesOf(game(g))[0]
const vec = (s, n) => { const v = s.split(',').map(Number); if (v.length !== n || v.some(x => !Number.isFinite(x))) throw new Refusal(`"${s}" is not ${n} numbers with commas`); return v }

/// The demo shows hills when a recipe is wrong; here that is a failure.
const checkedLand = r => { if (/^terrain: /m.test(r.text)) r.code ||= 1; return r }

/// The 2D art of a game: what is played or drawn as a whole, not the pictures those files name.
const artOf = (g, rest) => {
  const d = join(ROOT, 'games', g, 'assets'), f = existsSync(d) ? readdirSync(d, { recursive: true }).filter(f => /\.(aseprite|ase|clips|atlas|tmx|tmj|gif)$/.test(f)).sort().map(f => join(d, f)) : []
  if (!f.length && !rest) throw new Refusal(`games/${g}/assets has no 2D art`, 'put .aseprite, .clips, .tmx or .gif files there, or name a file: bones sprite show FILE'); return f
}
/// What else lies there and may be broken: the pictures, sheets and tile sets that those name, and what the game reads itself.
const restOf = g => { const d = join(ROOT, 'games', g, 'assets'); return /^[\w-]+$/.test(g) && existsSync(d) ? readdirSync(d, { recursive: true }).filter(f => /\.(png|jpe?g|webp|bmp|qoi|json|tsx|tsj|ldtk)$/i.test(f)).sort().map(f => join(d, f)) : [] }

export const MAKE = {
  model: {
    about: 'Models from text recipes: look (turntable and report; with lods also what every part costs), view, check, sheet, compare with a reference picture, print, params (what can be set), export (.glb or .obj: every part a node with its name and pivot, materials with theirs; --list shows them), atlas, lods, list, guide. WHAT is a recipe file or a name from the library.',
    args: { do: act(['look', 'view', 'check', 'sheet', 'compare', 'print', 'params', 'export', 'atlas', 'lods', 'list', 'guide'], 'what to do'), what: what('recipe file or library name; several, separated by commas, for check and sheet; a topic for guide'), with: { type: 'string', about: 'parameters of the recipe, such as "height=2 wood=dark", numbers, words, colours or texts in quotes; for check and sheet they hold for every file' }, long: { type: 'boolean', about: 'for look, check and sheet: every place of every fault, and all recipes, those that are sound too; for export FILE.glb --list: every node' }, style: STYLE, ink: { type: 'string', about: 'for view: draw it as ink on flat colour, or as paper: "steps=2 line=3 inner=1.5", widths in pixels of the picture; "paper" for soft layers without lines; "" for what is usual; see: guide ink' }, view: { type: 'string', about: '"yaw pitch" in degrees, or front, back, left, right, top, above (like a map, north up); for view and compare. For view also several, each with a name if you like, from one build: "35 11; map=35 54"' }, zoom: { type: 'number', about: 'for view' }, transparent: { type: 'boolean', about: 'for look and view: the model alone as RGBA, without ground, backdrop and shadow; look then has no names and no line of facts either' }, draft: { type: 'boolean', about: 'for look and view: a rougher picture in a quarter of the time, for the steps in between' }, variants: { type: 'string', about: 'for view, export and check: a text file with one variant a line, NAME key=value …; view packs a picture of each into one static sheet (--save FILE.png), export writes NAME.glb of each into a folder (--save FOLDER), check says which are sound; see: guide variants' }, size: { type: 'string', about: 'for view: pixels of the picture, one side such as 512, default 1000; with several variants or views also 200x300, default 256' }, base: { type: 'number', about: 'for the same: how many pixels wide the widest base is, such as 38 for a piece on a board; the picture is as large as needed, and --out shows all on light and dark ground' }, fit: { type: 'string', choices: ['all', 'each'], about: 'for the same: all (default) shows every model in one scale and on one ground line, each fits every picture to its own model' }, ref: { type: 'string', about: 'reference PNG for compare' }, lods: { type: 'string', about: 'the share of triangles of each level of detail, such as "1,0.4,0.15,0.05": what look, check and lods show, and what export puts into one .glb file' }, atlas: { type: 'boolean', about: 'for export to .glb: paint everything into one texture and one material' }, joined: { type: 'boolean', about: 'for export to .glb: parts that do not move share one mesh for each material, as in --light: fewer meshes to draw for a game, but no node, name or pivot for each part' }, list: { type: 'boolean', about: 'for export: print the nodes with their pivots and materials as the file has them; without --save nothing is written; WHAT may also be a .glb file' }, light: { type: 'boolean', about: 'for export to .glb: the model as a level of a game makes it, in few bytes: baked shade from fewer rays, textures of 128 pixels, rounded normals and colours; for a file that a game ships' }, save: SAVE, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'list') return { text: list('model').join(', ') || 'the library has no models yet' }
      if (a.do === 'guide') return answer(await program(ctx, 'model_demo', ['guide', a.what ?? '']))
      if (a.do === 'export' && a.list && /\.glb$/i.test(a.what ?? '')) {
        const file = inside(a.what, ROOT, 'model file'); if (!existsSync(file)) throw new Refusal(`there is no file ${a.what}`, 'name a .glb file, or a recipe')
        return answer(await program(ctx, 'studio', ['model', 'nodes', file, ...a.long ? ['all'] : []]))
      }
      const files = need(a, 'what', 'a recipe file or a library name').split(',').map(w => source('model', w.trim()) ?? (() => { throw new Refusal(`there is no model "${w.trim()}"`, `write a recipe (bones model guide) or pick one of: ${list('model').join(', ')}`) })()), f = files[0], set = settings(a.with), out = shot(ctx, `model-${a.do}`, a.out)
      if (a.transparent && a.do !== 'look' && a.do !== 'view') throw new Refusal(`"${a.do}" makes no transparent picture`, 'use bones model look or view with --transparent')
      if ((a.list || a.joined) && a.do !== 'export') throw new Refusal(`"${a.do}" takes no --${a.list ? 'list' : 'joined'}`, 'bones model export NAME --list')
      const more = ['light', 'joined', 'list'].filter(k => a[k]).map(k => `--${k}`)
      const styled = (save, recipe = f) => `--choice=${choiceFile(ctx, { recipe, save, style: a.style })}`
      const many = a.variants !== undefined || a.do === 'view' && (a.base !== undefined || /[;=]/.test(a.view ?? ''))
      if (a.draft && (a.do !== 'look' && a.do !== 'view' || many)) throw new Refusal(many ? 'pictures of several variants or views are small; they have no draft' : `"${a.do}" makes no draft`, 'use bones model look or view with --draft, one picture at a time')
      if (a.ink !== undefined && (a.do !== 'view' || many)) throw new Refusal(a.do === 'view' ? 'pictures of several variants or views take no --ink' : `"${a.do}" does not draw in ink`, 'use bones model view with --ink, one picture at a time, or an art style for all: --style comic-ink')
      if (many) return modelVariants(ctx, a, files, set, styled)
      if (a.base !== undefined || a.fit !== undefined || a.size !== undefined && a.do !== 'view') throw new Refusal('--base and --fit are for pictures of several variants or views, --size for view', 'bones model view RECIPE --variants LIST, or --view "35 11; 35 54"')
      if (a.size !== undefined && !(/^\d+$/.test(a.size) && +a.size >= 16 && +a.size <= 4096)) throw new Refusal(`"${a.size}" is no size for a picture`, 'one picture is square: give its side in pixels, 16 to 4096, such as --size 512')
      // The tools show the whole model beside the coarser ones anyway.
      const levels = shares(a.lods), at = levels.some(x => x < 1) ? [`--lods=${levels.filter(x => x < 1).slice(0, 7).join(',')}`] : []
      const go = (...x) => program(ctx, 'model_demo', /^(print|params|check|sheet)$/.test(x[0]) ? x : [...x, styled(x[0] === 'obj' ? x[2] : undefined)], home()), clear = [...a.transparent ? ['--transparent'] : [], ...a.draft ? ['--draft'] : []], long = a.long ? ['--long'] : [], each = files.flatMap(x => [styled(undefined, x), x])
      switch (a.do) {
        case 'check': return answer(await go('check', ...each, ...set, ...at, ...long))
        case 'sheet': return answer(await go('sheet', out, ...each, ...set, ...long), [out])
        case 'print': if (set.length) throw new Refusal('print shows the recipe as it is written, without --with', 'see the model with these settings: bones model look'); return answer(await go('print', f))
        case 'params': return answer(await go('params', f, ...set))
        case 'view': return answer(await go('view', f, out, a.view ?? '35 18', String(a.zoom ?? 1), ...clear, ...a.size ? [`--size=${a.size}`] : [], ...a.ink !== undefined ? ['--ink', a.ink] : [], ...set), [out])
        case 'atlas': return answer(await go('atlas', f, out, ...set), [out, out.replace('.png', '_model.png')])
        case 'lods': return answer(await go('lods', f, out, ...set, ...at), [out])
        case 'compare': return answer(await go('compare', f, inside(need(a, 'ref', 'the picture it should look like'), ROOT, 'ref'), a.view ?? 'auto', ...set))
        case 'export': {
          if (a.list && a.save === undefined) return answer(await program(ctx, 'studio', ['model', 'export', f, '', set.join(' '), levels.join(','), a.atlas ? '1024' : '', '', ...more, styled()], home()))
          const to = saving(await namedBy(go, f, set, need(a, 'save', 'the file to write, .glb or .obj; {size} in it stands for the value of the parameter size')), '.glb', '.obj'); if (to.endsWith('.obj')) { if (a.lods || a.atlas || more.length) throw new Refusal('levels of detail, atlases, --light, --joined and --list need a .glb file'); return answer(await go('obj', f, to, ...set), [], to) }
          return answer(await program(ctx, 'studio', ['model', 'export', f, to, set.join(' '), levels.join(','), a.atlas ? '1024' : '', out, ...more, styled(to)], home()), [out], to)
        }
        default: return answer(await go('look', f, out, ...clear, ...set, ...at, ...long), [out])
      }
    }
  },
  mat: {
    about: 'Materials made by the engine: list, show (ball, slab and textures of a name, a .mat file or words), refine (a name plus --say), print (the recipe), nodes (what recipes are made of).',
    args: { do: act(['list', 'show', 'refine', 'print', 'nodes'], 'what to do'), what: what('library name, .mat file, or words such as "wet mossy cobblestone"; a node for nodes'), say: SAY, size: { type: 'number', about: 'texture pixels a side, default 256' }, save: { ...SAVE, about: SAVE.about + ', .mat' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'list' || a.do === 'nodes') { const r = await program(ctx, 'studio', ['mat', a.do, a.what ?? '']); if (a.do === 'list') r.text = r.text.split('\n').join(', '); return answer(r) }
      const w = need(a, 'what', 'a name, a .mat file or words'), f = source('mat', w) ?? w, say = a.do === 'refine' ? need(a, 'say', 'the change, such as "darker, more moss"') : a.say ?? ''
      if (a.do === 'print') return answer(await program(ctx, 'studio', ['mat', 'print', f, say]))
      const out = shot(ctx, 'mat', a.out), to = a.save && saving(a.save, '.mat'); return answer(await program(ctx, 'studio', ['mat', to ? 'save' : 'show', f, say, out, to ?? '', String(a.size ?? 256)]), [out], to)
    }
  },
  sprite: {
    about: 'Your own 2D art: show (every picture of a file, clip by clip, with its events; a map with what is solid), check (what is wrong with files, or with all art of a game, and what to do), pack (many files into one sheet), draw (a text recipe as a transparent picture, or as a sheet of named frames with its .json), guide (how to write such a recipe). Reads .png .webp .jpg .gif .aseprite .json .atlas .clips, and maps as .tmx or .tmj.',
    args: { do: act(['show', 'check', 'pack', 'draw', 'guide'], 'what to do'), what: what('the file; several with commas for check and pack; a game for check; a recipe for draw; a topic for guide'), with: { type: 'string', about: 'how to cut it, such as "32x32 gap=1 margin=1 pivot=0.5,1", "only=LAYER", "without=LAYER", "split" (a set for every layer), "whole" (one picture), "static" (stills, no clips: ruby-1 and ruby-3 are two cards; pack marks the sheet so, and takes the other words only with it); for draw: params, colours and size of the recipe, such as "rank=7 ruby=#b01030 size=512"' }, style: STYLE, transparent: { type: 'boolean', about: 'for draw: --out is the bare picture or sheet, without the squares and names of the preview; --save is always bare' }, draft: { type: 'boolean', about: 'for draw: --out is a small preview, a quarter of the pixels, for the steps in between' }, variants: { type: 'string', about: 'for draw: a text file with one variant a line, NAME key=value …; every one is drawn and all come into one static sheet, a recipe with frames as VARIANT-FRAME; see: guide variants' }, save: { ...SAVE, about: 'pack and draw: the picture or sheet to write, a .png; its .json goes beside it' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'guide') return answer(await program(ctx, 'sprite_tool', ['guide', a.what ?? '']))
      if (a.do === 'draw') {
        const w = need(a, 'what', 'a recipe file; bones sprite guide says how to write one'), f = source('sprite', /[/\\]/.test(w) ? w : './' + w), to = a.save && saving(a.save, '.png'), out = shot(ctx, 'draw', a.out)
        const list = a.variants === undefined ? [] : [`variants=${listOf(a.variants, 'bones sprite guide variants')}`]
        const r = await program(ctx, 'sprite_tool', ['draw', f, a.with ?? '', ...a.transparent ? ['bare'] : a.draft ? ['draft'] : [], ...list, `--choice=${choiceFile(ctx, { recipe: f, save: to, style: a.style })}`, `out=${out}`, ...to ? [`save=${to}`] : []], home()); return r.code ? answer(r) : answer(r, [out], to)
      }
      if (a.variants !== undefined) throw new Refusal(`"${a.do}" takes no --variants`, 'bones sprite draw RECIPE --variants LIST draws a recipe once for each variant')
      const w = need(a, 'what', 'a file such as games/NAME/assets/hero.aseprite'), art = w => /^[\w-]+$/.test(w) && existsSync(join(ROOT, 'games', w)) ? artOf(w, a.do === 'check') : [source('sprite', /[/\\]/.test(w) ? w : './' + w)]
      const files = w.split(',').flatMap(f => art(f.trim())); if (a.do === 'check') { const rest = w.split(',').flatMap(f => restOf(f.trim())); if (!files.length && !rest.length) throw new Refusal(`${w} has no 2D art in its assets`, 'put .aseprite, .clips, .tmx or .png files there'); return answer(await program(ctx, 'sprite_tool', ['check', ...files, ...rest.length ? ['--', ...rest] : []])) }
      if (a.do === 'pack') { const to = saving(need(a, 'save', 'the sheet to write, a .png'), '.png'); const r = await program(ctx, 'sprite_tool', ['pack', to, ...files, ...a.with?.trim() ? ['--', ...a.with.trim().split(/\s+/)] : []]); return r.code ? answer(r) : answer(r, [to], to) }
      if (files.length !== 1) throw new Refusal('show takes one file', 'one after another, or: bones sprite check A,B'); const out = shot(ctx, 'sprite', a.out); const r = await program(ctx, 'sprite_tool', ['show', files[0], out, ...(a.with ?? '').split(/\s+/).filter(Boolean)]); return answer(r, r.code ? [] : [out])
    }
  },
  style: {
    about: 'Art styles for drawings and models, small text files: list, show (the settings of one), sheet (a map, a card and a figure in each style, side by side), check (a .style file, or the styles.txt of a game), guide. A recipe takes one with `style art=NAME`; --style on sprite draw and model takes one for once.',
    args: { do: act(['list', 'show', 'sheet', 'check', 'guide'], 'what to do'), what: what('a style for show, also with settings: "comic-ink contour=2"; styles with commas for sheet; files for check; a topic for guide'), game: { type: 'string', about: 'the game whose own styles count too' }, map: { type: 'string', about: 'for sheet: a drawing of yours in place of the map' }, card: { type: 'string', about: 'for sheet: a drawing of yours in place of the card' }, figure: { type: 'string', about: 'for sheet: a model recipe of yours in place of the figure' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'guide') return answer(await program(ctx, 'style_tool', ['guide', a.what ?? '']))
      if (a.do === 'check') {
        const all = need(a, 'what', 'a .style file or the styles.txt of a game').split(',').map(f => source('', /[/\\]/.test(f.trim()) ? f.trim() : './' + f.trim())), list = all.find(f => !f.endsWith('.style'))
        return answer(await program(ctx, 'style_tool', ['check', ...all, ...list ? [`--choice=${choiceFile(ctx, { recipe: list, styles: true })}`] : []]))
      }
      const own = `--choice=${choiceFile(ctx, { game: a.game && game(a.game) })}`; if (a.do === 'list') return answer(await program(ctx, 'style_tool', ['list', own]))
      if (a.do === 'show') return answer(await program(ctx, 'style_tool', ['show', need(a, 'what', 'a name; bones style list has them'), own]))
      const out = shot(ctx, 'styles', a.out), of = (k, f) => a[k] ? source('', /[/\\]/.test(a[k]) ? a[k] : './' + a[k]) : join(ROOT, 'library/styles/samples', f)
      const r = await program(ctx, 'style_tool', ['sheet', out, of('map', 'map.draw'), of('card', 'card.draw'), of('figure', 'figure.txt'), ...a.what ? [a.what] : [], own], home()); return r.code ? answer(r) : answer(r, [out])
    }
  },
  sound: {
    about: 'Sounds made by the engine: list, render (a preset, .sfx file or words; report, spectrogram, --save .wav or .sfx), print (the recipe), analyse (a .wav, .qoa, .ogg or .mp3 file: loudness, length, clicks, silence).',
    args: { do: act(['list', 'render', 'print', 'analyse'], 'what to do'), what: what('preset, .sfx file, words such as "heavy wooden door slams", or a sound file for analyse'), save: { ...SAVE, about: SAVE.about + ', .wav or .sfx' }, out: OUT },
    run: async (ctx, a) => {
      if (a.do === 'list') { const r = await program(ctx, 'studio', ['sound', 'list']); r.text = r.text.split('\n').join(', '); return answer(r) }
      const w = need(a, 'what', 'a preset, a file or words'), out = shot(ctx, 'sound', a.out)
      if (a.do === 'analyse') { const f = inside(w, ROOT, 'sound'); if (!existsSync(f)) throw new Refusal(`there is no file ${w}`); return answer(await program(ctx, 'studio', ['sound', 'analyse', f, out]), [out]) }
      const f = source('sound', w) ?? w; if (a.do === 'print') return answer(await program(ctx, 'studio', ['sound', 'print', f]))
      const to = a.save && saving(a.save, '.wav', '.sfx'); return answer(await program(ctx, 'studio', ['sound', 'render', f, out, to?.endsWith('.wav') ? to : '', to?.endsWith('.sfx') ? to : '']), [out], to)
    }
  },
  vfx: {
    about: 'Particle effects: list (words it knows), describe (--say, gives an effect and its review), refine (an effect plus --say), review, gallery, print, compare and fit (against --ref pictures).',
    args: { do: act(['list', 'describe', 'refine', 'review', 'gallery', 'print', 'frames', 'compare', 'fit'], 'what to do'), what: what('preset, library name or .vfx file; several with commas for review and gallery'), say: SAY, ref: { type: 'string', about: 'reference pictures: one contact sheet, or files with commas' }, times: { type: 'string', about: 'seconds of the reference frames, "0,0.1,0.4"' }, grid: { type: 'string', about: 'columns,rows of a contact sheet' }, tries: { type: 'number', about: 'for fit, default 300' }, save: { ...SAVE, about: SAVE.about + ', .vfx' }, out: OUT },
    run: async (ctx, a) => {
      const env = { ...HEADLESS, BONES_SIZE: '480x270', VFX_DO: a.do === 'print' ? 'print' : a.do, BONES_LAZY: '1' }, to = a.save && saving(a.save, '.vfx')
      if (a.do === 'describe') env.VFX_SAY = need(a, 'say', 'the effect in words'); else if (a.do !== 'list' && !(a.do === 'fit' && !a.what)) env.VFX = need(a, 'what', 'a preset, a library name or a .vfx file').split(',').map(w => source('vfx', w.trim()) ?? w.trim()).join(',')
      if (a.do === 'refine') env.VFX_SAY = need(a, 'say', 'the change in words'); if (a.do === 'compare' || a.do === 'fit') env.VFX_REF = need(a, 'ref', 'the reference pictures').split(',').map(f => inside(f.trim(), ROOT, 'ref')).join(',')
      if (a.times) env.VFX_TIMES = a.times; if (a.grid) env.VFX_GRID = a.grid; if (a.tries) env.VFX_TRIES = String(a.tries)
      const r = await program(ctx, 'vfx_demo', [], env, 600000); if (/cannot|\[bones gpu\]/.test(r.text)) r.code ||= 1
      const made = r.made.find(f => f.endsWith('.vfx')); if (to) { if (made) copyFileSync(made, to); else if (a.do === 'print') writeFileSync(to, r.text + '\n') }
      const pic = r.made.findIndex(f => f.endsWith('.png')); if (a.out && pic >= 0) { const o = output(a.out, '.png'); copyFileSync(r.made[pic], o); r.made[pic] = o } return answer(r, r.made, to)
    }
  },
  terrain: {
    about: 'Land from words or a recipe: look (a picture), map (from above, with rivers and lakes), print (the recipe).',
    args: { do: act(['look', 'map', 'print'], 'what to do'), what: what('words such as "alpine valley with a lake", or a recipe file'), camera: { type: 'string', about: 'eyeX,eyeY,eyeZ,targetX,targetY,targetZ in metres' }, save: { ...SAVE, about: SAVE.about + ', .land, for print' }, out: OUT },
    run: async (ctx, a) => {
      const w = need(a, 'what', 'words or a recipe file'), out = shot(ctx, 'terrain', a.out), env = /[/\\]/.test(w) ? { RECIPE: source('', w) } : { LAND: w }; if (a.camera) env.CAM = vec(a.camera, 6).join(',')
      if (a.do === 'look') return answer(checkedLand(await filmed(ctx, 'terrain_demo', env, out, 60)), [out])
      const r = await program(ctx, 'terrain_demo', [], { ...env, MAP: out, ...(a.do === 'print' ? { PRINT: '1' } : {}) }), to = a.save && saving(a.save, '.land'); checkedLand(r); if (to && !r.code) writeFileSync(to, r.text.split('\n').filter(l => !/^built |^cpu |^gpu /.test(l)).join('\n').trim() + '\n'); return answer(r, r.code ? [] : [out], r.code ? undefined : to)
    }
  },
  town: {
    about: 'Towns and villages from words: look (a picture). In scene files use the building block instead.',
    args: { do: act(['look'], 'what to do'), what: what('words such as "timber river village with a chapel and a market"'), seed: { type: 'number', about: 'another town of the same kind' }, camera: { type: 'string', about: 'eyeX,eyeY,eyeZ,targetX,targetY,targetZ in metres' }, out: OUT },
    run: async (ctx, a) => { const out = shot(ctx, 'town', a.out), env = { RECIPE: need(a, 'what', 'the town in words') }; if (a.seed !== undefined) env.SEED = String(a.seed); if (a.camera) { const v = vec(a.camera, 6); env.EYE = v.slice(0, 3).join(','); env.AIM = v.slice(3).join(',') } return answer(await filmed(ctx, 'town_demo', env, out, 40), [out]) }
  },
  scene: {
    about: 'Scene files: check (rules of layout, reachability, missing files), map, outline, near (what is around an entity), view (real picture), bake (static indirect light to --save FILE.bgi), edit (--say with lines such as "move crate by 1,0,0"), fix (applies the critic\'s advice), undo, redo, blocks (everything a scene may contain; name a game to see its organs\' blocks too), guide (edit and place commands). A running game follows the file.',
    args: { do: act(['check', 'map', 'outline', 'near', 'view', 'bake', 'edit', 'fix', 'undo', 'redo', 'blocks', 'guide'], 'what to do'), what: what('.scene file, or a game: then its first scene'), say: { type: 'string', about: 'for edit: one command a line or separated by ;' }, name: { type: 'string', about: 'the entity for near' }, radius: { type: 'number', about: 'metres for near, default 3' }, camera: { type: 'string', about: 'for view: eyeX,eyeY,eyeZ,targetX,targetY,targetZ' }, out: OUT,
      save: SAVE, center: { type: 'string', about: 'for bake, x,y,z in metres, default scene centre' }, spacing: { type: 'number', about: 'for bake, finest probe spacing in metres, 0.25 to 4, default 0.75' }, cascades: { type: 'number', about: 'for bake, 1 to 4 boxes of 6 MiB each, default 2' } },
    run: async (ctx, a) => {
      if (a.do === 'blocks' || a.do === 'guide') return answer(await program(ctx, 'studio', ['scene', a.do], a.what ? await blocksOf(ctx, sceneOf(a.what)) : {}))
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
      if (a.do === 'edit' || a.do === 'fix') {
        const to = ctx.session.path('scripts', 'edited.scene'), ops = ctx.session.path('scripts', 'edit.txt'); rmSync(to, { force: true }); writeFileSync(ops, a.do === 'fix' ? '' : need(a, 'say', 'commands such as "move crate by 1,0,0" (bones scene guide)').split(';').map(s => s.trim()).join('\n'))
        const r = await program(ctx, 'studio', ['scene', a.do, f, ops, out, to], env); if (existsSync(to)) { const next = readFileSync(to, 'utf8'); if (next !== readFileSync(f, 'utf8')) { History.write(ctx.session, f, next, a.say ?? 'fix'); r.text += `\nwrote ${rel(f)} (bones scene undo ${rel(f)} takes it back)` } } return answer(r, [out])
      }
      return answer(await program(ctx, 'studio', ['scene', a.do === 'map' ? 'check' : a.do, f, a.name ?? '', out, String(a.radius ?? 3)], env), [out])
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
      const { OPS } = await import('./ops.mjs'); if (a.do === 'sheet') return OPS.sheet.run(ctx, { game: 'scene_view', env, times: a.times ?? '0.5,2,4,6,8,10', size: '640x360', out: a.out })
      const [t] = vec(a.times ?? '1', 1); return OPS.screenshot.run(ctx, { game: 'scene_view', env, frame: Math.max(1, Math.round(t * 60)), size: '1280x720', out: a.out })
    }
  }
}
