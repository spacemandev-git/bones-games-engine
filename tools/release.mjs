#!/usr/bin/env node
// Keeps the version (package.json) and CHANGELOG.md together.
//   node tools/release.mjs check          the two agree, released entries are as they were, and what changed since the last tag has an entry
//   node tools/release.mjs patch | minor | major [--date=YYYY-MM-DD]
//                                         turns "Unreleased" into the next version, commits and tags it; pushing stays yours
//   node tools/release.mjs notes [X.Y.Z]  the text of one version, for its release page
import { readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { join } from 'node:path'
const root = join(import.meta.dirname, '..'), REPO = 'https://github.com/spacemandev-git/bones-games-engine', LOG = 'CHANGELOG.md', KINDS = ['Added', 'Changed', 'Fixed', 'Faster', 'Removed', 'Security', 'Known limits']
// Changes to these reach nobody who makes a game, so they need no entry.
const QUIET = [LOG, 'package.json', 'package-lock.json', 'AGENTS.md', 'CONTRIBUTING.md', '.github', 'site', 'tools/test', 'tools/release.mjs']
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim(), read = f => readFileSync(join(root, f), 'utf8'), version = () => JSON.parse(read('package.json')).version
const fail = (...t) => { console.error(t.join('\n')); process.exit(1) }

/** The versions of a changelog, newest first: { name, date, text }. */
const parts = log => log.replace(/^\[[^\]]+\]: .*$/gm, '').split(/^## /m).slice(1).map(p => { const [head, ...body] = p.split('\n'), m = /^\[([^\]]+)\](?: - (\d{4}-\d{2}-\d{2}))?$/.exec(head); return { head, name: m?.[1], date: m?.[2], text: body.join('\n').trim() } })
const entries = text => (text.match(/^- /gm) || []).length, newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number), i = x.findIndex((n, i) => n !== y[i]); return i >= 0 && x[i] > y[i] }

function check() {
  const all = parts(read(LOG)), [next, ...done] = all, wrong = [], v = version(), lock = JSON.parse(read('package-lock.json'))
  if (next?.name !== 'Unreleased') return [`${LOG}: the first heading must be "## [Unreleased]"`]
  for (const p of done) if (!/^\d+\.\d+\.\d+$/.test(p.name ?? '') || !p.date) wrong.push(`${LOG}: "## ${p.head}" must read "## [X.Y.Z] - YYYY-MM-DD"`); else if (!entries(p.text)) wrong.push(`${LOG}: ${p.name} says nothing`)
  if (wrong.length) return wrong
  done.slice(1).forEach((p, i) => { if (!newer(done[i].name, p.name)) wrong.push(`${LOG}: ${p.name} must stand above ${done[i].name}`) })
  if (done[0]?.name !== v) wrong.push(`package.json says ${v}, the newest version in ${LOG} is ${done[0]?.name}. Do: let "node tools/release.mjs patch" (or minor) change both`)
  if (lock.version !== v || lock.packages[''].version !== v) wrong.push(`package-lock.json does not say ${v}. Do: npm install --package-lock-only`)
  for (const p of all) for (const [, k] of p.text.matchAll(/^### (.*)$/gm)) if (!KINDS.includes(k)) wrong.push(`${LOG}: ${p.name} has a part "${k}". Use one of ${KINDS.join(', ')}`)
  for (const p of all) if (!read(LOG).includes(`\n[${p.name}]: ${REPO}/`)) wrong.push(`${LOG}: the link of [${p.name}] is missing at the end`)
  const tags = git('tag', '--list', 'v*', '--merged', 'HEAD').split('\n').filter(t => /^v\d+\.\d+\.\d+$/.test(t)).map(t => t.slice(1)).sort((a, b) => newer(a, b) ? -1 : 1)
  // A merge of an old branch can slip its line into a version that is out already.
  for (const t of tags) { const was = parts(git('show', `v${t}:${LOG}`)).find(p => p.name === t), now = done.find(p => p.name === t); if (!now) wrong.push(`${LOG}: ${t} is released but missing`); else if (was && entries(was.text) !== entries(now.text)) wrong.push(`${LOG}: ${t} is released and had ${entries(was.text)} entries, now ${entries(now.text)}. Do: put new lines under Unreleased`) }
  if (tags[0] === v) {
    const files = git('diff', '--name-only', `v${v}`, '--', '.', ...QUIET.map(q => `:!${q}`)).split('\n').filter(Boolean)
    if (files.length && !entries(next.text)) wrong.push(`${files.length} file${files.length > 1 ? "s" : ""} changed since v${v} (${files.slice(0, 3).join(', ')}${files.length > 3 ? ', …' : ''}), but "Unreleased" in ${LOG} is empty. Do: say there what changed for people who make games`)
  }
  return wrong
}
function release(step, date) {
  if (git('status', '--porcelain')) fail('there are uncommitted changes. Do: commit them first'); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`"${date}" is no date like 2027-01-31`)
  const wrong = check(); if (wrong.length) fail(...wrong)
  const v = version(), log = read(LOG), [next] = parts(log); if (!git('tag', '--list', `v${v}`)) fail(`v${v} has no tag yet, so it is not released. Do: git tag -a v${v} -m "Bones ${v}"`); if (!entries(next.text)) fail(`"Unreleased" in ${LOG} is empty: nothing to release`)
  if (step === 'patch' && /^### (Added|Changed|Removed)$/m.test(next.text)) fail('Unreleased adds, changes or removes something, so this is no patch. Do: node tools/release.mjs minor')
  const n = v.split('.').map(Number), i = ['major', 'minor', 'patch'].indexOf(step), to = n.map((x, k) => k < i ? x : k === i ? x + 1 : 0).join('.')
  writeFileSync(join(root, LOG), log.replace('## [Unreleased]\n', () => `## [Unreleased]\n\n## [${to}] - ${date}\n`).replace(/^\[Unreleased\]: .*$/m, () => `[Unreleased]: ${REPO}/compare/v${to}...main\n[${to}]: ${REPO}/compare/v${v}...v${to}`))
  for (const f of ['package.json', 'package-lock.json']) { const j = JSON.parse(read(f)); j.version = to; if (j.packages) j.packages[''].version = to; writeFileSync(join(root, f), JSON.stringify(j, null, 2) + '\n') }
  const bad = check(); if (bad.length) fail(...bad)
  git('commit', '-qm', `Bones ${to}`, '--', LOG, 'package.json', 'package-lock.json'); git('tag', '-a', `v${to}`, '-m', `Bones ${to}`)
  console.log(`Bones ${to} is committed and tagged. Publish it with: git push origin HEAD:main v${to}`)
}
const [what, more] = process.argv.slice(2).filter(a => !a.startsWith('--')), now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-')
if (what === 'check') { const w = check(); if (w.length) fail(...w); console.log(`ok: ${version()}`) }
else if (what === 'notes') { const p = parts(read(LOG)).find(p => p.name === (more ?? version())); if (!p) fail(`${LOG} has no version ${more}`); console.log(p.text) }
else if (['patch', 'minor', 'major'].includes(what)) release(what, process.argv.find(a => a.startsWith('--date='))?.slice(7) ?? today)
else { console.error('usage: node tools/release.mjs check | patch | minor | major [--date=YYYY-MM-DD] | notes [X.Y.Z]'); process.exit(2) }
