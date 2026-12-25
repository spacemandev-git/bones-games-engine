// node tools/test/workgroup.mjs [FILE…]: finds compute shaders that read `var<workgroup>` memory before writing it.
// WGSL promises that such memory starts at zero; wgpu-native v29 does not do it, so on Vulkan it holds leftovers.
// Rule checked, in program order from each entry point: the first use of a variable is `name… = value` or `atomicStore(&name…`.
// An atomic's first store may only depend on the local invocation index, on a loop counter that starts from it,
// or on a name in the size of the variable's own array, which WGSL only allows to be a constant: `if (hit) { atomicStore(&any, 1u); }` clears nothing.
// It cannot see whether every element is written. It also finds `a || b && c`: browsers refuse a shader that mixes the two without parentheses, and native takes it. `node tools/test/workgroup.mjs` lists what it looked at.
import { readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path'
const plain = s => s.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, m => m.replace(/[^\n]/g, ' '))
const close = (s, i, a, b) => { let n = 0; for (; i < s.length; i++) { if (s[i] === a) n++; else if (s[i] === b && --n === 0) return i } return s.length }
// Conditions of the `if`, `for` and `while` blocks that are open at position `at`.
const around = (s, at) => { const open = []; for (let i = 0; i < at; i++) { if (s[i] === '{') open.push(s.slice(0, i).match(/\b(?:if|for|while)\s*(\((?:[^{};]|;(?=[^{}]*\)\s*$))*\))\s*$/)?.[1] || (/\belse\s*$/.test(s.slice(0, i)) ? 'else' : '')); else if (s[i] === '}') open.pop() } return open.filter(Boolean) }
/** Problems and the number of variables seen in the text of one file. */
export function scan(text) {
  const s = plain(text), out = { seen: 0, bad: [] }, uses = [...s.matchAll(/var<workgroup>\s*(\w+)\s*:/g)].map(m => m[1])
  const fns = [...s.matchAll(/((?:@\w+(?:\((?:[^()]|\([^()]*\))*\))?\s*)*)\bfn\s+(\w+)\s*\(/g)].map(m => {
    const args = close(s, m.index + m[0].length - 1, '(', ')'), open = s.indexOf('{', args)
    return { name: m[2], own: [...s.slice(m.index, args).matchAll(/@builtin\(local_invocation_\w+\)\s*(\w+)/g)].map(m => m[1]), entry: /@compute\b/.test(m[1]), body: s.slice(open, close(s, open, '{', '}') + 1), line: s.slice(0, m.index).split('\n').length } })
  // The text of a function with every function it calls written out in its place.
  const whole = (f, up) => f.body.replace(/\b(\w+)\s*\(/g, (m, n) => { const g = fns.find(g => g.name === n && !g.entry && !up.includes(n)); return g ? m + whole(g, [...up, n]) : m })
  for (const name of new Set(uses)) {
    out.seen++; const sizes = (s.match(new RegExp(`var<workgroup>\\s*${name}\\s*:([^;]*);`))?.[1] || '').match(/(?<![\w.])[a-z_]\w*/gi) || []
    for (const f of fns.filter(f => f.entry)) {
      const b = whole(f, []), at = b.search(new RegExp(`(?<![\\w.])${name}\\b`)); if (at < 0) continue
      let i = at + name.length; while (/[[.\s]/.test(b[i] || '')) i = b[i] === '[' ? close(b, i, '[', ']') + 1 : b[i] === '.' ? i + 1 + b.slice(i + 1).match(/^\w*/)[0].length : i + 1
      const store = /atomicStore\(\s*&\s*$/.test(b.slice(0, at)), always = around(b, at).every(c => (c.match(/(?<![\w.])[a-z_]\w*/gi) || []).every(w => w === 'var' || f.own.includes(w) || sizes.includes(w) || c.includes(`var ${w} =`)))
      if (!(/^=[^=]/.test(b.slice(i)) || store && always)) out.bad.push({ line: f.line, entry: f.name, name })
    } }
  return out
}
/** Lines of the shaders in one file, `"""…"""` in Blood, where `||` and `&&` meet in one expression. */
export function mixed(text, whole = false) {
  const s = plain(text), bad = []; let seen = 0
  for (const m of whole ? [{ index: 0, 0: s }] : s.matchAll(/"""[\s\S]*?"""/g)) { if (!/\bfn\s+\w+\s*\(/.test(m[0])) continue
    seen++; let open = ['']
    for (const t of m[0].matchAll(/\|\||&&|[()[\]{},;]/g)) { const c = t[0], n = open.length - 1
      if (c === '||' || c === '&&') { if (open[n] && open[n] !== c) bad.push(s.slice(0, m.index + t.index).split('\n').length); open[n] = c } else if (c === '(' || c === '[') open.push(''); else if (c === ')' || c === ']') { if (n) open.pop() } else if (c === ',') open[n] = ''; else open = [''] } }
  return { seen, bad }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = (want, wgsl) => { const n = scan(wgsl).bad.length; if (n !== want) { console.error(`self-test: ${n} problems, not ${want}, in ${wgsl}`); process.exit(1) } }
  check(1, 'var<workgroup> a: atomic<u32>; @compute @workgroup_size(4) fn m() { atomicAdd(&a, 1u); }')
  check(0, 'var<workgroup> a: atomic<u32>; @compute @workgroup_size(4) fn m() { atomicStore(&a, 0u); workgroupBarrier(); atomicAdd(&a, 1u); }')
  check(1, 'var<workgroup> a: array<u32, 4>; fn f() -> u32 { return a[1]; } @compute @workgroup_size(4) fn m() { let x = f(); a[0] = x; }')
  check(0, 'var<workgroup> a: array<u32, 4>; fn f() -> u32 { return a[1]; } @compute @workgroup_size(4) fn m() { a[b[0]] = 1u; let x = f(); }')
  check(1, 'var<workgroup> a: u32; @compute @workgroup_size(4) fn m() { a += 1u; } @compute @workgroup_size(4) fn n() { if (a == 1u) { } }'.replace('if (a == 1u) { }', 'a = 1u;'))
  check(1, 'var<workgroup> a: u32; @compute @workgroup_size(4) fn m() { if (a == 1u) { } }')
  check(1, 'var<workgroup> a: atomic<u32>; @compute @workgroup_size(4) fn m(@builtin(local_invocation_index) l: u32) { if (x[l] > 0) { atomicStore(&a, 1u); } }')
  check(0, 'var<workgroup> a: atomic<u32>; @compute @workgroup_size(4) fn m(@builtin(local_invocation_index) l: u32) { if (l == 0u) { atomicStore(&a, 0u); } }')
  check(0, 'var<workgroup> a: array<atomic<u32>, 9>; @compute @workgroup_size(4) fn m(@builtin(local_invocation_index) l: u32) { for (var k = l; k < 9u; k += 4u) { atomicStore(&a[k], 0u); } }')
  check(1, 'var<workgroup> a: array<atomic<u32>, 9>; @compute @workgroup_size(4) fn m(@builtin(local_invocation_index) l: u32) { for (var k = l; k < n; k += 4u) { atomicStore(&a[k], 0u); } }')
  check(0, 'var<workgroup> a: array<atomic<u32>, N * 8u>; @compute @workgroup_size(4) fn m(@builtin(local_invocation_index) l: u32) { for (var k = l; k < N * 8u; k += 4u) { atomicStore(&a[k], 0u); } }')
  check(1, 'var<workgroup> a: array<atomic<u32>, N>; @compute @workgroup_size(4) fn m(@builtin(local_invocation_index) l: u32) { for (var k = l; k < M; k += 4u) { atomicStore(&a[k], 0u); } }')
  const both = (want, wgsl) => { const n = mixed(`"""fn f() -> bool { ${wgsl} }"""`).bad.length; if (n !== want) { console.error(`self-test: ${n} mixed conditions, not ${want}, in ${wgsl}`); process.exit(1) } }
  both(1, 'if (a == 0.0 || B && c < 3u) { return a; }'); both(1, 'return a && f(b, c) || d;'); both(1, 'g(a || b && c);')
  both(0, 'if (a == 0.0 || (B && c < 3u)) { return a; }'); both(0, 'g(a || b, b && c); let x = a && b; return x || c;'); both(0, 'if (a || b) { return a && b; }')
  const root = join(fileURLToPath(import.meta.url), '../../..'), files = process.argv.length > 2 ? process.argv.slice(2) : execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard', '*.blood', '*.wgsl', '*.js', '*.html']).toString().trim().split('\n').map(f => join(root, f))
  let seen = 0, bad = 0, shaders = 0, loose = 0
  for (const f of files) { const r = scan(readFileSync(f, 'utf8')); seen += r.seen; bad += r.bad.length; if (r.seen) console.log(`${r.seen} in ${f.replace(root, '').replace(/^\//, '')}`); for (const b of r.bad) console.error(`${f}:${b.line}: ${b.entry} reads workgroup memory \`${b.name}\` before writing it; clear it first, then workgroupBarrier()`)
    if (/\.(blood|wgsl)$/.test(f)) { const m = mixed(readFileSync(f, 'utf8'), f.endsWith('.wgsl')); shaders += m.seen; loose += m.bad.length; for (const l of m.bad) console.error(`${f}:${l}: \`||\` and \`&&\` in one condition of a shader: browsers want parentheses, a || (b && c)`) } }
  console.log(`${seen} workgroup variables, ${bad} read before they are written; ${shaders} shader texts, ${loose} conditions that browsers refuse`); process.exitCode = bad || loose ? 1 : 0
}
