// `bones ui`: screens of a game as text files, assets/bag.ui. look draws one with its sample values in any theme and size, without the game; list shows the ready ones of library/screens;
// add puts one into a game with the few lines of Blood it needs. The names a screen may use come from the game's code: `screenNames` gives them to `bones check` as well.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'; import { files as walk } from '../files.mjs'
import { ROOT, Refusal, game, games, inside, ours, output, rel } from './core.mjs'
import { book } from './names.mjs'
import { program } from './make.mjs'
import { hook } from './feature.mjs'

const HOME = join(ROOT, 'library/screens')
const bloods = g => walk(join(ROOT, 'games', g)).filter(f => f.endsWith('.blood') && !/(_tests|[/\\]package)\.blood$/.test(f)).sort()
const NUMBER = /^(f32|f64|[ui](8|16|32|64))$/
/// The structs and enums of a source that screens can show, or with `every` all of them: Map of name to { fields: [[name, type]] } or { words: [] }.
export function shapes(sources, every = false) {
  const out = new Map()
  for (const raw of sources) { const src = raw.replace(/"(?:\\.|[^"\\\n])*"|\/\/.*$/gm, t => t[0] === '"' ? '""' : ''); for (const m of src.matchAll(/(?:@derive\(([^)]*)\)\s*)?\b(?:pub\s+|priv\s+)?(struct|enum)\s+(\w+)[^{]*\{/g)) {
    if (!every && !/\bui\.Shown\b/.test(m[1])) continue; let i = m.index + m[0].length, deep = 1; const from = i; while (deep && i < src.length) { if ('{(['.includes(src[i])) deep++; else if ('})]'.includes(src[i])) deep--; i++ }
    const body = src.slice(from, i - 1)
    if (m[2] === 'enum') { out.set(m[3], { words: body.replace(/\([^)]*\)/g, '').split(/[\s,]+/).filter(w => /^[A-Z]\w*$/.test(w)) }); continue }
    const flat = body.replace(/@ui\.Shown\(\s*skip[^)]*\)\s*(?:pub\s+)?\w+\s*:/g, ''), fields = []
    for (const f of flat.matchAll(/(?:^|[\n,])\s*(?:pub\s+|priv\s+)?(\w+)\s*:\s*((?:[\w.]+)(?:<[\w.<>, ]+>)?)/g)) fields.push([f[1], f[2]])
    out.set(m[3], { fields })
  } }
  return out
}
/// One type as `Names.parse` in engine/ui/form_check.blood reads it.
const said = (t, all) => {
  const inner = /^(?:std\.)?(Vec|Option)<(.*)>$/.exec(t.trim()); if (inner) { const of = said(inner[2], all); return inner[1] === 'Option' ? of : `list(${/^group\((.*)\)$/.exec(of)?.[1] ?? ''})` }
  const k = t.split('.').at(-1), s = all.get(k); if (NUMBER.test(k)) return 'num'; if (k === 'Vec3') return 'group(Vec3)'; if (k === 'bool') return 'yes'; return s?.words ? `word(${s.words.join('|')})` : s ? `group(${k})` : 'text'
}
/// Which struct a screen is shown with: of `show(mut g.k, "bag", g.me.bag)` the type of the field `bag` in that of `me` of Game, then of any field of that name, else the struct of the screen's own name.
function shownWith(name, expr, b, all, every) {
  const made = /^(?:\w+\.)?([A-Z]\w*)\s*\{/.exec(expr)?.[1], path = expr.trim().replace(/\.clone\(\)$/, ''), last = /(?:^|\.)(\w+)(?:\(\))?$/.exec(path)?.[1], bare = t => t?.replace(/^(?:std\.)?Option<(.*)>$/, '$1').split('.').at(-1)
  const own = /^\w+(\.\w+)+$/.test(path) ? path.split('.').slice(1).reduce((t, f) => bare(every.get(t)?.fields?.find(x => x[0] === f)?.[1]), 'Game') : undefined, fits = [made, own, ...b.types.get(last) ?? []].find(t => t && all.has(t))
  // `show(.., cards())`: what that function returns.
  const fn = /^(?:\w+\.)*(\w+)\([^]*\)$/.exec(path)?.[1], gives = fn && b.files.map(f => new RegExp(`\\bfn\\s+(?:\\w+\\.)?${fn}\\s*\\([^)]*\\)\\s*->\\s*([\\w.]+)`).exec(f.code)?.[1]).find(Boolean)?.split('.').at(-1); if (all.has(gives)) return gives
  return fits ?? [...all.keys()].find(k => k.toLowerCase() === name.replaceAll(/[_-]/g, '').toLowerCase())
}
/// How a screen names what the game asks with each of these.
const ASKED = { did: '(?:does|sets|drops|right(?!="))', moved: 'moves', over: 'over' }
/// The pictures in a sheet as `icon=` names them, `things:sword` for the part `sword` of things.json: written by Aseprite or TexturePacker.
const picturesIn = dir => { const named = end => walk(dir).filter(f => f.endsWith(end)).map(f => [f, f.slice(dir.length + 1, -end.length).replaceAll('\\', '/')]); return [...named('.png').map(x => x[1]), ...named('.json').flatMap(x => parts(...x))] }
const parts = (f, name) => { try { const l = JSON.parse(readFileSync(f, 'utf8')).frames; return (Array.isArray(l) ? l.map((x, i) => x.filename || `${i}`) : Object.keys(l ?? {})).map(n => `${name}:${n.replace(/\.png$/, '')}`).filter(n => !/\s/.test(n)) } catch { return [] } }
/// The signs of the engine by their words, from engine/ui/facts.blood.
let signs_; const signs = () => signs_ ??= new Set([.../const ICON_WORDS[^=]*=\s*\[([^\]]*)\]/.exec(readFileSync(join(ROOT, 'engine/ui/facts.blood'), 'utf8'))[1].matchAll(/"(\w+)"/g)].map(m => m[1]).filter(w => w !== 'none'))
const literal = (c, a) => { const m = /^\u0001(\d+)\u0001$/.exec((a ?? '').trim()); return m && c.file.lits[+m[1]].holes.length === 0 ? c.file.lits[+m[1]].text : undefined }
/// What the code of a game gives its screens: { head, lost }. `head` are the lines for the reader of screens, `lost` what the code asks of screens that is not there, with file and line.
export function screenNames(g) {
  const files = bloods(g), assets = join(ROOT, 'games', g, 'assets'), uis = walk(assets).filter(f => f.endsWith('.ui')); if (!uis.length && !files.some(f => /\bScreens\b/.test(readFileSync(f, 'utf8')))) return { head: '', lost: [] }
  const b = book(files), source = files.map(f => readFileSync(f, 'utf8')), all = shapes(source), every = shapes(source, true), out = [], lost = [], looks = new Set(), texts = new Map(uis.map(f => [rel(f).slice(rel(assets).length + 1).replace(/\.ui$/, ''), readFileSync(f, 'utf8')])), written = [...texts.values()].join('\n')
  if ([...all.values()].some(v => v.fields?.some(([, t]) => /\bVec3\b/.test(t)))) out.push('Vec3 x:num y:num z:num')
  for (const [k, v] of all) if (v.fields) out.push(`${k} ${v.fields.map(([f, t]) => `${f}:${said(t, all)}`).join(' ')}`)
  const at = c => { let n = 0; while (n + 1 < c.file.lines.length && c.file.lines[n + 1] <= c.at) n++; return `${rel(c.file.f)}:${n + 1}` }, asked = new Set(), screens = c => /screen/i.test(c.on) || /\bs$/.test(c.on)
  // Names that the code puts together or goes through in a list are not guessed at: then nothing is said of what nobody asks.
  let certain = true
  for (const c of b.calls) {
    if (c.name === 'show' && c.args.length === 3) { const n = literal(c, c.args[1]); if (n === undefined) continue; const t = shownWith(n, c.args[2], b, all, every); if (t) out.push(`screen ${n} ${t}`)
      if (!texts.has(n) && screens(c)) lost.push(`${at(c)} screen: there is no assets/${n}.ui${texts.size ? `; there is: ${[...texts.keys()].join(' ')}` : `. A ready one: bones ui list, then bones ui add ${g} NAME`}`) }
    // What the game draws itself: `s.look(mut u, "orb") { … }`.
    if (c.name === 'look' && c.args.length === 2 && screens(c)) { const n = literal(c, c.args[1]); looks.add(n ?? '*'); if (n !== undefined && texts.size && !new RegExp(`\\blook="?${n}\\b`).test(written)) lost.push(`${at(c)} screen: no screen has look=${n}`) }
    if (Object.hasOwn(ASKED, c.name) && c.args.length === 1) { const n = literal(c, c.args[0]); if (n === undefined) { if (screens(c)) certain = false; continue } asked.add(n); const key = ASKED[c.name]
      if (texts.size && screens(c) && !new RegExp(`\\b${key}="?${n}\\b${c.name === 'did' ? `|^\\s*prompt\\s+${n}\\b` : ''}`, 'm').test(written)) { const has = [...new Set([...written.matchAll(new RegExp(`\\b${key}="?([\\w-]+)`, 'g'))].map(m => m[1]))]; lost.push(`${at(c)} screen: no screen has ${c.name === 'did' ? 'does' : key}=${n}${has.length ? `; there is: ${has.join(' ')}` : ''}`) } }
  }
  if (asked.size && certain) out.push(`actions ${[...asked].join(' ')}`)
  if (looks.size) out.push(`looks ${[...looks].join(' ')}`)
  // Keys and entities that a screen names: nothing is said where the code makes such names itself.
  const binds = b.calls.filter(c => c.name === 'bind' && c.args.length >= 3).map(c => literal(c, c.args[0])); if (binds.every(Boolean)) out.push(`bound forward back left right ${binds.join(' ')}`)
  const scenes = walk(assets).filter(f => f.endsWith('.scene')); if (scenes.length && !b.calls.some(c => c.name === 'open_with' || c.name === 'edit')) out.push(`places ${[...new Set(scenes.flatMap(f => [...readFileSync(f, 'utf8').matchAll(/^\s*entity\s+([\w-]+)/gm)].map(m => m[1])))].join(' ')}`)
  const pictures = picturesIn(assets), given = b.calls.filter(c => c.name === 'picture' && screens(c)).map(c => literal(c, c.args[0])).filter(Boolean); if (pictures.length + given.length) out.push(`pictures ${[...pictures, ...given].join(' ')}`)
  // A sign of ours is there at once, so nobody looks for a file of that name: only what the game hands over itself takes its place.
  for (const n of pictures.filter(n => signs().has(n) && !given.includes(n))) for (const [f, text] of texts) { const i = text.split('\n').findIndex(l => new RegExp(`\\bicon(?:=|\\s+)"?${n}"?(?![\\w:-])`).test(l.replace(/\/\/.*/, ''))); if (i >= 0) lost.push(`${rel(assets)}/${f}.ui:${i + 1} screen: \`${n}\` is a sign of the engine, so assets/${n}.png is not shown: call the file otherwise, such as my_${n}.png, or hand it over with \`g.screens.all.picture("${n}", …)\``); if (i >= 0) break }
  return { head: out.join('\n'), lost }
}

