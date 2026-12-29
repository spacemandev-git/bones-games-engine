// The compiler reads every package of a checkout before it builds one. A package whose files do not parse, whose package.blood is broken, or that names a game with a `main` in its deps, so stops
// the builds of everybody. tools/blood asks here when a command about one package failed: when all that was named lies in packages which that one does not need, it is run again in a copy of the
// checkout that holds only what it needs. There is one such copy, build/agent/alone, so that the compiler's store for it is used again; it begins with what the checkout has built already.
//   node tools/agent/alone.mjs FOLDER ARGS…   FOLDER/out and FOLDER/err are what `blood ARGS` said. FOLDER/again is there when it was run again, and the exit code is that run's;
// without it the fault is its own, or nobody can tell, and what was said holds
import '../windows.mjs'
import { spawn } from 'node:child_process'; import { copyFileSync, existsSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { join, resolve } from 'node:path'
import { ROOT, lock } from './core.mjs'

export const ALONE = 'build/agent/alone'
const text = f => { try { return readFileSync(f, 'utf8') } catch { return '' } }
/// The packages of a workspace: [{ dir, name, deps }], also those whose package.blood does not parse.
export function members(root = ROOT) {
  const dirs = [.../"([^"]+)"/g[Symbol.matchAll](/members:\s*\[([^\]]*)\]/.exec(text(join(root, 'workspace.blood')))?.[1] ?? '')].flatMap(([, m]) => m.endsWith('/*') ? (existsSync(join(root, m.slice(0, -2))) ? readdirSync(join(root, m.slice(0, -2))).map(n => m.slice(0, -1) + n) : []) : [m])
  return dirs.filter(d => existsSync(join(root, d, 'package.blood'))).map(dir => { const t = text(join(root, dir, 'package.blood')); return { dir, name: /\bname:\s*"([^"]+)"/.exec(t.replace(/Dep\s*\{[^}]*\}/g, ''))?.[1] ?? dir.split('/').pop(), deps: [...t.matchAll(/Dep\s*\{\s*name:\s*"([^"]+)"/g)].map(m => m[1]) } })
}
/// A package and all that it needs.
export function needed(all, own) { const seen = new Set([own]); for (const p of seen) for (const n of p.deps) { const q = all.find(x => x.name === n); if (q) seen.add(q) } return [...seen] }
const VALUED = /^(-[ko]|--(target|emit|opt|lto|pgo|emit-header|rt-prefix|state-type|tag|skip-tag|seed|seeds|timeout|slowest|replay|engine|fuzz|trials|slot|db|color|store-branch))$/
/// The one package that a command is about, by its folder, a file in it, its name or its entry (`my_game.main`); none for several, for none, and for names of functions.
export function about(all, args) {
  const verb = args.findIndex(a => !a.startsWith('-')), named = args.slice(verb + 1).filter((a, i, l) => !a.startsWith('-') && !VALUED.test(l[i - 1] ?? '')), of = a => all.find(p => a === p.dir || a.startsWith(p.dir + '/') || a === p.name || a === `${p.name}.main`)
  return named.length === 1 ? of(named[0].replace(/^\.\//, '').replace(/\/$/, '')) ?? null : null
}
/// Whose fault it is, when it is that of packages which `own` does not need: what to say of them. '' when a file of its own or of what it needs is named, or none at all.
export function others(all, own, said, root = ROOT) {
  const mine = needed(all, own), at = [...said.replaceAll('\\\\', '/').replaceAll(root + '/', '').matchAll(/(?<![\w./-])((?:[\w-]+\/)+[\w-]+\.blood)(?:: ?(\d+))?/g)].map(m => [m[1], m[2]]).filter(([f]) => existsSync(join(root, f)))
  // A program is one only as long as no package has it in its deps.
  const by = /no workspace member lists its package/.test(said) ? all.filter(p => !mine.includes(p) && p.deps.includes(own.name)) : []; if (by.length) return `${by.map(p => p.dir).join(' and ')} ${by.length > 1 ? 'name' : 'names'} ${own.name} in deps, and what others depend on is no program for the compiler`
  if (!at.length || at.some(([f]) => mine.some(p => f.startsWith(p.dir + '/')))) return ''
  // What does not parse is the cause; names that are missing in another file only follow from it.
  const lines = said.split('\n').filter(l => /syntax_error|package\.blood/.test(l)).join('\n'), worth = ([f, n]) => 2 * lines.includes(f) + !!n, first = new Map(); for (const [f, n] of at.sort((a, b) => worth(b) - worth(a))) { const d = all.find(p => f.startsWith(p.dir + '/'))?.dir ?? f; if (!first.has(d)) first.set(d, `${d} does not load (${f}${n ? ':' + n : ''})`) }
  return [...first.values()].join(', ')
}
/// Brings that copy to what the checkout is at this moment: these packages of `all`, as hard links. A file that was deleted is gone from it, and one that an editor replaced is the new one. The
/// folder itself stays, for the compiler empties its store for one that was made again. It only reads there; what it may write (the lock of packages) is a copy of its own. Gives the number of files.
export function linked(own, all, root = ROOT) {
  const to = join(root, ALONE), stat = f => lstatSync(f, { throwIfNoEntry: false }), keep = new Set(own.flatMap(p => p.dir.split('/').map((_, i, l) => l.slice(0, i + 1).join('/')))); mkdirSync(to, { recursive: true }); let n = 0
  const sweep = d => { for (const e of readdirSync(join(to, d), { withFileTypes: true })) { const f = d + e.name; if (!keep.has(f)) rmSync(join(to, f), { recursive: true, force: true }); else if (!own.some(p => p.dir === f)) sweep(f + '/') } }; sweep('')
  const walk = (from, into) => { mkdirSync(into, { recursive: true }); const left = new Set(readdirSync(into))
    for (const e of readdirSync(from, { withFileTypes: true })) { const a = join(from, e.name), b = join(into, e.name), dir = e.isDirectory(); if (dir ? /^(node_modules|build|\.git)$/.test(e.name) : !e.isFile()) continue
      const was = left.delete(e.name) && stat(b); if (dir) { if (was && !was.isDirectory()) rmSync(b); walk(a, b); continue }
      n++; const is = stat(a); if (was && was.ino === is?.ino && was.dev === is.dev) continue
      if (was) rmSync(b, { recursive: true }); try { linkSync(a, b) } catch { copyFileSync(a, b) } }
    for (const f of left) rmSync(join(into, f), { recursive: true, force: true }) }
  for (const { dir } of own) walk(join(root, dir), join(to, dir))
  // The compiler refuses a lock with a library that nobody here asks for. One that no package of the checkout names is needed by another library, and stays.
  const names = ps => new Set(ps.flatMap(p => p.deps)), here = names(own), any = names(all)
  if (existsSync(join(root, 'package.lock'))) writeFileSync(join(to, 'package.lock'), text(join(root, 'package.lock')).replace(/^ *LockedDep \{\n[^]*?\n *\}\n/gm, b => { const n = /name: "([^"]+)"/.exec(b)?.[1]; return here.has(n) || !any.has(n) ? b : '' }))
  const toolchain = /toolchain: "[^"]+", /.exec(text(join(root, 'workspace.blood')))?.[0] ?? ''
  writeFileSync(join(to, 'workspace.blood'), `Workspace { ${toolchain}members: [${own.map(p => `"${p.dir}"`).join(', ')}] }\n`); return n
}

if (import.meta.main) {
  const [told, ...args] = process.argv.slice(2); if (args[0] === '--slot') args.splice(0, 2)  // tools/blood puts it there and does so again
  const all = members(), own = resolve('.') === ROOT ? about(all, args) : null, why = own && others(all, own, text(join(told, 'out')) + '\n' + text(join(told, 'err')))
  if (!why) process.exit(0)
  const mine = needed(all, own), test = args.includes('test')
  const note = `tools/blood: ${why}. Not needed for ${own.dir}: left out, and done in a copy with only the packages it is made of, ${mine.length} of ${all.length} (${ALONE})${test ? '. Tests of packages that use it do not run there' : ''}`
  const abs = args.map((a, i) => args[i - 1] === '-o' ? resolve(a) : a), env = { ...process.env, BONES_ALONE: '1', ...(process.env.BLOOD_DB ? { BLOOD_DB: `${process.env.BLOOD_DB}-alone` } : {}) }; delete env.BONES_IN_SLOT
  try { process.exitCode = await lock('alone', () => { linked(mine, all); writeFileSync(join(told, 'again'), ''); console.error(note); return new Promise((ok, no) => spawn(join(ROOT, 'tools/blood'), abs, { cwd: join(ROOT, ALONE), env, stdio: 'inherit' }).on('error', no).on('close', c => ok(c ?? 1))) }) } catch (e) { console.error(e.message); process.exitCode = 1 }
}
