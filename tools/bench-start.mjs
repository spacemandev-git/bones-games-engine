// node tools/bench-start.mjs FILE.wasm… [--frames=N] [--rounds=N]: how long the game's own code takes to start and to build its world, on one thread and
// without a browser or a graphics card: every call to the host is answered at once and draws nothing. For comparing two builds; the middle of the rounds, in ms.
// `node --cpu-prof tools/bench-start.mjs …` names the functions, if the file was linked without --strip-all.
import { readFileSync } from 'node:fs'; import { dirname, join } from 'node:path'
const opt = {}, files = []; for (const a of process.argv.slice(2)) { const m = /^--(\w+)=(.*)$/.exec(a); if (m) opt[m[1]] = m[2]; else files.push(a) }
const frames = +(opt.frames ?? 200), rounds = +(opt.rounds ?? 3), env = Object.fromEntries((opt.env ?? '').split(',').filter(Boolean).map(s => s.split('=')))
const run = async (mod, home) => {
  let mem, id = 2, clock = 0; const dec = new TextDecoder(), u8 = (p, n) => new Uint8Array(mem.buffer, p >>> 0, n >>> 0), u32 = (p, n) => new Uint32Array(mem.buffer, p >>> 0, n >>> 0), str = (p, n) => dec.decode(u8(p, n).slice())
  const make = () => ++id, host = { bones_gpu_caps: (p, n) => { const v = [1, 1, 8192, 10, 1 << 30, 256, 1024, 1, 1, 8, 16, 8, 0, 0, 0, 0]; u32(p, n).set(v.slice(0, n)); return v.length }, bones_gpu_timings: () => 0,
    bones_plat_size: (p, n) => u32(p, n).set([1280, 800]), bones_plat_now_ms: () => clock, bones_plat_frame_ms: () => clock, bones_plat_is_web: () => 1, bones_plat_audio_open: () => 48000, bones_plat_audio_queued: () => 48000,
    bones_plat_env: (k, kn, p, n) => { const v = env[str(k, kn)]; if (v === undefined) return -1; const b = new TextEncoder().encode(v); u8(p, n).set(b); return b.length },
    bones_plat_store_get: () => -1, bones_plat_font_size: () => -2, bones_plat_net_state: () => 2, bones_plat_dropped: () => -1, bones_plat_dir_list: () => -1, bones_plat_link_recv: () => -1, bones_plat_font_ink: () => -2 }
  const files = new Map(), open = (p, n) => { const t = make(); try { files.set(t, readFileSync(join(home, str(p, n)))) } catch {} return t }; for (const k of ['file_open', 'file_start', 'asset_start']) host['bones_plat_' + k] = open
  host.bones_plat_file_size = t => files.get(t)?.length ?? -2; host.bones_plat_file_read = (t, p, n) => { const b = files.get(t)?.subarray(0, n >>> 0); if (!b) return 0; u8(p, n).set(b); return b.length }
  for (const k of ['buffer', 'texture', 'view', 'sampler', 'shader', 'try_shader', 'layout', 'pipeline_layout', 'group', 'render_pipeline', 'compute_pipeline']) host['bones_gpu_' + k] = make
  const reads = new Map(); host.bones_gpu_read = (b, o, size) => { const t = make(); reads.set(t, size); return t }; host.bones_gpu_read_poll = (t, w, p, n) => { u8(p, n).fill(0); return 1 }
  // The file that players get brings no memory of its own, so that threads can share it.
  const imports = {}; for (const i of WebAssembly.Module.imports(mod)) imports[i.name] = i.kind === 'memory' ? mem = new WebAssembly.Memory({ initial: 512, maximum: 65536, shared: true }) : host[i.name] ?? (() => 0)
  const X = (await WebAssembly.instantiate(mod, { env: imports })).exports; mem ??= X.memory; X.__wasm_call_ctors?.()
  const t0 = performance.now(), g = X.bones_start(), start = performance.now() - t0, each = []
  for (let i = 0; i < frames; i++) { clock += 1000 / 60; const t = performance.now(); X.bones_frame(g); each.push(performance.now() - t) }
  const heavy = each.filter(t => t > 16); return { start, longest: Math.max(...each), heavy: heavy.length, code: start + each.reduce((a, b) => a + b, 0), late: each.slice(-20).reduce((a, b) => a + b, 0) / Math.min(20, frames) }
}
const mid = l => [...l].sort((a, b) => a - b)[l.length >> 1]
for (const f of files) { const bytes = readFileSync(f), got = []; for (let r = 0; r < rounds; r++) got.push(await run(await WebAssembly.compile(bytes), dirname(f)))
  const m = k => mid(got.map(g => g[k])); console.log(`${f}: start ${m('start').toFixed(0)}, longest frame ${m('longest').toFixed(0)}, frames over 16 ms ${m('heavy')}, all code ${m('code').toFixed(0)}, a frame at the end ${m('late').toFixed(2)}`) }
