// Turns the frames recorded by engine/agent into a summary, a Chrome trace and a comparison with a saved baseline.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { ROOT, Refusal, rel } from './core.mjs'

const BUDGET = 1000 / 60
const pick = (l, q) => l.length ? l[Math.min(l.length - 1, Math.floor(l.length * q))] : 0
export function stats(list) { const l = [...list].sort((a, b) => a - b); return { avg: l.reduce((s, x) => s + x, 0) / (l.length || 1), p50: pick(l, 0.5), p95: pick(l, 0.95), p99: pick(l, 0.99), max: l.at(-1) ?? 0 } }

/// { frame, zones: {name: stats in ms}, gpu: {name: stats}, gpuTotal, draws, … } from the reply to `profile stop`.
export function digest(raw) {
  const f = raw.frames; if (!f.length) throw new Refusal('no frames were recorded', 'let the game run for longer')
  const zones = {}, own = {}, gpu = {}, slots = Object.values(raw.slots)
  raw.names.forEach((n, k) => { zones[n] = stats(f.map(x => x[9].filter(z => z[0] === k).reduce((s, z) => s + z[2], 0) / 1000)) })
  // Zones close inside out, so a zone's children are the deeper ones recorded since its last sibling.
  raw.names.forEach((n, k) => { own[n] = stats(f.map(x => x[9].reduce((s, z, i) => { if (z[0] !== k) return s; let t = z[2]; for (let j = i - 1; j >= 0 && x[9][j][3] > z[3]; j--) if (x[9][j][3] === z[3] + 1) t -= x[9][j][2]; return s + t }, 0) / 1000)) })
  slots.forEach((n, k) => { gpu[n] = stats(f.map(x => x[8][k])) })
  const col = k => stats(f.map(x => x[k]))
  return { frames: f.length, frame: col(2), zones, own, gpu, gpuTotal: stats(f.map(x => x[8].reduce((s, y) => s + y, 0))), draws: col(3).p50, triangles: col(4).p50, passes: col(5).p50, dispatches: col(6).p50, allocs: col(7).p50, rss: raw.rss, views: raw.views ?? 1, slowest: f.reduce((a, b) => b[2] > a[2] ? b : a) }
}
const ms = x => (x < 0.1 ? x.toFixed(3) : x.toFixed(2)).padStart(7), big = n => n >= 1e6 ? (n / 1e6).toFixed(2) + ' M' : n >= 1e4 ? (n / 1e3).toFixed(0) + ' k' : String(n)
export function report(d, title, raw) {
  const cpu = Object.entries(d.own).toSorted((a, b) => b[1].avg - a[1].avg), gpu = Object.entries(d.gpu).toSorted((a, b) => b[1].avg - a[1].avg), top = [...cpu.map(([n, s]) => ['CPU zone', n, s.avg, d.frame.avg]), ...gpu.map(([n, s]) => ['GPU pass', n, s.avg, d.gpuTotal.avg])].sort((a, b) => b[2] - a[2])[0]
  const row = (n, s) => `  ${n.slice(0, 22).padEnd(22)}${ms(s.avg)}${ms(s.p50)}${ms(s.p95)}${ms(s.p99)}${ms(s.max)}`, worst = d.slowest, inWorst = worst[9].filter(z => !z[3]).toSorted((a, b) => b[2] - a[2])[0]
  const over = Math.max(d.frame.p95, d.gpuTotal.p95), part = d.views > 1 ? `\nup to ${d.views} views in a frame, and the GPU times are those of the first one only; all together: "any pass" of a native run with BONES_TIMES=1` : ''
  return [`${title}: ${d.frames} frames; times in ms`, `${''.padEnd(24)}    avg    p50    p95    p99    max`, row('CPU frame', d.frame), ...cpu.slice(0, 12).map(([n, s]) => row('  ' + n, s)), row(d.views > 1 ? `GPU, 1st of ${d.views} views` : 'GPU total', d.gpuTotal), ...gpu.slice(0, 12).map(([n, s]) => row('  ' + n, s)),
    `${d.draws} draws, ${big(d.triangles)} triangles, ${d.passes} passes, ${d.dispatches} dispatches, ${d.allocs} heap allocations a frame${d.rss ? `, ${Math.round(d.rss / 1048576)} MB` : ''}`,
    top ? `worst offender: ${top[0]} "${top[1]}", ${top[2].toFixed(2)} ms a frame, ${Math.round(100 * top[2] / (top[3] || 1))}% of its side` : 'no zones: add agent.zone_start and agent.zone_end to see where time goes',
    `slowest frame: tick ${worst[0]}, ${worst[2].toFixed(1)} ms${inWorst ? `, mostly "${raw.names[inWorst[0]]}" (${(inWorst[2] / 1000).toFixed(1)} ms)` : ''}`,
    over > BUDGET ? `over the 60 Hz budget of 16.7 ms: p95 is ${over.toFixed(1)} ms` : `within the 60 Hz budget: ${Math.round(100 * over / BUDGET)}% used at p95`].join('\n') + part
}
/// Chrome trace events: open the file in chrome://tracing or ui.perfetto.dev.
export function trace(raw, title) {
  const ev = [{ ph: 'M', pid: 1, tid: 0, name: 'process_name', args: { name: title } }, { ph: 'M', pid: 1, tid: 1, name: 'thread_name', args: { name: 'CPU' } }, { ph: 'M', pid: 1, tid: 2, name: 'thread_name', args: { name: 'GPU (durations only)' } }], slots = Object.values(raw.slots)
  for (const [tick, at, cpu, draws, tris, , , , gpu, zones] of raw.frames) {
    ev.push({ ph: 'X', pid: 1, tid: 1, name: 'frame', ts: at, dur: cpu * 1000, args: { tick } }, { ph: 'C', pid: 1, name: 'draws', ts: at, args: { draws } }, { ph: 'C', pid: 1, name: 'triangles', ts: at, args: { triangles: tris } })
    for (const [n, start, len] of zones) ev.push({ ph: 'X', pid: 1, tid: 1, name: raw.names[n], ts: at + start, dur: len })
    let t = at; gpu.forEach((x, k) => { if (x > 0) ev.push({ ph: 'X', pid: 1, tid: 2, name: slots[k], ts: t, dur: x * 1000 }); t += x * 1000 })
  }
  return JSON.stringify({ traceEvents: ev, displayTimeUnit: 'ms' })
}

