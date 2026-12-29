// The lock of tools/agent/core.mjs with 16 processes at once: each gets its turn, no two at a time, also where the last holder died. Windows answers EPERM or EBUSY for a file that somebody deletes at this moment.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'

const WORKER = `import { readFileSync, writeFileSync } from 'node:fs'; import { lock } from './tools/agent/core.mjs'
process.send('here'); const at = await new Promise(r => process.once('message', r))
for (let i = 0; i < 20; i++) { while (Date.now() < at + i * 60) {} await lock('t' + i, () => writeFileSync('n' + i, String(+readFileSync('n' + i, 'utf8') + 1))) }
process.disconnect()\n`
for (const dead of [false, true]) test(`16 processes take a lock 20 times ${dead ? 'after one that died with it' : 'that is free'}`, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'bones-lock-')), locks = join(dir, 'build/agent/locks')
  try {
    mkdirSync(join(dir, 'tools/agent'), { recursive: true }); mkdirSync(locks, { recursive: true }); copyFileSync(new URL('../core.mjs', import.meta.url), join(dir, 'tools/agent/core.mjs')); for (const f of ['quiet', 'files']) copyFileSync(new URL(`../../${f}.mjs`, import.meta.url), join(dir, `tools/${f}.mjs`)); copyFileSync(new URL('../../../package.json', import.meta.url), join(dir, 'package.json')); writeFileSync(join(dir, 'one.mjs'), WORKER)
    for (let i = 0; i < 20; i++) { writeFileSync(join(dir, 'n' + i), '0'); if (dead) writeFileSync(join(locks, 't' + i), '999999999') }
    let here = 0; const all = Array.from({ length: 16 }, () => { const p = spawn(process.execPath, ['one.mjs'], { cwd: dir, stdio: ['ignore', 'ignore', 'pipe', 'ipc'] }); let said = ''; p.stderr.on('data', d => said += d); p.on('message', () => { if (++here === 16) for (const [q] of all) q.send(Date.now() + 100) }); return [p, new Promise(r => p.on('close', code => r({ code, said })))] })
    for (const [, end] of all) { const { code, said } = await end; assert.equal(code, 0, said) }
    assert.deepEqual(Array.from({ length: 20 }, (_, i) => +readFileSync(join(dir, 'n' + i), 'utf8')), Array(20).fill(16), 'two held it at once'); assert.deepEqual(readdirSync(locks), [], 'something was left behind')
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) }
})