/// The ready screens: { name: { about, ui, blood } }.
export const ready = () => Object.fromEntries(walk(HOME).filter(f => f.endsWith('.ui')).sort().map(f => { const ui = readFileSync(f, 'utf8'), b = f.replace(/\.ui$/, '.blood'); return [basename(f, '.ui'), { file: f, ui, about: /^\/\/\s*(.*)/.exec(ui)?.[1] ?? '', blood: existsSync(b) ? readFileSync(b, 'utf8') : '' }] }))
/// The screen meant by a path, by GAME/NAME, or by the name of a ready one.
function fileOf(w) {
  if (!w) throw new Refusal('which screen?', 'bones ui look games/my_game/assets/bag.ui, or the name of a ready one: bones ui list')
  if (/\.ui$/.test(w)) { const f = inside(w, ROOT, 'screen'); if (!existsSync(f)) throw new Refusal(`there is no file ${w}`, 'check the path; it counts from the workspace'); return f }
  const [g, n] = w.split('/'), own = n && join(ROOT, 'games', g, 'assets', n + '.ui'), lib = join(HOME, w + '.ui'); if (own && existsSync(own)) return own; if (existsSync(lib)) return lib
  throw new Refusal(`there is no screen "${w}"`, `give a file such as games/my_game/assets/bag.ui, or one of: ${Object.keys(ready()).join(', ')}`)
}
const ALL = { theme: 'Midnight,Parchment,Neon,Timber,Comic', size: 'wide,phone,across' }
/// Themes by their names or by files with their lines, which are given on with their whole path.
const themesOf = t => t.split(',').map(x => { if (!/[./\\]/.test(x)) return x; const f = inside(x, ROOT, 'theme'); if (!existsSync(f)) throw new Refusal(`there is no file ${x}`, 'check the path; it counts from the workspace. A file holds the lines of a theme, as KitDesc.theme takes them'); return f }).join(',')
const within = (src, re, what) => { const m = re.exec(src); if (!m) throw new Refusal(`cannot find ${what} in the game`, 'write the lines yourself: bones ui show NAME prints them'); return m }

