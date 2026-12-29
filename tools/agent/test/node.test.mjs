// The command-line programs as WebAssembly in Node (tools/node): they do what native ones do, on every system, and without Microsoft's SDK on Windows.
import { test, before, after } from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
import '../../windows.mjs'; import { ROOT, Session, slashed } from '../core.mjs'; import { inNode } from '../build.mjs'; import { program } from '../make.mjs'; import { choiceFile } from '../style.mjs'

const RUN = join(ROOT, 'tools/node/run.mjs'), out = join(ROOT, 'build/node'), wasm = join(out, 'model_demo.wasm'); let dir
const made = f => { const r = spawnSync(f[0], f.slice(1), { cwd: ROOT, encoding: 'utf8', shell: false }); assert.equal(r.status, 0, r.stdout + r.stderr) }
const run = (args, env = {}, cwd = dir) => { const r = spawnSync(process.execPath, [RUN, wasm, ...args], { cwd, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '', ...env } }); return { code: r.status, text: r.stdout + r.stderr } }
before(() => {
  mkdirSync(out, { recursive: true }); made([join(ROOT, 'tools/node/build.sh'), 'model_demo', wasm])
  // A project somewhere else, whose folder has a space and an umlaut in its name.
  dir = join(mkdtempSync(join(tmpdir(), 'bones-node-')), 'ein größeres Haus'); mkdirSync(join(dir, 'teile ö'), { recursive: true }); writeFileSync(join(dir, 'workspace.blood'), '')
  writeFileSync(join(dir, 'table.txt'), 'use "teile ö/leg.txt"\nparam wide=1.2\ntop: box (wide,0.05,0.7) at=(0,0.7,0) mat=oak\nl: leg at=(0,0,0)\n'); writeFileSync(join(dir, 'teile ö/leg.txt'), 'x: box (0.05,0.7,0.05)\n')
})
after(() => dir && rmSync(join(dir, '..'), { recursive: true, force: true, maxRetries: 5 }))

test('env.o comes from env.c', t => {
  const cc = ['clang-23', 'clang'].find(c => /version 23\./.test(spawnSync(c, ['--version'], { encoding: 'utf8' }).stdout ?? '')); if (!cc) return t.skip('no clang 23 here')
  const d = join(ROOT, 'tools/node'), args = readFileSync(join(d, 'env.c'), 'utf8').match(/^\/\/ {3}clang (.*) env\.c -o/m)[1].split(' '), o = join(dir, 'env.o'); assert.equal(spawnSync(cc, [...args, 'env.c', '-o', o], { cwd: d }).status, 0)
  assert.deepEqual(readFileSync(o), readFileSync(join(d, 'env.o')))
})
test('arguments, files, settings and exit codes arrive as in a native program', () => {
  const file = join(dir, 'table.txt'), look = run(['look', file, 'bild ä.png', 'wide=1.5']); assert.equal(look.code, 0, look.text); assert.equal(readFileSync(join(dir, 'bild ä.png')).toString('latin1', 1, 4), 'PNG')
  const params = run(['params', file]); assert.equal(params.code, 0, params.text); assert.match(params.text, /wide=1\.2/)
  const none = run(['look', join(dir, 'chair.txt'), 'x.png']); assert.notEqual(none.code, 0); assert.match(none.text, /chair\.txt/); if (process.platform === 'win32') assert.doesNotMatch(none.text, /\/[A-Za-z]:\//)
})
test('a clock runs', () => { const ms = run(['look', join(dir, 'table.txt'), 'x.png']).text.match(/build (\d+) ms, bake (\d+) ms, picture (\d+) ms/); assert.ok(ms && +ms[1] + +ms[2] + +ms[3] > 0, `${ms}`) })
test('one thread and four write the same bytes', () => {
  const a = ['1', '4'].map(n => { const r = run(['export', join(ROOT, 'library/models/barrel.txt'), `${n}.glb`, '', '1,0.3', '', ''], { BONES_THREADS: n }); assert.equal(r.code, 0, r.text); return readFileSync(join(dir, `${n}.glb`)) }); assert.ok(a[0].equals(a[1]))
})
test('and the native program writes them too: twenty models of the library', { skip: inNode('model_demo') && 'here is no native one' }, () => {
  const native = join(out, 'model_demo'); made([join(ROOT, 'tools/blood'), 'build', 'model_demo.main', '-o', native]); const all = readdirSync(join(ROOT, 'library/models')).filter(f => f.endsWith('.txt')).sort(), names = all.filter((_, i) => i % Math.floor(all.length / 20) === 0).slice(0, 20), differ = [], styles = `--choice=${choiceFile({ session: new Session('test-node') }, {})}`
  for (const n of names) { const args = o => ['export', join(ROOT, 'library/models', n), o, '', '', '', '', styles], w = run(args('w.glb')), r = spawnSync(native, args('n.glb'), { cwd: dir, encoding: 'utf8' }); assert.equal(w.code, 0, w.text); assert.equal(r.status, 0, r.stdout + r.stderr); if (!readFileSync(join(dir, 'w.glb')).equals(readFileSync(join(dir, 'n.glb')))) differ.push(n) }
  assert.deepEqual(differ, [])
})
test('tools/bones uses these programs on Windows, and what they say names files as elsewhere', { skip: process.platform !== 'win32' && 'the others build native ones' }, async () => {
  const f = join(ROOT, 'build/node/x.txt'); writeFileSync(f, 'use barrel\ntop: box 1\n')
  const r = await program({ session: new Session('test-node') }, 'model_demo', ['params', f], { BONES_PROJECT: slashed(ROOT) }); assert.equal(r.code, 0, r.text)
})
