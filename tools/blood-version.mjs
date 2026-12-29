#!/usr/bin/env node
// The version of Blood that Bones is built with, in every place that names it.
//   node tools/blood-version.mjs X.Y.Z    changes them all, package.lock and engine/p256 too, and says what is left to do; again with the old version undoes it
//   node tools/blood-version.mjs check    fails when a place names another version than workspace.blood; --online also compares the checksums with the release
// --sums=FILE takes the checksums from a file instead of the release.
// What was true of one version ("since 0.0.21 this is refused", "measured with Blood 0.0.20") is history and stays: only PLACES change.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..'), URL = 'https://github.com/anomalyco/blood/releases/download', ARCHIVE = 'linux-x86_64.tar.gz', NEWS = 'changes/blood.md'
/// Every text that names the version in use: @ is the version, # the checksum of its archive. A text may stand in its file more than once.
const GITHUB = ['name: Blood @\n', `/v@/blood-@-${ARCHIVE}`, 'toolchains/v@', '"#  $RUNNER_TEMP/blood.tgz"']
const PLACES = {
  'workspace.blood': ['toolchain: "@"'],
  'README.md': ['sh install.sh --version @'],
  'engine/p256/README.md': ['`tls` of Blood @'],
  'docs/WINDOWS.md': ['- Blood @, the Windows archive of its [release]'],
  '.github/workflows/check.yml': GITHUB,
  '.github/actions/organ/action.yml': GITHUB,
}
/// In UPGRADE.md: the versions of Bones that need another Blood, the last one first, and the line to write for it. That one is known from the tags.
const FORMER = /(One compiler takes one version of Bones: )((\S+) needs Blood (\d+\.\d+\.\d+)[^`\n]*)`BLOOD_TOOLCHAIN=(\S+) tools\/blood check`/
const news = v => `### Fixed\n- This version is made for Blood ${v}. In your checkout: \`git pull\`, \`blood toolchain install ${v}\`, then \`tools/blood pkg fetch\`. A project in a folder of its own: \`blood toolchain use ${v}\`, then \`blood pkg lock\`.\n`

const fail = (...t) => { console.error(t.join('\n')); process.exit(1) }, path = f => join(ROOT, f), read = f => readFileSync(path(f), 'utf8')
const run = (what, args, more) => execFileSync(what, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], ...more })
const git = (...a) => { try { return run('git', a).trim() } catch { return '' } }
const find = text => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('@', '(\\d+\\.\\d+\\.\\d+)').replace('#', '([0-9a-f]{64})'), 'g')
/** The versions in the lock, one for each library of Blood. */
const locked = lock => lock.split('LockedDep {').filter(d => d.includes('anomalyco/blood.git"')).map(d => /ref: "refs\/tags\/v([^"]+)"/.exec(d)?.[1])
/** The released versions of Bones, newest first, each with its Blood. None in a checkout without tags. */
const releases = () => git('tag', '--list', 'v*', '--merged', 'HEAD', '--sort=-v:refname').split('\n').filter(t => /^v\d+\.\d+\.\d+$/.test(t)).map(t => ({ bones: t.slice(1), blood: locked(git('show', `${t}:package.lock`))[0] })).filter(r => r.blood)
/** The files that say what the next version of Bones brings: { file, before, text, after }, of which only `text` is not released yet: all above the last tag's part, so a version that is written up but not tagged counts too. */
function next() {
  const log = read('CHANGELOG.md'), from = log.indexOf('## [Unreleased]\n'), last = log.indexOf(`\n## [${releases()[0]?.bones}]`), to = last > 0 ? last : log.indexOf('\n## [', from), dir = path('changes')
  return [{ file: 'CHANGELOG.md', before: log.slice(0, from), text: log.slice(from, to), after: log.slice(to) },
    ...(existsSync(dir) ? readdirSync(dir) : []).filter(f => f.endsWith('.md') && f !== 'README.md').map(f => ({ file: `changes/${f}`, before: '', text: read(`changes/${f}`), after: '' }))]
}
const MADE = /^- This version is made for Blood .*$/gm, version = /(made for Blood |blood toolchain (?:use|install) )(\d+\.\d+\.\d+)/g