/// Puts the lines of a ready screen into the source of a game: its struct Game gets the fields, its frame the call; where features.blood is, that gets both, and no two branches meet. Returns the changed files.
export function graft(g, name, as, entry) {
  const dir = ours(join(ROOT, 'games', g)), all = bloods(g).map(f => ({ f, t: readFileSync(f, 'utf8') })), main = all.find(x => /\bstruct Game\s*\{/.test(x.t)); if (!main) throw new Refusal(`${g} has no struct Game`, 'write the lines yourself: bones ui show NAME prints them')
  const files = [], type = as.split(/[_-]/).map(w => w[0].toUpperCase() + w.slice(1)).join(''), Old = name.split(/[_-]/).map(w => w[0].toUpperCase() + w.slice(1)).join(''), ns = within(main.t, /^namespace\s+(\S+)/m, 'its namespace')[1]
  const list = all.find(x => basename(x.f) === 'features.blood' && /\bstruct Features\b/.test(x.t)), holder = list ? 'Features' : 'Game', its = within((list ?? main).t, new RegExp(`\\bstruct ${holder}\\s*\\{[^]*?\\n\\}`), `struct ${holder}`)[0], SCREENS = /\bscreens\s*:\s*kit\.Screens\b/, had = SCREENS.test(within(main.t, /\bstruct Game\s*\{[^]*?\n\}/, 'struct Game')[0]), moved = t => list ? t.replace(new RegExp(`\\bg\\.(${had ? '' : 'screens|'}${as})\\b`, 'g'), 'g.features.$1') : t
  const code = moved(entry.blood.replace(/^namespace \S+$/m, `namespace ${ns}`).replaceAll(new RegExp(`\\b${Old}(?=[A-Z]|\\b)`, 'g'), type).replaceAll(new RegExp(`\\b${name}_(screen|keys)\\b`, 'g'), `${as}_$1`).replaceAll(`"${name}"`, `"${as}"`).replaceAll(new RegExp(`\\bg\\.${name}\\b`, 'g'), `g.${as}`))
  // The same screen twice: said of its field first, for its types are there then, too.
  if (new RegExp(`^\\s*(pub )?${as}\\s*:`, 'm').test(its)) throw new Refusal(`struct ${holder} already has a field ${as}`, `give the screen another name: bones ui add ${g} ${name} --as my_${name}`)
  for (const m of code.matchAll(/^(?:@derive\([^)]*\)\s*)?(?:pub )?(?:struct|enum) (\w+)/gm)) { const at = all.find(x => new RegExp(`\\b(struct|enum) ${m[1]}\\b`).test(x.t)); if (at) throw new Refusal(`${rel(at.f)} already has a type ${m[1]}`, `give the screen another name: bones ui add ${g} ${name} --as my_${name}`) }
  const out = join(dir, as + '.blood'), asset = join(dir, 'assets', as + '.ui'); for (const f of [out, asset]) if (existsSync(f)) throw new Refusal(`${rel(f)} is there already`, `give the screen another name with --as, or look at yours: bones ui look ${rel(asset)}`)
  let t = main.t; const keys = new RegExp(`^fn ${as}_keys\\(`, 'm').test(code), field = [had || SCREENS.test(its) ? '' : '    /// Screens from assets/*.ui.\n    screens: kit.Screens = kit.Screens {}\n', `    ${as}: ${type} = ${type}.sample()\n`].join('')
  if (!list) t = t.replace(/(\bstruct Game\s*\{[^]*?\n)(\})/, (_, a, z) => a + field + z)
  // The screens come after the world and the game's own display, before what finishes the picture: what is drawn after `k.show()` nobody sees.
  if (!list) { const call = `    g.${as}_screen()\n`, frame = within(t, /\bfn frame\(mut g: Game\)[^{]*(?:\{[^}]*\}[^{]*)?\{\n[^]*?\n\}/, 'fn frame(mut g: Game)'), body = frame[0], lines = body.split('\n'), at = lines.findLastIndex(l => /^ {4}\S/.test(l) && /\bk\.show(_flat)?\(|\bg\.(?!screens\b)[\w.\[\]]+\.show\(mut g\.k\b/.test(l))
  lines.splice(at > 0 ? at : lines.length - 1, 0, call.trimEnd()); t = t.replace(body, () => lines.join('\n')) }
  // Only a character of `cast` can change what it wears.
  if (/\bg\.hero\./.test(code) && !/^\s*(pub )?hero\s*:\s*(kit\.)?Hero\b/m.test(within(t, /\bstruct Game\s*\{[^]*?\n\}/, 'struct Game')[0])) throw new Refusal(`${name} dresses g.hero, and struct Game of ${g} has no \`hero: kit.Hero\``, `a game with a hero: bones new NAME --kind third; for others the calls are in bones guide equipment`)
  if (/\bg\.hero\.(wear|equip)\(/.test(code)) t = t.replace(/\bkit\.Hero\.new\((mut \w+, mut [\w.]+), anim\.HumanDesc \{\s*\}, /, 'kit.Hero.cast($1, "wayfarer", cast.Options {}, ')
  // The keys that a screen names are bound before the kit is ready.
  if (keys && !list) { const ready = /^([ \t]*)(\w+)\.ready\(\)/m; if (!ready.test(t)) throw new Refusal(`cannot find k.ready() in ${rel(main.f)}`, 'write the lines yourself: bones ui show NAME prints them'); t = t.replace(ready, (all, gap, k) => `${gap}${as}_keys(mut ${k})\n${all}`) }
  const feats = list && hook(g, list.t, field.trimEnd().split('\n').map(l => l.trim()), [...keys ? [`if now is .Open { ${as}_keys(mut g.k) }`] : [], `if now is .Draw { g.${as}_screen() }`])
  mkdirSync(dirname(asset), { recursive: true }); writeFileSync(asset, moved(entry.ui.replace(new RegExp(`^screen ${name}\\b`, 'm'), `screen ${as}`))); writeFileSync(out, code); files.push(asset, out); if (t !== main.t) { writeFileSync(main.f, t); files.push(main.f) }
  if (list) { writeFileSync(list.f, feats); files.push(list.f) }
  // What else a screen needs lies in a folder of its name; the game's own file of that name stays.
  for (const f of walk(join(HOME, name))) { const to = join(dir, 'assets', basename(f)); if (!existsSync(to)) { writeFileSync(to, readFileSync(f)); files.push(to) } }
  const pack = join(dir, 'package.blood'), p = readFileSync(pack, 'utf8'); for (const [dep, line] of [['ui', 'Dep { name: "ui" }'], ...['logic', 'cast'].filter(d => new RegExp(`\\b${d}\\.`).test(code + t)).map(d => [d, `Dep { name: "${d}", caps: [.Scheduler] }`]), ['plat', 'Dep { name: "plat", allow_ffi: true }']]) if (!p.includes(`name: "${dep}"`)) { writeFileSync(pack, readFileSync(pack, 'utf8').replace(/(deps:\s*\[)/, `$1${line}, `)); if (!files.includes(pack)) files.push(pack) }
  return files.map(rel)
}

export const UI = {
  ui: {
    about: 'Screens of a game as text files: display, inventory, shop … look draws one with sample values, check tries every theme and size, list shows the ready ones, add puts one into a game, show prints it. Guide: bones guide screens',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: ['look', 'check', 'list', 'add', 'show'], about: 'what to do' },
      what: { type: 'string', pos: 1, rest: true, about: 'look, check: a .ui file, GAME/NAME or a ready one; add: a game and a ready one' },
      as: { type: 'string', about: 'add: another name for it' },
      theme: { type: 'string', about: 'Timber,Neon, or a file with your own' }, size: { type: 'string', about: 'wide, large, phone, across, tablet, ultrawide, 1280x720; several with commas' },
      all: { type: 'boolean', about: 'five themes in three sizes on one sheet' }, text: { type: 'number', about: 'size of the letters, 1 to 1.5' }, rtl: { type: 'boolean', about: 'from right to left' }, empty: { type: 'boolean', about: 'with empty lists' }, focus: { type: 'integer', about: 'press Tab so many times first' },
      out: { type: 'string', about: 'PNG file under build/ to write' }
    },
    run: async (ctx, a) => {
      const words = (a.what ?? '').split(/\s+/).filter(Boolean), all = ready()
      if (a.do === 'show') { const e = all[words[0]]; if (!e) throw new Refusal(`there is no ready screen "${words[0] ?? ''}"`, `take one of: ${Object.keys(all).join(', ')}`); return { text: `# library/screens/${words[0]}.ui\n${e.ui.trimEnd()}\n\n# library/screens/${words[0]}.blood\n${e.blood.trimEnd()}` } }
      if (a.do === 'add') {
        const [g0, n] = words, g = game(g0), e = all[n]; if (!e) throw new Refusal(n ? `there is no ready screen "${n}"` : 'which screen?', `bones ui add ${g} NAME, with one of: ${Object.keys(all).join(', ')}`); const as = a.as ?? n; if (!/^[a-z][a-z0-9_]*$/.test(as)) throw new Refusal(`"${as}" is no name for a screen`, 'small letters, digits and _')
        const files = graft(g, n, as, e), held = files.some(f => basename(f) === 'features.blood') ? 'g.features.' : 'g.', key = /^screen \S+.*\bkey=(\w+)/m.exec(e.ui)?.[1]
        // A display and the counters that the game has drawn itself so far lie on each other.
        const own = n !== 'hud' ? undefined : bloods(g).map(f => [rel(f), readFileSync(f, 'utf8').split('\n').findIndex(l => /\bfn Game\.hud\b/.test(l)) + 1]).find(x => x[1])
        return { text: `${n} is in ${g}: ${files.join(', ')}\n${e.about.replace('g.screens', held + 'screens')}${key ? `\nIt opens with ${key.toUpperCase()}.` : ''}\nHow it looks: games/${g}/assets/${as}.ui, seen with: bones ui look ${g}/${as}\nWhat it shows and does: games/${g}/${as}.blood. Put your own things into ${held}${as}.${own ? `\nThe game draws counters of its own in ${own[0]}:${own[1]}, Game.hud: take out there what ${as} shows now, or they lie on each other.` : ''}\nThen: bones check ${g}, bones screenshot ${g}${key ? ` --play "wait 1s, press ${key.toUpperCase()}, wait 1s"` : ''}` }
      }
      const themes = themesOf(a.theme ?? (a.all ? ALL.theme : 'Midnight')), sizes = a.size ?? (a.all ? ALL.size : 'wide'), out = a.out ? output(a.out, '.png') : ctx.session.path('shots', `ui-${Date.now().toString(36)}-${process.pid.toString(36)}.png`)
      if (a.do === 'list' && !words.length) {
        const r = await program(ctx, 'ui_tool', ['look', out, ...Object.values(all).map(e => e.file), `theme=${themes}`], { BONES_HEADLESS: '1' })
        return { text: `${Object.entries(all).map(([n, e]) => `${n}: ${e.about}`).join('\n')}\n\nadd one: bones ui add GAME NAME · see one: bones ui look NAME --all`, images: existsSync(out) ? [out] : [], ok: r.code === 0 || existsSync(out) }
      }
      const f = fileOf(words[0])
      const g = /^games\/([^/]+)\//.exec(rel(f))?.[1], names = [`names=${namesFile(ctx, g && games().includes(g) ? screenNames(g).head : `pictures ${picturesIn(dirname(f)).join(' ')}`)}`]
      if (a.do === 'check') { const r = await program(ctx, 'ui_tool', ['check', f, ...a.theme ? [`theme=${themes}`] : [], ...names], { BONES_HEADLESS: '1' }); return { ok: r.code === 0, text: r.text || `${rel(f)} is in order in ${a.theme ? a.theme : 'every theme'}, six sizes, with letters of 150 %, from right to left and with empty lists` } }
      const r = await program(ctx, 'ui_tool', ['look', out, f, `theme=${themes}`, `size=${sizes}`, ...a.text ? [`text=${a.text}`] : [], ...a.rtl ? ['rtl'] : [], ...a.empty ? ['empty'] : [], ...a.focus ? [`focus=${a.focus}`] : [], ...names], { BONES_HEADLESS: '1' })
      const told = r.text.split('\n').filter(l => l && !/^TU: /.test(l)).join('\n'); if (!existsSync(out)) throw new Refusal(told || 'it could not be drawn')
      return { ok: r.code === 0, text: told || `${rel(f)} is in order`, images: [out] }
    }
  }
}
const namesFile = (ctx, head) => { const f = ctx.session.path('work', `names-${process.pid}.txt`); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, head); return f }
