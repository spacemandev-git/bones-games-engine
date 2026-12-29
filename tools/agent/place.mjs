// A game may live in any folder, with one engine beside it for many games. The engine is only read; what is written goes into build/ of the game's folder and into the cache of the user.
// Blood takes no package from outside the folder of its workspace, neither by a path nor through a link. So the game gets a workspace of its own in ~/.cache/bones/place: links to everything in the
// engine, games/NAME for the game and build for its build/. All tools work there as they do in the engine's own folder, and tools/blood compiles for all such games in one copy of hard links (alone.mjs).
// tools/bones loads this file before core.mjs, which asks BONES_PLACE where it stands. Without it everything is as it was: the game lies in games/ of the engine.
import { accessSync, constants, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'; import { homedir } from 'node:os'; import { basename, dirname, join, resolve, sep } from 'node:path'

const ENGINE = realpathSync(join(import.meta.dirname, '../..')), CACHE = process.env.BONES_CACHE || join(homedir(), '.cache/bones'), NAME = /^[a-z][a-z0-9_]{0,40}$/
const under = (f, d) => f === d || f.startsWith(d + sep), text = f => { try { return readFileSync(f, 'utf8') } catch { return '' } }
const no = (why, todo) => { console.error(`${why}\nDo: ${todo}`); process.exit(2) }

const above = function* (d) { for (; ; d = dirname(d)) { yield d; if (dirname(d) === d) return } }
/// In an engine, this one or another, games lie in games/.
const engine = d => under(d, ENGINE) || [...above(d)].some(at => existsSync(join(at, 'tools/bones')))
/// The folder that `d` belongs to: the nearest upwards with a package.blood or a workspace.blood; of a package without one of its own, that of the workspace it lies directly in.
function home(d) {
  if (engine(d)) return; const has = (at, f) => existsSync(join(at, f)), at = [...above(d)].find(at => has(at, 'package.blood') || has(at, 'workspace.blood'))
  return at && !has(at, 'workspace.blood') && has(dirname(at), 'workspace.blood') ? dirname(at) : at
}
/// The packages of such a folder, NAME and where: itself, and those directly in it.
export function packagesIn(d) {
  const out = {}; for (const at of [d, ...readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory() && !/^(\.|build$|node_modules$)/.test(e.name)).map(e => join(d, e.name))]) {
    if (!existsSync(join(at, 'package.blood'))) continue
    const n = /\bname:\s*"([^"]+)"/.exec(text(join(at, 'package.blood')).replace(/\/\/.*|Dep\s*\{[^}]*\}/g, ''))?.[1] ?? basename(at); if (NAME.test(n)) out[n] ??= at
  }
  return out
}
/// Nobody could tell a game from one of the engine with the same name.
function free(n, at) { const its = ['games', 'engine', 'organs'].map(k => join(ENGINE, k, n)).find(existsSync); if (its) no(`the game in ${at} is called "${n}", and so is ${its} of the engine`, 'give yours another name, in package.blood and behind each "namespace"') }
/// Makes that workspace for the folder `d`, or brings it up to date, and tells where it is.
export function lay(d, name) {
  const key = s => createHash('sha256').update(s).digest('hex').slice(0, 16), all = join(CACHE, 'place'); mkdirSync(all, { recursive: true, mode: 0o700 })
  const to = join(realpathSync(all), key(`${ENGINE}\n${d}`)), want = new Map(), own = { ...packagesIn(d), ...name ? { [name]: d } : {} }
  for (const n of readdirSync(ENGINE)) if (!/^(\..*|games|build)$/.test(n)) want.set(n, join(ENGINE, n))
  for (const n of readdirSync(join(ENGINE, 'games'))) want.set(`games/${n}`, join(ENGINE, 'games', n))
  for (const [n, at] of Object.entries(own)) { free(n, at); want.set(`games/${n}`, at) }
  // It ignores itself, for a game may have no .gitignore.
  const build = join(d, 'build'); mkdirSync(build, { recursive: true }); if (!existsSync(join(build, '.gitignore'))) writeFileSync(join(build, '.gitignore'), '*\n'); want.set('build', build)
  if (!existsSync(to)) for (const n of readdirSync(all)) { const from = text(join(all, n, 'place')); if (from && !(existsSync(from) && existsSync(join(all, n, 'engine')))) rmSync(join(all, n), { recursive: true, force: true }) } // of folders that are gone
  mkdirSync(join(to, 'games'), { recursive: true }); if (text(join(to, 'place')) !== d) writeFileSync(join(to, 'place'), d)
  const target = f => { try { return readlinkSync(f).replace(/^\\\\\?\\|[\\/]$/g, '') } catch { return '' } }
  for (const f of [...readdirSync(to), ...readdirSync(join(to, 'games')).map(n => `games/${n}`)]) if (lstatSync(join(to, f), { throwIfNoEntry: false })?.isSymbolicLink() && target(join(to, f)) !== want.get(f)) rmSync(join(to, f), { force: true })
  for (const [f, from] of want) try {
    // Windows lets everybody link folders, but not files. A copy would take the write protection of the engine with it, and the next one could not go over it.
    if (process.platform === 'win32' && !statSync(from).isDirectory()) { const at = join(to, f), is = readFileSync(from); if (!existsSync(at) || !is.equals(readFileSync(at))) { rmSync(at, { force: true }); writeFileSync(at, is) } } else symlinkSync(from, join(to, f), 'junction')
  } catch (e) { if (e.code !== 'EEXIST') throw e }
  return to
}
/// The folder that this command is about, and its words with the name of a game where its path stood; no folder when it is about the engine's own.
export function placed(words, cwd = realpathSync(process.cwd())) {
  const verb = words[0] === 'character' && words[1] === 'new' ? 2 : words[0] === 'new' ? 1 : 0, rest = words.slice(verb || 1), real = w => { const f = resolve(cwd, w); return existsSync(f) ? realpathSync(f) : f }, path = w => /[\\/]|^\.\.?$/.test(w)
  if (verb) {
    const i = rest.findIndex((w, k) => !w.startsWith('-') && (!rest[k - 1]?.startsWith('--') || /=|^--(empty|own|bare)$/.test(rest[k - 1]))), to = real(rest[i] ?? ''), up = dirname(to); if (i < 0 || engine(up)) return { words }
    const its = home(up); if (its && existsSync(join(its, 'package.blood'))) no(`${to} would lie inside the game ${its}`, `stand beside it: cd ${dirname(its)}`)
    if (!NAME.test(basename(to))) no(`"${basename(to)}" cannot be a game name`, 'use small letters, digits and _, starting with a letter')
    free(basename(to), to); mkdirSync(to, { recursive: true }); rest[i] = basename(to); return { at: realpathSync(to), name: basename(to), words: [...words.slice(0, verb), ...rest] }
  }
  // A game by its path, or by the name of its folder where one stands beside it.
  let at = home(cwd); const alone = !at && !engine(cwd)
  for (const [i, w] of rest.entries()) if (!w.startsWith('-') && (path(w) || alone && NAME.test(w)) && existsSync(join(resolve(cwd, w), 'package.blood'))) {
    const d = home(real(w)), n = d && Object.entries(packagesIn(d)).find(x => x[1] === real(w))?.[0]; if (n) { rest[i] = n; at = d } }
  // In a folder without a game: a server for an assistant makes its games there, but not all over somebody's home. An engine that nobody may write to has no place for what is made either.
  const can = d => { try { accessSync(d, constants.W_OK); return true } catch { return false } }
  if (alone && !at && (words[0] === 'mcp' && cwd !== realpathSync(homedir()) && can(cwd) || !can(ENGINE))) at = cwd
  return { at, words: [...words.slice(0, 1), ...rest] }
}
if (!process.env.BONES_PLACE) { const { at, name, words } = placed(process.argv.slice(2)); if (at) { process.env.BONES_PLACE = lay(at, name); process.argv.splice(2, Infinity, ...words) } }