function sums(v) {
  const file = process.argv.find(a => a.startsWith('--sums='))?.slice(7), url = `${URL}/v${v}/SHA256SUMS.txt`
  let text; try { text = file ? readFileSync(file, 'utf8') : run('curl', ['-fsSL', '--retry', '3', url]) } catch { fail(`cannot read ${file ?? url}. Is ${v} a release of Blood? Nothing was changed.`) }
  return text.split('\n').find(l => l.endsWith(`  blood-${v}-${ARCHIVE}`))?.split(' ')[0] ?? fail(`${file ?? url} has no checksum of blood-${v}-${ARCHIVE}. Nothing was changed.`)
}

function check(online) {
  const now = /toolchain: "(\d+\.\d+\.\d+)"/.exec(read('workspace.blood'))?.[1], wrong = [], seen = []; if (!now) return { now, wrong: ['workspace.blood names no toolchain'] }
  const line = (text, at) => text.slice(0, at).split('\n').length
  for (const [file, texts] of Object.entries(PLACES)) for (const t of texts) {
    const all = read(file), hits = [...all.matchAll(find(t))]
    if (!hits.length) wrong.push(`${file} no longer says ${JSON.stringify(t)}. Do: correct PLACES in tools/blood-version.mjs, if the text was rewritten`)
    for (const m of hits) if (t.includes('#')) seen.push({ at: `${file}:${line(all, m.index)}`, sum: m[1] }); else for (const v of m.slice(1)) if (v !== now) wrong.push(`${file}:${line(all, m.index)}: ${JSON.stringify(m[0].trim())}, but workspace.blood has ${now}`)
  }
  const right = online ? sums(now) : seen[0]?.sum; for (const s of seen) if (s.sum !== right) wrong.push(`${s.at}: not the checksum that ${online ? 'the release' : seen[0].at} has`)
  const lock = [...new Set(locked(read('package.lock')))]; if (lock.join() !== now) wrong.push(`package.lock: the libraries are those of Blood ${lock.join(', ') || '(none)'}, but workspace.blood has ${now}. Do: tools/blood pkg lock`)
  const before = releases(), other = before.find(r => r.blood !== now), said = FORMER.exec(read('UPGRADE.md'))
  if (!said) wrong.push('UPGRADE.md no longer says which Blood the last Bones needs. Do: correct FORMER in tools/blood-version.mjs, if the text was rewritten')
  else if (other && (said[3] !== other.bones || said[4] !== other.blood || said[5] !== other.blood)) wrong.push(`UPGRADE.md: "${said[0]}", but the last Bones with another Blood is ${other.bones}, with ${other.blood}`)
  const made = next().flatMap(f => (f.text.match(MADE) ?? []).map(l => ({ file: f.file, l })))
  for (const { file, l } of made) for (const m of l.matchAll(version)) if (m[2] !== now) wrong.push(`${file}: "${m[0]}" is not released yet, but workspace.blood has ${now}`)
  if (before.length && before[0].blood !== now && !made.length) wrong.push(`nothing says that the next version is made for Blood ${now}; Bones ${before[0].bones} was for ${before[0].blood}. Do: node tools/blood-version.mjs ${now}`)
  return { now, wrong: wrong.map(w => `blood-version: ${w}`) }
}

