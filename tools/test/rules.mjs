// The rules of tools/test.mjs: which tests there are, what a result depends on, and what counts as a pass.
// The digest of this file is part of every kept result, so a change here makes all of them void. Keep out of it what decides nothing.
import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, readdirSync, readlinkSync, realpathSync, statSync } from 'node:fs'
import { homedir, release } from 'node:os'; import { basename, delimiter, dirname, join, sep } from 'node:path'

export const sha = (...parts) => { const h = createHash('sha256'); for (const p of parts) h.update(p); return h.digest('hex') }
export const closure = (from, next) => { const all = new Set(from); for (const n of all) for (const m of next(n)) all.add(m); return all }
const SELF = sha(readFileSync(import.meta.filename)), read = f => { try { return readFileSync(f) } catch { return '' } }

/// How the tests of packages are built and run. Part of what a result depends on.
export const RELEASE = ['test', '--release', '--exact', '--timeout', '120', '--slowest', '9999'], TURNS = ['test', '--engine', 'vm', '--exact', '--timeout', '120', '--slowest', '9999']

/** The files of a checkout that Git tracks or would track, each with its digest. What Git ignores is no part of a result: tools/test/audit.mjs tells when a test reads such a file. */
export class Checkout {
  constructor(root) {
    this.root = root; this.seen = new Map(); this.files = this.list(); this.known = new Set(this.files)
    for (const f of this.files ?? []) for (let d = dirname(f); d !== '.' && !this.known.has(d); d = dirname(d)) this.known.add(d)
  }
  /// Null where there is no Git: nothing can be kept then.
  list() { try { return [...new Set(execFileSync('git', ['ls-files', '-coz', '--exclude-standard'], { cwd: this.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).split('\0').filter(Boolean))].sort() } catch { return null } }
  look(f) { try { const s = lstatSync(join(this.root, f)); return { mark: `${s.ino} ${s.size} ${s.ctimeMs}`, link: s.isSymbolicLink(), run: s.mode & 0o111 ? 'x' : '-' } } catch { return null } }
  /// What is in a file, and the mark of that moment. Null when it is gone.
  file(f) {
    if (!this.seen.has(f)) { const l = this.look(f), p = join(this.root, f); let sum = null; if (l) try { sum = sha(l.run, l.link ? readlinkSync(p) : readFileSync(p)) } catch { } this.seen.set(f, sum && { mark: l.mark, sum }) }
    return this.seen.get(f)
  }
  digest(files) { return sha(files.map(f => `${f} ${this.file(f)?.sum ?? 'gone'}\n`).join('')) }
  /// Whether nothing has touched these files since their digest was taken, not even to put the same back.
  still(files) { return files.every(f => (this.look(f)?.mark ?? null) === (this.file(f)?.mark ?? null)) }
}

const bloods = (d, out = []) => { for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) { if (!/^(third_party|assets|node_modules)$/.test(e.name)) bloods(join(d, e.name), out) } else if (e.name.endsWith('.blood')) out.push(join(d, e.name)); return out }
/// Services that let a test see nothing but its own numbers.
const SEALED = /^\s*std\.mem\.Arena\s*$/, CLOCK = /std\.perf|now_ns|now_ms/
/**
 * The packages of a checkout: their tests, what they need, and what they name.
 * `drawing` tests open a GPU. `timed` ones look at a clock. `pure` ones provide no service, so Blood itself promises that they reach no file, socket, clock or driver:
 * their result follows from the source alone, and f32 maths is the same to the bit on every machine (the suite `same` holds that up).
 * `named` are paths of the checkout outside the package that stand in its texts: a test that opens one depends on it.
 */
