// node tools/test/audit.mjs NAME… [--no-gpu]: does the digest of a kept pass cover what its test really reads? Linux, with strace.
// Runs each suite or package once under strace and names every file of this checkout that some program opened or started, and that a change of would not make the
// test run again. What the compiler itself opens does not count: it reads the whole workspace whatever it builds. Files that Git ignores are named too, but for
// those the run made itself: something left in build/ by an earlier run is no part of any digest (but in the caches of assets and of the linker, whose files have the digest of their source for a name).
// Where a package and a suite share a name, the folder (engine/realm) means the package. Tests that provide no service cannot open anything and are left out. Exit 1 when it found any.
import { spawnSync } from 'node:child_process'; import { mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'; import { join, normalize } from 'node:path'
import * as rules from './rules.mjs'; import { suites as every } from './suite.mjs'
const ROOT = join(import.meta.dirname, '../..'), args = process.argv.slice(2), names = args.filter(a => a[0] !== '-'), log = join(ROOT, `build/test/audit-${process.pid}`); process.chdir(ROOT)
if (!names.length) { console.error(readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 6).map(l => l.slice(3)).join('\n')); process.exit(2) }
const co = new rules.Checkout(ROOT), { pkgs, env, pure } = rules.packages(co), host = rules.machine(co, env), suites = await every(); let bad = 0
for (const name of names.flatMap(n => { const all = Object.keys(suites).filter(s => suites[s].file === n && s !== n); return all.length ? all : [n] })) {
  const p = pkgs.get(name) ?? [...pkgs.values()].find(p => p.dir === name); s = suites[name]
  if (!p && !s) { console.error(`no package or suite "${name}"`); process.exit(2) }
  const run = s ? args.includes('--no-gpu') && s.bare || s.run : ['tools/blood', ...rules.RELEASE, ...p.tests.filter(t => !pure.has(t)).flatMap(t => ['-k', t])], known = new Set((s ? rules.ofSuite(co, pkgs, host, s.file, s) : rules.ofPackage(co, pkgs, host, p)).files)
  rmSync(log, { recursive: true, force: true }); mkdirSync(log, { recursive: true }); const began = Date.now() - 1000
  // One log for each process. Without --seccomp-bpf every call of every program would stop twice.
  const r = spawnSync('strace', ['-ff', '-y', '--seccomp-bpf', '-qq', '-s', '4096', '-e', 'trace=open,openat,execve,chdir,clone,clone3,fork,vfork', '-o', join(log, 'p'), ...run], { env: { BONES_HEADLESS: '1', ...process.env, LSAN_OPTIONS: 'detect_leaks=0', ASAN_OPTIONS: 'detect_leaks=0', BONES_STORE: process.env.BONES_STORE ?? 'test-audit', BLOOD_NO_VERDICT_CACHE: '1' }, encoding: 'utf8', maxBuffer: 1 << 28 })
  if (r.error) { console.error(`strace: ${r.error.message}`); process.exit(2) }
  // Who began where: a process has the folder and the program of the one that made it until it says otherwise.
  const texts = new Map(readdirSync(log).map(f => [f.slice(2), readFileSync(join(log, f), 'utf8').split('\n')])), parent = new Map(), folder = new Map([[null, ROOT]]), prog = new Map([[null, '']]), found = new Map(), done = new Set()
  for (const [pid, ls] of texts) for (const l of ls) { const m = /^(?:clone3?|v?fork)\(.*\) = (\d+)$/.exec(l); if (m) parent.set(m[1], pid) }
  // Some suites work in a copy of the checkout. What is only copied has no say; what is read there counts as the file it was made from.
  const COPY = /^build\/test\/(copy-\w+|twins\/[^/]+)\//, inside = f => f.startsWith(ROOT + '/') ? f.slice(ROOT.length + 1) : null
  const walk = pid => {
    if (done.has(pid)) return; done.add(pid); const up = parent.get(pid) ?? null; if (up && texts.has(up)) walk(up)
    let at = folder.get(up) ?? ROOT, exe = prog.get(up) ?? ''
    for (const l of texts.get(pid)) {
      let m, dir = at; if (m = /^chdir\("(.*)"\) += 0/.exec(l)) { at = normalize(m[1][0] === '/' ? m[1] : join(at, m[1])); continue }
      if (m = /^execve\("(.*?)", .* = 0$/.exec(l)) exe = m[1]; else if ((m = /^open(?:at)?\((?:\w+(?:<(.*?)>)?, )?"(.*?)", ([A-Z_|]+).* = \d+/.exec(l)) && !/O_DIRECTORY|O_WRONLY|O_CREAT|O_TRUNC/.test(m[3])) { dir = m[1] ?? at; m[1] = m[2] } else continue
      const f = inside(normalize(m[1][0] === '/' ? m[1] : join(dir, m[1])))?.replace(COPY, ''); if (!f || /\/(tar|cp|git)$/.test(exe) || known.has(f) || /\/blood(-dev)?$/.test(exe) && f !== 'tools/blood') continue
      if (/^(\.git(ignore)?|node_modules|engine\/\w+\/third_party|\.blood)(\/|$)|^build\/(cache|web\/threads-cache)\//.test(f)) continue
      try { const t = statSync(f); if (t.isDirectory() || !co.known.has(f) && Math.max(t.ctimeMs, t.birthtimeMs) >= began) continue } catch { continue }
      (found.get(f) ?? found.set(f, new Set()).get(f)).add(exe.split('/').pop())
    }
    folder.set(pid, at); prog.set(pid, exe)
  }
  for (const pid of texts.keys()) walk(pid)
  if (r.status) console.log(`note: ${name} ended with ${r.status ?? r.signal}, so it may not have read everything\n${(r.stdout + r.stderr).trim().split('\n').slice(-6).map(l => '  ' + l.slice(0, 300)).join('\n')}`)
  bad += found.size; console.log(`${found.size ? 'FAIL' : 'ok  '} ${name}: ${texts.size} processes, ${known.size} files in its digest${found.size ? `, ${found.size} read outside it` : ''}`)
  for (const [f, by] of [...found].sort()) console.log(`  ${f}  (${[...by].join(', ')})`)
}
rmSync(log, { recursive: true, force: true }); process.exit(bad ? 1 : 0)
