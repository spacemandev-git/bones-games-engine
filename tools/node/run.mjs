// node tools/node/run.mjs PROGRAM.wasm ARGS…: runs a command-line program of ours that tools/node/build.sh has built, with the files, the settings and the threads of this machine.
// Blood leaves the calls of the C library for files open in WebAssembly; they are answered here, with the numbers that it expects of them: those of macOS, and `struct stat` as WASI has it.
//   node tools/node/run.mjs --calls   names what is answered, for the linker
import fs from 'node:fs'; import { availableParallelism } from 'node:os'; import { performance } from 'node:perf_hooks'; import { Worker, isMainThread, workerData } from 'node:worker_threads'

const ERRORS = { EPERM: 1, ENOENT: 2, EIO: 5, EBADF: 9, EACCES: 13, EBUSY: 16, EEXIST: 17, EXDEV: 18, ENOTDIR: 20, EISDIR: 21, EINVAL: 22, EMFILE: 24, ENOSPC: 28, EROFS: 30, EPIPE: 32, ENAMETOOLONG: 63, ENOTEMPTY: 66 }
/** What the program calls, over its memory. `at(name)` gives what it exports. */
function calls(memory, at) {
  const bytes = () => new Uint8Array(memory.buffer), view = () => new DataView(memory.buffer), place = p => Number(p) >>> 0
  const text = p => { const b = bytes(), from = place(p); return Buffer.from(b.slice(from, b.indexOf(0, from))).toString() }
  const put = s => { const b = Buffer.from(s + '\0'), p = at('__wrap_malloc')(b.length) >>> 0; bytes().set(b, p); return p }
  // -1, and why where the C library would say it.
  const tried = (f, no = -1) => { try { return f() ?? 0 } catch (e) { if (!e.code) throw e; view().setInt32(at('__errno_location')(), ERRORS[e.code] ?? ERRORS.EIO, true); return no } }
  // A path of Windows begins with a drive. The program sees it as `/C:/folder`, so that it begins with a slash as on every other system.
  const open = new Map(), real = p => p.replace(/^\/(?=[A-Za-z]:(\/|$))/, '').replace(/^[A-Za-z]:$/, '$&/'), from = (dir, p) => { p = text(p); return real(p.startsWith('/') || !open.get(dir)?.path ? p : `${open.get(dir).path}/${p}`) }
  const opened = (path, how) => tried(() => {
    const C = fs.constants, s = fs.statSync(path, { throwIfNoEntry: false })
    // Windows opens no folder. Here one is only a place that other paths count from.
    const fd = s?.isDirectory() ? fs.openSync(process.execPath, 'r') : fs.openSync(path, how & 3 | (how & 8 && C.O_APPEND) | (how & 512 && C.O_CREAT) | (how & 1024 && C.O_TRUNC) | (how & 2048 && C.O_EXCL), 0o644)
    open.set(fd, { path, folder: !!s?.isDirectory() }); return fd
  })
  const told = (s, p) => { const v = view(), o = place(p), time = (k, ns) => { v.setBigInt64(o + k, ns / 1000000000n, true); v.setBigInt64(o + k + 8, ns % 1000000000n, true) }
    bytes().fill(0, o, o + 144); v.setBigUint64(o, BigInt.asUintN(64, s.dev), true); v.setBigUint64(o + 8, BigInt.asUintN(64, s.ino), true); v.setBigUint64(o + 16, s.nlink, true); v.setUint32(o + 24, Number(s.mode), true); v.setBigInt64(o + 48, s.size, true); time(72, s.atimeNs); time(88, s.mtimeNs); time(104, s.ctimeNs) }
  const big = { bigint: true }, lists = (p, n) => { const v = view(); return Array.from({ length: n }, (_, i) => [v.getUint32(p + i * 8, true), v.getUint32(p + i * 8 + 4, true)]) }
  const wasi = f => { try { f(); return 0 } catch (e) { if (!e.code) throw e; return 29 } } // 29: EIO of WASI
  return {
    env: {
      memory, bones_now: () => performance.now(),
      bones_getenv: p => { const v = process.env[text(p)]; return v === undefined ? 0 : put(seen(v)) },
      open: (p, how) => opened(real(text(p)), how), openat: (d, p, how) => opened(from(d, p), how),
      close: d => tried(() => { open.delete(d); fs.closeSync(d) }),
      fstat: (d, to) => tried(() => { const o = open.get(d); told(o?.folder ? fs.statSync(o.path, big) : fs.fstatSync(d, big), to) }),
      lstat: (p, to) => tried(() => told(fs.lstatSync(real(text(p)), big), to)), fstatat: (d, p, to, how) => tried(() => told(fs[how & 32 ? 'lstatSync' : 'statSync'](from(d, p), big), to)), // 32: do not follow a link
      rename: (a, b) => tried(() => fs.renameSync(real(text(a)), real(text(b)))), unlinkat: (d, p, how) => tried(() => fs[how & 128 ? 'rmdirSync' : 'unlinkSync'](from(d, p))), mkdir: p => tried(() => fs.mkdirSync(real(text(p)))),
      fsync: d => tried(() => { if (!open.get(d)?.folder) fs.fsyncSync(d) }), fchmod: () => 0, fcntl: () => 0,
      readlink: (p, to, room) => tried(() => { const b = Buffer.from(seen(fs.readlinkSync(real(text(p))))).subarray(0, Number(room)); bytes().set(b, place(to)); return BigInt(b.length) }, -1n),
      getcwd: (to, room) => { const b = Buffer.from(seen(process.cwd()) + '\0'); if (b.length > Number(room)) return 0n; bytes().set(b, place(to)); return BigInt(place(to)) },
      getentropy: (p, n) => { bytes().set(crypto.getRandomValues(new Uint8Array(Number(n))), place(p)); return 0 },
      __wasi_clock_time_get: (which, _, out) => { view().setBigUint64(place(out), which ? process.hrtime.bigint() : BigInt(Date.now()) * 1000000n, true); return 0 }
    },
    wasi_snapshot_preview1: {
      fd_write: (d, p, n, out) => wasi(() => { let all = 0
        for (const [o, l] of lists(p, n)) { let b = Buffer.from(bytes().slice(o, o + l)); all += l; if (d < 3) b = Buffer.from(b.toString('latin1').replace(/(?<![\w.:/])\/(?=[A-Za-z]:\/)/g, ''), 'latin1')
          for (let i = 0; i < b.length;) try { i += fs.writeSync(d, b, i) } catch (e) { if (e.code !== 'EAGAIN') throw e } }
        view().setUint32(out, all, true) }),
      fd_read: (d, p, n, out) => wasi(() => { let all = 0
        for (const [o, l] of lists(p, n)) { const b = Buffer.allocUnsafe(l); let r = 0; try { r = fs.readSync(d, b) } catch (e) { if (e.code !== 'EOF') throw e } bytes().set(b.subarray(0, r), o); all += r; if (r < l) break }
        view().setUint32(out, all, true) }),
      proc_exit: code => process.exit(code)
    }
  }
}
/** A text with the paths of Windows as the program sees them. */
const seen = s => process.platform === 'win32' ? s.replace(/(^|[=,;])([A-Za-z]:)[\\/]([^=,;]*)/g, (_, a, drive, rest) => `${a}/${drive}/${rest.replaceAll('\\', '/')}`) : s

