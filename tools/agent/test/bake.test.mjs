// node --test tools/agent/test/bake.test.mjs: what tools/bake.sh lays beside a scene depends on the scene alone. Builds games/studio once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, exec } from '../core.mjs'

/// With `rest` the program that the script has built before stands still for `rest` of every 100 ms, as on a machine where others have the processor: its clock goes on, its work does not.
const bake = async (game, dir, threads, rest = 0) => {
  const out = join(ROOT, 'build/bake-test', dir, game); mkdirSync(out, { recursive: true })
  const p = spawn(...(rest ? [join(ROOT, 'build/studio-bake'), ['bake', join(ROOT, `games/${game}/assets`), out]] : [join(ROOT, 'tools/bake.sh'), [`games/${game}/assets`, out]]), { cwd: ROOT, env: { ...process.env, BLOOD_THREADS: String(threads) }, stdio: ['ignore', 'inherit', 'inherit'], detached: true }), over = once(p, 'exit'), all = s => { try { process.kill(-p.pid, s) } catch { /* it has just ended */ } }; let halts = 0, wake
  const halt = rest && setInterval(() => { all('SIGSTOP'); halts++; wake = setTimeout(all, rest, 'SIGCONT') }, 100)
  const [code] = await over; clearInterval(halt); clearTimeout(wake); all('SIGCONT'); assert.equal(code, 0); assert.ok(!rest || halts > 1, 'it was over before it was slowed down')
  return Object.fromEntries(readdirSync(out).sort().map(f => [f, readFileSync(join(out, f))]))
}
test('the same scene gives the same bytes on one thread of a busy machine and on many of a quiet one', async () => {
  rmSync(join(ROOT, 'build/bake-test'), { recursive: true, force: true })
  const games = ['start_side', 'start_first'], quiet = []
  for (const g of games) quiet.push(await bake(g, 'quiet', 8))
  // A quarter of one core, without taking the other cores from the tests beside this one. Windows cannot halt a program: one thread has to do there.
  for (const [i, g] of games.entries()) {
    const busy = await bake(g, 'busy', 1, process.platform === 'win32' ? 0 : 75), names = Object.keys(busy)
    assert.ok(names.length > 0 && names.every(f => busy[f].length > 10000), `${g}: ${names}`); assert.deepEqual(names, Object.keys(quiet[i]))
    for (const f of names) assert.ok(busy[f].equals(quiet[i][f]), `${g}/${f}: ${busy[f].length} bytes on the busy machine, ${quiet[i][f].length} on the quiet one`)
  }
})
test('a recipe in an art style with a model of the library is worked out as a scene builds it, and scene check takes it', async () => {
  const at = join(ROOT, 'build/bake-test/styled'), out = join(at, 'out'); rmSync(at, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
  writeFileSync(join(at, 'a.scene'), 'scene a min=-9,-2,-9 max=9,9,9\nentity one\n  model file=one.txt\n'); writeFileSync(join(at, 'one.txt'), 'model one\nstyle art=low-poly\nuse barrel\na: box 1 at=(0,0.5,0) color=main\nb: barrel at=(2,0,0)\n')
  const r = await exec(join(ROOT, 'tools/bake.sh'), ['build/bake-test/styled', out]); assert.equal(r.code, 0, r.all); assert.match(r.all, /a\.scene: 1 recipes/)
  const good = await exec('node', ['tools/bones', 'scene', 'check', 'build/bake-test/styled/a.scene']); assert.match(good.all, /\b0 errors/); assert.doesNotMatch(good.all, /no style|not here/)
  writeFileSync(join(at, 'one.txt'), 'model one\nstyle art=low-polly\na: box 1\n'); const bad = await exec('node', ['tools/bones', 'scene', 'check', 'build/bake-test/styled/a.scene']); assert.match(bad.all, /one\.txt: line 2: .*low-polly/)
})
