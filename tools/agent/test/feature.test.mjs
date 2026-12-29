// node --test --test-force-exit tools/agent/test/feature.test.mjs: `bones feature add`, and that branches which add features merge by themselves. That each empty game builds with its hooks: kinds.test.mjs.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { ROOT } from '../core.mjs'
import { BARE, kinds } from '../build.mjs'
import { empty, writeEmpty } from '../empty.mjs'
import { addFeature } from '../feature.mjs'
import { scratch } from './scratch.mjs'

const name = scratch('feature'), dir = join(ROOT, 'games', name), read = f => readFileSync(join(dir, f), 'utf8')
after(() => rmSync(dir, { recursive: true, force: true }))

test('a game for one player calls its features at each moment, and starts without any', () => {
  for (const k of [...Object.keys(kinds()), ...Object.keys(BARE)]) {
    const f = Object.fromEntries(empty('my_game', k)), main = f['my_game.blood']; if (['coop', 'party', 'world'].includes(k)) { assert.equal(f['features.blood'], undefined, k); continue }
    for (const m of ['Open', 'Step', 'Draw', 'Hud']) assert.equal(main.split(`g.run_features(.${m})`).length, 2, `${k}: .${m}`)
    assert.match(main, /^ {4}features: Features = Features \{\}$/m, k); assert.match(f['.gitattributes'], /^features\.blood merge=union$/m, k)
  }
})
test('five branches add a feature each and merge without a hand', t => {
  writeEmpty(dir, name, 'third'); const at = mkdtempSync(join(tmpdir(), 'bones-feature-')); t.after(() => rmSync(at, { recursive: true, force: true }))
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd: at, encoding: 'utf8', stdio: 'pipe' })
  const files = ['features.blood', '.gitattributes', name + '.blood'], bare = read('features.blood'), all = ['shop', 'day', 'traps', 'bag', 'dog']
  git('init', '-q', '-b', 'main'); for (const f of files) writeFileSync(join(at, f), read(f)); git('add', '-A'); git('commit', '-qm', 'game')
  for (const n of all) {
    writeFileSync(join(dir, 'features.blood'), bare); assert.match(addFeature(name, n), new RegExp(`games/${name}/${n}\\.blood`))
    git('checkout', '-q', '-b', n, 'main'); for (const f of ['features.blood', n + '.blood', n + '_tests.blood']) { mkdirSync(dirname(join(at, f)), { recursive: true }); writeFileSync(join(at, f), read(f)) } git('add', '-A'); git('commit', '-qm', n)
  }
  git('checkout', '-q', 'main'); for (const n of all) git('merge', '-q', '--no-edit', n)
  const lines = f => all.map(f).join('\n')
  assert.equal(readFileSync(join(at, 'features.blood'), 'utf8'), bare.replace(/^ {4}screens: .*\n/m, s => s + lines(n => `    pub ${n}: ${n}.State = ${n}.State {}`) + '\n').replace(/^fn Game\.run_features.*\n/m, s => s + lines(n => `    ${n}.run(mut g, now)`) + '\n'))
})
test('packages that a feature speaks of and the game does not name are told', () => {
  const pack = read('package.blood'); writeFileSync(join(dir, 'package.blood'), pack.replace(/Dep \{ name: "gfx"[^}]*\},?/, '')); assert.match(addFeature(name, 'lamp'), /^ {2}Dep \{ name: "gfx"[^}]*\},$/m)
  writeFileSync(join(dir, 'package.blood'), pack); assert.doesNotMatch(addFeature(name, 'well'), /Dep \{/)
})
test('a name that means something already is refused', () => {
  for (const [n, why] of [['sky', /package of the engine/], ['weather', /package of the engine/], ['shop', /there already/], ['Shop', /no name/]]) assert.throws(() => addFeature(name, n), why)
  const f = read('shop.blood'); assert.match(f, new RegExp(`^namespace ${name}\\.shop$`, 'm')); assert.match(f, /g\.level\.also\("shop"\)/); assert.doesNotMatch(f, /NAME|WHAT|TITLE|^\/\/\?/m)
  rmSync(join(dir, 'features.blood')); assert.throws(() => addFeature(name, 'rain'), /no features\.blood[^]*run_features\(\.Open\)/)
})
