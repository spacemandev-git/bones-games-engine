// The page of a game on a real phone, without one: what the server gives and hears, how a wait ends, and the connections through a cable.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import { request } from 'node:http'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { differ, dressed, serve, until, wait } from '../phone-web.mjs'
import { ROOT, sleep } from '../core.mjs'

const PAGE = `<!doctype html><meta charset="utf-8"><title>x</title><script>const url='./game.wasm?v=0123456789ab';import('./host.js?v=0123456789ab')</script>`
const HOST = 'const plat = { asset_time: () => -1,\nfile_time: () => -1 }\n'
async function site(f) {
  const d = mkdtempSync(join(tmpdir(), 'bones-test-')); mkdirSync(join(d, 'deep')); for (const [n, t] of [['index.html', PAGE], ['host.js', HOST], ['game.wasm', 'wasm'], ['deep/a.scene', 'one']]) writeFileSync(join(d, n), t)
  const said = [], s = await serve({ game: 'g', dir: d, say: t => said.push(t) }), get = (path, o = {}) => new Promise((ok, no) => { const q = request({ host: '127.0.0.1', port: s.srv.address().port, path, ...o, headers: { host: 'localhost:8126', ...o.headers } }, r => { let b = ''; r.setEncoding('utf8').on('data', x => { b += x; o.each?.(b) }).on('end', () => ok({ code: r.statusCode, body: b, head: r.headers })) }); q.on('error', no); q.end(o.body); o.took?.(q) })
  try { await f({ s, d, get, said }) } finally { s.srv.closeAllConnections(); s.srv.close(); rmSync(d, { recursive: true, force: true }) }
}
test('the real page and host take what listens in them', () => {
  const web = f => readFileSync(join(ROOT, 'engine/rhi/web', f)), p = dressed('index.html', web('index.html'), 3).toString(), h = dressed('host.js', web('host.js'), 3).toString(); assert.match(p, /<meta charset="utf-8"><script>self\.bonesLoad=3;/); assert.equal(h.split('self.bonesNew?.[str(p, n)]').length, 3)
  assert.equal(h.split('\n').length, web('host.js').toString().split('\n').length); assert.throws(() => dressed('host.js', 'nothing', 1), /times of files/); assert.throws(() => dressed('index.html', '<p>', 1), /no place/)
})
test('a page is given away under its game alone, new at each opening, and a file only when it changed', () => site(async ({ s, d, get }) => {
  const p = await get('/g/?BONES_X=1'); assert.equal(p.code, 200); assert.equal(p.head['cross-origin-opener-policy'], 'same-origin'); assert.ok(!/\?v=/.test(p.body)); assert.equal(s.state(0).load, 1)
  const f = await get('/g/deep/a.scene'); assert.equal(f.body, 'one'); assert.equal((await get('/g/deep/a.scene', { headers: { 'if-none-match': f.head.etag } })).code, 304); writeFileSync(join(d, 'deep/a.scene'), 'other'); assert.equal((await get('/g/deep/a.scene', { headers: { 'if-none-match': f.head.etag } })).body, 'other')
  assert.equal((await get('/g/deep/a.scene', { headers: { range: 'bytes=1-2' } })).body, 'th'); for (const path of ['/', '/other/', '/g/../secret', '/g/%2e%2e/secret', '/g/nothing']) assert.equal((await get(path)).code, 404, path)
  assert.equal((await get('/g/', { headers: { host: 'evil.example' } })).code, 404)
}))
test('what the page says is kept by its opening, and it hears of new files and of a new page', () => site(async ({ s, get, said }) => {
  const page = await get('/g/'), of = /bonesOf='(\w+)'/.exec(page.body)[1]; let heard = '', gone; const news = get('/bones/news?load=1&of=' + of, { each: b => { heard = b }, took: q => { gone = () => q.destroy() } }); news.catch(() => {}); for (let i = 0; i < 100 && !s.state(0).seen; i++) await sleep(10); assert.ok(s.state(0).seen)
  await get('/bones/said', { method: 'POST', body: JSON.stringify({ load: 1, said: [['log', 12, 'hello'], ['fault', 13, 'bad\nthere']], now: 13 }) }); const l = s.state(1).said; assert.deepEqual(l.map(([n, k, , t]) => [n, k, t]), [[1, 'log', 'hello'], [1, 'fault', 'bad\nthere']]); assert.deepEqual(said.map(x => x.replace(/^\+\d+/, '+')), ['+ms log hello', '+ms page error: bad', '  there'])
  // A worker whose clock began long ago stands in one line with the page.
  await get('/bones/said', { method: 'POST', body: JSON.stringify({ load: 0, said: [['log', 3014694, 'taken over']], now: 3014700 }) }); const [, , ms] = s.state(1).said[2]; assert.ok(ms >= l[1][2] - 6 && ms < 60000, String(ms))
  await get('/g/deep/a.scene'); s.order({ files: ['deep/a.scene'] }); assert.deepEqual(s.state(0).asked, []); await get('/g/deep/a.scene'); assert.deepEqual(s.state(0).asked, ['deep/a.scene']); s.order({ again: true, note: { x: 1 } }); await sleep(30); assert.match(heard, /event: files\ndata: \{"deep\/a\.scene":\d+\}/); assert.match(heard, /event: again/); assert.equal(s.state(0).stands, false);
  // Off the line for a while it has missed nothing.
  let later = ''; get('/bones/news?load=1&of=' + of, { each: b => { later = b }, took: q => { setTimeout(() => q.destroy(), 200) } }).catch(() => {}); for (let i = 0; i < 100 && !/again/.test(later); i++) await sleep(10); assert.match(later, /event: files\ndata: \{"deep\/a\.scene":\d+\}[^]*event: again/); assert.deepEqual(s.state(0).note, { x: 1 })
  gone(); for (let i = 0; i < 100 && s.state(0).seen; i++) await sleep(10); await sleep(5); assert.ok(s.state(0).gone > 0)
}))
test('a wait ends with the first picture, with the faults of a page that cannot, and with a page that is gone', async () => {
  const base = { load: 2, seen: true, gone: 0, lines: 0, said: [] }, heard = []; let n = 0
  const ok = await until(async () => ({ ...base, said: ++n < 3 ? [[1, 'fault', 1, 'old']] : [[2, 'log', 5, 'loads'], [2, 'first', 900, '800x400']] }), 2, { tick: 1, heard: x => heard.push(x[3]) }); assert.equal(ok.first[2], 900); assert.deepEqual(ok.faults, []); assert.deepEqual(heard, ['loads'])
  await assert.rejects(until(async () => ({ ...base, gone: 15000 }), 2, { tick: 1 }), /page is gone/);
  // One that is gone before the new one has come is the old one, and a line that is lost for some seconds is no end.
  n = 0; assert.ok((await until(async () => ++n < 3 ? { ...base, load: 1, gone: 15000 } : { ...base, gone: 9000, said: n < 6 ? [] : [[2, 'first', 900, '800x400']] }, 2, { tick: 1 })).first); await assert.rejects(until(async () => base, 2, { tick: 1, most: 20 }), /showed nothing/); await assert.rejects(until(async () => base, 2, { signal: AbortSignal.abort() }), /cancelled/)
})
test('connections through a cable wait with their secret, and each that is taken is followed by another', () => site(async ({ s }) => {
  const phone = [], here = net.createServer(c => { c.on('error', () => {}); let t = ''; c.on('data', b => { t += b; if (/^secret\n/.test(t)) { t = t.slice(7); if (!c.known) phone.push(c); c.known = true } c.got = t }) }).listen(0, '127.0.0.1'); await new Promise(ok => here.once('listening', ok)); let over = false
  const done = wait(s.srv, 'U', 1, 'secret', { idle: 2, over: () => over, call: async () => new Promise(ok => { const c = net.connect(here.address().port, '127.0.0.1', () => ok(c)) }) }), have = async n => { for (let i = 0; i < 200 && phone.length < n; i++) await sleep(10); return phone.length }
  try { assert.equal(await have(2), 2); await sleep(80); assert.equal(phone.length, 2); phone[0].write('GET /g/deep/a.scene HTTP/1.1\r\nhost: localhost:8126\r\n\r\n'); assert.equal(await have(3), 3); for (let i = 0; i < 100 && !/one$/.test(phone[0].got ?? ''); i++) await sleep(10); assert.match(phone[0].got, /200 OK[\s\S]*one$/) } finally { over = true; await done; for (const c of phone) c.destroy(); here.close() }
}))
test('a page tells whether it is seen, whether it stands, and an older tab is emptied', () => site(async ({ s, get }) => {
  const of = /bonesOf='(\w+)'/.exec((await get('/g/')).body)[1], line = (load, stamp = of) => { const l = { heard: '' }; get(`/bones/news?load=${load}&of=${stamp}`, { each: b => { l.heard = b }, took: q => { l.end = () => q.destroy() } }).catch(() => {}); return l }, until_ = async f => { for (let i = 0; i < 100 && !f(); i++) await sleep(10); assert.ok(f(), String(f)) }, say = (...said) => get('/bones/said', { method: 'POST', body: JSON.stringify({ load: s.state(0).load, said }) })
  const one = line(1); await until_(() => s.state(0).seen); assert.equal(s.state(0).front, null); await say(['front', 1, 'visible'], ['first', 2, '8x4']); assert.deepEqual([s.state(0).front, s.state(0).stands, s.state(0).said.length], [true, true, 1])
  s.order({ look: true }); assert.equal(s.state(0).front, null); await until_(() => /event: look/.test(one.heard)); await say(['front', 3, 'hidden']); assert.equal(s.state(0).front, false); await say(['fault', 4, 'bad']); assert.equal(s.state(0).stands, false)
  const old = line(1, 'another'); await until_(() => /event: over/.test(old.heard)); assert.ok(!/event: over/.test(one.heard)); await get('/g/'); const two = line(2); await until_(() => /event: over/.test(one.heard)); assert.ok(!/event: over/.test(two.heard)); s.order({ over: true }); await until_(() => /event: over/.test(two.heard)); for (const l of [one, two, old]) l.end()
}))
test('what an edit changed in a build', () => assert.deepEqual(differ({ a: '1', b: '2', 'index.html': '1' }, { a: '1', b: '3', c: '4', 'index.html': '2' }), ['b', 'c']))
