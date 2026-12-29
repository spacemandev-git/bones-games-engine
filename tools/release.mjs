#!/usr/bin/env node
// Keeps the version (package.json) and CHANGELOG.md together, and puts the entries in changes/ into it.
//   node tools/release.mjs check          the two agree, released entries are as they were, what changed since the last tag has an entry, and
//                                         every file in changes/ can be read; then the next version in short, one line for each entry
//   node tools/release.mjs patch | minor | major [--date=YYYY-MM-DD]
//                                         not while a paper still has an open mark, TODO and a bracket: a number that is still to be measured;
//                                         turns "Unreleased" and the files in changes/ into the next version, commits and tags it; pushing stays yours
//   node tools/release.mjs notes [X.Y.Z]  the text of one version; `notes Unreleased` is the next one in full. --page: for its release page, where GitHub takes
//                                         125,000 characters at most: a longer one ends after a whole entry and says where the rest stands
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { join } from 'node:path'
const root = join(import.meta.dirname, '..'), REPO = 'https://github.com/spacemandev-git/bones-games-engine', LOG = 'CHANGELOG.md', DIR = 'changes'
// The version once more, for games: it stands in the key of every result that is kept from an earlier run.
const KEPT = 'engine/kept/kept.blood', KEPT_LINE = /^(pub const ENGINE: str = ")([^"]*)(")$/m
// In the order in which the next version gets them: what asks something of people first.
const KINDS = ['Changed', 'Removed', 'Added', 'Faster', 'Fixed', 'Security', 'Known limits']
// Changes to these reach nobody who makes a game, so they need no entry.
const QUIET = [LOG, DIR, 'package.json', 'package-lock.json', 'AGENTS.md', 'CLAUDE.md', 'docs/ENGINE.md', 'CONTRIBUTING.md', '.github', 'site', 'tools/test', 'tools/release.mjs', 'tools/blood-version.mjs']
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim(), read = f => readFileSync(join(root, f), 'utf8'), version = () => JSON.parse(read('package.json')).version
const fail = (...t) => { console.error(t.join('\n')); process.exit(1) }

/** The versions of a changelog, newest first: { name, date, text }. */
const parts = log => log.replace(/^\[[^\]]+\]: .*$/gm, '').split(/^## /m).slice(1).map(p => { const [head, ...body] = p.split('\n'), m = /^\[([^\]]+)\](?: - (\d{4}-\d{2}-\d{2}))?$/.exec(head); return { head, name: m?.[1], date: m?.[2], text: body.join('\n').trim() } })
const entries = text => (text.match(/^- /gm) || []).length, newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number), i = x.findIndex((n, i) => n !== y[i]); return i >= 0 && x[i] > y[i] }

