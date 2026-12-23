// node tools/test/rays.mjs build/render_demo [output-directory] [--views]
// Run one at a time. GPU passes overlap, so use the host's "any pass" measurement.
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { strict as assert } from 'node:assert'

const demo = resolve(process.argv[2] || 'build/render_demo')
const out = resolve(process.argv.slice(3).find(x => x !== '--views') || 'build/ray-check')
mkdirSync(out, { recursive: true })
const mac = process.platform === 'darwin'
const rows = []
function measure(name, mode, extra = {}, frames = 48) {
  const env = { ...process.env, BONES_HEADLESS: '1', BONES_SIZE: '1920x1080', BONES_FRAMES: String(frames), BONES_TIMES: '1', BONES_COUNT: '20',
    BONES_SHOT: join(out, name + '.png'), BONES_RAYS: mode ? '1' : '0', RAYS: String(mode), SUN_RAYS: '1', MIRROR_RAYS: '4', RAY_ROUGH: '0.35',
    VIEW: '1', TIME: '15', SPEED: '0', WALKERS: '0', MOVERS: '0', CROWD: '0', SCALE: '1', MAPS: '0', WET: '0', ...extra }
  const run = spawnSync(mac ? '/usr/bin/time' : demo, mac ? ['-l', demo] : [], { env, encoding: 'utf8', timeout: 240000 })
  const log = run.stdout + run.stderr
  writeFileSync(join(out, name + '.log'), log)
  if (run.error) throw run.error
  assert.equal(run.status, 0, name + ' failed, see ' + out)
  const m = log.match(/rays (true|false), instances (\d+), cpu ms ([\d.]+)\s+cpu ms per frame ([\d.]+)/)
  assert.ok(m && m[1] === String(!!mode) && (mode ? +m[2] > 0 : +m[2] === 0), name + ' did not run in the requested mode, check the library and device')
  const gpu = log.match(/any pass\s+[\d.]+\s+([\d.]+)/)
  assert.ok(gpu && +gpu[1] > 0, name + ' needs GPU timestamps')
  const row = { name, mode, frames, ...extra, instances: +m[2], gpuMedianMs: +gpu[1], updateBestMs: +m[3], cpuBestMs: +m[4] }
  const memory = log.match(/(\d+)\s+peak memory footprint/)
  if (memory) row.peakMiB = Math.round(+memory[1] / 1048576)
  console.log(JSON.stringify(row))
  rows.push(row)
  writeFileSync(join(out, 'results.json'), JSON.stringify(rows, null, 2) + '\n')
}
measure('raster', 0)
measure('sun', 1)
measure('reflections', 2)
measure('both', 3)
measure('polished', 3, { MIRROR_RAYS: '1', RAY_ROUGH: '0.16' })
measure('moving', 1, { WALKERS: '200', MOVERS: '3000' })
if (process.argv.includes('--views')) {
  for (const view of ['0', '2', '3', '4', '5']) {
    for (const mode of [0, 1, 3]) measure('view-' + view + '-' + mode, mode, { VIEW: view }, 16)
  }
}