if (!isMainThread) {
  const { module, memory, stack, tls } = workerData, X = new WebAssembly.Instance(module, calls(memory, n => X[n])).exports
  X.__stack_pointer.value = stack; X.__wasm_init_tls(tls); try { X.bones_help() } catch (e) { X.bones_broken(); console.error(e.message) }
} else if (process.argv[2] === '--calls') { for (const all of Object.values(calls({}, () => {}))) console.log(Object.keys(all).join('\n')) }
else {
  const [, , file, ...args] = process.argv, module = new WebAssembly.Module(fs.readFileSync(file)), memory = new WebAssembly.Memory({ initial: 1024, maximum: 65536, shared: true })
  const X = new WebAssembly.Instance(module, calls(memory, n => X[n])).exports, room = n => (X.__wrap_malloc(n + 16) + 15 & ~15) >>> 0
  // Its arguments as C has them, but with eight bytes for each address.
  const words = [file, ...args].map(seen), list = room(words.length * 8 + 8); words.forEach((w, i) => { const b = Buffer.from(w + '\0'), p = room(b.length); new Uint8Array(memory.buffer).set(b, p); new DataView(memory.buffer).setBigUint64(list + i * 8, BigInt(p), true) })
  const hands = X.bones_help ? Math.max(1, +(process.env.BONES_THREADS || availableParallelism())) : 1, STACK = 1 << 20
  for (let i = 1; i < hands; i++) new Worker(new URL(import.meta.url), { workerData: { module, memory, stack: room(STACK) + STACK, tls: room(X.__tls_size.value) } }).unref()
  let code = 134; try { code = X.__main_argc_argv(words.length, list) } catch (e) { if (!(e instanceof WebAssembly.RuntimeError)) throw e; console.error(e.message) }
  process.exit(code)
}
