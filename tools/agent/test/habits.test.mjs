// node --test --test-force-exit tools/agent/test/habits.test.mjs: for habits from other languages `bones check` writes the maker's own line put right, and the compiler takes that line.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Session } from '../core.mjs'
import { check } from '../build.mjs'
import { habit } from '../habits.mjs'
import { scratch, sweep } from './scratch.mjs'

const G = scratch('habits'), dir = join(ROOT, 'games', G), ctx = { session: new Session('test-habits') }; after(() => sweep())
const HEAD = `namespace ${G}\n\npub fn main() {}\npub struct Foe { hp: f32, name: str }\npub struct Box2 { foe: Foe, n: u32 }\nfn eat(move f: Foe) -> f32 { f.hp }\nfn load(p: str) -> Result<u32, str> { if p.is_empty() { .Err("none") } else { .Ok(3) } }\n`
const put = body => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'package.blood'), `Package {\n    name: "${G}"\n    entry: "${G}.main"\n    deps: []\n}\n`); writeFileSync(join(dir, `${G}.blood`), HEAD + body) }
const asked = async body => { put(body); try { await check(ctx, G); return '' } catch (e) { assert.ok(e.refusal, e.stack); return e.message } }
// [what stands there, the line that is wrong, what the answer writes instead]
const HABITS = [
  ['fn a(mut b: Box2) -> f32 {\n    LINE\n    hp + b.foe.hp\n}\n', 'let hp = eat(move b.foe)', 'let hp = eat(b.foe.clone())'],
  ['fn b(xs: [f32]) -> f32 {\n    LINE\n    while at + 1 < xs.len() { at += 1 }\n    xs[at]\n}\n', 'let at = 0', 'let at: u64 = 0'],
  ['fn c(xs: [f32]) {\n    LINE\n    for i in 0..3u64 { most += 1.5 }\n}\n', 'let most = 0', 'let most: f32 = 0.0'],
  ['fn listed(xs: Vec<u32>) -> Vec<u32> {\n    LINE\n    b\n}\n', 'let b: Vec<u32> = [for x in xs { x * 2 }]', 'let b: Vec<u32> = [x * 2 for x in xs]'],
  ['fn d(mut l: Vec<Foe>, i: u64) {\n    LINE\n    l.clear()\n}\n', 'l.remove(i)', 'let _ = try l.remove(i)'],
  ['fn e(mut l: Vec<Foe>, i: u64) -> f32 {\n    let sum: f32 = 0.0\n    LINE\n    sum\n}\n', 'if i < l.len() { l.remove(i) }', 'if i < l.len() { let _ = try l.remove(i) }'],
  ['fn f(mut l: Vec<Foe>, i: u64) {\n    LINE\n    l.push(foe)\n}\n', 'let foe = l.remove(i)', 'let .Ok(foe) = try l.remove(i) else { return }'],
  ['fn g(t: str) -> u32 {\n    LINE\n    n\n}\n', 'let n = load(t) ?? 0', 'let n = load(t).ok() ?? 0'],
  ['fn h(mut l: Vec<Foe>) {\n    LINE\n    l.reverse()\n}\n', 'l.sort_by({ a, b => a.hp.total_cmp(b.hp) })', 'l.sort_by({ a, b => if a.hp < b.hp { .Less } else if a.hp > b.hp { .Greater } else { .Equal } })'],
  ['fn i(mut l: Vec<f32>) {\n    LINE\n    l.reverse()\n}\n', 'l.sort_by({ a, b => b.partial_cmp(a).unwrap() })', 'l.sort_by({ a, b => if b < a { .Less } else if b > a { .Greater } else { .Equal } })']
]
test('each habit is answered with the line put right, once and without the general advice', async () => {
  const said = await asked(HABITS.map(([body, bad]) => body.replace('LINE', bad)).join('')), all = [...said.matchAll(/ write it like this: (.*)/g)].map(m => m[1])
  // The compiler stops at its first stage with faults: what only a later stage sees is asked for by itself.
  for (const [body, bad, good] of HABITS) { const own = all.includes(good) ? said : await asked(body.replace('LINE', bad)); assert.ok(own.includes(` write it like this: ${good}\n`) || own.endsWith(` write it like this: ${good}`), `${bad} is answered with\n${own}`); assert.doesNotMatch(own, /^ {4}fix: /m) }
})
test('the compiler takes every line that is written instead', async () => { assert.equal(await asked(HABITS.map(([body, , good]) => body.replace('LINE', good)).join('') + 'fn p(mut list: Vec<u32>, i: u64) -> u32 { let .Ok(x) = try list.remove(i) else { return 0 }\n x }\nfn q(mut list: Vec<u32>, i: u64) { let _ = try list.remove(i) }\n'), '') })
test('where it is not certain, two short lines say how', async () => {
  const said = await asked('fn a() -> f32 {\n    let x = 0\n    2.0\n}\nfn c(mut l: Vec<u32>) -> u32 { l.remove(0) }\n')
  assert.match(said, /write it like this: let x: u64 = 0\n +or: let x: f32 = 0\.0/); assert.match(said, /write it like this: let _ = try list\.remove\(i\)\n +or: let \.Ok\(x\) = try list\.remove\(i\) else \{ return \}/)
})
test('what only looks is not put back, and what a call reads beside the thing it changes goes into a `let`', async () => {
  const HEAD = 'pub struct Ear { n: f32 }\npub struct Two { ear: Ear, foe: Foe }\nfn Ear.hear(mut e: Ear, f: |u32| -> f32) { e.n = f(1) }\n', put = (...l) => HEAD + `fn r(mut t: Two) {\n    ${l.join('\n    ')}\n}\n`
  const back = await asked(put('let w = t.foe', 't.ear.hear({ n => n.to_f32() + w.hp })', 't.foe = w')); assert.match(back, /^1 error\n/); assert.match(back, /live_view[\s\S]*leave this line out: `let w = t\.foe` only looks, `t\.foe` was never taken out/)
  assert.equal(await asked(put('let w = t.foe', 't.ear.hear({ n => n.to_f32() + w.hp })')), '')
  const both = await asked(put('t.ear.hear({ n => n.to_f32() + t.foe.hp })')), good = /write it like this: (.*)\n +(.*)/.exec(both); assert.ok(good, both); assert.equal(await asked(put(good[1], good[2])), '')
  const one = await asked(HEAD + 'fn r(mut t: Two) { t.ear.hear({ n => n.to_f32() + t.foe.hp }) }\n'), line = /write it like this: (.*)/.exec(one); assert.ok(line, one); assert.equal(await asked(HEAD + line[1] + '\n'), '')
})
test('a constant list gets its length', async () => {
  const say = await asked('const NAMES: [str] = ["a, b", "c"]\nfn n() -> u64 { NAMES.len() }\n'), line = /write it like this: (.*)/.exec(say); assert.equal(line?.[1], 'const NAMES: [str; 2] = ["a, b", "c"]', say)
  assert.equal(await asked(line[1] + '\nfn n() -> u64 { NAMES.len() }\n'), '')
})
test('a direction made 1 long is called by the name that others use', () => {
  const src = 'let want = to.sub(b.pos).normalize().scale(14.0)', want = ['let want = to.sub(b.pos).normalize_or_zero().scale(14.0)']
  assert.deepEqual(habit('dot_call', 'normalize', '', src, '', 1), want); assert.deepEqual(habit('unbound', 'no method `.normalized` on `math.Vec3`', '', src.replace('ize()', 'ized()'), '', 1), want)
  assert.equal(habit('dot_call', 'normal', '', 'a.normal()', '', 1), undefined)
})
