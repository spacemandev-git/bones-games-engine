// Windows starts programs, no scripts. Imported first by tools/test.mjs and tools/bones, this lets Node start `tools/x.sh` and `tools/bones` there as everywhere else, in this program and
// in those that it starts: a script runs in the shell of Git for Windows, or with what its first line names. No console window opens. Elsewhere it does nothing.
import child from 'node:child_process'; import { existsSync, openSync, readFileSync, readSync, realpathSync, closeSync } from 'node:fs'; import { delimiter, isAbsolute, join, resolve } from 'node:path'; import { syncBuiltinESMExports } from 'node:module'; import { pathToFileURL } from 'node:url'

if (process.platform === 'win32') {
  const E = process.env, dll = join(import.meta.dirname, '../engine', existsSync(join(import.meta.dirname, '../engine/plat')) ? 'plat' : 'rhi', 'third_party/sdl3/windows/lib'), me = `--import=${pathToFileURL(import.meta.filename)}`
  // Every native program needs SDL3.dll beside it or in PATH.
  const path = Object.keys(E).find(k => k.toUpperCase() === 'PATH') ?? 'PATH'; if (!E[path]?.includes(dll)) E[path] = dll + delimiter + E[path]
  // Blood starts a test that may not read the environment without one, so also without PATH. None of those calls SDL: linked like this, a program looks for the DLL at its first call.
  // The two doors of `engine/nerve` exist only while a game runs a graft. No native test goes through them, but this linker asks for every name: whoever did would end there.
  if (!E.LINK?.includes('SDL3.dll')) E.LINK = `${E.LINK ?? ''} /DELAYLOAD:SDL3.dll delayimp.lib /ALTERNATENAME:bones_graft_ask=abort /ALTERNATENAME:bones_graft_take=abort`.trim()
  if (!E.NODE_OPTIONS?.includes(me)) E.NODE_OPTIONS = `${E.NODE_OPTIONS ?? ''} ${me}`.trim()
  const first = f => { const fd = openSync(f, 'r'), b = Buffer.alloc(80), n = readSync(fd, b); closeSync(fd); return /^#!\s*(?:\S*\/env\s+)?(?:\S*\/)?(\w+)/.exec(b.toString('latin1', 0, n))?.[1] }
  /** The program that starts `cmd`, and what goes before its arguments. */
  const starter = (cmd, cwd = '.') => {
    const f = isAbsolute(cmd) ? cmd : resolve(String(cwd), cmd)
    // Straight to the compiler: names of tests hold signs that a shell would have to be told about, and tools/blood has no slots to count here.
    // By its real path, for a game outside the engine reaches it through a link (agent/place.mjs).
    // A test may have put a stand-in of its own there: that one runs as it is.
    if (existsSync(f) && realpathSync(f) === join(import.meta.dirname, 'blood') && first(f) === 'sh' && /BONES_SLOTS/.test(readFileSync(f, 'utf8'))) return ['blood']
    if (/^(\/usr)?\/bin\/(sh|bash|env)$/.test(cmd)) return [cmd.split('/').pop()]
    if (!/[\\/]/.test(cmd) || /\.(exe|com)$/i.test(cmd) || existsSync(f + '.exe') || !existsSync(f)) return [cmd]
    const by = first(f); return by ? [by === 'node' ? process.execPath : by, f.replaceAll('\\', '/')] : [cmd] }
  for (const name of ['spawn', 'spawnSync', 'execFile', 'execFileSync']) { const own = child[name]
    child[name] = (cmd, args, ...rest) => { if (!Array.isArray(args)) { rest = args === undefined ? rest : [args, ...rest]; args = [] }
      const how = rest[0] && typeof rest[0] === 'object' ? rest.shift() : {}, [by, ...before] = starter(String(cmd), how.cwd), its = how.env ?? E
      // As tools/blood does: a store of its own.
      if (by === 'blood' && its.BONES_STORE && !its.BLOOD_DB && /^(check|lint|test|build|run|show|map|bench|profile|load|rewrite)$/.test(args[0])) before.push('--slot', its.BONES_STORE)
      if (by === 'blood' && E.BONES_PLACE && resolve(String(how.cwd ?? '.')) === E.BONES_PLACE) { const r = child.spawnSync(process.execPath, [join(import.meta.dirname, 'agent/alone.mjs'), '--place', ...args], { encoding: 'utf8' }); if (r.status) throw Error(r.stderr); how.cwd = r.stdout.trim(); args = args.map((a, i) => args[i - 1] === '-o' ? resolve(E.BONES_PLACE, a) : a) }
      // A detached program has no console at all, so the first one that it starts itself opens one, in front of everything. test.mjs ends a job with all it started, detached or not.
      // `outlives: true` is for the one program that goes on when its starter has ended, the host of a page: all others end with it here. It starts only through this file, so nothing of it opens a console.
      // It is passed on: where one engine starts another, that one has a file like this too, and both are in the way.
      return own(by, [...before, ...args], { windowsHide: true, ...how, detached: !!how.outlives }, ...rest) } }
  syncBuiltinESMExports()
}
