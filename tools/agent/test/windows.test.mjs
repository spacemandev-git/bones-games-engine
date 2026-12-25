// What tools/windows.mjs promises: jobs of tools/test.mjs, and what those start, open no window on somebody's screen.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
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