function change(to) {
  const sum = sums(to), before = releases(), other = before.find(r => r.blood !== to), was = check().now, put = (f, text) => { if (!existsSync(path(f)) || read(f) !== text) { writeFileSync(path(f), text); console.log(`  ${f}`) } }
  console.log(`Blood ${was} -> ${to}`)
  for (const [file, texts] of Object.entries(PLACES)) {
    let all = read(file); for (const t of texts) all = all.replace(find(t), () => t.replaceAll('@', to).replace('#', sum))
    put(file, all)
  }
  // The last one goes in front of those before it. On the way back it stands there already, and what came before it goes.
  if (other) put('UPGRADE.md', read('UPGRADE.md').replace(FORMER, (_, start, list) => { const last = `${other.bones} needs Blood ${other.blood}`, at = list.indexOf(last); return `${start}${at < 0 ? `${last}, ${list}` : list.slice(at)}\`BLOOD_TOOLCHAIN=${other.blood} tools/blood check\`` }))
  for (const f of next()) put(f.file, f.before + f.text.replace(MADE, l => l.replace(version, `$1${to}`)) + f.after)
  // The Blood of the last release is no news; any other is, unless an entry says so already.
  if (before[0]?.blood === to) { if (existsSync(path(NEWS)) && read(NEWS) === news(to)) { rmSync(path(NEWS)); console.log(`  ${NEWS}, taken away`) } }
  else if (before.length && !next().some(f => f.text.match(MADE))) put(NEWS, news(to))
  // These two compile nothing, so they need not wait for a place among the compilers. The first gets the compiler, if it is not here.
  const env = { ...process.env, BONES_IN_SLOT: '1' }
  try { for (const what of ['lock', 'fetch']) run('tools/blood', ['pkg', what], { env, stdio: 'inherit' }) } catch { fail(`package.lock is not done, nor engine/p256; the other places are. Do, once the message above is dealt with: node tools/blood-version.mjs ${to}`) }
  let copy = ''; try { run('node', ['tools/p256.mjs', '--write'], { stdio: 'inherit' }) } catch { copy = '\n0. engine/p256 is still the copy from the old version, for the reason above. Put tools/p256.mjs right, then: node tools/p256.mjs --write' }
  const { wrong } = check(); if (wrong.length) fail(...wrong)
  // Where people wrote down what a version does or costs. The lines that were just changed are no such thing.
  const mine = l => { const [, file, text] = /^([^:]+):\d+:(.*)$/.exec(l); return (PLACES[file] ?? []).some(t => find(t.trim()).test(text)) || FORMER.test(text) }
  const claims = git('grep', '-nIE', '(Blood v?|[Ss]ince |`[a-z]+` )[0-9]+\\.[0-9]+\\.[0-9]+', '--', ':!CHANGELOG.md', ':!changes', ':!package.lock', ':!site', ':!tools/blood-version.mjs', ':!tools/agent/test').split('\n').filter(l => l && !mine(l))
  console.log(`
Every place names Blood ${to}. What is left:${copy}
1. Read ${URL}/v${to}/UPGRADE.md, and what changed in the copy: git diff engine/p256
2. tools/blood check, and put right what the new version refuses.
3. These lines tell what one Blood does or costs. Try again what they say, and change only what is no longer true:
${claims.map(l => `   ${l.length > 150 ? l.slice(0, 149) + '…' : l}`).join('\n')}
4. tools/test.sh: everything, for each package is compiled anew. The suites p256 and rtc are for the copy.
5. The entry about it (${next().find(f => f.text.match(MADE))?.file ?? 'none: the last release had this Blood'}): under Fixed if games need no change, else under Changed with what to do.
6. A commit of its own, "Blood ${to}: …".`)
}

const [what] = process.argv.slice(2).filter(a => !a.startsWith('--'))
if (what === 'check') { const { now, wrong } = check(process.argv.includes('--online')); if (wrong.length) fail(...wrong); console.log(`ok: Blood ${now}`) }
else if (/^\d+\.\d+\.\d+$/.test(what ?? '')) change(what)
else { console.error('usage: node tools/blood-version.mjs X.Y.Z [--sums=FILE] | check [--online]'); process.exit(2) }
