// node tools/test/tape.mjs: the browser host writes down the calls a game makes before its card is there and does them later (engine/rhi/web/host.js). By then the
// game has used its memory again, so what a call reads has to be copied at once, HOLDS, and what it writes has to be answered at once, ANSWERS. Compared with what
// engine/rhi/host.blood declares: a call missing there would read a text from memory that holds something else by now.
import { readFileSync } from 'node:fs'; import { join } from 'node:path'
const root = join(import.meta.dirname, '../..'), read = f => readFileSync(join(root, f), 'utf8')
const host = read('engine/rhi/web/host.js'), table = /\blet tape = .*?\bHOLDS = \{([^}]*)\}/.exec(host)?.[1], answers = /\bANSWERS = \{(.*)\}\n/.exec(host)?.[1]
if (!table || !answers) throw Error('host.js: HOLDS or ANSWERS not found')
const holds = Object.fromEntries([...table.matchAll(/(\w+): \[([\d, ]+)\]/g)].map(m => [m[1], m[2].split(',').map(Number)])), answered = new Set([...answers.matchAll(/(\w+): (?:\([^)]*\)|\w+) =>/g)].map(m => m[1]))
// The arguments as the wasm module hands them over: a slice is an address and a length, everything else one value. KIND: how HOLDS may write a slice of such
// things. 1: so many bytes. 0: four times as many bytes. 4: so many words. Which of the last two is for the one who reads it to say.
const KIND = { u8: [1], u32: [4, 0], f32: [0] }, wrong = []
let calls = 0
for (const [, params, name] of read('engine/rhi/host.blood').matchAll(/^\s*fn \w+\((.*)\)[^=]*= "bones_gpu_(\w+)";/gm)) {
  calls++; let at = 0; const need = []; let writes = false
  for (const p of params ? params.split(',') : []) {
    const m = /^\s*(mut |move )?\w+: (.+?)\s*$/.exec(p), slice = m && /^\[(\w+)\]$/.exec(m[2])
    if (!m || slice && !(slice[1] in KIND)) { wrong.push(`${name}: cannot read the parameter "${p.trim()}"`); continue }
    if (slice) { if (m[1] === 'mut ') writes = true; else need.push([at, slice[1]]); at += 2 } else at++
  }
  // Videos never go onto the tape: video.js answers each call at once, and none of them makes anything on the card.
  if (answered.has(name) || name.startsWith('video_')) continue
  const has = []; for (let i = 0; i < (holds[name]?.length ?? 0); i += 2) has.push(holds[name].slice(i, i + 2))
  const right = has.length === need.length && need.every(([p, t]) => has.some(([q, k]) => q === p && KIND[t].includes(k)))
  if (writes) wrong.push(`${name} writes into the game's memory: it has to be in ANSWERS`)
  else if (!right) wrong.push(`${name}: HOLDS says [${has.flat()}], host.blood reads ${need.map(([p, t]) => `[${t}] at ${p}`).join(' and ') || 'no memory'}`)
}
for (const k in holds) if (!read('engine/rhi/host.blood').includes(`"bones_gpu_${k}"`)) wrong.push(`${k} stands in HOLDS and host.blood has no such call`)
if (calls < 30) wrong.push(`only ${calls} calls read from host.blood`)
if (wrong.length) { console.error(`engine/rhi/web/host.js keeps the wrong memory:\n${wrong.join('\n')}`); process.exit(1) }
console.log(`${calls} calls of the card, ${Object.keys(holds).length} keep memory: as host.blood declares them`)
