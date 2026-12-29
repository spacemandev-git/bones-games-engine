// Builds beside each other, and a checkout that is new. Nothing here fetches from the network or draws.
import { test } from 'node:test'; import assert from 'node:assert/strict'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'
import { ROOT } from '../core.mjs'

const temp = f => async () => { const d = mkdtempSync(join(tmpdir(), 'bones-builds-')); try { await f(d) } finally { rmSync(d, { recursive: true, force: true }) } }
const put = (d, files) => { for (const [n, t] of Object.entries(files)) { mkdirSync(dirname(join(d, n)), { recursive: true }); writeFileSync(join(d, n), t); if (t.startsWith('#!')) chmodSync(join(d, n), 0o755) } }

test('the libraries are fetched once for a machine, and every other checkout copies them', { skip: process.platform === 'win32' }, temp(d => {
  // The parts for Windows, for they are only unpacked. `curl` says when it is asked; `unzip` makes what the archives hold.
  put(d, { 'bin/curl': `#!/bin/sh\necho x >> "${d}/asked"\nwhile [ $# -gt 1 ]; do [ "$1" != -o ] || : > "$2"; shift; done\n`, 'bin/sha256sum': '#!/bin/sh\ncat >/dev/null\n', 'bin/shasum': '#!/bin/sh\ncat >/dev/null\n',
    'bin/unzip': `#!/bin/sh\nd=$4; [ ! -e "${d}/broken" ] || exit 1\nfor f in include/webgpu/webgpu.h lib/wgpu.lib SDL3-3.4.14/include/SDL.h SDL3-3.4.14/lib/x64/SDL3.dll SDL3-3.4.14/lib/x64/SDL3.lib; do mkdir -p "$d/$(dirname $f)"; echo $f > "$d/$f"; done\n` })
  const make = n => { for (const f of ['fetch-native.sh', 'build-player.sh']) cpSync(join(ROOT, 'tools', f), join(d, n, 'tools', f), { recursive: true }); return n }
  const run = n => spawnSync('sh', [join(d, n, 'tools/fetch-native.sh'), 'windows'], { encoding: 'utf8', env: { ...process.env, PATH: `${d}/bin:${process.env.PATH}`, BONES_NATIVE: `${d}/store` } })
  const asked = () => existsSync(`${d}/asked`) ? readFileSync(`${d}/asked`, 'utf8').length / 2 : 0, lib = n => readFileSync(join(d, n, 'engine/rhi/third_party/wgpu/windows/lib/wgpu.lib'), 'utf8')
  // A fetch that fails leaves nothing behind that the next one would take for whole.
  writeFileSync(`${d}/broken`, ''); assert.notEqual(run(make('one')).status, 0); assert.deepEqual(readdirSync(`${d}/store`), []); rmSync(`${d}/broken`); rmSync(`${d}/asked`)
  let r = run('one'); assert.equal(r.status, 0, r.stderr); assert.equal(asked(), 2); assert.equal(lib('one'), 'lib/wgpu.lib\n')
  // What a checkout does to its own copy stays there, and libraries for other systems stay beside the new ones.
  writeFileSync(join(d, 'one/engine/rhi/third_party/wgpu/windows/lib/wgpu.lib'), 'mine'); put(d, { 'two/engine/rhi/third_party/wgpu/linux/lib/a': 'a' })
  r = run(make('two')); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /copied from/); assert.equal(asked(), 2); assert.equal(lib('two'), 'lib/wgpu.lib\n')
  assert.ok(existsSync(join(d, 'two/engine/plat/third_party/sdl3/windows/lib/SDL3.dll'))); assert.ok(existsSync(join(d, 'two/engine/rhi/third_party/wgpu/linux/lib/a')))
  assert.equal(run('one').status, 0); assert.equal(lib('one'), 'lib/wgpu.lib\n')
}))