export function packages(co) {
  const pkgs = new Map(), drawing = new Set(), timed = new Set(), pure = new Set(), env = new Set(), all = new Set(), at = f => join(co.root, f)
  for (const top of ['engine', 'organs', 'games', 'grafts', 'tools']) for (const d of existsSync(at(top)) ? readdirSync(at(top)) : []) {
    const dir = `${top}/${d}`; if (!existsSync(at(`${dir}/package.blood`))) continue
    const text = readFileSync(at(`${dir}/package.blood`), 'utf8'), name = /name:\s*"([^"]+)"/.exec(text)[1], tests = [], named = new Set()
    for (const full of bloods(at(dir))) {
      const whole = readFileSync(full, 'utf8'); all.add(full.slice(co.root.length + 1).replaceAll(sep, '/'))
      // A test inside a text, as in the template of a new organ, is none: long strings are left out.
      const s = whole.replace(/"""[^]*?"""/g, '""'), ns = /^namespace\s+([\w.]+)/m.exec(s)?.[1] ?? name, clock = CLOCK.test(s)
      // Functions of this file that look at a clock: a test that calls one of them measures time too.
      const slow = clock ? [...s.matchAll(/^\s*(?:pub )?fn (?:\w+\.)?(\w+)/gm)].filter(m => CLOCK.test(s.slice(m.index, s.indexOf('\n}', m.index)))).map(m => m[1]) : []
      for (const m of s.matchAll(/^\s*test\s+"((?:[^"\\]|\\.)*)"/gm)) {
        const t = `${ns}.${m[1]}`, from = m.index + m[0].search(/\S/), line = s.slice(from, (s.indexOf('\n', from) + 1 || s.length + 1) - 1), long = s.slice(from, s.indexOf('\n}', from)); tests.push(t)
        // A test on one line ends there. Where that is in doubt the text goes on to the next `}` at the start of a line, which can only make a test less free.
        const body = line.trimEnd().endsWith('}') && line.split('{').length === line.split('}').length ? line : long
        if (/provide \{[^}]*rhi\.Host/.test(long)) drawing.add(t)
        if (clock && (CLOCK.test(body) || slow.some(f => new RegExp(`\\b${f}\\(`).test(body)))) timed.add(t)
        if (!clock && [...body.matchAll(/\bprovide\b\s*(?:\{([^}]*)\})?/g)].every(p => SEALED.test(p[1] ?? ''))) pure.add(t)
      }
      for (const [, w] of whole.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) {
        // Whoever puts together the path of a package file goes through the packages.
        if (/\$.*\/package\.blood$/.test(w)) named.add('*package.blood')
        if (!w.includes('/')) { if (/\.\w+$/.test(w) && co.known.has(w)) named.add(w); continue }
        let p = w.split('$')[0].replace(/^\.\//, ''); if (!/^[\w.-]+\/[\w./-]*$/.test(p)) continue
        p = p.replace(/\/$/, ''); while (p !== '.' && !co.known.has(p)) p = dirname(p)
        if (p !== '.' && p !== dir && !p.startsWith(dir + '/')) named.add(p); else if (p.endsWith('.md')) named.add(p)
      }
      for (const [, w] of whole.matchAll(/(?:Env\.var|\benv)\("(\w+)"/g)) env.add(w)
    }
    pkgs.set(name, { name, dir, tests, named, deps: [...text.matchAll(/Dep \{[^}]*?name:\s*"([^"]+)"(?![^}]*source:\s*\.(?!Path))/g)].map(m => m[1]), draws: tests.some(t => drawing.has(t)), links: text.includes('third_party/') })
  }
  return { pkgs, drawing, timed, pure, env, all }
}

/**
 * The files that a list of words stands for: `*` all, `*.blood` every file with that ending, a package with all it uses, or how paths begin. `!` before the
 * beginning of a path takes away. In a package do not count, unless one of its strings names them or they are asked for by path: texts (.md), and the browser's half of `rhi`, which
 * no native program is made of.
 */
export function pick(co, pkgs, words) {
  const starts = [], ends = [], not = [], names = []; for (const w of words) if (w[0] === '!') not.push(w.slice(1)); else if (w === '*') starts.push(''); else if (w[0] === '*') ends.push(w.slice(1)); else if (pkgs.has(w)) names.push(w); else starts.push(w)
  const used = closure(names, n => (pkgs.get(n)?.deps ?? []).filter(d => pkgs.has(d))), dirs = new Set([...used].map(n => pkgs.get(n).dir)), more = [...used].flatMap(n => [...pkgs.get(n).named])
  for (const m of more) if (m[0] === '*') ends.push(m.slice(1))
  return co.files.filter(f => !not.some(n => f.startsWith(n)) && (starts.some(s => f.startsWith(s)) || ends.some(e => f.endsWith(e)) || !f.endsWith('.md') && !f.startsWith('engine/rhi/web/') && dirs.has(f.split('/').slice(0, 2).join('/')) || more.some(m => f === m || f.startsWith(m + '/'))))
}

/// A program as this machine has it. Its age is left out where the maker's version is in the path or the size: two machines with the same system agree.
const program = name => { for (const d of (process.env.PATH ?? '').split(delimiter).concat('/usr/bin')) { const p = join(d, process.platform === 'win32' ? name + '.exe' : name); try { const r = realpathSync(p); return `${name} ${basename(r)} ${statSync(r).size}` } catch { } } return `${name} none` }
const says = name => { try { return execFileSync(name, ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n')[0] } catch { return `${name} none` } }
const once = f => { let v; return () => v ??= f() }
const walk = (d, out = []) => { for (const e of existsSync(d) ? readdirSync(d, { withFileTypes: true }) : []) if (e.isDirectory()) walk(join(d, e.name), out); else out.push(join(d, e.name)); return out.sort() }
/// Never part of a result: where things lie, who asks, and what the runner itself sets.
const MUTE = /^(HOME|PATH|PWD|OLDPWD|USER|LOGNAME|SHELL|TERM|TMPDIR|LOCALAPPDATA|ProgramFiles|BONES_SLOTS|BONES_IN_SLOT|BONES_TEST_STORE|BONES_STORE|BLOOD_DB|BLOOD_NO_VERDICT_CACHE)$/
const LOUD = /^(BONES|BLOOD|VK|GL|__GL|__NV|MESA|LIBGL|SDL|ASAN|UBSAN|LSAN|LD|LC|NODE|CUDA|PLAYWRIGHT)_|^(LANG|TZ|CC|CHROME|UNCAPPED|LD_PRELOAD)$/

/** What a result depends on besides the files. `env`: names that the packages ask for. */
export function machine(co, env) {
  const { root } = co, version = once(() => execFileSync(join(root, 'tools/blood'), ['--version'], { cwd: root, encoding: 'utf8', env: { ...process.env, BONES_IN_SLOT: '1' } }).trim())
  const words = once(() => { const s = new Set(env); for (const f of co.files) if (/^(tools\/.*\.(sh|mjs)|tools\/\w+|engine\/\w+\/native\/.*\.[ch])$/.test(f)) for (const m of String(read(join(root, f))).matchAll(/process\.env\.(\w+)|getenv\("(\w+)"|\$\{?([A-Z][A-Z0-9_]+)\b/g)) s.add(m[1] ?? m[2] ?? m[3]); return s })
  const own = process.platform === 'darwin' ? 'macos-arm64' : process.platform === 'win32' ? 'windows' : 'linux', engine = join(root, 'engine')
  return {
    name: `${process.platform}-${process.arch}`, version,
    settings: once(() => Object.keys(process.env).filter(k => !MUTE.test(k) && (LOUD.test(k) || words().has(k))).sort().map(k => `${k}=${process.env[k]}`).join('\n')),
    /// The compiler with everything that makes and runs a native program.
    base: once(() => [`${process.platform} ${process.arch} ${release()}`, version() , says(process.env.BLOOD_CC || 'clang')].join('\n')),
    /// The libraries under third_party of the engine's packages, which Git does not hold.
    libraries: once(() => sha(...readdirSync(engine).sort().flatMap(p => walk(join(engine, p, 'third_party'))).filter(f => f.includes(`${sep}${own}${sep}`) || f.includes(`${sep}sysroot${sep}`)).flatMap(f => [f.slice(engine.length).replaceAll(sep, '/'), lstatSync(f).isFile() ? readFileSync(f) : readlinkSync(f)]))),
    /// What draws: the driver and how it is found.
    card: once(() => sha(process.platform === 'win32' ? execFileSync('powershell', ['-NoProfile', '-Command', 'Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name + " " + $_.DriverVersion }'], { encoding: 'utf8' }) : '', read('/proc/driver/nvidia/version'), ...['/etc/vulkan/icd.d', '/usr/share/vulkan/icd.d'].flatMap(d => walk(d)).flatMap(f => [f, read(f)]), ...['/dev/dri', '/dev/nvidia0', '/dev/nvidiactl'].map(f => `${f} ${existsSync(f)}`), process.env.DISPLAY || process.env.WAYLAND_DISPLAY ? 'screen' : '')),
    /// What scripts call. `package-lock.json` is a file of the checkout; here stands what is really installed.
    tools: once(() => { const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright'), chrome = process.env.CHROME
      return [`node ${process.version}`, says('wasm-ld'), ...['python3', 'ffmpeg', 'cwebp', 'git', 'zip', 'readelf', 'sh'].map(program), existsSync(cache) ? readdirSync(cache).filter(d => d.startsWith('chromium')).sort().join() : 'no browser', chrome && existsSync(chrome) ? `${chrome} ${statSync(chrome).size} ${statSync(chrome).mtimeMs}` : '', sha(read(join(root, 'node_modules/playwright-core/package.json')))].join('\n') })
  }
}

/// Every package's result needs these: the versions of the libraries, and which packages there are at all.
const LOCK = ['package.lock', 'workspace.blood', 'tools/blood']
/** What the tests of a package depend on. `key` counts on this kind of machine, `free` on any, and only for `pure` tests. */
export function ofPackage(co, pkgs, m, p) {
  const words = [p.name, ...LOCK], files = pick(co, pkgs, words), src = [SELF, RELEASE.join(' '), TURNS.join(' '), p.name, co.digest(files), m.settings()]
  const links = [...closure([p.name], n => pkgs.get(n)?.deps ?? [])].some(n => pkgs.get(n)?.links)
  return { words, files, key: sha(['package', ...src, m.base(), links ? m.libraries() : '', p.draws ? m.card() : ''].join('\n')), free: sha(['anywhere', ...src, m.version().split(',')[0]].join('\n')) }
}
/** What a suite depends on: the files of `of` and `reads`, its own file, and everything on this machine that scripts use. Without `reads` that is every file. */
export function ofSuite(co, pkgs, m, name, s) {
  const words = [...s.reads ? [...s.reads, ...s.of.filter(o => o !== '*')] : ['*'], `tools/test/suites/${name}.mjs`, 'tools/test/suite.mjs', 'package-lock.json', ...LOCK], files = pick(co, pkgs, words)
  return { words, files, key: sha(['suite', SELF, name, s.run.join('\0'), co.digest(files), m.settings(), m.base(), m.libraries(), m.tools(), s.card ? m.card() : ''].join('\n')) }
}

/**
 * `cast` tries every character in every move against all its clothes, a third of all test time. What decides those cases is the shape and the motion of the characters: these packages.
 * While they stay as they were when all cases passed, a normal run takes three characters: a ranger (cloak and tunic) in everything, a witch (robe and hat) and a fox (an animal
 * that wears clothes) without the closest look and the rarer moves. The others wait until one of these packages changes, `figure` is named, or `--fresh` or `all` is asked for.
 * `figure` holds these cases; their names begin with `cast.` all the same.
 */
const SHAPES = ['cast', 'figure', 'anim', 'held', 'geo', 'par'], LONG = /^cast\.(\w+) (?:stays in bounds|keeps inside the clothes|stays under the clothes|keeps the steel under the cloth|wears nothing inside the shoulders)/
export const spare = test => { const who = LONG.exec(test)?.[1]; return !!who && who !== 'ranger' && (who !== 'witch' && who !== 'fox' || / near the camera | more moves$/.test(test)) }
/// Only `--fresh`, `all` or a package asked for by name runs these: planted faults (tools/test/faults.mjs) that they noticed were all noticed by others too. Clothes on every build in every move
/// (a short form `in its worst moves` runs always), people on foot, whose walk is among the moves as well, the second half of the moves inside clothes, the knight's steel, and most of the 1000 dungeons.
const RARE = [/^cast\..* every build in every move/, /^cast\.\w+ (?:stays in bounds|stays under the clothes|keeps inside the clothes(?: near the camera)?) on foot$/, /^cast\.\w+ keeps inside the clothes(?: near the camera)? in more moves$/,
  /^cast\.knight keeps the steel under the cloth /, /^dungeon\.keys come before their doors in 1000 levels with gates and drawn rooms, (?:[5-9]|1\d)$/]
export const rare = test => RARE.some(r => r.test(test))
export function ofShapes(co, pkgs, m) { const dirs = SHAPES.filter(n => pkgs.has(n)).map(n => pkgs.get(n).dir + '/'), files = co.files.filter(f => !f.endsWith('.md') && dirs.some(d => f.startsWith(d)) || LOCK.includes(f)); return { files, key: sha(['shapes', SELF, RELEASE.join(' '), co.digest(files), m.settings(), m.base()].join('\n')) } }

/**
 * Reads what `blood test` said. `ran`: the milliseconds of every test that ran. `bad`: what is wrong, by test; `late` those that only ran out of time.
 * `turns`: tests that pretend several threads and take their steps in turn, which only Blood's virtual machine can do: it refuses them here and names them.
 * `sure`: the compiler's own count of failures is the one found here, so whatever ran and is not in `bad` has passed.
 */
export function results(s) {
  const ran = new Map([...s.matchAll(/^ *(\d+) ms  (.+)$/gm)].map(m => [m[2], +m[1]])), turns = new Set([...s.matchAll(/^refused (.+): the test runs VM fibers .*--engine vm/gm)].map(m => m[1])), bad = new Map(), late = new Set()
  for (const b of s.split(/^(?=.+ \(depth \d+, \w+\) \w+$)/m)) {
    if (!/^.+ \(depth \d+, \w+\) \w+$/m.test(b.split('\n')[0])) continue
    const name = b.slice(0, b.indexOf(' (depth ')), body = b.slice(b.indexOf('\n') + 1).split(/^(?:ok )?listed=/m)[0].trim(); if (/^pass\b/.test(body) || turns.has(name)) continue
    bad.set(name, body.split('\n').filter(l => l.trim() && !/^\s*(#\d+ |backtrace:)/.test(l)).slice(0, 8).map(l => l.trim().slice(0, 300)).join('\n    ')); if (/^timeout\b/.test(body)) late.add(name)
  }
  const n = /^(ok )?listed=\d+ picked=\d+ executed=(\d+) passed=(\d+) failed=(\d+) skipped=\d+ refused=(\d+)/m.exec(s)
  return { ran, bad, late, turns, ok: !!n?.[1], sure: !!n && +n[4] === bad.size && +n[5] === turns.size && +n[2] === ran.size && +n[3] === ran.size - bad.size }
}