const file = key => join(ROOT, 'build/agent/baselines', key + '.json')
const flat = d => ({ 'CPU frame': d.frame.p50, 'GPU total': d.gpuTotal.p50, ...Object.fromEntries(Object.entries(d.own).map(([n, s]) => ['CPU ' + n, s.p50])), ...Object.fromEntries(Object.entries(d.gpu).map(([n, s]) => ['GPU ' + n, s.p50])) })
export function saveBaseline(key, d) { mkdirSync(dirname(file(key)), { recursive: true }); writeFileSync(file(key), JSON.stringify({ at: new Date().toISOString(), times: flat(d), draws: d.draws, allocs: d.allocs })); return rel(file(key)) }
/// Medians that grew by more than 20 % and 0.2 ms, or counts by more than 20 %. `gpu` false leaves the GPU out.
export function regressions(key, d, gpu = true) {
  if (!existsSync(file(key))) return { text: `no baseline yet; keep this one with --save`, bad: 0 }
  const b = JSON.parse(readFileSync(file(key), 'utf8')), now = flat(d), out = []
  for (const [n, t] of Object.entries(now)) { const was = b.times[n] ?? 0; if ((gpu || !n.startsWith('GPU')) && t > was * 1.2 && t - was > 0.2) out.push(`${n} ${was.toFixed(2)} -> ${t.toFixed(2)} ms`) }
  for (const k of ['draws', 'allocs']) if (d[k] > b[k] * 1.2 && d[k] - b[k] > 10) out.push(`${k} ${b[k]} -> ${d[k]}`)
  return { text: out.length ? `REGRESSED since ${b.at.slice(0, 16)}: ${out.join(', ')}` : `no regression since the baseline of ${b.at.slice(0, 16)}`, bad: out.length }
}
