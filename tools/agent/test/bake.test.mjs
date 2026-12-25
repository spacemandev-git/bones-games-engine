// node --test tools/agent/test/bake.test.mjs: what tools/bake.sh lays beside a scene depends on the scene alone. Builds games/studio once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { cpus } from 'node:os'
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, exec } from '../core.mjs'

const bake = async (game, dir, threads) => {
  const out = join(ROOT, 'build/bake-test', dir, game); mkdirSync(out, { recursive: true })
  const r = await exec(join(ROOT, 'tools/bake.sh'), [`games/${game}/assets`, out], { env: { BLOOD_THREADS: String(threads) } }); assert.equal(r.code, 0, r.all)
  return Object.fromEntries(readdirSync(out).sort().map(f => [f, readFileSync(join(out, f))]))
}
test('the same scene gives the same bytes on one thread of a busy machine and on many of a quiet one', async () => {
  rmSync(join(ROOT, 'build/bake-test'), { recursive: true, force: true })
  const games = ['start_side', 'start_first'], quiet = []
  for (const g of games) quiet.push(await bake(g, 'quiet', 8))
  // Twice as many programs as cores: each gets half a core or less, so all takes longer than before.
  const others = Array.from({ length: cpus().length * 2 }, () => spawn(process.execPath, ['-e', 'const end = Date.now() + 60000; while (Date.now() < end);'], { stdio: 'ignore' }))
  try {
    for (const [i, g] of games.entries()) {
      const busy = await bake(g, 'busy', 1), names = Object.keys(busy)
      assert.ok(names.length > 0 && names.every(f => busy[f].length > 10000), `${g}: ${names}`); assert.deepEqual(names, Object.keys(quiet[i]))
      for (const f of names) assert.ok(busy[f].equals(quiet[i][f]), `${g}/${f}: ${busy[f].length} bytes on the busy machine, ${quiet[i][f].length} on the quiet one`)
    }
  } finally { for (const p of others) p.kill() }
})
