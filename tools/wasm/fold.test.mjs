// node --test tools/wasm/fold.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fold, check } from './fold.mjs'

const leb = n => { const o = []; do { o.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128) } while (n); return o }, list = a => [...leb(a.length), ...a.flat()], text = s => [...leb(s.length), ...Buffer.from(s)], part = (id, body) => [id, ...leb(body.length), ...body]
const I = 0x7f, get = n => [0x20, n], int = n => [0x41, n], call = n => [0x10, ...leb(n)], ADD = 0x6a
/** A module of functions [type, instructions]; type 0 takes and gives a number, type 1 gives one, type 2 does nothing. Function 0 is `env.told`, which hands on a number. */
const made = ({ code, exports = {}, table = [], start, names }) => Buffer.from([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0,
  ...part(1, list([[0x60, 1, I, 1, I], [0x60, 0, 1, I], [0x60, 0, 0]])), ...part(2, list([[...text('env'), ...text('told'), 0, 0]])), ...part(3, list(code.map(([t]) => [t]))), ...part(4, list([[0x70, 0, table.length]])), ...part(5, list([[0, 1]])),
  ...part(7, list([[...text('table'), 1, 0], ...Object.entries(exports).map(([n, k]) => [...text(n), 0, ...leb(k)])])), ...(start === undefined ? [] : part(8, leb(start))), ...part(9, list(table.length ? [[0, 0x41, 0, 0x0b, ...list(table.map(leb))]] : [])),
  ...part(10, list(code.map(([, c]) => { const b = [0, ...c.flat(), 0x0b]; return [...leb(b.length), ...b] }))), ...(names ? part(0, [...text('name'), ...part(1, list(names.map((n, k) => [...leb(k), ...text(n)])))]) : [])])
const run = b => { const told = []; const e = new WebAssembly.Instance(new WebAssembly.Module(b), { env: { told: n => (told.push(n), n) } }).exports; return { ...e, told } }
const count = b => WebAssembly.Module.customSections(new WebAssembly.Module(b), 'name').map(s => Buffer.from(s).toString('latin1'))[0]
const both = m => { const was = made(m), r = fold(was); check(was, r.wasm, r.now, r.goes); return { was, ...r, old: run(was), fresh: run(r.wasm) } }

const plus = n => [0, [get(0), int(n), ADD]]
test('equal functions become one, and so do those that differ only in which equal ones they call', () => {
  const r = both({ code: [plus(1), plus(1), plus(2), [0, [get(0), call(1)]], [0, [get(0), call(2)]], [0, [get(0), call(3)]], [0, [get(0), call(4), call(5), call(6)]]], exports: { go: 7 } })
  assert.equal(r.dropped, 2)
  assert.equal(r.old.go(10), 14); assert.equal(r.fresh.go(10), 14)
})
test('two rings that call themselves are one, and a type of its own keeps a function apart', () => {
  const ring = other => [0, [get(0), 0x45, 0x04, I, int(7), 0x05, get(0), int(1), 0x6b, call(other), 0x0b]]
  const r = both({ code: [ring(2), ring(1), ring(4), ring(3), [1, [int(5)]], [2, [int(5), 0x1a]], [1, [int(5)]]], exports: { a: 1, b: 3, c: 5, d: 7 } })
  assert.equal(r.fresh.a(9), 7); assert.equal(r.fresh.b(4), 7); assert.equal(r.fresh.c() + r.fresh.d(), 10)
})
test('every pointer stays itself: places in the table do not move or merge, and what stands there does the same', () => {
  const r = both({ code: [plus(3), plus(3), plus(4)], table: [1, 2, 3, 0, 2] })
  assert.equal(r.dropped, 1); assert.equal(r.fresh.table.length, 5)
  for (let i = 0; i < 5; i++) assert.equal(r.fresh.table.get(i)(20), r.old.table.get(i)(20))
})
test('functions that the page calls are never dropped, not even equal ones', () => {
  const r = both({ code: [plus(1), plus(1), plus(1)], exports: { a: 1, b: 2 } })
  assert.equal(r.dropped, 1); assert.notEqual(r.fresh.a, r.fresh.b); assert.equal(r.fresh.b(1), 2)
})
test('what runs at the start still does, and imports keep their numbers', () => {
  const r = both({ code: [plus(1), plus(1), [2, [int(9), call(2), call(0), 0x1a]]], start: 3 })
  assert.deepEqual(r.fresh.told, [10]); assert.deepEqual(r.old.told, [10])
})
test('the function most places call gets a number of one byte', () => {
  const many = Array.from({ length: 200 }, (_, k) => [0, [get(0), int(k % 60), ADD, int(k >> 6), ADD, call(201), call(201)]])
  const r = both({ code: [...many, [0, [get(0), int(63), 0x73]]], exports: { go: 5 } })
  assert.ok(r.now(201) < 128); assert.equal(r.fresh.go(3), r.old.go(3)); assert.ok(r.wasm.length < r.was.length)
})
test('one that stands for others bears all their names, its own first', () => {
  const r = both({ code: [plus(1), plus(1), plus(2), ...Array(5).fill(plus(1))], exports: { b: 2 }, names: ['told', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] }), n = count(r.wasm)
  assert.match(n, /b = a = d = e = 3 more/); assert.match(n, /\x01c/)
})
test('a trap in a folded function names all it may have been', () => {
  const r = both({ code: [[2, [0x00]], [2, [0x00]], [2, [call(2)]]], exports: { go: 3 }, names: ['told', 'first', 'second', 'go'] })
  try { r.fresh.go(); assert.fail('no trap') } catch (e) { assert.match(e.stack, /first = second/) }
})
test('any difference between old and new is found', () => {
  const was = made({ code: [plus(1), plus(1), plus(2), [0, [get(0), call(1), call(3)]]], table: [1, 2, 3], exports: { go: 4 } }), { wasm, now, goes } = fold(was)
  let found = 0, whole = 0
  for (let i = 8; i < wasm.length; i++) for (const by of [1, 2, 0x7f]) { const bad = Buffer.from(wasm); bad[i] ^= by; try { check(was, bad, now, goes); whole++ } catch { found++ } }
  assert.equal(whole, 0); assert.equal(found, (wasm.length - 8) * 3)
  assert.throws(() => check(was, wasm, n => n, n => n), /fold: /)
})
test('an instruction or a table it does not know ends the build', () => {
  const odd = made({ code: [[2, [0xfd, 0xff, 0x7f]]] }); assert.throws(() => fold(odd), /instruction fd/)
  assert.throws(() => fold(made({ code: [[2, [0x1d]]] })), /instruction 1d/); assert.throws(() => fold(Buffer.from('not a module at all')), /no module/)
  assert.throws(() => both({ code: [[2, [0x20]]] }), /no valid module/)
})
