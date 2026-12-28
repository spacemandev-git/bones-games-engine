// Runs the picture program on one model file and gives what it wrote: the same views and the same light for every model.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Img } from './png.mjs'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
export const TOOL = path.join(ROOT, 'build/sculpt_shots')
export const YAWS = [0, 45, 90, 135, 180, 225, 270, 315]
/// Waits while somebody measures times on this machine: the folder that BONES_CARD_LOCK names stands then, with a file NAME.PID in it (docs/ENGINE.md).
/// SCULPT_YIELD_TO=NAME waits only for files that begin so.
export function yieldToMeasuring() {
  const lock = process.env.BONES_CARD_LOCK, to = process.env.SCULPT_YIELD_TO || ''
  if (!lock) return
  let told = false
  for (;;) {
    let held = []
    try { held = fs.readdirSync(lock).filter(f => f.startsWith(to)) } catch { return }
    if (!held.length) return
    if (!told) { console.error(`waiting: ${held[0]} measures`); told = true }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000)
  }
}
/// All pictures of one model into `dir`: eight sides, the four modes whole and near, the way it faces, the same views lit from the other side,
/// six moments of its move. `big` is the side of the large pictures. `fault` plants one: coarse, soft or tall.
/// What `@WORD@WORD` behind a file means: planted faults (coarse, soft, tall, broad, turn=15, drop=PART), `unturned` for a file that faces -Z,
/// and a pose: `move`, `idle`, or `clip=NAME` (its first moment) and `clip=NAME:0.5` (the middle of it).
export const variant = v => { const o = { fault: [], pose: '' }
  for (const w of String(v || '').split('@').filter(Boolean)) { if (w === 'move') o.pose = 'move,0.25'; else if (w === 'idle') o.pose = 'idle,0.5'; else if (w.startsWith('clip=')) { const [n, t = '0'] = w.slice(5).split(':'); o.pose = `${n},${t}` } else o.fault.push(w) }
  return { fault: o.fault.join('+'), pose: o.pose } }
export function shoot(file, dir, { big = 768, turn = 384, near = [2.6, 0.5], move = true, fault = '', pose = '' } = {}) {
  yieldToMeasuring()
  fs.mkdirSync(dir, { recursive: true })
  const a = [file], f = fault ? `+${fault}` : '', p = pose ? `,${pose}` : ''
  for (const y of YAWS) a.push(`${dir}/turn-${y}.png,full${f},${y},5,1,0,${turn}${p}`)
  for (const m of ['full', 'clay', 'relief', 'colour', 'normal']) {
    a.push(`${dir}/${m}.png,${m}${f},35,8,1,0,${big}${p}`, `${dir}/${m}-back.png,${m}${f},215,8,1,0,${big}${p}`)
    if (m !== 'normal') a.push(`${dir}/near-${m}.png,${m}${f},25,5,${near[0]},${near[1]},${big}${p}`)
  }
  // Left and right exchanged and seen from the mirrored side: turned back by `pic`, these are the same views lit from the right.
  a.push(`${dir}/other.png,full${f}+mirror,-35,8,1,0,${big}${p}`, `${dir}/near-other.png,full${f}+mirror,-25,5,${near[0]},${near[1]},${big}${p}`)
  if (move) for (let k = 0; k < 6; k++) a.push(`${dir}/move-${k}.png,full${f},60,8,1,0,${turn},move,${k / 6}`)
  const out = execFileSync(TOOL, a, { encoding: 'utf8', maxBuffer: 1 << 24 })
  for (const n of ['other', 'near-other']) Img.read(`${dir}/${n}.png`).flipped().write(`${dir}/${n}.png`)
  const facts = JSON.parse(out.split('\n').find(l => l.startsWith('{')))
  fs.writeFileSync(`${dir}/facts.json`, JSON.stringify(facts))
  return facts
}
export const pic = (dir, name) => Img.read(`${dir}/${name}.png`)
