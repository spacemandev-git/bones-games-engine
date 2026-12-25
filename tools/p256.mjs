// node tools/p256.mjs [--write]: is `engine/p256` still what Blood's `tls` has?
// The package is a copy, because `tls` as a whole wants to read files and everybody above it would have to allow that. This makes the copy
// anew from the version in package.lock: what ROOTS need, each item word for word but for CUTS, and those of its tests that fit. Then it
// compares, and names what differs. --write puts it there instead; read `git diff engine/p256` afterwards. The version stands once, in README.md
// of the package, and is compared like the rest.
import { readFileSync, readdirSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..'), HOME = 'engine/p256', write = process.argv.includes('--write'), stop = why => { console.error(why); process.exit(1) }
/// What `rtc` calls, and what `cert.blood` reads a certificate with.
const ROOTS = ['p256_scalar_valid', 'p256_public_into', 'p256_shared', 'Secret32.expose', 'Secret32.wipe', 'ecdsa_p256_sign', 'ecdsa_verify', 'der_bits', 'der_oid', 'der_int', 'span_bytes', 'DerReader.new', 'DerReader.expect', 'DerReader.peek', 'DerReader.next', 'DerReader.enter', 'DerReader.finish', 'der_context']
/// Used by tests only.
const FOR_TESTS = ['ec_point_valid', 'p256_public', 'ec_point_zero', 'ecdsa_p256_sign_into', 'array32', 'DER_OID', 'DER_BIT_STRING', 'DER_OCTET_STRING', 'DER_NULL', 'DerReader.done', 'mont_less', 'mont_store_be', 'mont_double_mod']
/// Our changes: in which item, what, and what stands there instead. All of them take out P-384, but for the one name.
const CUTS = [
  ['Curve', 'P256, P384', 'P256'], ['Curve.len', '        Curve.P384 => 48\n', ''], ['ec_curve', '        Curve.P384 => EC_P384\n', ''],
  ['ec_verify_raw', `    if curve is Curve.P256 {
        let ok: bool = ec_p256_verify(e, rn, sn, q)
        ec_wipe_point(move q)
        return ok
    }
    let ok: bool = ec_p384_verify(e, rn, sn, q)
`, '    let ok: bool = ec_p256_verify(e, rn, sn, q)\n'],
  ['disarm_wipe_guard', 'pub fn', 'priv fn'],
]
const RENAMED = ['tls.internal.disarm_wipe_guard', 'disarm_wipe_guard']
/// Small things from files that are about something else.
const SOURCES = ['p256.blood', 'mont.blood', 'ecdsa.blood', 'sign.blood', 'der.blood'], TOGETHER = ['ct.blood', 'bytes.blood', 'types.blood', 'sha2.blood', 'handshake.blood']
const TESTS = ['ecdsa', 'p256', 'mont', 'sign', 'der', 'ct', 'bytes'].map(f => `${f}_tests.blood`), HELPERS = ['vectors_tests.blood', 'ecdsa_rcb_tests.blood']
const NOTE = vectors => `// Copied from \`tls\` of Blood by tools/p256.mjs, which also compares it; README.md names the version. Do not edit.
// Copyright (c) 2026 Anomaly, under the MIT licence: see THIRD_PARTY.md.${vectors ? '\n// Vectors that name Wycheproof: Copyright (c) Google LLC and Project Wycheproof contributors, under the Apache License 2.0, same file.' : ''}
// P-384 and whatever else is not used here was left out, so a comment may speak of things that are not there.
`

/// The items of a file, each with the comment above it. Its head is what stands before `namespace`.
function read(dir, file) {
  if (!existsSync(join(dir, file))) stop(`Blood's tls ${version} has no ${file} any more; tools/p256.mjs has to learn where its contents went`)
  const [, head, rest] = /^([^]*?)namespace tls;?\n([^]*)$/.exec(readFileSync(join(dir, file), 'utf8').replaceAll(...RENAMED)) ?? stop(`${file} of Blood's tls no longer begins with "namespace tls"; tools/p256.mjs has to learn how it is written now`)
  const items = []; let now = [], depth = 0, open = false
  const lines = rest.split('\n')
  for (const [n, line] of lines.entries()) {
    if (!open && !line.trim()) { now = []; continue }
    now.push(line); const code = line.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\/\/.*/, '')
    if (!open && (!code.trim() || /^(@\w+(\([^)]*\))?\s*)+$/.test(code))) continue
    open = true; for (const c of code) depth += '{[('.includes(c) ? 1 : '}])'.includes(c) ? -1 : 0
    // A head can go on in the next line, with `requires`.
    if (depth || /^\s+\S/.test(lines[n + 1] ?? '')) continue
    const text = now.join('\n') + '\n', bare = text.replace(/^\s*\/\/.*\n/gm, '').replace(/^(@\w+(\([^)]*\))?\s*)+/, '')
    const m = /^test "([^"]+)"/.exec(bare) ?? /^impl [\w.]+ for (\w+)/.exec(bare) ?? /^(?:pub |priv )?(?:linear )?(?:fn|const|struct|enum) ([\w.]+)/.exec(bare) ?? stop(`${file} of Blood's tls has something that tools/p256.mjs cannot read:\n${text.slice(0, 300)}`)
    items.push({ file, name: m[1], test: bare.startsWith('test '), impl: bare.startsWith('impl '), text, code: bare.replace(/\/\/.*/g, '') }); now = []; open = false; depth = 0
  }
  return { head, items }
}

