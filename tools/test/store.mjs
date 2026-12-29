// What has passed, for all checkouts of this machine: small text files in ~/.cache/bones/tests (or $BONES_TEST_STORE), one for each digest of tools/test/rules.mjs.
// Only passes are kept. A file that is damaged, or of another format, counts as none: then the tests run again.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'; import { join } from 'node:path'
import { sha } from './rules.mjs'

const DAYS = 21, FORM = 'bones-kept 1', whole = text => `${FORM} ${sha(text)}\n${text}`, opened = s => { const at = s.indexOf('\n'), text = s.slice(at + 1); return at > 0 && s.slice(0, at) === `${FORM} ${sha(text)}` ? text : null }
export const HOME = process.env.BONES_TEST_STORE || join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'bones/tests')
const path = key => join(HOME, `${key}.txt`), put = (f, text) => { const t = `${f}.${process.pid}`; writeFileSync(t, whole(text)); renameSync(t, f) }
const LINE = /^(\d{4}-\d\d-\d\dT\d\d:\d\d) (\S+) (\d+) (.+)$/, lines = passes => [...passes].map(([name, p]) => `${p.when} ${p.where} ${p.ms} ${name}\n`).join('')
const parse = text => new Map(text.split('\n').map(l => LINE.exec(l)).filter(Boolean).map(m => [m[4], { when: m[1], where: m[2], ms: +m[3] }]))

/** The passes under a key: name to { when, where, ms }. `where` is `here`, or the kind of machine that they were brought from. */
export function get(key) { try { const text = opened(readFileSync(path(key), 'utf8')); if (text === null) return new Map(); const now = new Date(); utimesSync(path(key), now, now); return parse(text) } catch { return new Map() } }
/** Adds passes. Two runners that add to one key at once may lose what one of them had; those tests then run again. */
export function add(key, what, passes) {
  mkdirSync(HOME, { recursive: true }); const all = get(key); for (const [n, p] of passes) if (p.where === 'here' || !all.has(n)) all.set(n, p); if (all.size) put(path(key), `for ${what}\n${lines(all)}`)
}
/** What every test and suite took last, in milliseconds, for the order in which they run. With `now` it is written; two runners at once may lose what one of them learned. */
export function times(now) {
  const f = join(HOME, 'times.json'); let was = {}; try { was = JSON.parse(readFileSync(f, 'utf8')) } catch { }
  if (!now) return was; mkdirSync(HOME, { recursive: true }); writeFileSync(`${f}.${process.pid}`, JSON.stringify({ ...was, ...now })); renameSync(`${f}.${process.pid}`, f)
}
/** Takes away, once a day, what nobody has asked for in three weeks. */
export function prune() {
  const mark = join(HOME, 'pruned'), old = (f, days) => { try { return Date.now() - statSync(f).mtimeMs > days * 864e5 } catch { return false } }
  if (!existsSync(HOME) || existsSync(mark) && !old(mark, 1)) return
  writeFileSync(mark, ''); for (const f of readdirSync(HOME)) if (/^[0-9a-f]{64}\.txt/.test(f) && old(join(HOME, f), f.endsWith('.txt') ? DAYS : 1)) rmSync(join(HOME, f), { force: true })
}

/** One file with what `parts` ({ key, free, what, pure }) have passed. `pure` names the tests that count on every kind of machine, under `free`. */
export function bundle(file, kind, parts) {
  let n = 0; const out = [`kind ${kind}\n`]
  for (const { key, free, what, pure } of parts) {
    const all = get(key), own = [...all].filter(([, p]) => p.where === 'here'); if (!own.length) continue
    n += own.length; const some = free ? own.filter(([t]) => pure.has(t)) : []
    out.push(`key ${key} ${what}\n${lines(own)}`); if (some.length) out.push(`free ${free} ${what}\n${lines(some)}`)
  }
  writeFileSync(file, whole(out.join(''))); return n
}
/** Takes such a file in: from the same kind of machine everything, from another only what is bit-exact. Null when it is damaged. */
export function unbundle(file, kind) {
  const text = opened(readFileSync(file, 'utf8')); if (text === null) return null
  const from = /^kind (\S+)\n/.exec(text)?.[1]; if (!from) return null
  let n = 0, left = 0
  for (const part of text.split(/^(?=(?:key|free) [0-9a-f]{64} )/m).slice(1)) {
    const [, how, key, what] = /^(key|free) ([0-9a-f]{64}) (.+)\n/.exec(part), passes = new Map([...parse(part)].map(([t, p]) => [t, { ...p, where: from }]))
    if ((how === 'key') === (from === kind)) { add(key, what, passes); n += passes.size } else if (how === 'key') left += passes.size
  }
  return { n, left: from === kind ? 0 : left - n, from }
}
