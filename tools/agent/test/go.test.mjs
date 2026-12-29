// `bones go` asks the compiler for several things at once. In a checkout of stand-ins, which only write down what they are asked: nothing is compiled or drawn here.
import '../../windows.mjs'
import { test } from 'node:test'; import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'; import { dirname, join } from 'node:path'
import { ROOT, alive, exec } from '../core.mjs'; import { driver } from '../../browser.mjs'

let at; const put = (name, text) => { mkdirSync(dirname(join(at, name)), { recursive: true }); writeFileSync(join(at, name), text, { mode: 0o755 }) }
/// A checkout with one game, in which `blood` does what the shell text says; `asked` is there to write into.
function checkout(blood) {
  at = mkdtempSync(join(tmpdir(), 'bones-go-')); cpSync(join(ROOT, 'tools'), join(at, 'tools'), { recursive: true, filter: f => !/node_modules|third_party/.test(f) })
  for (const f of ['package.json', 'package.lock', 'workspace.blood']) cpSync(join(ROOT, f), join(at, f))
  for (const f of [...['linux', 'macos-arm64'].flatMap(s => [`engine/rhi/third_party/wgpu/${s}`, `engine/plat/third_party/sdl3/${s}`]), 'library/models', 'library/styles', 'games/wgsl_lab']) mkdirSync(join(at, f), { recursive: true })
  put('games/tiny/package.blood', 'Package { name: "tiny", entry: "tiny.main", deps: [Dep { name: "kit" }] }'); put('games/tiny/tiny.blood', 'let k = kit.Kit.open(x)\n'); put('games/tiny/tiny_tests.blood', ''); put('asked', ''); put('tools/blood', `#!/bin/sh\necho "$BONES_STORE: $*" >> "${at}/asked"\n${blood}\n`)
}
const asked = () => readFileSync(join(at, 'asked'), 'utf8').trim().split('\n').filter(Boolean)
test('a quick build is made only where no full one is true to the sources', { skip: process.platform === 'win32' }, async () => {
  try {
    checkout('while [ "$1" != -o ]; do shift; done; echo program > "$2"'); const { build } = await import(join(at, 'tools/agent/build.mjs')), { Session } = await import(join(at, 'tools/agent/core.mjs')), session = new Session('one'); let tried = 0; const ctx = { session, quick: true, tried: () => tried++ }
    const full = await build({ session }, 'tiny', false); assert.equal(await build(ctx, 'tiny', false), full); assert.equal(asked().length, 1); assert.equal(tried, 0)
    put('games/tiny/tiny.blood', 'let k = kit.Kit.open(y)\n'); const quick = await build(ctx, 'tiny', false); assert.equal(statSync(quick).ino, statSync(session.path('try/bin', 'tiny')).ino, 'macOS starts both from one place, so the path says nothing'); assert.equal(tried, 1); assert.match(asked()[1], /--dev --opt 2 -o \S+\/try\/bin\/tiny$/); put('games/tiny/assets/world.scene', 'dawn'); assert.equal(await build(ctx, 'tiny', false), quick); assert.equal(asked().length, 2, 'a scene is no part of the program')
  } finally { rmSync(at, { recursive: true, force: true }) }
})
test('on Windows without the headers of the C library the compiler runs the tests itself, and what it could not judge has neither passed nor failed', { skip: process.platform !== 'win32' && 'elsewhere they are linked' }, async () => {
  const at_ = (name, more) => ({ name: 'tiny.' + name, depth: 0, refusal: '', observation: { stop: 'Complete', detail: '' }, ...more }), told = (...choices) => JSON.stringify({ choices, refusals: choices.filter(c => c.refusal || !/^(Complete|Failed)$/.test(c.observation?.stop)).map(c => ({ name: c.name, why: c.refusal || c.observation.detail })) })
  const run = async (...choices) => { checkout(`cat <<'END'\n${told(...choices)}\nEND\nexit ${choices.length > 1 ? 2 : 0}`); return await exec(process.execPath, [join(at, 'tools/bones'), 'test', 'tiny'], { cwd: at, env: { BLOOD_CC: join(at, 'no-clang'), BONES_SESSION: 'one', BONES_STORE: '' } }) }
  const long = at_('a long one', { observation: { stop: 'Gap', detail: 'the VM stopped without a verdict (step_budget_exceeded)' } }), system = at_('a file', { refusal: 'host effects require native execution', observation: null }), wrong = at_('a wrong one', { observation: { stop: 'Failed', detail: 'assert failed' } })
  try {
    let r = await run(at_('a short one')); assert.equal(r.code, 0, r.all); assert.match(r.out, /^ok: 1 of 1 tests pass in games\/tiny/); assert.match(asked()[0], / --engine vm$/); rmSync(at, { recursive: true, force: true })
    r = await run(at_('a short one'), long, system); assert.equal(r.code, 0, r.all); assert.match(r.out, /^1 of 3 tests pass/); assert.match(r.out, /not judged, for they take too long there: "a long one"/); assert.match(r.out, /not judged, for they need the system: "a file"/); rmSync(at, { recursive: true, force: true })
    r = await run(at_('a short one'), long, wrong); assert.equal(r.code, 1, r.all); assert.match(r.all, /1 of 3 tests fail/)
  } finally { rmSync(at, { recursive: true, force: true }) }
})
test('go asks for all at once, each in the store that knows it, and the first fault ends the rest', { skip: process.platform === 'win32' || !driver(), timeout: 60000 }, async () => {
  try {
    // The check fails as soon as the others have begun; those would go on for a minute.
    const wait = 'echo "$$" >> "$AT/pids"; exec sleep 60'
    checkout(`case "$*" in *check*) while [ "$(wc -l < "$AT/pids")" -lt 3 ]; do sleep 0.05; done; echo '{"ok":false,"diagnostics":["[a] rejected unknown_name: nothing is called that (games/tiny/tiny.blood) at games/tiny/tiny.blood:1:1"]}'; exit 1 ;; *) ${wait} ;; esac`); symlinkSync(join(ROOT, 'node_modules'), join(at, 'node_modules'))
    put('tools/build-web.sh', `#!/bin/sh\necho "web: $* $BONES_SESSION" >> "$AT/asked"\n${wait}\n`)
    const go = async (...more) => { put('asked', ''); put('pids', ''); const r = await exec(process.execPath, [join(at, 'tools/bones'), 'go', 'tiny', '--web', ...more], { cwd: at, timeout: 20000, env: { AT: at, BONES_SESSION: 'one', BONES_STORE: '' } }); return { ...r, asked: asked().sort(), pids: readFileSync(join(at, 'pids'), 'utf8').trim().split('\n').map(Number) } }
    const r = await go(); assert.equal(r.code, 1, r.all); assert.match(r.out, /^FAIL tiny: check\ncheck: /, r.all); assert.match(r.out, /not run: tests, playtest, picture/, r.all); assert.ok(!r.pids.some(alive), 'what was still being built is ended')
    const [native, check, tests, web] = [': build', 'checks:', 'tests-tiny:', 'web:'].map(s => r.asked.find(l => l.startsWith(s))); assert.equal(r.asked.length, 4, r.asked.join('\n'))
    assert.match(check, /check --all-errors games\/tiny$/); assert.match(tests, /test games\/tiny$/); assert.match(native, /^: build tiny\.main --dev --opt 2 -o \S+\/one\/try\/bin\/tiny$/); assert.match(web, /^web: tiny --quick one$/)
    // What players get is built anew for a game that is handed in.
    const f = await go('--full'); assert.ok(f.asked.some(l => /^: build tiny\.main -o \S+\/one\/bin\/tiny$/.test(l)), f.asked.join('\n')); assert.ok(!f.asked.some(l => /--dev|--quick/.test(l)))
  } finally { rmSync(at, { recursive: true, force: true }) }
})
