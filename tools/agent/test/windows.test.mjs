// What Windows needs beside the other systems: jobs of tools/test.mjs, and what those start, open no window on somebody's screen (tools/windows.mjs);
// several browser builds may ask for their linker at once (tools/linker.sh).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { delimiter, join } from 'node:path'; import { fileURLToPath } from 'node:url'
import '../../windows.mjs'

test('on Windows a job and what it starts by itself open no console window', { skip: process.platform !== 'win32' && 'only Windows opens one' }, async () => {
  const { spawn } = await import('node:child_process'), dir = mkdtempSync(join(tmpdir(), 'bones-window-')), out = join(dir, 'out'), ask = join(dir, 'ask.ps1'), job = join(dir, 'job.mjs')
  try {
    writeFileSync(ask, `Add-Type -Namespace B -Name W -MemberDefinition '[DllImport("kernel32.dll")] public static extern System.IntPtr GetConsoleWindow(); [DllImport("user32.dll")] public static extern bool IsWindowVisible(System.IntPtr w);'\n[IO.File]::WriteAllText($args[0], [string][B.W]::IsWindowVisible([B.W]::GetConsoleWindow()))\n`)
    // The runner of `node --test` starts its files like this: it asks for no window to be hidden.
    writeFileSync(job, `import { spawnSync } from 'node:child_process'; process.exit(spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ${JSON.stringify(ask)}, ${JSON.stringify(out)}], { stdio: 'ignore' }).status)\n`)
    const p = spawn(process.execPath, [job], { stdio: 'ignore', detached: true, env: { ...process.env, NODE_OPTIONS: '' } }), code = await new Promise(r => p.on('exit', r)); assert.equal(code, 0)
    assert.equal(readFileSync(out, 'utf8'), 'False', 'a window opened')
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) }
})
test('on Windows the host of a page outlives its starter, also when one engine starts the tools of another', { skip: process.platform !== 'win32' && 'only there it ends with it' }, async () => {
  const { spawnSync } = await import('node:child_process'), dir = mkdtempSync(join(tmpdir(), 'bones-outlives-')), own = new URL('../../windows.mjs', import.meta.url), alive = pid => { try { process.kill(pid, 0); return true } catch { return false } }
  try {
    mkdirSync(join(dir, 'tools')); copyFileSync(own, join(dir, 'tools/windows.mjs')); writeFileSync(join(dir, 'host.mjs'), 'setTimeout(() => {}, 20000)\n')
    const starter = more => `import './tools/windows.mjs'; import { spawn } from 'node:child_process'; const p = spawn(process.execPath, [${JSON.stringify(join(dir, 'host.mjs'))}], { stdio: 'ignore', detached: true${more} }); p.unref(); console.log(p.pid)\n`
    writeFileSync(join(dir, 'stays.mjs'), starter(', outlives: true')); writeFileSync(join(dir, 'ends.mjs'), starter(''))
    for (const by of ['', `--import=${own}`]) for (const [n, stays] of [['stays', true], ['ends', false]]) {
      const r = spawnSync(process.execPath, [join(dir, n + '.mjs')], { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: by } }), pid = +r.stdout; assert.ok(pid, r.stderr); await new Promise(r => setTimeout(r, 300))
      try { assert.equal(alive(pid), stays, `${n}, ${by ? 'two engines' : 'one'}`) } finally { if (alive(pid)) process.kill(pid) }
    }
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) }
})
test('on Windows eight builds at once all get their linker, and leave nothing half made', { skip: process.platform !== 'win32' && 'the others start the script itself' }, async () => {
  const { spawn } = await import('node:child_process'), dir = mkdtempSync(join(tmpdir(), 'bones-linker-')), tools = new URL('../../', import.meta.url)
  try {
    mkdirSync(join(dir, 'tools/wasm'), { recursive: true }); for (const f of ['linker.sh', 'wasm/script.c']) copyFileSync(new URL(f, tools), join(dir, 'tools', f))
    const one = () => new Promise(r => { const p = spawn('sh', ['tools/linker.sh', '/nowhere/wasm-ld.sh'], { cwd: dir }); let said = ''; p.stdout.on('data', b => said += b); p.stderr.on('data', b => said += b); p.on('close', code => r({ code, said })) })
    for (let i = 0; i < 4; i++) {
      for (const x of await Promise.all(Array.from({ length: 8 }, one))) { assert.equal(x.code, 0, x.said); assert.match(x.said.trim(), /^\S*\/build\/linker\/wasm-ld\.exe$/) }
      assert.deepEqual(readdirSync(join(dir, 'build/linker')).sort(), ['script.exe', 'wasm-ld.exe', 'wasm-ld.sh']); rmSync(join(dir, 'build/linker', 'wasm-ld.exe'))
    }
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) }
})
test('on Windows the linker is made without Microsoft\'s SDK, and its script gets every argument, the output and the exit code as they are', { skip: process.platform !== 'win32' && 'the others start the script itself' }, async () => {
  const { spawnSync } = await import('node:child_process'), dir = mkdtempSync(join(tmpdir(), 'bones-args-')), tools = new URL('../../', import.meta.url), env = { ...process.env, NODE_OPTIONS: '', INCLUDE: '', LIB: '' }
  try {
    mkdirSync(join(dir, 'tools/wasm'), { recursive: true }); for (const f of ['linker.sh', 'wasm/script.c']) copyFileSync(new URL(f, tools), join(dir, 'tools', f))
    writeFileSync(join(dir, 'say.mjs'), 'console.log(JSON.stringify(process.argv.slice(2))); process.exit(+process.argv.at(-1))\n'); writeFileSync(join(dir, 'say.sh'), `#!/bin/sh\nexec node "${join(dir, 'say.mjs').replaceAll('\\', '/')}" "$@"\n`)
    const made = spawnSync('sh', ['tools/linker.sh', join(dir, 'say.sh').replaceAll('\\', '/')], { cwd: dir, env, encoding: 'utf8' }); assert.equal(made.status, 0, made.stderr)
    const args = ['-o', 'a b', '', '@list', '*.mjs', '?', '[a]', 'C:\\x\\', 'C:\\a b\\', 'x\\*\\', 'say "so"', 'a"b*', '\\"', 'grün', '$HOME', 'a\'b', '7'], r = spawnSync(made.stdout.trim(), args, { cwd: dir, env, encoding: 'utf8' })
    assert.deepEqual(JSON.parse(r.stdout), args); assert.equal(r.status, 7)
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) }
})
test('on Windows tools/bones reaches the compiler, which stands behind a script', { skip: process.platform !== 'win32' && 'the others start the script itself' }, async () => {
  const { execFileSync, spawnSync } = await import('node:child_process'), dir = mkdtempSync(join(tmpdir(), 'bones-reach-')), root = fileURLToPath(new URL('../../../', import.meta.url))
  try {
    // A compiler that finds nothing wrong. Without NODE_OPTIONS, for somebody who types the command has none.
    copyFileSync(execFileSync('where', ['true'], { encoding: 'utf8' }).split(/\r?\n/)[0], join(dir, 'blood.exe')); const env = { ...process.env, NODE_OPTIONS: '' }, path = Object.keys(env).find(k => k.toUpperCase() === 'PATH'); env[path] = dir + delimiter + env[path]
    const r = spawnSync(process.execPath, ['tools/bones', 'lint', 'starter'], { cwd: root, env, encoding: 'utf8' }); assert.match(r.stdout, /^ok: no findings/, r.stderr)
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) }
})