const lock = readFileSync(join(ROOT, 'package.lock'), 'utf8').split('LockedDep {').find(d => /name: "tls"/.test(d)) ?? stop('package.lock has no `tls` of Blood to compare engine/p256 with; it belongs into `test_deps` of engine/p256/package.blood')
const version = /ref: "refs\/tags\/([^"]+)"/.exec(lock)[1], dir = join(ROOT, '.blood/pkgs', /blake3:(\w+)/.exec(lock)[1])
if (!existsSync(dir)) stop(`Blood's tls ${version} is not here to compare engine/p256 with: do tools/blood pkg fetch`)
const files = Object.fromEntries([...SOURCES, ...TOGETHER, ...TESTS, ...HELPERS].map(f => [f, read(dir, f)])), all = Object.values(files).flatMap(f => f.items)
for (const [name, from, to] of CUTS) {
  const i = all.find(i => i.name === name && !i.impl)
  if (!i || i.text.split(from).length !== 2) stop(`\`${name}\` in Blood's tls ${version} is not written as before, so what tools/p256.mjs cuts out of it does not fit any more. Read what changed, then correct CUTS there.`)
  i.text = i.text.replace(from, to); i.code = i.code.replace(from, to)
}
// In a test about both curves, the lines go that are about P-384 alone.
for (const i of all) if (i.test) for (const k of ['text', 'code']) i[k] = i[k].replace(/^ +(?:assert|let) .*\n/gm, l => /\w*(?<!Sec|Sha)384\b/i.test(l.replace(/"[^"]*"/g, '')) && l.split('(').length === l.split(')').length ? '' : l)
const plain = all.filter(i => !i.file.endsWith('_tests.blood')), helpers = all.filter(i => i.file.endsWith('_tests.blood') && !i.test)
/// Everything that `start` needs of `from`, itself included. A method counts when its type is there and something of that name is called.
function closure(start, from) {
  const got = new Set(), types = new Set(), names = new Set(), calls = new Set()
  const add = i => { got.add(i); types.add(i.name); for (const [all, one] of i.code.matchAll(/(?<![\w.])(\w+)(?:\.\w+)?/g)) names.add(one).add(all); for (const m of i.code.matchAll(/\.(\w+)\(/g)) calls.add(m[1]) }
  start.forEach(add)
  for (let n = 0; n < got.size;) {
    n = got.size
    for (const i of from) if (!got.has(i)) { const [type, does] = i.name.split('.'); if (i.impl ? types.has(i.name) : names.has(i.name) || does && types.has(type) && calls.has(does)) add(i) }
  }
  return got
}
const find = n => plain.find(i => i.name === n && !i.impl) ?? stop(`Blood's tls ${version} has no \`${n}\` any more, which engine/p256 is built on`)
const core = closure(ROOTS.map(find), plain), extra = new Set(FOR_TESTS.map(find)), allowed = new Set([...core, ...extra])
const tests = new Set(), kept = []
for (const t of all.filter(i => i.test && TESTS.includes(i.file))) {
  const need = closure([t], [...plain, ...helpers]), code = [...need].map(i => i.code).join('\n')
  if (/(?<!Sec)p-?384|\bverify\./i.test(code) || [...need].some(i => !i.file.endsWith('_tests.blood') && !allowed.has(i))) continue
  kept.push(t); for (const i of need) if (!core.has(i)) tests.add(i)
}

const out = {}, put = (set, name) => { for (const [f, { head, items }] of Object.entries(files)) {
  const mine = items.filter(i => set.has(i)); if (!mine.length) continue
  const to = name(f), shared = to.startsWith('parts'); out[to] ??= { head: shared ? '' : head, body: '' }
  out[to].body += (shared ? `\n// ${f}\n` : '') + mine.map(i => '\n' + i.text).join('')
} }
put(core, f => TOGETHER.includes(f) ? 'parts.blood' : f); put(tests, f => f.endsWith('_tests.blood') ? f : 'parts_tests.blood')
let bad = 0; const own = new Set(['package.blood', 'cert.blood', 'cert_tests.blood', 'same_tests.blood'])
for (const [f, { head, body }] of Object.entries(out)) {
  const text = NOTE(/Wycheproof/.test(body)) + head + 'namespace p256\n' + body, path = join(ROOT, HOME, f)
  if (write) { writeFileSync(path, text); continue }
  const here = existsSync(path) ? readFileSync(path, 'utf8') : ''; if (here === text) continue
  const gone = [...core, ...tests].filter(i => body.includes(i.text) && !here.includes(i.text)).map(i => `\`${i.name}\``)
  bad++; console.error(`${HOME}/${f} is not what Blood's tls ${version} has${gone.length ? `: ${gone.slice(0, 8).join(', ')}${gone.length > 8 ? ` and ${gone.length - 8} more` : ''}` : ', but for its functions'}.`)
}
for (const f of readdirSync(join(ROOT, HOME))) if (f.endsWith('.blood') && !out[f] && !own.has(f)) { if (write) rmSync(join(ROOT, HOME, f)); else { bad++; console.error(`${HOME}/${f} is no part of the copy.`) } }
// Whoever reads the copy learns from README.md what it is a copy of: that has to be the version compared above.
const SAYS = /(`tls` of Blood )(\S+)/g, page = join(ROOT, HOME, 'README.md'), about = readFileSync(page, 'utf8'), said = [...about.matchAll(SAYS)].map(m => m[2]), number = version.replace(/^v/, '')
if (said.length !== 1) stop(`${HOME}/README.md must say once "\`tls\` of Blood ${number}", the version that the copy is from; it does so ${said.length} times`)
if (write) writeFileSync(page, about.replace(SAYS, `$1${number}`)); else if (said[0] !== number) { bad++; console.error(`${HOME}/README.md says that the copy is from Blood ${said[0]}, but it was compared with ${number}.`) }
if (bad) stop('Nobody edits the copy by hand. If Blood moved on: read what changed in its tls, then node tools/p256.mjs --write, and run the tests of p256 and rtc.')
console.log(`${core.size} items and ${kept.length} tests ${write ? 'copied from' : 'are those of'} Blood's tls ${version}`)
if (process.argv.includes('--list')) console.log([...core].map(i => `${i.file} ${i.name}`).join('\n'), '\n', kept.map(t => t.file + ' ' + t.name).join('\n'))