/** The parts of a version's text: what stands before the first heading, and the lines under each kind. The same heading twice becomes one part. */
function kinds(text) {
  const [intro, ...rest] = text.split(/^### /m), by = new Map()
  for (const p of rest) { const [kind, ...body] = p.split('\n'); by.set(kind, [by.get(kind), body.join('\n').trim()].filter(Boolean).join('\n')) }
  return { intro: intro.trim(), by }
}
/** The files in changes/, one or more for each branch, so that branches do not meet in CHANGELOG.md: { file, by, wrong }. */
function changes() {
  if (!existsSync(join(root, DIR))) return []
  return readdirSync(join(root, DIR), { withFileTypes: true }).filter(f => f.name !== 'README.md').sort((a, b) => a.name < b.name ? -1 : 1).map(f => {
    const file = `${DIR}/${f.name}`, wrong = [], say = t => wrong.push(`${file}: ${t}`)
    if (!f.isFile() || !/^\w[\w.-]*\.md$/.test(f.name)) { say(`only files like ${DIR}/my-change.md belong here`); return { file, by: new Map(), wrong } }
    const { intro, by } = kinds(read(file))
    if (intro || !by.size) say(`must begin with a heading, "### Added" for example, with its entries below${intro ? `, not with "${intro.split('\n')[0].slice(0, 60)}"` : ''}`)
    for (const [kind, body] of by) {
      if (!KINDS.includes(kind)) say(`has a part "${kind}". Use one of ${KINDS.join(', ')}`)
      if (!entries(body)) say(`"### ${kind}" has no entry. An entry is a line that begins with "- "`)
      for (const l of body.split('\n')) if (l.trim() && !/^(- \S|  +\S)/.test(l)) say(`"${l.slice(0, 60)}" is no entry. Begin it with "- ", or with two spaces if it goes on with the one above`)
    }
    return { file, by, wrong }
  })
}
/** Marks of numbers that are still to be measured, in all papers: "file:line: the mark". */
function open() {
  try { return git('grep', '-nIoE', 'TODO\\([^)]*\\)?', '--', '*.md', '*.txt', 'site/*.html').split('\n').map(l => l.length > 140 ? l.slice(0, 139) + '…' : l) } catch (e) { if (e.status === 1) return []; throw e }
}
/** The text of the next version: what stands under Unreleased, then the files, all in the order of KINDS. */
function joined(text, files) {
  const { intro, by } = kinds(text)
  for (const f of files) for (const [kind, body] of f.by) by.set(kind, [by.get(kind), body].filter(Boolean).join('\n'))
  return [intro, ...[...by].sort(([a], [b]) => KINDS.indexOf(a) - KINDS.indexOf(b)).map(([kind, body]) => `### ${kind}\n${body}`)].filter(Boolean).join('\n\n')
}

/** The text of a version as its release page can hold it. */
function page(text, v, most = 124000) {
  if (text.length <= most) return text
  const cut = text.slice(0, text.lastIndexOf('\n- ', most)).replace(/\n+### [^\n]*\s*$/, ''), left = entries(text) - entries(cut)
  return `${cut}\n\n**${left} more entries**, for which this page has no room, stand in [${LOG}](${REPO}/blob/${v === 'Unreleased' ? 'main' : `v${v}`}/${LOG}).`
}

function check() {
  const all = parts(read(LOG)), [next, ...done] = all, wrong = [], v = version(), lock = JSON.parse(read('package-lock.json')), files = changes()
  if (next?.name !== 'Unreleased') return [`${LOG}: the first heading must be "## [Unreleased]"`]
  for (const p of done) if (!/^\d+\.\d+\.\d+$/.test(p.name ?? '') || !p.date) wrong.push(`${LOG}: "## ${p.head}" must read "## [X.Y.Z] - YYYY-MM-DD"`); else if (!entries(p.text)) wrong.push(`${LOG}: ${p.name} says nothing`)
  if (wrong.length) return wrong
  done.slice(1).forEach((p, i) => { if (!newer(done[i].name, p.name)) wrong.push(`${LOG}: ${p.name} must stand above ${done[i].name}`) })
  if (done[0]?.name !== v) wrong.push(`package.json says ${v}, the newest version in ${LOG} is ${done[0]?.name}. Do: let "node tools/release.mjs patch" (or minor) change both`)
  if (lock.version !== v || lock.packages[''].version !== v) wrong.push(`package-lock.json does not say ${v}. Do: npm install --package-lock-only`)
  const kept = existsSync(join(root, KEPT)) ? KEPT_LINE.exec(read(KEPT))?.[2] : v; if (kept !== v) wrong.push(`${KEPT} says ${kept}, package.json ${v}, so a game would take results that another version made. Do: write ${v} there`)
  for (const p of all) for (const [, k] of p.text.matchAll(/^### (.*)$/gm)) if (!KINDS.includes(k)) wrong.push(`${LOG}: ${p.name} has a part "${k}". Use one of ${KINDS.join(', ')}`)
  for (const p of all) if (!read(LOG).includes(`\n[${p.name}]: ${REPO}/`)) wrong.push(`${LOG}: the link of [${p.name}] is missing at the end`)
  const tags = git('tag', '--list', 'v*', '--merged', 'HEAD').split('\n').filter(t => /^v\d+\.\d+\.\d+$/.test(t)).map(t => t.slice(1)).sort((a, b) => newer(a, b) ? -1 : 1)
  wrong.push(...files.flatMap(f => f.wrong))
  // A branch that took over a commit from before a release can bring back a file whose entries are out already.
  const out = new Set(done.flatMap(p => p.text.split('\n')).filter(l => l.startsWith('- '))); for (const f of files) for (const l of [...f.by.values()].join('\n').split('\n')) if (out.has(l)) wrong.push(`${f.file}: "${l.slice(0, 60)}" is released already. Do: take it out`)
  // A merge of an old branch can slip its line into a version that is out already.
  for (const t of tags) { const was = parts(git('show', `v${t}:${LOG}`)).find(p => p.name === t), now = done.find(p => p.name === t); if (!now) wrong.push(`${LOG}: ${t} is released but missing`); else if (was && entries(was.text) !== entries(now.text)) wrong.push(`${LOG}: ${t} is released and had ${entries(was.text)} entries, now ${entries(now.text)}. Do: put new lines under Unreleased`) }
  if (tags[0] === v) {
    const moved = git('diff', '--name-only', `v${v}`, '--', '.', ...QUIET.map(q => `:!${q}`)).split('\n').filter(Boolean)
    if (moved.length && !entries(joined(next.text, files))) wrong.push(`${moved.length} file${moved.length > 1 ? "s" : ""} changed since v${v} (${moved.slice(0, 3).join(', ')}${moved.length > 3 ? ', …' : ''}), but no file in ${DIR}/ says so. Do: write ${DIR}/NAME.md about what changed for people who make games (${DIR}/README.md)`)
  }
  return wrong
}
function release(step, date) {
  if (git('status', '--porcelain')) fail('there are uncommitted changes. Do: commit them first'); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`"${date}" is no date like 2027-01-31`)
  const wrong = check(); if (wrong.length) fail(...wrong)
  const todo = open(); if (todo.length) fail(...todo, `${todo.length} number${todo.length > 1 ? 's are' : ' is'} still to be measured. Do: put each in place of its mark, or take the sentence out`)
  const v = version(), log = read(LOG), [next] = parts(log), files = changes(), text = joined(next.text, files); if (!git('tag', '--list', `v${v}`)) fail(`v${v} has no tag yet, so it is not released. Do: git tag -a v${v} -m "Bones ${v}"`); if (!entries(text)) fail(`${DIR}/ and "Unreleased" in ${LOG} are empty: nothing to release`)
  if (step === 'patch' && /^### (Added|Changed|Removed)$/m.test(text)) fail('The next version adds, changes or removes something, so this is no patch. Do: node tools/release.mjs minor')
  const n = v.split('.').map(Number), i = ['major', 'minor', 'patch'].indexOf(step), to = n.map((x, k) => k < i ? x : k === i ? x + 1 : 0).join('.')
  // What git would refuse at the end is asked before anything is written, or half a release would lie there.
  for (const who of ['AUTHOR', 'COMMITTER']) try { git('var', `GIT_${who}_IDENT`) } catch { fail('git does not know who you are, and a release is a commit. Do: git config user.name NAME, and git config user.email MAIL') }
  if (git('tag', '--list', `v${to}`)) fail(`the tag v${to} is there already, on another commit. Do: look at it (git show v${to}); if it was only a trial, git tag -d v${to}`)
  const from = log.indexOf('## [Unreleased]\n'), end = log.indexOf('\n## [', from) + 1
  writeFileSync(join(root, LOG), (log.slice(0, from) + `## [Unreleased]\n\n## [${to}] - ${date}\n\n${text}\n\n` + log.slice(end)).replace(/^\[Unreleased\]: .*$/m, () => `[Unreleased]: ${REPO}/compare/v${to}...main\n[${to}]: ${REPO}/compare/v${v}...v${to}`))
  for (const f of ['package.json', 'package-lock.json']) { const j = JSON.parse(read(f)); j.version = to; if (j.packages) j.packages[''].version = to; writeFileSync(join(root, f), JSON.stringify(j, null, 2) + '\n') }
  if (existsSync(join(root, KEPT))) writeFileSync(join(root, KEPT), read(KEPT).replace(KEPT_LINE, `$1${to}$3`))
  for (const f of files) rmSync(join(root, f.file))
  const bad = check(); if (bad.length) fail(...bad)
  git('commit', '-qm', `Bones ${to}`, '--', LOG, 'package.json', 'package-lock.json', ...existsSync(join(root, KEPT)) ? [KEPT] : [], ...files.map(f => f.file)); git('tag', '-a', `v${to}`, '-m', `Bones ${to}`)
  console.log(`Bones ${to} is committed and tagged. Publish it as docs/ENGINE.md says under Releases: git push origin v${to}, the demos of the site to its page, then git push origin HEAD:main`)
}
const [what, more] = process.argv.slice(2).filter(a => !a.startsWith('--')), now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-')
if (what === 'check') { const w = check(); if (w.length) fail(...w); const { by } = kinds(joined(parts(read(LOG))[0].text, changes())), n = changes().length
  console.log(`ok: ${version()}`); const todo = open(); if (todo.length) console.log(`Before a release: ${todo.length} number${todo.length > 1 ? 's' : ''} still to be measured (git grep -n 'TODO(' -- '*.md' '*.txt' 'site/*.html')`); if (by.size) console.log(`The next version, with ${n} file${n === 1 ? '' : 's'} from ${DIR}/ (in full: node tools/release.mjs notes Unreleased):`)
  for (const [kind, body] of by) console.log(`\n### ${kind}\n${body.split('\n').filter(l => l.startsWith('- ')).map(l => l.length > 120 ? l.slice(0, 119) + '…' : l).join('\n')}`) }
else if (what === 'notes') { const p = parts(read(LOG)).find(p => p.name === (more ?? version())); if (!p) fail(`${LOG} has no version ${more}`); const text = p.name === 'Unreleased' ? joined(p.text, changes()) : p.text; console.log(process.argv.includes('--page') ? page(text, p.name) : text) }
else if (['patch', 'minor', 'major'].includes(what)) release(what, process.argv.find(a => a.startsWith('--date='))?.slice(7) ?? today)
else { console.error('usage: node tools/release.mjs check | patch | minor | major [--date=YYYY-MM-DD] | notes [X.Y.Z | Unreleased] [--page]'); process.exit(2) }
