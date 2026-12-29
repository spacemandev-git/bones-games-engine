// node --test tools/agent/test/bake.test.mjs: what tools/bake.sh lays beside a scene depends on the scene alone. Builds games/studio once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { cpus } from 'node:os'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, exec } from '../core.mjs'

// A busy machine for this test alone: on Linux its program and three that only count share one core. Elsewhere nothing holds a program to a core, so all cores are kept busy.
const ONE = process.platform === 'linux' ? ['taskset', '-c', /^Cpus_allowed_list:\s*(\d+)/m.exec(readFileSync('/proc/self/status', 'utf8'))[1]] : []
const bake = async (game, dir, threads) => {
  const out = join(ROOT, 'build/bake-test', dir, game); mkdirSync(out, { recursive: true })
  const [cmd, ...args] = [...dir === 'busy' ? ONE : [], join(ROOT, 'tools/bake.sh'), `games/${game}/assets`, out], r = await exec(cmd, args, { env: { BLOOD_THREADS: String(threads), BONES_BAKE: 'new' } }); assert.equal(r.code, 0, r.all)
  return Object.fromEntries(readdirSync(out).sort().map(f => [f, readFileSync(join(out, f))]))
}
test('the same scene gives the same bytes on one thread of a busy machine and on many of a quiet one', async () => {
  rmSync(join(ROOT, 'build/bake-test'), { recursive: true, force: true })
  const games = ['start_side', 'start_first'], quiet = []
  for (const g of games) quiet.push(await bake(g, 'quiet', 8))
  // It gets a quarter of a core, or half a one, so all takes longer than before.
  const spin = [process.execPath, '-e', 'const end = Date.now() + 300000; while (Date.now() < end);'], [cmd, ...args] = [...ONE, ...spin], others = Array.from({ length: ONE.length ? 3 : cpus().length * 2 }, () => spawn(cmd, args, { stdio: 'ignore' }))
  try {
    for (const [i, g] of games.entries()) {
      const busy = await bake(g, 'busy', 1), names = Object.keys(busy)
      assert.ok(names.length > 0 && names.every(f => busy[f].length > 10000), `${g}: ${names}`); assert.deepEqual(names, Object.keys(quiet[i]))
      for (const f of names) assert.ok(busy[f].equals(quiet[i][f]), `${g}/${f}: ${busy[f].length} bytes on the busy machine, ${quiet[i][f].length} on the quiet one`)
    }
  } finally { for (const p of others) p.kill() }
})
test('a recipe in an art style with a model of the library is worked out as a scene builds it, and scene check takes it', async () => {
  const at = join(ROOT, 'build/bake-test/styled'), out = join(at, 'out'); rmSync(at, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
  writeFileSync(join(at, 'a.scene'), 'scene a min=-9,-2,-9 max=9,9,9\nentity one\n  model file=one.txt\n'); writeFileSync(join(at, 'one.txt'), 'model one\nstyle art=low-poly\nuse barrel\na: box 1 at=(0,0.5,0) color=main\nb: barrel at=(2,0,0)\n')
  const r = await exec(join(ROOT, 'tools/bake.sh'), ['build/bake-test/styled', out]); assert.equal(r.code, 0, r.all); assert.match(r.all, /a\.scene: 1 recipes/)
  const good = await exec('node', ['tools/bones', 'scene', 'check', 'build/bake-test/styled/a.scene']); assert.match(good.all, /\b0 errors/); assert.doesNotMatch(good.all, /no style|not here/)
  writeFileSync(join(at, 'one.txt'), 'model one\nstyle art=low-polly\na: box 1\n'); const bad = await exec('node', ['tools/bones', 'scene', 'check', 'build/bake-test/styled/a.scene']); assert.match(bad.all, /one\.txt: line 2: .*low-polly/)
})
test('what was made is laid there again, and made anew when a file it hangs on is another', async () => {
  const at = join(ROOT, 'build/bake-test/kept'), rel = 'build/bake-test/kept/assets', recipe = join(at, 'assets/deep/one.txt'); rmSync(at, { recursive: true, force: true }); mkdirSync(join(at, 'assets/deep'), { recursive: true })
  const scene = 'scene a min=-9,-2,-9 max=9,9,9\nentity one\n  model file=deep/one.txt\n', box = n => writeFileSync(recipe, `model one\na: box ${n} at=(0,0.5,0)\nb: sphere 0.4 at=(2,0.5,0)\n`); box(1); for (const f of ['a.scene', 'deep/b.scene']) writeFileSync(join(at, 'assets', f), scene)
  const files = ['a.scene.baked', 'deep/b.scene.baked'], run = async (dir, how = '1') => { const out = join(at, dir); mkdirSync(join(out, 'deep'), { recursive: true }); const r = await exec(join(ROOT, 'tools/bake.sh'), [rel, out], { env: { BONES_BAKE: how } }); assert.equal(r.code, 0, r.all); return { again: /as it was made before/.test(r.all), said: r.all.match(/\S+: 1 recipes/g), files: files.map(f => readFileSync(join(out, f))) } }
  const first = await run('first'), second = await run('second'); assert.deepEqual([first.again, second.again], [false, true]); assert.deepEqual(second.said, first.said); assert.deepEqual(second.files, first.files)
  assert.equal((await run('second', 'new')).again, false)
  box(2); const third = await run('second'); assert.equal(third.again, false); assert.ok(!third.files[0].equals(first.files[0])); assert.equal((await run('third')).again, true)
  box(1); const back = await run('second'); assert.equal(back.again, false); assert.deepEqual(back.files, first.files)
})
