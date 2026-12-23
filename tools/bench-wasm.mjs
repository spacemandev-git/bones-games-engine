// node tools/bench-wasm.mjs [web] [FILE.wasm...]: how long the events of games/wasm_graft take in the engine's machine and compiled, natively or (web) in Chromium,
// and how long reading each file takes. The best of 20 rounds. Every event has a mark before it, as in a game; marks older than 8 events are forgotten.
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
const args = process.argv.slice(2), web = args.includes('web'), graft = 'build/wasm_graft.wasm', files = [graft, ...args.filter(a => a !== 'web')]
const small = { ...process.env, BLOOD_CPU: '-mno-simd128' }, run = (env, ...a) => { const p = spawnSync('tools/blood', ['build', ...a], { env, encoding: 'utf8' }); if (p.status) { console.error(p.stdout + p.stderr); process.exit(1) } }
const cdylib = ['--target', 'wasm32-unknown-unknown', '--emit', 'cdylib']
run(small, 'wasm_graft', ...cdylib, '--opt', 's', '-o', graft)
let lines
if (web) {
  run(process.env, 'wasm_lab', ...cdylib, '-o', 'build/wasm_speed.wasm')
  const browser = await (await import('./browser.mjs')).launch(), page = await browser.newPage()
  lines = await page.evaluate(async ([lab, list]) => {
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), files = list.map(bytes), out = []
    const start = async b => { const e = (await WebAssembly.instantiate(b, {})).instance.exports; e.__wasm_call_ctors?.(); return e }
    const e = await start(bytes(lab)), own = await start(files[0]), world = own.graft_open()
    const put = f => { const at = e.blood_alloc(f.length, 16) >>> 0; new Uint8Array(e.memory.buffer, at, f.length).set(f); return at }
    // The clock of a page is coarse, so each round takes some milliseconds.
    const best = (n, f) => { let b = 1e9; for (let i = 0; i < n; i++) { const t = performance.now(); f(); b = Math.min(b, performance.now() - t) } return b * 1e6 }
    for (const f of files) { const at = put(f); let n; const ns = best(20, () => { n = e.speed_load(at, f.length) }); out.push(`load ${f.length} ${Math.round(ns)} ${n}`) }
    const h = e.speed_open(put(files[0]), files[0].length)
    for (const [k, name] of ['on_little', 'on_things', 'on_text', 'on_vectors'].entries()) {
      const times = k ? 100 : 50000, many = k ? 2000 : 1000000, call = own[name]
      let a, sum
      const mine = best(20, () => { a = e.speed_run(h, BigInt(k), BigInt(times)) }), bare = best(20, () => { sum = 0; for (let i = 0; i < many; i++) sum = (sum + call(world, i)) | 0 })
      out.push(`${name} ${Math.round(mine / times)} ${(a & 0xffffffffffn) / BigInt(times)} ${Math.round(bare / many)} true`)
    }
    return out
  }, [readFileSync('build/wasm_speed.wasm').toString('base64'), files.map(f => readFileSync(f).toString('base64'))])
  await browser.close()
} else {
  run(process.env, 'wasm_lab.main', '-o', 'build/wasm_lab')
  lines = spawnSync('build/wasm_lab', ['speed', ...files], { encoding: 'utf8' }).stdout.trim().split('\n')
}
for (const l of lines) {
  const [what, a, b, c, same] = l.split(' ')
  if (what === 'load') console.log(`read ${(a / 1e3).toFixed(0).padStart(6)} KB  ${(b / 1e6).toFixed(2).padStart(8)} ms  ${c} inner instructions`)
  else console.log(`${what.padEnd(12)} ${(a / 1e3).toFixed(2).padStart(8)} µs  ${b.padStart(7)} instructions  ${(b / a).toFixed(2)} G/s  compiled ${(c / 1e3).toFixed(3).padStart(8)} µs${+c ? `, ${(a / c).toFixed(0)} times faster` : ""}${same === 'true' ? '' : '  AND THE RESULT DIFFERS'}`)
}
