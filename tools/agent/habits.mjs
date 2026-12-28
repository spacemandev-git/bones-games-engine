// Habits from other languages that cost makers of games several rounds each. `bones check` adds to the compiler's words the maker's own line put right, where that is certain, else a pattern.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT } from './core.mjs'

const SPOT = String.raw`[A-Za-z_][\w]*(?:\.\w+|\[[^\[\]]*\])*`
const lines = f => { try { return readFileSync(join(ROOT, f), 'utf8').split('\n') } catch { return [] } }
/// The type of a number that a line makes without one, by what the lines below do with it.
function kindOf(name, below) {
  const n = `(?<![\\w.])${name}(?![\\w(])`, t = below.join('\n'), has = r => new RegExp(r).test(t)
  if (has(`${n}\\s*(?:[-+*/]=?|[<>]=?)\\s*-?\\d+\\.\\d`) || has(`\\d\\.\\d+\\s*[-+*/<>]=?\\s*${n}`) || has(`${n}\\s*[-+*/<>]=?\\s*[\\w.]+\\.to_f32\\(\\)`)) return 'f32'
  if (has(`\\[${n}\\]`) || has(`${n}\\s*(?:[<>]=?|==)\\s*[\\w.]+\\.len\\(\\)`) || has(`\\.\\.${n}`)) return 'u64'
}
/// Whether an own function of the game that the line calls gives a `Result`.
function results(file, call) { const d = join(ROOT, dirname(file)); return existsSync(d) && readdirSync(d).some(f => f.endsWith('.blood') && new RegExp(`\\bfn (?:\\w+\\.)?${call}\\b[^{\\n]*-> *Result<`).test(readFileSync(join(d, f), 'utf8'))) }
const ORDER = (a, b) => `if ${a} < ${b} { .Less } else if ${a} > ${b} { .Greater } else { .Equal }`
const REMOVE = ['let _ = try list.remove(i)', 'let .Ok(x) = try list.remove(i) else { return }']

