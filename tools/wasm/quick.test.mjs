// node --test tools/wasm/quick.test.mjs
import '../windows.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT, exec, Session } from '../agent/core.mjs'
import { stepsOf } from '../agent/browser.mjs'
import { Runs } from '../agent/link.mjs'

test('the real page accepts named pictures and keys, rejects paths and malformed steps before building', () => {
  assert.equal(stepsOf('Enter, hold W 2s, Space, shot end')[1].frames, 121)
  for (const s of ['shot ../oops', 'shot twice, shot Twice', 'hold WW 2s', 'move 4', 'hold W forever', 'wait 800s']) assert.throws(() => stepsOf(s))
})

test('a delivered page gets real input and a fresh context on a warm browser', { timeout: 900000 }, async () => {
  const s = new Session('test-page-' + process.pid), dir = mkdtempSync(join(tmpdir(), 'bones-page-'))
  const play = (keys, ...more) => exec('tools/bones', ['playtest', '--folder', dir, '--keys', keys, ...more], { env: { BONES_SESSION: s.name }, timeout: 300000 })
  const log = r => readFileSync(join(ROOT, /console: (.*)/.exec(r.out)[1]), 'utf8')
  try {
    writeFileSync(join(dir, 'index.html'), `<!doctype html><p>Page</p><script>
      console.log('address', location.search); console.log('start', localStorage.getItem('old')); localStorage.setItem('old','yes')
      onkeydown = e => console.log('down', e.code, e.isTrusted)
      onkeyup = e => console.log('up', e.code, e.isTrusted)
      onwheel = e => console.log('wheel', e.deltaY, e.isTrusted)
      onclick = e => console.warn('click', e.clientX, e.clientY, e.isTrusted)
    </script>`)
    const first = await play('Enter, hold W 150ms, Space, move 312 128, click, wheel -1, shot here')
    assert.equal(first.code, 0, first.all)
    const lines = log(first)
    assert.match(lines, /down Enter true[\s\S]*down KeyW true[\s\S]*up KeyW true[\s\S]*down Space true/)
    assert.match(lines, /wheel 100 true/)
    assert.match(lines, /\+\d+ms warning click 312 128 true/)
    assert.ok(existsSync(join(ROOT, /pictures: (.*here\.png)/.exec(first.out)[1])))
    const pid = Runs.list(s)[0].pid, again = await play('Enter', '--env', 'START=boss')
    assert.equal(again.code, 0, again.all)
    assert.equal(Runs.list(s)[0].pid, pid)
    assert.match(log(again), /address \?START=boss/)
    assert.match(log(again), /start null/)
    writeFileSync(join(dir, 'index.html'), `<script>
      for (const p of ['../outside','https://example.invalid/data','missing.txt']) fetch(p).catch(() => {})
      throw Error('broken page')
    </script>`)
    const bad = await play('wait 200ms')
    assert.equal(bad.code, 1, bad.all)
    assert.match(bad.out, /FAIL .*2 outside/)
    assert.match(log(bad), /error broken page/)
    assert.match(log(bad), /404 .*missing.txt/)
    if (process.platform !== 'win32') {
      symlinkSync(join(ROOT, 'workspace.blood'), join(dir, 'elsewhere'))
      writeFileSync(join(dir, 'index.html'), '<script>fetch("elsewhere")</script>')
      const link = await play('wait 100ms')
      assert.equal(link.code, 1, link.all)
      assert.match(log(link), /404 .*elsewhere/)
    }
  } finally {
    for (const r of Runs.list(s)) Runs.stop(s, r)
    rmSync(s.dir, { recursive: true, force: true }); rmSync(dir, { recursive: true, force: true })
  }
})

