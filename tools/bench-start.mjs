// node tools/bench-start.mjs FILE.wasm… [--frames=N] [--rounds=N] [--env=A=B,C=D]: how long the game's own code takes to start and to build its world, on one thread and
// without a browser or a graphics card (tools/wasm/alone.mjs). For comparing two builds; the middle of the rounds, in ms.
// `node --cpu-prof tools/bench-start.mjs …` names the functions, if the file was linked with BONES_KEEP_NAMES=1.
import { readFileSync } from 'node:fs'; import { dirname } from 'node:path'; import { alone } from './wasm/alone.mjs'
const opt = {}, files = []; for (const a of process.argv.slice(2)) { const m = /^--(\w+)=(.*)$/.exec(a); if (m) opt[m[1]] = m[2]; else files.push(a) }
const frames = +(opt.frames ?? 200), rounds = +(opt.rounds ?? 3), env = Object.fromEntries((opt.env ?? '').split(',').filter(Boolean).map(s => s.split('=')))
const run = async (mod, home) => { const g = await alone(mod, home, { env, say: t => { if (/^mistake/.test(t)) console.error(t) } }), each = Array.from({ length: frames }, g.frame), sum = l => l.reduce((a, b) => a + b, 0)
  return { start: g.start, longest: Math.max(...each), heavy: each.filter(t => t > 16).length, code: g.start + sum(each), late: sum(each.slice(-20)) / Math.min(20, frames) } }
const mid = l => [...l].sort((a, b) => a - b)[l.length >> 1]
for (const f of files) { const bytes = readFileSync(f), got = []; for (let r = 0; r < rounds; r++) got.push(await run(await WebAssembly.compile(bytes), dirname(f)))
  const m = k => mid(got.map(g => g[k])); console.log(`${f}: start ${m('start').toFixed(0)}, longest frame ${m('longest').toFixed(0)}, frames over 16 ms ${m('heavy')}, all code ${m('code').toFixed(0)}, a frame at the end ${m('late').toFixed(2)}`) }
