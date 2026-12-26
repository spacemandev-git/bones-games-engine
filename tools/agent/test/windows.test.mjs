// What Windows needs beside the other systems: jobs of tools/test.mjs, and what those start, open no window on somebody's screen (tools/windows.mjs);
// several browser builds may ask for their linker at once (tools/linker.sh).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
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