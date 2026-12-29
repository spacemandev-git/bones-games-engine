// node --test tools/agent/test/papers.test.mjs: what the papers name is there: commands with their options, kinds of games, calls, settings, files and headings. Builds nothing.
// `node tools/agent/test/papers.test.mjs --bytes` says how long the papers are.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import { ROOT } from '../core.mjs'
import { OPS } from '../ops.mjs'
import { webOptions } from '../browser.mjs'
import { tellOption } from '../tell.mjs'
import { parse } from '../cli.mjs'
import { all } from '../api.mjs'
import * as blood from '../build.mjs'

webOptions(OPS); tellOption(OPS)
const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(f => f && existsSync(join(ROOT, f)))
/// What people read. Not what is told of the past (the change log, notes, finished trials) nor the texts that things are made of.
export const PAPERS = tracked.filter(f => /\.md$/.test(f) && !/^(CHANGELOG|changes\/|notes\/|site\/|tools\/research\/|trials\/|library\/(models|sculpts))/.test(f) || f === 'docs/llms.txt')
const text = Object.fromEntries(PAPERS.map(f => [f, readFileSync(join(ROOT, f), 'utf8')]))
if (process.argv.includes('--bytes')) { let sum = 0; for (const f of PAPERS) sum += statSync(join(ROOT, f)).size; console.log(`${sum} bytes in ${PAPERS.length} papers`) }

/// Every line of a paper that is code: `inline`, and what stands in a block. A block that goes on behind a backslash is one line.
function* code(f) {
  let fence = null, at = 0
  for (const l of text[f].split('\n')) {
    at++; const m = /^\s*```(\w*)/.exec(l); if (m) { fence = fence === null ? m[1] : null; continue }
    if (fence !== null) yield { at, kind: fence || 'text', line: l }
    else for (const [, c] of l.replace(/``.*?``/g, '').matchAll(/`([^`]+)`/g)) yield { at, kind: 'inline', line: c }
  }
}
/// The words of a shell line up to what ends the command; null when it is only a pattern (`…`, [OPTION], a|b).
function words(s) {
  const out = []; let w = '', q = '', any = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) { if (c === '\\' && q === '"') w += s[++i] ?? ''; else if (c === q) q = ''; else w += c; continue }
    if (c === '"' || c === "'") { q = c; any = true; continue }
    if (c === '…' || c === '[' || c === '{' || c === '<' || c === '|' && /\S/.test(s[i + 1] ?? ' ')) return null
    if (/[;&|>)]/.test(c) || c === '#' && !w) break
    if (/\s/.test(c)) { if (w || any) out.push(w); w = ''; any = false } else w += c
  }
  if (q) return null; if (w || any) out.push(w); return out
}
/// UPGRADE.md names what is gone, so the names in it are not looked for; its links, settings and kinds are.
const finds = (what, look) => test(what, () => { const bad = []; for (const f of PAPERS) if (f !== 'UPGRADE.md') for (const c of code(f)) for (const why of look(c, f) ?? []) bad.push(`${f}:${c.at} ${why}`); assert.deepEqual([...new Set(bad)], []) })

