// Compiler front end: check, test, lint, build, with answers cut down to file, line, reason and fix.
import { existsSync, readFileSync, rmSync, cpSync, writeFileSync, readdirSync, statSync, linkSync, renameSync, mkdirSync, copyFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, dirname, basename } from 'node:path'
import { ROOT, Refusal, exec, lock, game, games, rel, sleep } from './core.mjs'
import { sources } from '../wasm/held.mjs'
import { signature } from './docs.mjs'
import { near } from './api.mjs'
import { tuneScene, tuneStarter } from './gameplay.mjs'
import { writeEmpty } from './empty.mjs'
import { habit, like } from './habits.mjs'

const BLOOD = join(ROOT, 'tools/blood')
// Advice for refusals whose own message does not say what to do.
const FIX = {
  type_mismatch: 'convert the value (.to_f32(), .to_u32(), .to_u64()) or pass the type it expects',
  use_after_move: 'clone it before the move, or borrow (drop `move`)',
  service_wiring: 'add `needs { rhi.Host }` (GPU) or `needs { plat.Plat }` (window, files, audio; the package `plat`) to this function and its callers',
  untyped_literal: 'write the type: `let x: u64 = 5` or `5u64`',
  unbound_name: 'check the spelling with: bones api NAME; a new package also needs a Dep in package.blood',
  argument_arity_mismatch: 'match the signature',
  closure: 'a closure can only be written inside a call: name a function with fn instead, or write the result with a comprehension',
  integer_overflow: 'use wider types, or @overflow(wrap) for hashes'
}
/// One diagnostic of the compiler as "file:line:col code: reason", the source line, and the fix.
export function shorten(d) {
  const head = d.split('\n')[0], m = /^(?:\[\w+\] )?(?:rejected|unsupported) (\w+): ([\s\S]*?)(?: \(([^()]*)\))? at ([^\s:]+):(\d+):(\d+)/.exec(head); if (!m) return head.slice(0, 400)
  const [, code, long, , file, line, col] = m, why = code === 'closure' ? 'closures cannot be stored' : long, src = d.split('\n').find(l => l.startsWith(line + ' |'))?.replace(/^\d+ \|\s?/, '').trim(), hint = /did you mean ([\w.]+)/.exec(why)?.[1]
  // The call being made: the signature is what the reader needs next.
  const called = src && [...src.matchAll(/([A-Za-z_][\w.]*)\s*\(/g)].map(x => x[1]).find(n => signature(hint || n)), sig = signature(hint || called || '')
  const more = d.split('\n').slice(1).filter(l => /^ at .*: `/.test(l)).map(l => l.trim().replace(/ \(expr \d+\)/, ''))
  const own = like(habit(code, why, d, src, file, +line))
  // A name that is not there, in the compiler's four ways of saying so: the nearest that are, of the type where it names one. The signature of
  // another type's call of that name would only mislead.
  const lost = /^no trait impl providing `(\w+)` for `([^`]+)`/.exec(why) ?? /^no method `\.(\w+)` on `([^`]+)`/.exec(why) ?? /^no `(\w+)` field on ([\w.]+)/.exec(why) ?? (code === 'dot_call' ? /^(\w+)$/.exec(why) : null)
  const names = lost && !own ? near(lost[1], lost[2]) : null, nearby = (names ?? []).map((n, i) => `    ${i ? '        ' : 'near it:'} ${n}`), api = lost && names && !names.length && lost[2] ? `    what it has: bones api ${lost[2].replace(/[<\[ ].*$/, '')}` : null
  return [`${file}:${line}:${col} ${code}: ${why.replace(/ \(moved at expr \d+\)/, '').replace(/^(\w+)$/, lost && !lost[2] ? 'nothing here has a `$1`' : '$1')}`, src && `    ${src}`, ...more.map(l => '    ' + l), ...nearby, api, own ?? (/did you mean|—|, so |: match/.test(why) || !FIX[code] ? null : `    fix: ${FIX[code]}`), !own && (!lost || !lost[2] && !nearby.length) && sig && `    takes: ${sig}`].filter(Boolean).join('\n')
}
/// Pulls the compiler's refusals out of its plain output.
/// The libraries that Git does not hold, where a native build looks for them: those that are not there.
export function lacking(root = ROOT) { const own = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'macos-arm64' : 'linux'; return [`engine/rhi/third_party/wgpu/${own}`, `engine/plat/third_party/sdl3/${own}`].filter(d => !existsSync(join(root, d))) }
/// Said before anything is compiled: the compiler finds it only after minutes, and in its own words.
export function native(root = ROOT) { const l = lacking(root); if (l.length) throw new Refusal(`the graphics driver and the window library are not in this checkout yet: ${l.join(' and ')} ${l.length > 1 ? 'are' : 'is'} missing`, 'sh tools/fetch-native.sh   (once for a checkout; fetches and builds them), then the same command again') }
export function refusals(text) {
  // Headers and libraries that are fetched, not kept in git: what a C compiler says of that helps nobody.
  if (/third_party[^\n]*(No such file|not found|does not exist)|(No such file|not found)[^\n]*third_party|'(webgpu|SDL3)\/[^'\n]+' file not found|(cannot find|unable to find|library not found for)[^\n]*(wgpu|SDL3)/i.test(text)) return ['the graphics driver and the window library are not in this checkout yet\n    fix: sh tools/fetch-native.sh   (once for a checkout; fetches and builds them)']
  const out = []; for (const l of text.split('\n')) if (/^(\[\w+\] )?(rejected|unsupported) /.test(l)) out.push(l); else if (out.length) out[out.length - 1] += '\n' + l
  return out.length ? out.map(shorten) : [text.trim().split('\n').slice(-12).join('\n')]
}
const json = t => { try { return JSON.parse(t.slice(t.indexOf('{'))) } catch { return null } }

/// Two builds in one checkout cancel each other: the compiler gives up the older. That one waits here until the newer is through, and then has its turn; asked again at once it would cancel the newer.
/// The compiler reads every game first. One that somebody deletes or writes at that moment stops the build of all others, so it is asked again, twice at most.
export async function turn(run, signal) {
  for (let i = 0; ; i++) {
    const r = await run(); if (r.code && i < 2 && !signal?.aborted && /store_error: cannot read this file/.test(r.all)) { await sleep(300); continue }
    const by = r.code && i < 5 && /superseded by a newer owner(?: \(pid (\d+))?/.exec(r.all); if (!by) return r
    for (const t0 = Date.now(); Date.now() - t0 < 300000 && !signal?.aborted; await sleep(200)) try { process.kill(+by[1] || NaN, 0) } catch (e) { if (e.code !== 'EPERM') break }
    if (signal?.aborted) return r
  }
}
/// The surroundings for a command of the compiler that works in a store of its own, KIND. In one store the compiler goes on after an edit from what it knew, but keeps that only for the kind of
/// question that came there first: a check behind tests, or the tests of a second game, begin from nothing each time (15 s where 0.2 do, Blood 0.0.26). So checks have a store, and the tests of each game.
const kept = (ctx, kind) => ({ ...ctx, env: { ...ctx.env, BONES_STORE: process.env.BONES_STORE ? `${process.env.BONES_STORE}-${kind}` : kind } })
/// The whole workspace, or one game with what it uses.
export async function check(ctx, g) {
  if (g) game(g)
  const t0 = Date.now(), left = await typed(ctx, g && `games/${g}`); return `ok: ${g || 'everything'} type checks (${((Date.now() - t0) / 1000).toFixed(1)} s)${left ? `, ${left}` : ''}`
}
/// Where a diagnostic of the compiler lies: [file, line].
const placeOf = d => { const m = /\bat ((?:engine|games|organs|grafts|tools)\/[^\s:]+):(\d+)/.exec(d) ?? /\(((?:engine|games|organs|grafts|tools)\/[^\s():]+)\)()/.exec(d); return m ? [m[1], m[2]] : null }
/// Before it looks at one game the compiler reads what every game of the checkout starts with. One whose start needs a file that does not parse
/// (a game from `new` with its own file half written), or whose `package.blood` is broken, so stops the check of every other game, and the answer
/// names only that one. These are the faults that stopped it, when all of them lie in other games, grafts or tools than `dir`:
/// [{ folder, file, line, why }], the cause of each folder; else none.
export function strangers(j, dir) {
  if (j?.stage !== 'load' || !dir?.startsWith('games/') || !j.diagnostics?.length) return []
  const at = j.diagnostics.map(d => [placeOf(d), d]); if (at.some(([p]) => !p || p[0].startsWith(dir + '/') || /^(engine|organs)\//.test(p[0]))) return []
  // What does not parse is the cause; names that are missing beside it only follow from it.
  const first = new Map(), rank = d => / syntax_error: /.test(d) ? 0 : 1; for (const [p, d] of at.sort((a, b) => rank(a[1]) - rank(b[1]))) { const folder = p[0].split('/').slice(0, 2).join('/'); if (!first.has(folder)) first.set(folder, { folder, file: p[0], line: p[1], why: /^(?:\[\w+\] )?(?:rejected|unsupported) (\w+)/.exec(d)?.[1] ?? 'error' }) }
  return [...first.values()]
}
/// Why a build failed. When every fault lies in another game than `g`, that is said, with what to do: the first line of the compiler's answer names
/// a file that the maker of `g` never opened. `strangers` on the refusal are those folders, for who can go on without the build.
function unbuilt(g, how, r) { const list = refusals(r.all); return foreign(`${g} does not build${how}`, list, `games/${g}`) ?? new Refusal(`${g} does not build${how}\n${list.slice(0, 8).join('\n')}`) }
/// The refusal for shortened errors that all lie in other games, grafts or tools than `dir`; none when one of them is its own or the engine's.
function foreign(what, list, dir) {
  const at = list.map(x => /^((?:engine|games|organs|grafts|tools)\/[^\s:]+):\d+/.exec(x)?.[1]); if (!at.length || !at.every(f => f && !/^(engine|organs)\//.test(f) && !f.startsWith(dir + '/'))) return null
  const folders = [...new Set(at.map(f => f.split('/').slice(0, 2).join('/')))], syntax = list.filter(x => x.includes(' syntax_error: ')), shown = syntax.length ? syntax : list, name = dir.split('/').at(-1)
  const e = new Refusal(`${what}, because ${folders.join(' and ')} ${folders.length > 1 ? 'do' : 'does'} not load: the compiler reads every game before it builds one\n${shown.slice(0, 8).join('\n')}`, `mend that, or move ${folders.length > 1 ? 'those folders' : 'its folder'} out of ${folders[0].split('/')[0]}/ for the time. bones check ${name} looks at ${name} alone meanwhile`)
  e.strangers = folders; return e
}
/// The copy of the checkout in which one game is checked alone: one place for a checkout, so that the compiler's store for it is used again.
export const ALONE = 'build/agent/alone'
/// Games that a package names in its `deps`, and those that these name.
function gamesOf(dir, root, seen = new Set()) {
  let text = ''; try { text = readFileSync(join(root, dir, 'package.blood'), 'utf8') } catch {}
  for (const [, n] of text.matchAll(/Dep \{ name: "(\w+)"/g)) if (!seen.has(n) && existsSync(join(root, 'games', n, 'package.blood'))) { seen.add(n); gamesOf(`games/${n}`, root, seen) }
  return [...seen]
}
/// Makes that copy anew: the engine, the organs, this game and the games it needs, as hard links to the files as they are now. A file that was
/// deleted is gone from it, one that an editor replaced is the new one, and nothing is ever checked that is not in the checkout at this moment.
/// The compiler only reads there; what it may write (the lock of packages) is a copy of its own. Gives the number of files.
export function linked(dir, root = ROOT) {
  const to = join(root, ALONE); rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true }); let n = 0
  const walk = (from, into) => { mkdirSync(into, { recursive: true }); for (const e of readdirSync(from, { withFileTypes: true })) { if (e.isDirectory()) { if (!/^(third_party|node_modules|build|\.git)$/.test(e.name)) walk(join(from, e.name), join(into, e.name)) } else if (e.isFile()) { try { linkSync(join(from, e.name), join(into, e.name)) } catch { copyFileSync(join(from, e.name), join(into, e.name)) } n++ } } }
  for (const d of ['engine', 'organs', 'tools/model_files', dir, ...gamesOf(dir, root).map(g => `games/${g}`)]) if (existsSync(join(root, d))) walk(join(root, d), join(to, d))
  if (existsSync(join(root, 'package.lock'))) copyFileSync(join(root, 'package.lock'), join(to, 'package.lock'))
  const toolchain = /toolchain: "([^"]+)"/.exec(readFileSync(join(root, 'workspace.blood'), 'utf8'))?.[1]
  writeFileSync(join(to, 'workspace.blood'), `Workspace { ${toolchain ? `toolchain: "${toolchain}", ` : ''}members: ["engine/*", "games/*", "organs/*"${existsSync(join(to, 'tools/model_files')) ? ', "tools/model_files"' : ''}] }\n`); return n
}
/// Refuses with the errors when `dir`, or the workspace without one, does not type check.
/// Gives '' as a rule, and a few words when another game had to be left out for it.
async function typed(ctx, dir) {
  let r = await turn(() => exec(BLOOD, ['--json', 'check', '--all-errors', ...(dir ? [dir] : [])], kept(ctx, 'check')), ctx.signal), j = json(r.out), left = ''; if (r.code === 0 && j?.ok !== false) return left
  // Another game stops the check before this one was looked at: said at once, and this one is then checked without it. Only then: a copy at
  // another place has a store of its own, so the first such check of a checkout takes as long as a check after a new clone.
  const others = strangers(j, dir)
  if (others.length) {
    const what = others.map(o => `${o.file}:${o.line} (${o.why})`).join(', '), name = dir.split('/')[1]
    ;(ctx.say ?? ctx.progress)?.(`another game does not load, and the compiler stops there before it looks at ${name}: ${what}. It is left out: ${name} is checked alone, in a copy under ${ALONE}. The first such check of a checkout takes about a minute, later ones under half of one.`)
    await lock('alone', async () => { linked(dir); r = await turn(() => exec(BLOOD, ['--json', 'check', '--all-errors', dir], { ...ctx, cwd: join(ROOT, ALONE), env: process.env.BLOOD_DB ? { BLOOD_DB: `${process.env.BLOOD_DB}-alone` } : {} }), ctx.signal) }, { signal: ctx.signal }); j = json(r.out)
    left = `alone: ${others.map(o => `${o.folder} does not load (${o.file}:${o.line})`).join(', ')} and was left out`
    if (r.code === 0 && j?.ok !== false) return left
  }
  // A view that is handed back is refused twice for one line.
  const told = j?.diagnostics?.length ? j.diagnostics.map(shorten) : refusals(r.all), spot = x => /^(\S+:\d+):\d+ (\w+):/.exec(x) ?? [], live = new Set(told.map(spot).filter(m => m[2] === 'live_view').map(m => m[1]))
  const all = told.filter(x => { const m = spot(x); return m[2] !== 'view_escapes' || !live.has(m[1]) }), syntax = all.filter(x => x.includes(' syntax_error: '))
  // A file that does not parse makes everything that uses it fail too.
  const list = syntax.length ? syntax : all, rest = all.length - list.length
  throw new Refusal(`${left ? `checked ${left}; these are its own:\n` : ''}${list.length} error${list.length > 1 ? 's' : ''}\n${list.slice(0, 12).join('\n')}${list.length > 12 ? `\n… ${list.length - 12} more` : ''}${rest ? `\n${rest} other error${rest > 1 ? 's' : ''} may only follow from this` : ''}`)
}
/// The compiler refuses to test where no test is asked for, as it does where something is wrong: `none` tells the two apart.
const none = j => j?.refusals?.length > 0 && j.refusals.every(x => x.why === 'no matching tests')
/// While other games are built at the same moment it may lose track of which tests belong to a game (Blood 0.0.25), and then asks for those of the whole workspace. A second question gets the right answer.
export const lost = j => !!j?.refusals?.length && j.refusals.every(x => x.name === 'selection' && /^over \d+ tests; pass --all-reaching$|^incomplete .* dependency evidence$/.test(x.why))
export async function test(ctx, pkg, name) {
  const once = async more => { const r = await turn(() => exec(BLOOD, ['--json', 'test', ...(pkg ? [pkg] : []), ...more], { ...kept(ctx, pkg?.startsWith('games/') ? `tests-${pkg.slice(6)}` : 'tests'), timeout: 900000, limit: 8 << 20 }), ctx.signal); return [r, json(r.out)] }
  const ask = async (...more) => { const a = await once(more); return pkg && lost(a[1]) ? once(more) : a }
  const where = pkg || 'the workspace', broken = j => { if (lost(j) && pkg) throw new Refusal(`the compiler could not tell which tests belong to ${where}, so none ran. Do it again when no other build runs`); if (j?.refusals?.length && !none(j)) { const list = refusals(j.refusals.map(x => x.why).join('\n')); throw (pkg?.startsWith('games/') ? foreign(`the tests of ${where} cannot be built, so none ran`, list, pkg) : null) ?? new Refusal(`${where} does not compile, so no test ran\n${list.slice(0, 12).join('\n')}`) } }
  const [r, j] = await ask(...(name ? ['-k', name] : [])); broken(j)
  if (none(j) || j && !j.choices?.length && !j.diagnostics?.length && r.code !== 1) {
    if (name && !pkg) throw new Refusal(`no test has "${name}" in its title, so none ran`)
    if (name) { const [, all] = await ask('--list'); broken(all); const t = (all?.choices ?? []).filter(c => c.depth === 0).map(c => c.name.slice(c.name.indexOf('.') + 1))
      if (t.length) throw new Refusal(`no test of ${pkg} has "${name}" in its title, so none ran. It has ${t.length}:\n${t.slice(0, 12).map(x => '    ' + x).join('\n')}${t.length > 12 ? `\n    … ${t.length - 12} more` : ''}`) }
    // That there is no test says nothing about the rest.
    try { await typed(ctx, pkg) } catch (e) { if (e.refusal) e.message = `${where} does not compile, and it has no tests\n${e.message}`; throw e }
    const own = pkg?.split('/').at(-1); return `${where} compiles and has no tests yet${own ? `. A first one goes into ${pkg}/${own}_tests.blood:\n    namespace ${own}\n\n    test "two and two make four" { assert 2u32 + 2 == 4 }` : ''}`
  }
  if (!j?.choices?.length) throw new Refusal(refusals(j?.diagnostics?.join('\n') || r.all).slice(0, 12).join('\n'))
  const bad = j.choices.filter(c => !c.cached && !c.replay_passed && c.observation?.stop !== 'Complete'), ok = j.choices.length - bad.length
  if (r.code === 0 && !bad.length) return `ok: ${j.choices.length} tests pass${pkg ? ` in ${pkg}` : ''}`
  throw new Refusal(`${bad.length} of ${j.choices.length} tests fail\n` + bad.slice(0, 10).map(c => {
    const d = c.refusal || c.observation?.detail || '', at = /\(?((?:engine|games)\/[^\s():]+:\d+)/.exec(d)?.[1] || '', why = d.split('\n').filter(l => l && !/^\s*#|backtrace/.test(l))
    return `${at || c.name}  "${c.name}"\n    ${why.map(l => l.replace(/^blood (failure|trap): /, '').replace(/ in \S+:.*?(?= at |\(|$)/, '').trim()).slice(0, 4).join('\n    ')}`
  }).join('\n') + (ok ? `\n${ok} pass` : ''))
}
export async function lint(ctx, pkg) {
  const r = await turn(() => exec(BLOOD, ['lint', ...(pkg ? [pkg.split('/')[1]] : [])], { ...ctx, limit: 4 << 20 }), ctx.signal)
  const list = r.all.split('\n').flatMap(l => { const m = /^((?:engine|games)\/\S+?:\d+:\d+|[\w.]+): (warning|advice|error) lint\[(\w+)\] \([^)]*\): (.*?)(?: \| fix: (.*))?$/.exec(l); return m ? [{ at: m[1], level: m[2], name: m[3], why: m[4], fix: m[5] }] : [] }).filter(x => pkg ? x.at.startsWith(pkg + '/') || x.at.startsWith(pkg.split('/')[1] + '.') : /^(engine|games)\//.test(x.at))
  return list.length ? `${list.length} finding${list.length > 1 ? 's' : ''}\n` + list.slice(0, 30).map(x => `${x.at} ${x.name}: ${x.why}${x.fix ? `\n    fix: ${x.fix}` : ''}`).join('\n') + (list.length > 30 ? `\n… ${list.length - 30} more; name a package to narrow it` : '') : 'ok: no findings'
}

/// Changes whenever a file that can matter to a build of `g` changes. With `whole` it is made of what the files hold, else of their times and sizes: a few milliseconds less, but
/// another one after every checkout, merge or `touch`.
function stamp(g, whole, web) {
  const h = createHash('sha256'), add = f => { if (whole) { const b = readFileSync(f); h.update(`${rel(f)}:${b.length}\n`).update(b) } else { const s = statSync(f); h.update(`${f}:${s.mtimeMs}:${s.size}\n`) } }
  const walk = d => { for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) if (e.isDirectory()) { if (e.name !== 'third_party') walk(join(d, e.name)) } else if (e.isFile()) add(join(d, e.name)) }
  for (const d of ['engine', 'organs', join('games', g)]) if (existsSync(join(ROOT, d))) walk(join(ROOT, d))
  for (const f of ['package.lock', 'workspace.blood', 'tools/build-web.sh', 'tools/wasm-ld.sh', 'tools/wasm-ld-threads.sh', 'tools/wasm/held.mjs']) add(join(ROOT, f))
  if (web) {
    for (const d of ['tools/wasm', 'library/models', 'library/styles', 'games/wgsl_lab']) walk(join(ROOT, d))
    for (const f of ['tools/bake.sh', 'tools/wgsl-wasm.sh', 'tools/web-fonts.mjs', 'tools/web-styles.mjs', 'tools/library-files.mjs', 'tools/web-version.mjs', 'tools/wasm-ld-deep.sh']) add(join(ROOT, f))
    for (const f of sources(g)) if (!f.startsWith(join(ROOT, 'games', g) + '/')) add(f)
    h.update(JSON.stringify(['THREADS', 'FONTS', 'COMMENTS', 'WITHOUT', 'KEEP_NAMES', 'PACKED', 'BAKE', 'WASM_LD'].map(k => process.env['BONES_' + k])))
  }
  return h.digest('hex')
}
/// Where a program is started from. macOS keeps compiled shaders between runs only for programs with a bundle identity;
/// all sessions share one name for a game, so they share its shaders.
function home(ctx, g, exe) {
  if (process.platform !== 'darwin') return exe
  const app = ctx.session.path('apps', `${g}.app`, 'Contents', 'MacOS', g); if (existsSync(app) && statSync(app).ino === statSync(exe).ino) return app
  rmSync(app, { force: true }); linkSync(exe, app)
  writeFileSync(join(dirname(app), '../Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>bones.dev.${g.replaceAll('_', '-')}</string><key>CFBundleExecutable</key><string>${g}</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>\n`)
  return app
}
/// How a program is built that somebody only wants to try: with machine code kept for each function, optimised a little.
const QUICK = ['--dev', '--opt', '2']
/// Two builds in one store of the compiler can cancel each other, so sessions take turns.
const alone = (f, signal) => lock('compiler', f, { signal })
/// Builds into the session's own folder and returns the program, or the folder of the web build. Does nothing when no
/// source has changed since, so an unchanged game starts at once even when every compiler slot is taken. Tells `ctx.progress`
/// that it builds, and every 10 s that it still does: on a busy machine it may wait minutes for other builds.
/// With `ctx.quick` it makes what one looks at while working, in the session's folder `try`: after a changed line in seconds, not in half a minute or a whole one. The code plays the same, tick for tick, and
/// is neither small nor fast. Those builds use what the compiler has kept of each function and may run side by side.
export async function build(ctx, g, web) {
  game(g); const t0 = Date.now(); let begun = false
  const tell = () => { if (!ctx.signal?.aborted) ctx.progress?.(`building ${g}${web ? ' for the browser' : ''}${Date.now() - t0 < 1000 ? '' : `: ${Math.round((Date.now() - t0) / 1000)} s${begun ? '' : ', waiting for another build to end'}`}`) }, timer = setInterval(tell, 10000)
  const kind = web ? 'web' : ctx.quick ? 'try' : 'native'
  try { return await lock(`${ctx.session.name}-${g}-${kind}`, async () => {
    if (web && ctx.quick) {
      const to = ctx.session.path('try', g, 'x').slice(0, -2), r = await turn(() => { begun = true; return exec(join(ROOT, 'tools/build-web.sh'), [g, '--quick'], { ...ctx, env: { ...ctx.env, BONES_SESSION: ctx.session.name } }) }, ctx.signal)
      if (r.code) throw unbuilt(g, ' for the web', r)
      return to
    }
    const mark = ctx.session.path('stamps', `${g}-${kind}`), now = stamp(g, false, web), was = existsSync(mark) ? readFileSync(mark, 'utf8').split('\n') : [], exe = ctx.session.path(ctx.quick ? 'try/bin' : 'bin', g), dir = ctx.session.path('web', g, 'game.wasm').slice(0, -10)
    const there = web ? ['index.html', 'host.js', 'game.wasm', 'wgsl.wasm'].every(f => existsSync(join(dir, f))) : existsSync(exe), done = () => web ? dir : home(ctx, g, exe)
    if (there && was[0] === now) return done()
    const held = stamp(g, true, web), keep = () => { writeFileSync(mark, `${now}\n${held}`); return done() }
    if (there && was[1] === held) return keep()
    rmSync(mark, { force: true }); tell()
    if (!web) {
      const run = () => { begun = true; return exec(BLOOD, ['build', `${g}.main`, ...(ctx.quick ? QUICK : []), '-o', exe], ctx) }, r = await turn(() => ctx.quick ? run() : alone(run, ctx.signal), ctx.signal)
      if (r.code) throw unbuilt(g, '', r)
      return keep()
    }
    // A removed asset must not survive in a session's delivery.
    rmSync(dir, { recursive: true, force: true })
    const r = await turn(() => alone(() => { begun = true; return exec(join(ROOT, 'tools/build-web.sh'), [g, dir], { ...ctx, env: { ...ctx.env, BONES_AGENT: '1' } }) }, ctx.signal), ctx.signal)
    if (r.code) throw unbuilt(g, ' for the web', r)
    return keep()
  }, { signal: ctx.signal }) } finally { clearInterval(timer) }
}

/// The complete small games to begin from: every folder games/start_KIND, with the line its package.blood begins with.
export const kinds = () => Object.fromEntries(readdirSync(join(ROOT, 'games')).filter(g => /^start_[a-z0-9_]+$/.test(g) && existsSync(join(ROOT, 'games', g, 'package.blood')) && /^\s*entry:/m.test(readFileSync(join(ROOT, 'games', g, 'package.blood'), 'utf8'))).sort()
  .map(g => [g.slice(6), readFileSync(join(ROOT, 'games', g, 'package.blood'), 'utf8').split('\n')[0].replace(/^\/\/\/\s*(`\w+`:\s*)?/, '')]))
/// Whether a game is made of sprites.
export const flat = g => /name: "sprite"/.test(readFileSync(join(ROOT, 'games', g, 'package.blood'), 'utf8'))
/// The kind somebody means by `first`, `first-person` or `First Person`.
export function kindOf(words) {
  const all = Object.keys(kinds()), w = String(words).toLowerCase().replace(/[^a-z0-9]/g, ''), hits = w ? all.filter(k => k === w || w.startsWith(k)) : []
  if (!hits.length) throw new Refusal(`there is no kind "${words}"`, `pick one of:\n${Object.entries(kinds()).map(([k, t]) => `  ${k}: ${t}`).join('\n')}`)
  return hits.sort((a, b) => b.length - a.length)[0]
}
/// Copies games/start_KIND, or without a kind games/starter with engine/agent wired in, under a new name. `empty`: a game of that kind with nothing in it yet.
export function create(name, kind, settings = [], lighting = [], empty = false) {
  if (typeof name !== 'string' || !/^[a-z][a-z0-9_]{1,30}$/.test(name)) throw new Refusal(`"${name}" cannot be a game name`, 'use small letters, digits and _, starting with a letter')
  if (existsSync(join(ROOT, 'games', name)) || existsSync(join(ROOT, 'engine', name)) || existsSync(join(ROOT, 'organs', name)) || ['math', 'image', 'std', 'main'].includes(name)) throw new Refusal(`the name "${name}" is taken`, `pick another; games: ${games().join(', ')}`)
  const to = join(ROOT, 'games', name)
  if (empty) { writeEmpty(to, name, kindOf(kind), t => tuneScene(t, lighting)); return rel(to) }
  if (kind !== undefined) {
    const old = 'start_' + kindOf(kind), word = new RegExp(`\\b${old}(?=\\b|_tests\\b)`, 'g')
    const source = settings.length && tuneStarter(readFileSync(join(ROOT, 'games', old, old + '.blood'), 'utf8'), settings)
    cpSync(join(ROOT, 'games', old), to, { recursive: true, filter: f => !/^(still\.webp|day(_\w+)?\.blood)$/.test(basename(f)) }) // the day_ files of start_world try its people for ourselves
    if (source) writeFileSync(join(to, old + '.blood'), source)
    rmSync(join(to, 'assets/grafts'), { recursive: true, force: true }) // made for that game, not for this one
    for (const f of readdirSync(to, { recursive: true }).map(f => join(to, f)).filter(f => /\.(blood|scene|film|task|txt|md)$/.test(f))) {
      const a = readFileSync(f, 'utf8'), b = (f.endsWith('.scene') ? tuneScene(a, lighting) : a).replace(word, name); if (a !== b) writeFileSync(f, b); if (basename(f).includes(old)) renameSync(f, join(dirname(f), basename(f).replace(old, name)))
    }
    return rel(to)
  }
  const from = join(ROOT, 'games/starter'); cpSync(from, to, { recursive: true })
  const swap = (f, pairs) => { let s = readFileSync(f, 'utf8'); for (const [a, b] of pairs) { if (!s.includes(a)) throw new Refusal(`games/starter has changed: "${a}" is missing`, 'update create() in tools/agent/build.mjs'); s = s.replaceAll(a, b) } writeFileSync(f, s) }
  try {
    swap(join(to, 'package.blood'), [['/// `starter`: a small finished game to read first. Copy this folder to begin a new one.', `/// \`${name}\`: say here what the game is.`], ['"starter"', `"${name}"`], ['"starter.main"', `"${name}.main"`], ['deps: [', 'deps: [Dep { name: "agent" }, ']])
    swap(join(to, 'recipes.blood'), [['What the starter makes from text', 'What the game makes from text']])
    rmSync(join(to, 'still.webp'), { force: true }); writeFileSync(join(to, 'README.md'), `# ${name}\n\nSay here what the game is, how it is played and what it costs.\n`)
    const src = join(to, name + '.blood'); cpSync(join(to, 'starter.blood'), src); rmSync(join(to, 'starter.blood'))
    for (const f of readdirSync(to).filter(f => f.endsWith('.blood') && f !== 'package.blood')) swap(join(to, f), [['namespace starter', `namespace ${name}`]])
    swap(src, [['/// The starter: an evening walk along a path, waking stone lanterns. Copy it to begin a new game.', `/// ${name}: an evening walk along a path, waking stone lanterns. Change it into your game.`], ['"Bones starter"', `"${name}"`],
      ['    app: app.App\n', '    app: app.App\n    agent: agent.Agent\n'], ['Game { app: window,', 'Game { agent: agent.Agent.open(), app: window,'],
      ['    if !g.app.begin() { return }\n', '    if !g.app.begin() { return }\n    if !g.agent.begin(mut g.app) { return }\n'],
      ['    let camera = g.hero.camera(g.world)\n', `    // What tools and the playtester may see. Add a line for everything worth checking.
    g.agent.player(me, g.hero.actor.walker.yaw)
    g.agent.control("left", app.KEY_A)
    g.agent.control("right", app.KEY_D)
    g.agent.control("forward", app.KEY_W)
    g.agent.control("back", app.KEY_S)
    for k in 0..LANTERNS.len() {
        g.agent.marker("lantern \${k + 1}", g.world.ground(LANTERNS[k].0, LANTERNS[k].1))
        g.agent.goal("lantern \${k + 1}", g.lit[k])
    }
    let camera = g.agent.view(g.hero.camera(g.world))
    if !g.agent.drawing() { return g.app.end() }
    g.agent.zone_start("draw")\n`],
      ['    let _ = c.submit()\n', '    g.agent.count(c)\n    let _ = c.submit()\n    g.agent.zone_end()\n']])
  } catch (e) { rmSync(to, { recursive: true, force: true }); throw e }
  return rel(to)
}
