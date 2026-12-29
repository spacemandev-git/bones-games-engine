// A browser build of a game without a browser: `alone(mod, home)` starts it on one thread, with the files of the folder `home`. Every call to the host is answered at once, nothing is drawn or heard, and
// what is written into a buffer of the card can be read again. For tools/bench-start.mjs, which times the game's own code, and tools/web-kept.mjs, which keeps what that code makes at the start.
import { existsSync, readFileSync } from 'node:fs'; import { join } from 'node:path'; import { gunzipSync } from 'node:zlib'
/** What a card can do, in the order of `able` in engine/rhi/web/host.js: a good desktop's, and a phone's. */
export const CARDS = { desktop: [1, 1, 8192, 10, 1 << 30, 256, 1024, 1, 1, 8, 16, 8, 0, 0, 0, 0, 0, 0, 0, 0], phone: [1, 0, 4096, 8, 1 << 27, 256, 256, 0, 0, 4, 16, 8, 0, 1, 1, 0, 0, 0, 0, 0] }
/** Answers { start, frame, memory }: `start` is how long the game took to begin, and each `frame()` plays one picture and says how long that took, in ms.
 *  `env`: the words of the address. `now`: the clock that the game reads. `get` and `put` stand for the store of kept results (`app.recall`, `app.keep`). */
export const alone = async (mod, home, { env = {}, card = CARDS.desktop, size = [1280, 800], now, get = () => undefined, put = () => {}, say = () => {} } = {}) => {
  let mem, id = 2, clock = 0; const dec = new TextDecoder(), u8 = (p, n) => new Uint8Array(mem.buffer, p >>> 0, n >>> 0), u32 = (p, n) => new Uint32Array(mem.buffer, p >>> 0, n >>> 0), str = (p, n) => dec.decode(u8(p, n).slice()), make = () => ++id
  const into = (b, p, n) => { if (b && n >>> 0 >= b.length) u8(p, n).set(b); return b ? b.length : -1 }, part = (b, at, p, n) => { const c = b?.subarray(at, at + (n >>> 0)); if (!c) return 0; u8(p, n).set(c); return c.length }
  const files = new Map(), open = f => { const t = make(); try { const b = readFileSync(f); files.set(t, /\.(worn|baked)$/.test(f) && b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b) } catch { } return t }, length = t => files.get(t)?.length ?? -2, buffers = new Map(), reads = new Map()
  const write = each => (t, at, p, n) => { let b = buffers.get(t); if (b === undefined) return; if (typeof b === 'number') buffers.set(t, b = new Uint8Array(b)); const x = u8(p, (n >>> 0) * each); if ((at >>> 0) + x.length <= b.length) b.set(x, at >>> 0) }
  const host = { bones_gpu_caps: (p, n) => { const v = card.slice(0, n >>> 0); u32(p, v.length).set(v); return v.length }, bones_gpu_buffer: n => { const t = make(); buffers.set(t, (n >>> 0) + 3 & ~3); return t }, bones_gpu_destroy: (_, t) => { buffers.delete(t) },
    bones_gpu_write_buffer: write(1), bones_gpu_write_buffer_f32: write(4), bones_gpu_write_buffer_u32: write(4), bones_gpu_read: (t, at, n) => { const r = make(), b = buffers.get(t); reads.set(r, typeof b === 'object' ? b.slice(at >>> 0, (at >>> 0) + (n >>> 0)) : new Uint8Array(n >>> 0)); return r },
    bones_gpu_read_poll: (r, _, p, n) => { const b = reads.get(r); if (!b) return -1; reads.delete(r); part(b, 0, p, n); return 1 },
    bones_plat_size: (p, n) => u32(p, n).set(size), bones_plat_now_ms: now ?? (() => clock), bones_plat_frame_ms: () => clock, bones_plat_is_web: () => 1, bones_plat_audio_open: () => 48000, bones_plat_audio_queued: () => 48000, bones_plat_log: (p, n) => { say(str(p, n)) },
    bones_plat_env: (k, kn, p, n) => { const v = env[str(k, kn)]; return v === undefined ? -1 : into(new TextEncoder().encode(v), p, n) }, bones_plat_kept_get: (k, kn, p, n) => into(get(str(k, kn), n >>> 0), p, n), bones_plat_kept_put: (k, kn, p, n) => put(str(k, kn), u8(p, n).slice()),
    bones_plat_file_size: length, bones_plat_file_read: (t, p, n) => part(files.get(t), 0, p, n), bones_plat_font_open: (p, n) => { const f = join(home, 'fonts', str(p, n)); return existsSync(f) ? open(f) : 0 }, bones_plat_font_size: length, bones_plat_font_part: (t, at, p, n) => part(files.get(t), at >>> 0, p, n),
    bones_plat_store_get: () => -1, bones_plat_net_state: () => 2, bones_plat_dropped: () => -1, bones_plat_dir_list: () => -1, bones_plat_link_recv: () => -1, bones_plat_font_ink: () => -2, bones_plat_font_png: () => -1 }
  for (const k of ['file_open', 'file_start', 'asset_start']) host['bones_plat_' + k] = (p, n) => open(join(home, str(p, n)))
  for (const k of ['texture', 'view', 'sampler', 'shader', 'try_shader', 'layout', 'pipeline_layout', 'group', 'render_pipeline', 'compute_pipeline']) host['bones_gpu_' + k] = make
  // The file that players get brings no memory of its own, so that threads can share it.
  const imports = {}; for (const i of WebAssembly.Module.imports(mod)) imports[i.name] = i.kind === 'memory' ? mem = new WebAssembly.Memory({ initial: 512, maximum: 65536, shared: true }) : host[i.name] ?? (() => 0)
  const X = (await WebAssembly.instantiate(mod, { env: imports })).exports; mem ??= X.memory; X.__wasm_call_ctors?.()
  const timed = f => { const t = performance.now(); f(); return performance.now() - t }; let game; const start = timed(() => { game = X.bones_start() })
  return { start, frame: () => { clock += 1000 / 60; return timed(() => X.bones_frame(game)) }, memory: () => mem.buffer.byteLength }
}