// A stand-in records every compiler invocation. This catches repeated work even on a fast machine.
test('a preview keeps the program across scene changes, updates and removes assets, and cannot replace a delivery', { timeout: 900000 }, async () => {
  const at = mkdtempSync(join(tmpdir(), 'bones-try-'))
  const put = (name, text) => { const f = join(at, name); mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, text, { mode: 0o755 }) }
  const read = f => readFileSync(join(at, f), 'utf8')
  const make = (session = '') => exec('tools/build-web.sh', ['tiny', '--quick'], { cwd: at, timeout: 240000, env: { BONES_SESSION: session } })
  try {
    for (const f of ['tools/wasm', 'tools/agent/core.mjs', 'tools/build-web.sh', 'tools/windows.mjs', 'tools/quiet.mjs', 'tools/files.mjs', 'tools/linker.sh', 'tools/wgsl-wasm.sh', 'tools/wasm-ld-deep.sh', 'tools/web-fonts.mjs', 'tools/web-styles.mjs', 'tools/library-files.mjs', 'tools/web-version.mjs', 'tools/web-video.mjs', 'engine/rhi/web', 'engine/ui/theme.blood', 'engine/ui/faces.blood', 'engine/ui/packs', 'library/styles', 'package.json', 'workspace.blood', 'package.lock']) cpSync(join(ROOT, f), join(at, f), { recursive: true })
    put('engine/rhi/host.blood', '"bones_gpu_open"')
    put('engine/plat/plat.blood', '"bones_plat_open"')
    put('engine/plat/package.blood', 'Package { name: "plat" }')
    put('games/tiny/package.blood', 'Package { name: "tiny" }')
    put('games/tiny/tiny.blood', 'one')
    put('games/tiny/assets/world.scene', 'dawn')
    put('build/web/tiny/game.wasm', 'delivery')
    for (const f of ['engine/wgsl', 'games/wgsl_lab']) put(f + '/package.blood', 'Package {}')
    put('tools/blood', `#!/bin/sh
echo "$2" >> invoked
test ! -e refuse || exit 1
while [ "$1" != -o ]; do shift; done
cat games/tiny/tiny.blood > "$2"
`)
    const first = await make()
    assert.equal(first.code, 0, first.all)
    assert.match(first.all, /DO NOT SHIP/)
    assert.match(read('build/try/tiny/index.html'), /QUICK PREVIEW ONLY/)
    assert.equal(read('build/try/tiny/game.wasm'), 'one')
    assert.deepEqual(read('invoked').trim().split('\n').sort(), ['tiny', 'wgsl_lab'])
    assert.match((await make()).all, /unchanged/)
    put('games/tiny/assets/world.scene', 'dusk')
    assert.equal((await make()).code, 0)
    assert.equal(read('build/try/tiny/world.scene'), 'dusk')
    rmSync(join(at, 'games/tiny/assets/world.scene'))
    assert.equal((await make()).code, 0)
    assert.ok(!existsSync(join(at, 'build/try/tiny/world.scene')))
    assert.equal(read('invoked').trim().split('\n').length, 2)
    put('games/tiny/tiny.blood', 'two')
    assert.equal((await make()).code, 0)
    assert.equal(read('build/try/tiny/game.wasm'), 'two')
    assert.equal(read('invoked').trim().split('\n').length, 3)
    // A change in the engine is one of the program, though each of its folders is a package of its own.
    put('engine/plat/plat.blood', '"bones_plat_open" ')
    assert.equal((await make()).code, 0)
    assert.equal(read('invoked').trim().split('\n').length, 4)
    // A session's preview is its own, and the other one stays as it was.
    const other = await make('lamps'); assert.equal(other.code, 0, other.all); assert.match(other.out, /build\/agent\/lamps\/try\/tiny/); assert.equal(read('build/agent/lamps/try/tiny/game.wasm'), 'two')
    put('games/tiny/tiny.blood', 'bad'); put('refuse', '')
    assert.notEqual((await make()).code, 0)
    assert.ok(!existsSync(join(at, 'build/try/tiny/game.wasm')))
    assert.equal(read('build/web/tiny/game.wasm'), 'delivery')
  } finally { rmSync(at, { recursive: true, force: true }) }
})