// Programs of their own, with options that only they know.
const OWN = ['record', 'players', 'bench', 'bench_models', 'share', 'measure', 'telemetry', 'help', 'mcp', 'version']
finds('every command of the tools is one, with options that it has', ({ line, kind }) => {
  if (kind === 'blood') return; const bad = []
  for (const m of line.matchAll(/(?:^|[\s(;&])(?:\.\/)?(?:tools\/)?bones ([a-z_]+)(?=\s|$)([^\n]*)/g)) {
    let [, name, rest] = m; if (OWN.includes(name)) { if (name === 'help' && /^ [a-z_]+/.test(rest) && !Object.hasOwn(OPS, rest.trim().split(/\s/)[0]) && !OWN.includes(rest.trim().split(/\s/)[0])) bad.push(`bones help knows no "${rest.trim()}"`); continue }
    if (kind === 'inline' && !/^(tools\/)?bones |^\S+=\S* /.test(line)) continue
    // What stands behind two spaces or in brackets at the end tells the reader what the line does.
    const w = words(rest.replace(/ {2,}(?!--).*$/, '')); if (name === 'look' && w?.[0] === 'at') { name = 'review'; w.shift() }
    if (!Object.hasOwn(OPS, name)) { bad.push(`there is no "bones ${name}"`); continue }
    if (!w || !w.length || w[0] === 'guide' && w.length === 1) continue
    try { parse(name, w) } catch (e) { if (!e.refusal) throw e; if (!/needs "|needs a value/.test(e.message)) bad.push(`bones ${name}${rest}: ${e.message.split('\n')[0]}`) }
  }
  return bad
})
const kinds = Object.keys(blood.kinds())
test('every kind of game that a paper names can be made', () => {
  const bad = []; for (const f of ['AGENTS.md', 'skills/bones/SKILL.md']) for (const [, k] of /or `--kind`:(.*?)more:/.exec(text[f])[1].matchAll(/`(\w+)`/g)) try { blood.kindOf(k) } catch { bad.push(`${f}: ${k}`) }
  for (const f of PAPERS) for (const [i, l] of text[f].split('\n').entries()) for (const m of l.matchAll(/(?:bones new (?:(?! {2})[^`\n])*|`)--kind ([a-z_]+)(?=[`\s])/g)) try { blood.kindOf(m[1]) } catch { bad.push(`${f}:${i + 1} --kind ${m[1]}`) }
  assert.deepEqual(bad, []); assert.ok(kinds.length > 10)
})
const { by } = all(), last = n => n.split('.').at(-1)
/// A name without `pub` can be used from outside too: only `priv` hides one. `bones api` does not list it.
const bare = {}, inSource = (p, name) => new RegExp(`^(?:pub )?(?:const|struct|enum|type|trait|fn) ${name}\\b`, 'm').test(bare[p] ??= tracked.filter(f => by[p].folders.some(d => f.startsWith(d + '/')) && f.endsWith('.blood')).map(f => readFileSync(join(ROOT, f), 'utf8')).join('\n'))
/// A name with its package in front: the thing itself, one of its calls, fields or choices.
function known(p, name) {
  const items = by[p].items, [head, ...rest] = name.split('.'), of = items.filter(x => x.name === name || (x.sub ?? '') + x.name === name); if (of.length) return true
  // `agent.goal(…)` is a call on the thing that a package is named after, as games name it.
  if (!rest.length) return items.some(x => last(x.name) === head && (x.kind !== 'fn' || x.name.toLowerCase() === `${p}.${head}`)) || items.some(x => x.kind === 'fn' && x.name.toLowerCase() === `${p}.${head}`)
  const t = items.filter(x => x.kind !== 'fn' && last(x.name) === head); if (!t.length) return head[0] === head[0].toLowerCase() && items.some(x => x.sub?.startsWith(head + '.')) ? known(p, rest.join('.')) || items.some(x => x.name === name) : false
  return t.some(x => x.fields.some(f => f.name === rest[0]) || x.kind === 'const') || items.some(x => x.name.endsWith(`${head}.${rest[0]}`))
}
finds('every call, type and field with its package in front is there', ({ line, kind }) => {
  if (['sh', 'js', 'json', 'python', 'html', 'ts'].includes(kind)) return; const bad = []
  for (const [, p, name] of line.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\/\/.*$/, '').matchAll(/(?<![\w./$@-])([a-z][a-z0-9_]*)\.([A-Z]\w*(?:\.[a-z_]\w*)?)(?![\w/])/g)) if (Object.hasOwn(by, p) && !by[p].lib && !/_$|^PART$/.test(name) && !known(p, name) && !inSource(p, name)) bad.push(`${p}.${name}`)
  for (const [, p, name] of line.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\/\/.*$/, '').matchAll(/(?<![\w./$@-])([a-z][a-z0-9_]*)\.([a-z_]\w*)(?=\()/g)) if (Object.hasOwn(by, p) && !by[p].lib && kind !== 'blood' && !known(p, name)) bad.push(`${p}.${name}(`)
  return bad
})
const source = tracked.filter(f => /\.(blood|mjs|js|sh|c|h|m|swift|html|wgsl|java|kt|yml|py)$|^tools\/[\w-]+$/.test(f) && !/^(notes|site|tools\/research)\//.test(f) && f !== 'tools/agent/test/papers.test.mjs'), read = source.map(f => readFileSync(join(ROOT, f), 'utf8')).join('\n'), set = new Set(read.match(/\b(?:BONES|REALM|SWARM|RELAY)_[A-Z0-9_]+\b/g))
/// A server of `realm` reads REALM_PLAYERS for its option --players.
const serve = readFileSync(join(ROOT, 'engine/realm/serve.blood'), 'utf8'), options = w => w.startsWith('REALM_') && new RegExp(`--${w.slice(6).toLowerCase().replaceAll('_', '-')}\\b`).test(serve)
test('every setting that a paper names is read somewhere', () => {
  const bad = []; for (const f of PAPERS) for (const [i, l] of text[f].split('\n').entries()) for (const [w] of l.matchAll(/\b(?:BONES|REALM|SWARM|RELAY)_[A-Z0-9_]*[A-Z0-9]\b(?!_)/g)) if (!set.has(w) && !options(w) && !/\/tree\/v\d/.test(l)) bad.push(`${f}:${i + 1} ${w}`)
  assert.deepEqual(bad, [])
})
/// A heading as the end of a link writes it.
const anchor = h => h.trim().toLowerCase().replace(/<[^>]*>/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-')
const heads = new Map(), headsOf = f => { if (!heads.has(f)) { const t = readFileSync(join(ROOT, f), 'utf8'), seen = new Map(), out = new Set([...t.matchAll(/(?:id|name)="([^"]+)"/g)].map(m => m[1])); let fence = false; for (const l of t.split('\n')) { if (/^\s*```/.test(l)) fence = !fence; const m = !fence && /^#{1,6} +(.*)$/.exec(l); if (m) { const a = anchor(m[1]), n = seen.get(a) ?? 0; seen.set(a, n + 1); out.add(n ? `${a}-${n}` : a) } } heads.set(f, out) } return heads.get(f) }
test('every link leads to a file and a heading that are there', () => {
  const bad = []
  for (const f of PAPERS) { let fence = false; for (const [i, l] of text[f].split('\n').entries()) { if (/^\s*```/.test(l)) fence = !fence; if (fence) continue
    for (const [, to] of l.replace(/`[^`]*`/g, '').matchAll(/\]\(<?([^)\s>]+)>?(?: "[^"]*")?\)/g)) {
      const raw = 'https://raw.githubusercontent.com/spacemandev-git/bones-games-engine/main/', far = to.startsWith(raw); if (/^[a-z]+:/.test(to) && !far) continue
      const [path, head] = (far ? to.slice(raw.length) : to).split('#'), at = path === '' ? f : normalize(far ? path : join(dirname(f), path)).replace(/\/$/, '')
      if (!existsSync(join(ROOT, at))) bad.push(`${f}:${i + 1} ${to}`); else if (head && /\.md$/.test(at) && !headsOf(at).has(head)) bad.push(`${f}:${i + 1} ${to}: no such heading`)
    } } }
  assert.deepEqual(bad, [])
})
finds('every file of ours that a paper names is there', ({ line, kind }) => {
  if (!['inline', 'sh'].includes(kind)) return; const bad = []
  for (const [, p] of line.matchAll(/(?<![\w./$:-])((?:engine|tools|docs|skills|library|organs|games\/(?:start|show)\w*|site)\/[\w./-]*[\w-]\.(?:blood|mjs|js|sh|md|txt|py|swift|json|scene|html))(?![\w*])/g)) if (!/NAME|GAME|KIND|my_|rain_bell/.test(p) && !existsSync(join(ROOT, p))) bad.push(p)
  return bad
})
