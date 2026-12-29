// `bones go` asks the compiler for several things at once. In a checkout of stand-ins, which only write down what they are asked: nothing is compiled or drawn here.
import '../../windows.mjs'
import { test } from 'node:test'; import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'; import { dirname, join } from 'node:path'
import { ROOT, alive, exec } from '../core.mjs'; import { driver } from '../../browser.mjs'

const at = mkdtempSync(join(tmpdir(), 'bones-go-')), put = (name, text) => { mkdirSync(dirname(join(at, name)), { recursive: true }); writeFileSync(join(at, name), text, { mode: 0o755 }) }
test('go asks for all at once, each in the store that knows it, and the first fault ends the rest', { skip: process.platform === 'win32' || !driver(), timeout: 60000 }, async () => {
  try {
    cpSync(join(ROOT, 'tools'), join(at, 'tools'), { recursive: true, filter: f => !/node_modules|third_party/.test(f) })
    for (const f of ['package.json', 'package.lock', 'workspace.blood']) cpSync(join(ROOT, f), join(at, f))
    for (const f of [...['linux', 'macos-arm64'].flatMap(s => [`engine/rhi/third_party/wgpu/${s}`, `engine/plat/third_party/sdl3/${s}`]), 'library/models', 'library/styles', 'games/wgsl_lab']) mkdirSync(join(at, f), { recursive: true })
    symlinkSync(join(ROOT, 'node_modules'), join(at, 'node_modules'))
    put('games/tiny/package.blood', 'Package { name: "tiny", entry: "tiny.main", deps: [Dep { name: "kit" }] }'); put('games/tiny/tiny.blood', 'let k = kit.Kit.open(x)\n'); put('games/tiny/tiny_tests.blood', '')
    // The check fails as soon as the others have begun, of full builds one after the other; those would go on for a minute.
    const wait = `echo "$$" >> "${at}/pids"; exec sleep 60`
    put('tools/blood', `#!/bin/sh\necho "$BONES_STORE: $*" >> "${at}/asked"\ncase "$*" in *check*) while [ "$(wc -l < "${at}/pids")" -lt "$(cat "${at}/others")" ]; do sleep 0.05; done; echo '{"ok":false,"diagnostics":["[a] rejected unknown_name: nothing is called that (games/tiny/tiny.blood) at games/tiny/tiny.blood:1:1"]}'; exit 1 ;; *) ${wait} ;; esac\n`)
    put('tools/build-web.sh', `#!/bin/sh\necho "web: $* $BONES_SESSION" >> "${at}/asked"\n${wait}\n`)
    const go = async (others, ...more) => { put('others', `${others}`); put('asked', ''); put('pids', ''); const r = await exec(process.execPath, [join(at, 'tools/bones'), 'go', 'tiny', '--web', ...more], { cwd: at, timeout: 20000, env: { BONES_SESSION: 'one', BONES_STORE: '' } }); return { ...r, asked: readFileSync(join(at, 'asked'), 'utf8').trim().split('\n').sort(), pids: readFileSync(join(at, 'pids'), 'utf8').trim().split('\n').map(Number) } }
    const r = await go(3); assert.equal(r.code, 1, r.all); assert.match(r.out, /^FAIL tiny: check\ncheck: /, r.all); assert.match(r.out, /not run: tests, playtest, picture/, r.all); assert.ok(!r.pids.some(alive), 'what was still being built is ended')
    const [native, check, tests, web] = [': build', 'check:', 'tests-tiny:', 'web:'].map(s => r.asked.find(l => l.startsWith(s))); assert.equal(r.asked.length, 4, r.asked.join('\n'))
    assert.match(check, /check --all-errors games\/tiny$/); assert.match(tests, /test games\/tiny$/); assert.match(native, /^: build tiny\.main --dev --opt 2 -o \S+\/one\/try\/bin\/tiny$/); assert.match(web, /^web: tiny --quick one$/)
    // What players get is built anew for a game that is handed in.
    const f = await go(2, '--full'); assert.ok(f.asked.some(l => /^: build tiny\.main -o \S+\/one\/bin\/tiny$/.test(l)), f.asked.join('\n')); assert.ok(!f.asked.some(l => /--dev|--quick/.test(l)))
  } finally { rmSync(at, { recursive: true, force: true }) }
})
