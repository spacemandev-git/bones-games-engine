// node --test tools/agent/test/release.test.mjs: a release and a new Blood, each tried in a small repository of its own.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT } from '../core.mjs'

const REPO = 'https://github.com/spacemandev-git/bones-games-engine', me = { GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@example.com', GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@example.com', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' }
/** A repository in a folder of its own, with some files of this one, for as long as `f` runs. */
function repo(files, f) {
  const at = mkdtempSync(join(tmpdir(), 'bones-release-'))
  const put = (name, text) => { mkdirSync(join(at, name, '..'), { recursive: true }); writeFileSync(join(at, name), text) }, get = name => readFileSync(join(at, name), 'utf8')
  const run = (...c) => { const r = spawnSync(c[0], c.slice(1), { cwd: at, encoding: 'utf8', env: { ...process.env, ...me } }); return { code: r.status, all: r.stdout + r.stderr, out: r.stdout } }
  const git = (...a) => { const r = run('git', ...a); assert.equal(r.code, 0, `git ${a.join(' ')}: ${r.all}`); return r.out.trim() }, commit = why => { git('add', '-A'); git('commit', '-qm', why) }
  try { for (const n of files) put(n, readFileSync(join(ROOT, n), 'utf8')); git('init', '-q', '-b', 'main'); return f({ at, put, get, run, git, commit }) } finally { rmSync(at, { recursive: true, force: true }) }
}
/** The same after its first release, 0.1.0. */
const released = f => repo(['tools/release.mjs', 'changes/README.md'], r => {
  r.put('package.json', '{"version":"0.1.0"}'); r.put('package-lock.json', '{"version":"0.1.0","packages":{"":{"version":"0.1.0"}}}'); r.put('engine/a', '1')
  r.put('CHANGELOG.md', `# Changelog\n\n## [Unreleased]\n\n## [0.1.0] - 2026-01-01\n\n### Added\n- The beginning.\n\n[Unreleased]: ${REPO}/compare/v0.1.0...main\n[0.1.0]: ${REPO}/releases/tag/v0.1.0\n`)
  r.commit('one'); r.git('tag', '-a', 'v0.1.0', '-m', 'one'); return f({ ...r, tool: (...a) => r.run('node', 'tools/release.mjs', ...a) })
})

test('two branches with an entry each merge without a clash, and the release has both, beside one of the old way', () => released(r => {
  r.git('checkout', '-qb', 'old'); r.put('CHANGELOG.md', r.get('CHANGELOG.md').replace('[Unreleased]\n', '[Unreleased]\n\n### Fixed\n- Old way.\n')); r.commit('old')
  r.git('checkout', '-qb', 'one', 'main'); r.put('changes/one.md', '### Fixed\n- One fixed,\n  on two lines.\n\n### Added\n- One added.\n'); r.commit('one')
  r.git('checkout', '-qb', 'two', 'main'); r.put('changes/two.md', '### Faster\n- Two faster.\n### Fixed\n- Two fixed.\n'); r.commit('two')
  r.git('checkout', '-q', 'main'); for (const b of ['two', 'old', 'one']) r.git('merge', '-q', '--no-edit', b)
  const text = '### Added\n- One added.\n\n### Faster\n- Two faster.\n\n### Fixed\n- Old way.\n- One fixed,\n  on two lines.\n- Two fixed.\n', seen = r.tool('check'); assert.equal(seen.code, 0, seen.all)
  assert.match(seen.out, /with 2 files from changes\/[^]*### Added\n- One added\.\n\n### Faster\n- Two faster\.\n\n### Fixed\n- Old way\.\n- One fixed,\n- Two fixed\.\n$/); assert.equal(r.tool('notes', 'Unreleased').out, text)
  const no = r.tool('patch'); assert.equal(no.code, 1); assert.match(no.all, /this is no patch/)
  const yes = r.tool('minor', '--date=2026-02-03'); assert.equal(yes.code, 0, yes.all); assert.equal(r.tool('notes', '0.2.0').out, text); assert.ok(r.get('CHANGELOG.md').includes(`## [Unreleased]\n\n## [0.2.0] - 2026-02-03\n\n${text}\n## [0.1.0] - 2026-01-01\n`))
  assert.deepEqual(readdirSync(join(r.at, 'changes')), ['README.md']); assert.equal(r.git('status', '--porcelain'), ''); assert.equal(r.git('describe'), 'v0.2.0')
  const after = r.tool('check'); assert.equal(after.out, 'ok: 0.2.0\n', after.all)
}))
test('the version that stands in the keys of kept results goes along with a release, and one left behind is named', () => released(r => {
  r.put('engine/kept/kept.blood', 'namespace kept\n\npub const ENGINE: str = "0.0.9"\n'); r.put('changes/x.md', '### Fixed\n- A.\n'); r.commit('two')
  const c = r.tool('check'); assert.equal(c.code, 1); assert.match(c.all, /engine\/kept\/kept\.blood says 0\.0\.9, package\.json 0\.1\.0/)
  r.put('engine/kept/kept.blood', r.get('engine/kept/kept.blood').replace('0.0.9', '0.1.0')); r.commit('three'); const p = r.tool('patch'); assert.equal(p.code, 0, p.all)
  assert.equal(r.get('engine/kept/kept.blood'), 'namespace kept\n\npub const ENGINE: str = "0.1.1"\n'); assert.equal(r.git('status', '--porcelain'), '')
}))
test('the text for a release page fits there, ends after a whole entry and says how many are left', () => released(r => {
  const line = i => `- Entry ${i}: ${'x'.repeat(90)}.`, all = Array.from({ length: 1500 }, (_, i) => line(i)); r.put('changes/x.md', `### Added\n${all.slice(0, 1100).join('\n')}\n### Fixed\n${all.slice(1100).join('\n')}\n`); r.commit('two')
  const yes = r.tool('minor'); assert.equal(yes.code, 0, yes.all); assert.ok(r.tool('notes', '0.2.0').out.length > 125000); const { out } = r.tool('notes', '0.2.0', '--page'); assert.ok(out.length < 125000, `${out.length}`)
  const n = out.match(/^- Entry/gm).length; assert.ok(n > 1000); assert.ok(out.includes(`\n${line(n - 1)}\n\n**${1500 - n} more entries**`)); assert.ok(out.includes(`(${REPO}/blob/v0.2.0/CHANGELOG.md)`)); assert.equal(r.tool('notes', '0.1.0', '--page').out, r.tool('notes', '0.1.0').out)
}))
test('what git would refuse is said before anything is written', () => released(r => {
  r.put('changes/one.md', '### Fixed\n- One.\n'); r.commit('two'); const at = r.git('rev-parse', 'HEAD'), whole = () => { assert.equal(r.git('status', '--porcelain'), ''); assert.equal(r.git('rev-parse', 'HEAD'), at) }
  r.git('config', 'user.useConfigOnly', 'true'); const nobody = r.run('env', ...Object.keys(me).filter(k => /NAME|EMAIL/.test(k)).flatMap(k => ['-u', k]), 'node', 'tools/release.mjs', 'patch')
  assert.equal(nobody.code, 1); assert.match(nobody.all, /^git does not know who you are/); whole()
  r.git('tag', 'v0.1.1', r.git('commit-tree', 'HEAD^{tree}', '-m', 'a trial')); const twice = r.tool('patch'); assert.equal(twice.code, 1); assert.match(twice.all, /^the tag v0\.1\.1 is there already/); whole()
}))
test('no release while a paper has a number that is still to be measured', () => released(r => {
  r.put('changes/x.md', '### Fixed\n- A.\n'); r.put('docs/P.md', 'It takes TODO(number: a frame, on the M4) and TODO(number: a start).\n'); r.put('site/index.html', '<p>TODO(number: site)</p>\n'); r.put('engine/a.js', '// TODO(not a paper)\n'); r.commit('two')
  const c = r.tool('check'); assert.equal(c.code, 0, c.all); assert.match(c.out, /^ok: 0\.1\.0\nBefore a release: 3 numbers still to be measured/)
  const at = r.git('rev-parse', 'HEAD'), no = r.tool('patch'); assert.equal(no.code, 1); assert.match(no.all, /^docs\/P\.md:1:TODO\(number: a frame, on the M4\)\ndocs\/P\.md:1:TODO\(number: a start\)\nsite\/index\.html:1:TODO\(number: site\)\n3 numbers are still to be measured/)
  assert.equal(r.git('status', '--porcelain'), ''); assert.equal(r.git('rev-parse', 'HEAD'), at)
  r.put('docs/P.md', 'It takes 3 ms.\n'); r.put('site/index.html', '<p>TODO: a list of things is no open number</p>\n'); r.commit('three'); const yes = r.tool('patch'); assert.equal(yes.code, 0, yes.all)
}))
test('an entry that is missing, misplaced or already released is named', () => released(r => {
  const bad = why => { const c = r.tool('check'); assert.equal(c.code, 1, c.all); assert.match(c.all, why) }
  r.put('engine/a', '2'); r.commit('two'); bad(/1 file changed since v0\.1\.0 \(engine\/a\), but no file in changes\/ says so/)
  for (const [text, why] of [['- No heading.\n', /changes\/x\.md: must begin with a heading/], ['', /must begin with a heading/], ['### New\n- A.\n', /has a part "New"\. Use one of Changed, /], ['### Added\n', /"### Added" has no entry/], ['### Added\nNo dash.\n- A.\n', /"No dash\." is no entry/], ['### Added\n- The beginning.\n', /"- The beginning\." is released already/]]) { r.put('changes/x.md', text); bad(why) }
  r.put('changes/x.md', '### Fixed\n- A.\n'); assert.equal(r.tool('check').code, 0); r.put('changes/deep/y.md', '### Fixed\n- B.\n'); bad(/changes\/deep: only files like/); rmSync(join(r.at, 'changes/deep'), { recursive: true }); r.put('changes/y.txt', 'B'); bad(/changes\/y\.txt: only files like/)
}))

const PLACES = ['workspace.blood', 'README.md', 'engine/p256/README.md', '.github/workflows/check.yml', '.github/actions/organ/action.yml', 'docs/WINDOWS.md', 'UPGRADE.md'], VERSION = 'tools/blood-version.mjs', now = /toolchain: "([\d.]+)"/.exec(readFileSync(join(ROOT, 'workspace.blood'), 'utf8'))[1]
test('every place names the Blood of workspace.blood', () => { const r = spawnSync('node', [VERSION, 'check'], { cwd: ROOT, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(r.stdout, `ok: Blood ${now}\n`) })
test('each place that names another Blood is found, and what was true of an old one is left alone', () => repo([VERSION, ...PLACES, 'package.lock'], r => {
  const check = () => r.run('node', VERSION, 'check'), all = new RegExp(`(?<![\\d.])${now.replaceAll('.', '\\.')}(?![\\d]|\\.\\d)`, 'g'); r.put('CHANGELOG.md', '## [Unreleased]\n\n## [0.1.0] - 2026-01-01\n'); assert.equal(check().code, 0, check().all)
  let tried = 0; for (const f of [...PLACES, 'package.lock']) {
    const was = r.get(f); let found = [...was.matchAll(all)]; if (f === 'package.lock') found = found.slice(0, 1)   // all of them are read in the same way
    for (const m of found) { r.put(f, was.slice(0, m.index) + '9.8.7' + was.slice(m.index + now.length)); const c = check(); assert.equal(c.code, 1, `${f}, at ${m.index}: a mention of ${now} that ${VERSION} does not know. Name it in PLACES there`); assert.ok(f === 'workspace.blood' || c.all.includes(f), c.all); tried++ }
    r.put(f, was)
  }
  assert.ok(tried > 15, `${tried}`)
  const yml = PLACES[3], was = r.get(yml); r.put(yml, was.replace(/"[0-9a-f]{64}(  \$RUNNER_TEMP\/blood)/, `"${'0'.repeat(64)}$1`)); assert.match(check().all, /action\.yml:\d+: not the checksum that \.github\/workflows\/check\.yml:\d+ has/); r.put(yml, was)
  r.put('CHANGELOG.md', '## [Unreleased]\n\n### Changed\n- Blood 0.0.1 refuses this.\n\n## [0.1.0] - 2026-01-01\n- This version is made for Blood 0.0.1.\n'); assert.equal(check().code, 0, check().all)
  r.put('changes/x.md', '### Fixed\n- This version is made for Blood 0.0.1.\n'); assert.match(check().all, /changes\/x\.md: "made for Blood 0\.0\.1" is not released yet/)
}))
test('a new Blood reaches every place and has an entry; back again, nothing has changed', () => repo([VERSION, ...PLACES, 'package.lock', 'changes/README.md'], r => {
  // In place of the compiler, one that writes the lock as `blood pkg lock` does; the copy of P-256 has a test of its own.
  r.put('tools/blood', '#!/bin/sh\n[ "$2" = fetch ] || { v=$(sed -n \'s/.*toolchain: "\\([0-9.]*\\)".*/\\1/p\' workspace.blood); sed -i.old "s|refs/tags/v[0-9.]*|refs/tags/v$v|" package.lock; rm package.lock.old; }\n'); chmodSync(join(r.at, 'tools/blood'), 0o755)
  r.put('tools/p256.mjs', ''); r.put('docs/a.md', `It takes 3 ms with Blood ${now}.\n`); r.put('CHANGELOG.md', '## [Unreleased]\n\n## [0.2.0] - 2026-01-01\n\n### Changed\n- Blood 0.0.1 refuses this.\n')
  const sum = 'ab'.repeat(32), real = /"([0-9a-f]{64}) {2}\$RUNNER_TEMP\/blood/.exec(r.get(PLACES[3]))[1];
  r.put('.git/sums', `${sum}  blood-9.8.7-linux-x86_64.tar.gz\n${real}  blood-${now}-linux-x86_64.tar.gz\n`); const to = v => r.run('node', VERSION, v, '--sums=.git/sums'), lock = r.get('package.lock')
  r.put('package.lock', lock.replaceAll(`/v${now}"`, '/v0.0.1"')); r.commit('one'); r.git('tag', 'v0.1.0'); r.put('package.lock', lock)
  const first = to(now); assert.equal(first.code, 0, first.all); rmSync(join(r.at, 'changes/blood.md')); r.commit('two'); r.git('tag', 'v0.2.0')
  const older = r.get('UPGRADE.md'); assert.match(older, /one version of Bones: 0\.1\.0 needs Blood 0\.0\.1, \d[^`\n]*`BLOOD_TOOLCHAIN=0\.0\.1 tools\/blood check`/); assert.equal(to(now).code, 0); assert.ok(!existsSync(join(r.at, 'changes/blood.md')), 'the Blood of the last release is no news')
  const none = to('9.9.9'); assert.equal(none.code, 1); assert.match(none.all, /no checksum of blood-9\.9\.9.*Nothing was changed/); assert.equal(r.git('status', '--porcelain'), '')
  const c = to('9.8.7'); assert.equal(c.code, 0, c.all); assert.match(c.out, /docs\/a\.md:1:It takes 3 ms with Blood/); assert.match(c.out, /The entry about it \(changes\/blood\.md\)/); assert.equal(r.run('node', VERSION, 'check').out, 'ok: Blood 9.8.7\n')
  assert.match(r.get('changes/blood.md'), /^### Fixed\n- This version is made for Blood 9\.8\.7\./); assert.ok(r.get(PLACES[4]).includes(`"${sum}  $RUNNER_TEMP`)); assert.ok(r.get('UPGRADE.md').includes(`one version of Bones: 0.2.0 needs Blood ${now}, 0.1.0 needs Blood 0.0.1, `) && r.get('UPGRADE.md').includes(`\`BLOOD_TOOLCHAIN=${now} tools/blood check\``))
  assert.deepEqual(r.git('diff', '--name-only').split('\n').sort(), [...PLACES, 'package.lock'].sort(), 'and nothing else')
  assert.equal(to(now).code, 0); assert.equal(r.git('status', '--porcelain'), '')
}))
