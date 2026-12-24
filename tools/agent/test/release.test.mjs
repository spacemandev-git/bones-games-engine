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
test('an entry that is missing, misplaced or already released is named', () => released(r => {
  const bad = why => { const c = r.tool('check'); assert.equal(c.code, 1, c.all); assert.match(c.all, why) }
  r.put('engine/a', '2'); r.commit('two'); bad(/1 file changed since v0\.1\.0 \(engine\/a\), but no file in changes\/ says so/)
  for (const [text, why] of [['- No heading.\n', /changes\/x\.md: must begin with a heading/], ['', /must begin with a heading/], ['### New\n- A.\n', /has a part "New"\. Use one of Added, /], ['### Added\n', /"### Added" has no entry/], ['### Added\nNo dash.\n- A.\n', /"No dash\." is no entry/], ['### Added\n- The beginning.\n', /"- The beginning\." is released already/]]) { r.put('changes/x.md', text); bad(why) }
  r.put('changes/x.md', '### Fixed\n- A.\n'); assert.equal(r.tool('check').code, 0); r.put('changes/deep/y.md', '### Fixed\n- B.\n'); bad(/changes\/deep: only files like/); rmSync(join(r.at, 'changes/deep'), { recursive: true }); r.put('changes/y.txt', 'B'); bad(/changes\/y\.txt: only files like/)
}))