/// The lines to write instead, or nothing. `d` is what the compiler says, `src` its source line, `file` and `line` the place.
export function habit(code, why, d, src, file, line) {
  if (code === 'use_after_move') {
    const m = /^ at \S+:(\d+):(\d+) \(expr \d+\): .*moved here/m.exec(d), l = m && lines(file)[m[1] - 1], at = l && +m[2] - 1, spot = l && new RegExp(`^${SPOT}`).exec(l.slice(at))?.[0]
    // In a loop the same line moves it twice, which a copy mends as well.
    if (spot && !/^(move|let)$/.test(spot)) return [`${l.slice(0, at).replace(/\bmove\s+$/, '')}${spot}.clone()${l.slice(at + spot.length)}`.trim()]
    return ['let b = a.clone()', '@derive(Copy) above a struct of plain numbers']
  }
  if (code === 'untyped_literal' && src) {
    const l = /^let\s+(?:mut\s+)?(\w+)\s*=\s*(-?[\d_]+(?:\.\d+)?|\[\]|Vec\.new\(\))$/.exec(src)
    if (l && /^(\[\]|Vec)/.test(l[2])) return [`let ${l[1]}: Vec<u32> = []`, 'with the type of what goes into it']
    if (l) { const t = l[2].includes('.') ? 'f32' : kindOf(l[1], lines(file).slice(line, line + 40)), v = t === 'f32' && !l[2].includes('.') ? l[2] + '.0' : l[2]; return t ? [`let ${l[1]}: ${t} = ${v}`] : [`let ${l[1]}: u64 = ${l[2]}`, `let ${l[1]}: f32 = ${l[2]}.0`] }
    // The compiler points at the first use of a number that was made without a type further up.
    const all = lines(file), up = []; for (let k = line - 2; k >= 0 && !/^\s*(pub )?fn\b/.test(all[k + 1] ?? '') && up.length < 200; k--) up.push([k, all[k]])
    const made = up.map(([k, t]) => [k, t.trim(), /^let\s+(?:mut\s+)?(\w+)\s*=\s*-?[\d_]+(?:\.\d+)?$/.exec(t.trim())]).find(x => x[2] && new RegExp(`(?<![\\w.])${x[2][1]}(?!\\w)`).test(src)); if (made) return habit(code, why, d, made[1], file, made[0] + 1)
    return ['let n: u64 = 5', 'let x: f32 = 5.0']
  }
  if (src && (code === 'unhandled_failure' && /\bVec\.remove\b/.test(why) || code === 'type_mismatch' && /`std\.Vec<\(\)>`/.test(why) && /\.remove\(/.test(src))) {
    const m = new RegExp(`(^|[{;]\\s*|=\\s*)(${SPOT}\\.remove\\([^()]*(?:\\([^()]*\\)[^()]*)*\\))(?=\\s*(?:[};]|$))`).exec(src), own = /^let\s+(?:mut\s+)?(\w+)\s*(?::[^=]*)?=/.exec(src)
    if (m && own) return [`let .Ok(${own[1]}) = try ${m[2]} else { return }`]
    if (m && !/=\s*$/.test(m[1]) && !/\bfn\b[^{]*->/.test(src)) return [src.slice(0, m.index) + m[1] + 'let _ = try ' + m[2] + src.slice(m.index + m[0].length)]
    return REMOVE
  }
  // The length of a direction made 1 has this name here.
  if (/^(no .*)?`?\.?normalized?`?\b/.test(why) && src && /\.normalized?\(\)/.test(src)) return [src.replace(/\.normalized?\(\)/g, '.normalize_or_zero()')]
  // `[for x in xs { f(x) }]` is a list of one nothing. The message may stand where the list is used, further down.
  if (code === 'type_mismatch' && /found `(\(\)|\[\(\); 1\])`/.test(why)) {
    const turn = /^(.*)\[\s*for (.+? in [^{]+?)\s*\{\s*(.+?)\s*\}\s*\](.*)$/, all = lines(file); let k = line - 1; for (const least = k - 40; k >= 0 && k > least && !turn.test(all[k] ?? ''); k--);
    const m = turn.exec(all[k] ?? src ?? ''); if (m) return [`${m[1]}[${m[3]} for ${m[2]}]${m[4]}`.trim()]
    for (k = line - 1; k >= 0 && k > line - 41; k--) if (/\[\s*for .+ in .+\{\s*$/.test(all[k] ?? '')) return ['[f(x) for x in xs]', `in place of \`[for x in xs { … }]\` in line ${k + 1}`]
  }
  if (code === 'type_mismatch' && /`\?\?` needs an `Option`-shaped/.test(why)) {
    const m = src && new RegExp(`((?:[A-Za-z_]\\w*\\.)*([A-Za-z_]\\w*)\\([^()]*(?:\\([^()]*\\)[^()]*)*\\))(\\s*\\?\\?)`).exec(src)
    if (m && results(file, m[2])) return [src.replace(m[0], `${m[1]}.ok()${m[3]}`)]
    return ['let n = load(t).ok() ?? 0', '(for a `Result`; what is no `Option` needs no `??`)']
  }
  // A constant list has its length in its type; `[str]` alone is a look at somebody else's list.
  if (code === 'view_escapes' && src) {
    const m = /^((?:pub )?const \w+\s*:\s*)\[([^\[\];]+)\](\s*=\s*)\[(.*)$/.exec(src); if (m) { const n = m[4].endsWith(']') && !/[\[({]/.test(m[4]) ? m[4].slice(0, -1).replace(/"(?:[^"\\]|\\.)*"/g, 'x').split(',').filter(x => x.trim()).length : 0; return [`${m[1]}[${m[2]}; ${n || 'N'}]${m[3]}[${m[4]}`, ...n ? [] : ['with the number of its entries for N']] }
  }
  // `let w = g.level.world` only looks. Whoever thinks that it takes the world out wants to put it back.
  if ((code === 'live_view' || code === 'view_escapes') && src) {
    const back = new RegExp(`^(${SPOT})\\s*=\\s*(\\w+)$`).exec(src), m = / at \S+:(\d+):\d+ \(expr \d+\): `(\w+)` borrows/.exec(d), from = m && lines(file)[m[1] - 1]?.trim()
    if (back && m && back[2] === m[2] && new RegExp(`^let\\s+${m[2]}\\s*=\\s*(${SPOT})$`).exec(from)?.[1] === back[1]) return { drop: `leave this line out: \`${from}\` only looks, \`${back[1]}\` was never taken out` }
  }
  // Two fields of one thing, one changed and one read by the call: the one that is read goes into a `let` before it, which only looks and may stay.
  if (code === 'call_aliases' && src) {
    const m = / at \S+:(\d+):(\d+) \(expr \d+\): borrows `(\w+)`/.exec(d), whole = m && +m[1] === line && lines(file)[line - 1]
    // All that the call reads of the thing: a path, without the method at its end.
    const read = whole ? [...new Set([...whole.slice(m[2] - 1).matchAll(new RegExp(`(?<![\\w.])(${m[3]}(?:\\.\\w+)+)(?!\\w)(\\()?`, 'g'))].map(x => x[2] ? x[1].replace(/\.\w+$/, '') : x[1]))] : [], spot = read.length === 1 && read[0].includes('.') && read[0]
    const by = spot && /(\w+(?:\.\w+)+)\.\w+\(/.exec(whole.slice(0, m[2] - 1))?.[1], name = spot && spot.split('.').at(-1)
    if (spot && by && spot.split('.')[0] === by.split('.')[0] && !`${spot}.`.startsWith(by + '.') && !`${by}.`.startsWith(spot + '.') && !new RegExp(`(?<![\\w.])${name}(?!\\w)`).test(whole)) { const now = whole.trim().replaceAll(new RegExp(`(?<![\\w.])${spot.replaceAll('.', '\\.')}(?!\\w)`, 'g'), name), head = /^.*?\bfn\b[^{]*(?:\{\}[^{]*)?\{ /.exec(now)?.[0]; return { both: head ? [`${head}let ${name} = ${spot}; ${now.slice(head.length)}`] : [`let ${name} = ${spot}`, now] } }
  }
  if (code === 'dot_call' && /no method `\.(total_cmp|partial_cmp|cmp)` on `f(32|64)`/.test(why)) {
    const m = src && new RegExp(`(${SPOT})\\.(?:total_cmp|partial_cmp|cmp)\\((${SPOT})\\)(?:\\.unwrap\\(\\))?`).exec(src)
    if (m && /=>\s*$/.test(src.slice(0, m.index))) return [src.replace(m[0], ORDER(m[1], m[2]))]
    return [`list.sort_by({ a, b => ${ORDER('a', 'b')} })`, 'or `a < b` where only two numbers are compared']
  }
}
/// The same as lines of an answer.
export const like = l => l && (l.drop ? '    ' + l.drop : l.both ? '    write it like this: ' + l.both.join('\n                        ') : l.map((t, i) => (i ? '                    or: ' : '    write it like this: ') + t.replace(/^or /, '')).join('\n'))
