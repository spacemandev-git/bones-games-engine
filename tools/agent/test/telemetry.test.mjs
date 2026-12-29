// node --test tools/agent/test/telemetry.test.mjs: what games tell is taken on this machine alone, checked, said in words and summed up rightly, also from the files of a Collector. No game is built.
import { test } from 'node:test'; import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { spawn, spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
import { ROOT, Session, alive, sleep } from '../core.mjs'; import { Link, Runs, start } from '../link.mjs'; import { closed, tellOption } from '../tell.mjs'; import { Spread, Sum, faults, report, words } from '../telemetry.mjs'; import { receive } from '../../telemetry.mjs'; import { named } from '../../web-settings.mjs'; import { installed } from '../../browser.mjs'
import { game } from './letters.mjs'

const summed = (...letters) => { const s = new Sum(); for (const [p, x] of letters) { assert.deepEqual(faults(p, x), []); s.take(p, x) } return s }, one = s => { const l = s.results(); assert.equal(l.length, 1); return l[0] }
const folder = f => async () => { const d = mkdtempSync(join(tmpdir(), 'bones-tell-')); try { await f(d) } finally { rmSync(d, { recursive: true, force: true }) } }, bones = (...a) => spawnSync(process.execPath, [join(ROOT, 'tools/bones'), ...a], { encoding: 'utf8' })

test('starts, their ages, rounds, the game\'s own events and numbers, and where it broke off', () => {
  const a = game('town', { run: 'a', version: '1.2', card: 'nvidia rtx 50' }), b = game('town', { run: 'b', version: '1.2', os: 'web', card: 'intel uhd' }), c = game('town', { run: 'c', version: '1.3', os: 'web', card: 'intel uhd' })
  const s = summed(a.logs(['session.start', { since: 'day' }], ['bones.round', { name: 'daily' }], ['died', { level: 3, by: 'big wolf' }], ['died', { level: 3, by: 'fox' }], ['bones.round_over', { won: false, seconds: 40.5 }], ['bones.round', { name: 'daily' }], ['bones.round_over', { won: true, seconds: 60 }]),
    a.metrics({ sum: ['coins', 5] }, { sum: ['coins', 7] }, { spread: ['boss_fight', [10, 20], [1, 2, 1], 5, 30] }, { gauge: ['gold', 120] }, { spread: ['bones.start', [500, 1000], [0, 1, 0], 800, 800] }),
    b.logs(['session.start', { since: 'later' }], ['app.crash', { after: 12 }], ['bones.round', { name: 'free' }], ['save_failed', { why: 'full' }, 17]), b.logs(['bones.lost', { kind: 'events', count: 3 }]), c.logs(['session.start', { since: 'later' }]), c.traces(['load_level', 250, { level: 3 }], ['load_level', 750, { level: 4 }])), r = one(s)
  assert.equal(r.starts, 3); assert.deepEqual(r.since, { later: 2, day: 1 }); assert.deepEqual(r.versions, { 1.2: 2, 1.3: 1 }); assert.deepEqual(r.systems, { web: 2, windows: 1 })
  assert.deepEqual([r.rounds.began, r.rounds.won, r.rounds.lost, r.rounds.names], [3, 1, 1, { daily: 2, free: 1 }]); assert.deepEqual([r.broke_off.times, r.broke_off.after], [1, [12]]); assert.deepEqual(r.left_out, { events: 3 })
  assert.deepEqual(r.events.find(e => e.name === 'died'), { name: 'died', times: 2, errors: 0, facts: { level: [[3, 2]], by: [['big wolf', 1], ['fox', 1]] } }); assert.equal(r.numbers.find(n => n.name === 'coins').total, 12); assert.equal(r.spans[0].ms.half, 250)
  const t = report(s); for (const line of ['town: 3 starts, 2026-12-20, versions 1.2 (2), 1.3 (1)', 'starts      first day 1, later 2', 'systems     web 2, windows 1', 'rounds      3 began (daily (2), free (1)), 1 won, 1 lost, 1 not played to the end; half took under 40.5 s, 95 % under 60 s', 'broke off   1 time in 3 starts, after 12 minutes',
    'events      died 2 times; level: 3 (2); by: big wolf (1), fox (1)', '            save_failed 1 time, an error; why: full (1)', 'numbers     coins 12, 4 a start', '            gold: at the end 120, most 120', 'left out    events 3: too much waited, or nobody took it']) assert.ok(t.split('\n').includes(line), `${line}\nis not in\n${t}`)
})
test('how it runs stands for each system and card: picture times, and stops for an hour of play', () => {
  const fast = game('town', { run: 'a', card: 'nvidia rtx 50' }), slow = game('town', { run: 'b', os: 'web', card: 'intel uhd' }), n = 216000 // an hour at 60 a second
  const s = summed(fast.metrics({ spread: ['bones.frame', [10, 20, 40], [0, n, 0, 0], 16, 17, n * 50 / 3] }), slow.metrics({ spread: ['bones.frame', [10, 20, 40], [0, 0, n / 2, 0], 30, 36, n / 2 * 100 / 3] }), slow.logs(['app.jank', { 'app.jank.frame_count': 6, 'app.jank.period': 60, 'app.jank.threshold': 0.1 }], ['app.jank', { 'app.jank.frame_count': 30, 'app.jank.period': 60, 'app.jank.threshold': 0.034 }])), [a, b] = ['nvidia', 'intel'].map(w => one(s).speed.by.find(g => g.group.includes(w)))
  assert.ok(a.frame.half >= 16 && a.frame.p95 <= 17 && b.frame.half >= 30 && b.frame.p95 <= 36, JSON.stringify([a.frame, b.frame])); assert.ok(Math.abs(a.hours - 1) < 1e-9 && Math.abs(b.hours - 1) < 1e-9); assert.deepEqual([a.stops, b.stops], [{}, { 0.1: 6, 0.034: 30 }])
  const t = report(s); assert.match(t, /stops over 34 ms an hour +stops over 100 ms an hour$/m); assert.match(t, /^ {2}web, intel uhd +1 +[\d.]+ \/ [\d.]+ +30 +6$/m); assert.match(t, /^ {2}windows, nvidia rtx 50 .* 0 +0$/m)
})
test('a letter that comes twice counts once, and two things that look the same count twice', () => {
  const a = game('town', { run: 'a' }), l = a.logs(['died', { level: 1 }], ['died', { level: 1 }]), m = a.metrics({ sum: ['coins', 5] }, { spread: ['boss', [10], [2, 1], 1, 20] }), t = a.traces(['load', 20]), r = one(summed(l, m, t, l, m, t))
  assert.equal(r.events[0].times, 2); assert.equal(r.numbers.find(n => n.name === 'coins').total, 5); assert.equal(r.numbers.find(n => n.name === 'boss').spread.count, 3); assert.equal(r.spans[0].ms.count, 1); assert.equal(r.twice, 5)
})
test('sums of a server run on: the last word of each run counts, whatever the order of the letters, and zones stand apart', () => {
  const a = game('world', { run: 'a', os: 'linux', zone: 'north' }), b = game('world', { run: 'b', os: 'linux', zone: 'south' }), later = game('world', { run: 'a2', os: 'linux', zone: 'north' })
  const r = one(summed(a.metrics({ total: ['realm.sent', 900], at: 3 }), a.metrics({ total: ['realm.sent', 100], at: 1 }), later.metrics({ total: ['realm.sent', 50], at: 9 }), b.metrics({ total: ['realm.sent', 7], at: 1 }, { run: ['realm.tick', [1, 5], [10, 0, 0], 0.2, 0.9], at: 1 }), b.metrics({ run: ['realm.tick', [1, 5], [20, 1, 0], 0.2, 3], at: 2 }))), by = k => Object.fromEntries(r.numbers.filter(n => n.name === k).map(n => [n.of, n.total ?? n.spread.count]))
  assert.ok(r.server); assert.deepEqual(by('realm.sent'), { 'zone north': 950, 'zone south': 7 }); assert.deepEqual(by('realm.tick'), { 'zone south': 21 })
})
test('a spread is as exact as its buckets, and joins others with other bounds', () => {
  const s = new Spread().add({ count: '100', sum: 5000, min: 0, max: 100, explicitBounds: [50], bucketCounts: ['50', '50'] }); assert.equal(s.at(0.5), 50); assert.equal(s.at(0.95), 95); s.add({ count: '100', sum: 100, min: 1, max: 1, explicitBounds: [10, 20], bucketCounts: ['100', '0', '0'] }); assert.ok(s.at(0.5) >= 1 && s.at(0.5) < 1.1, String(s.at(0.5))); assert.equal(s.max, 100)
  const x = new Spread(); for (const n of [3, 1, 2]) x.one(n); assert.deepEqual([x.at(0.5), x.at(0.95), x.at(0)], [2, 3, 1]); assert.ok(Number.isNaN(new Spread().at(0.5)))
})
test('a letter that a Collector would misread is told by what is wrong with it', () => {
  const a = game('town', { run: 'a' }), break_ = ([p, x], f) => { const y = structuredClone(x); f(y); return faults(p, y).join('; ') }, m = a.metrics({ spread: ['boss', [10], [2, 1], 1, 20] }), h = y => y.resourceMetrics[0].scopeMetrics[0].metrics[0].histogram
  assert.match(break_(m, y => { h(y).dataPoints[0].count = 3 }), /count of boss is no whole number written as text/); assert.match(break_(m, y => { h(y).dataPoints[0].bucketCounts.pop() }), /1 buckets for 1 bounds/); assert.match(break_(m, y => { h(y).dataPoints[0].bucketCounts[0] = '9' }), /are not its count/); assert.match(break_(m, y => { delete h(y).aggregationTemporality }), /whether it runs on/)
  assert.match(break_(a.traces(['load', 2]), y => { y.resourceSpans[0].scopeSpans[0].spans[0].traceId = 'abc=' }), /traceId is no id of 32 letters/); assert.match(break_(a.logs(['x', {}]), y => { y.resourceLogs[0].resource.attributes[0].value = {} }), /a fact without name or value/); assert.deepEqual(faults('/v1/logs', {}), ['no resourceLogs'])
})
test('the receiver answers as a Collector does, says it in words, and takes nothing from pages of others', async () => {
  const said = [], at = await receive({ port: 0, fail: 1, retry: 7, say: l => said.push(...l) }), a = game('town', { run: 'a' }), post = (x, more = {}, path = '/v1/logs') => fetch(at.url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...more }, body: JSON.stringify(x) }), [, l] = a.logs(['died', { level: 3, by: 'fox' }])
  try {
    assert.match(at.url, /^http:\/\/127\.0\.0\.1:\d+$/); const first = await post(l, { origin: 'http://127.0.0.1:8080' }); assert.deepEqual([first.status, first.headers.get('retry-after'), first.headers.get('access-control-expose-headers')], [503, '7', 'Retry-After'])
    const ok = await post(l, { origin: 'http://localhost:8080' }); assert.deepEqual([ok.status, await ok.text(), ok.headers.get('access-control-allow-origin')], [200, '{}', 'http://localhost:8080']); assert.match(said.at(-1), /^\d\d:\d\d:\d\d\.\d{3} {2}died level=3 by=fox$/)
    const asks = await fetch(at.url + '/v1/logs', { method: 'OPTIONS', headers: { origin: 'http://127.0.0.1:1' } }); assert.deepEqual([asks.status, asks.headers.get('access-control-allow-headers')], [204, 'content-type'])
    const other = await post(l, { origin: 'https://stranger.example.org' }); assert.deepEqual([other.status, other.headers.get('access-control-allow-origin')], [403, null]); assert.equal((await post({}, {}, '/v1/other')).status, 404); assert.equal((await post({})).status, 400); assert.match(said.at(-1), /WRONG {2}\/v1\/logs: no resourceLogs/); assert.equal(at.letters, 1)
  } finally { at.close() }
})
test('numbers and spans in words', () => {
  const a = game('town', { run: 'a' }), of = l => words(...l).map(t => t.replace(/^\S*\s+/, '')); assert.deepEqual(of(a.metrics({ sum: ['coins', 5] }, { gauge: ['gold', 1.5] }, { total: ['realm.sent', 9] }, { spread: ['boss', [10], [2, 0], 4, 4] })), ['coins +5', 'gold now 1.5', 'realm.sent so far 9', 'boss 2 times: half under 4, 95 % under 4, most 4']); assert.deepEqual(of(a.traces(['load', 12.5, { level: 2 }])), ['load took 12.5 ms level=2'])
})
test('it writes to a file while the game lives, and ends with it', folder(async d => {
  const life = spawn(process.execPath, ['-e', 'process.stdin.resume(); process.stdin.on("end", () => process.exit())'], { stdio: ['pipe', 'ignore', 'ignore'] }), file = join(d, 'out.jsonl'), p = spawn(process.execPath, [join(ROOT, 'tools/telemetry.mjs'), '0', '--file', file, '--with']), over = new Promise(ok => p.on('exit', ok)), url = await new Promise(ok => p.stdout.once('data', t => ok(String(t).trim())))
  try {
    p.stdin.write(`${life.pid}\n`); const a = game('town', { run: 'a' }); for (const [path, x] of [a.logs(['died', { level: 3 }]), a.metrics({ sum: ['coins', 5] })]) assert.equal((await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x, null, 2) })).status, 200)
    assert.equal(readFileSync(file, 'utf8').trim().split('\n').length, 2, 'a letter is a line, however it was written'); assert.ok(alive(p.pid)); life.stdin.end(); assert.equal(await over, 0)
    const r = bones('telemetry', 'read', file); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /^town: 1 start, [\s\S]*^events +died 1 time; level: 3 \(1\)$[\s\S]*^numbers +coins 5, 5 a start$/m); const j = JSON.parse(bones('telemetry', 'read', file, '--json').stdout); assert.equal(j.letters, 2); assert.equal(j.games[0].name, 'town')
  } finally { life.kill(); p.kill() }
}))
test('a line cut off is told and the others count; a packed file and a missing one are refused in words', folder(async d => {
  const a = game('town', { run: 'a' }), f = join(d, 'cut.jsonl'), l = JSON.stringify(a.logs(['died', {}])[1]); writeFileSync(f, `${l}\n${l.slice(0, 40)}`); const r = bones('telemetry', 'read', f); assert.match(r.stdout, /died 1 time\n[\s\S]*not read: 1 line: no whole JSON/)
  writeFileSync(join(d, 'z'), Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0, 1, 2, 10, 3])); const z = bones('telemetry', 'read', join(d, 'z')); assert.equal(z.status, 1); assert.match(z.stderr, /packed or no text/); assert.match(bones('telemetry', 'read', join(d, 'none')).stderr, /there is no file/); assert.match(bones('telemetry', 'sum').stderr, /no word "sum"/)
}))
test('no link can switch it on, and it is no --env', () => { assert.throws(() => named('web_settings: ["BONES_TELL"]'), /a link may not say BONES_TELL/); const r = bones('run', 'agent_demo', '--env', 'BONES_TELL=http://127.0.0.1:1'); assert.equal(r.status, 1); assert.match(r.stderr, /BONES_TELL is set by the tools/) })
// A program that stands in for a game: it sends one letter to where BONES_TELL says, and goes on until it is told to end or, with `short`, ends by itself.
const stand = short => { const a = game('town', { run: 'a' }), [path, x] = a.logs(['died', { level: 3 }]); return `fetch(process.env.BONES_TELL + ${JSON.stringify(path)}, { method: 'POST', headers: { 'content-type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(x))} }).then(r => { ${short ? 'process.exit(0)' : 'setInterval(() => {}, 1000)'} })` }
const ran = async (short, tell, more = {}, then = () => {}) => {
  const session = new Session(`test-tell-${process.pid}`), said = [], ops = { run: { args: {}, run: async (ctx, a) => { const p = start(ctx.session, a.game, { exe: process.execPath, args: ['-e', stand(short)], plain: true, env: { BONES_TELL: ctx.tell } }); Runs.keep(ctx.session, p.r); return { text: `${p.r.id} is running` } } } }; tellOption(ops)
  try { const r = await ops.run.run({ session, signal: AbortSignal.timeout(20000), say: t => said.push(t), ...more }, { game: 'agent_demo', tell }), left = Runs.list(session); await then(left); return { said, ...r, left } } finally { for (const r of Runs.list(session)) Runs.stop(session, r); rmSync(session.dir, { recursive: true, force: true }) }
}, nix = { skip: process.platform === 'win32' }
test('--tell stays in front, says what comes, and ends with the game, or ends the game when it is ended itself', nix, async () => {
  const r = await ran(true, ''); assert.ok(r.said.some(t => /died level=3$/.test(t)), r.said.join('\n')); assert.match(r.text, /agent_demo has ended\. It told 1 letter$/)
  const stop = new AbortController(), s = []; const e = await ran(false, '', { signal: stop.signal, say: t => { s.push(t); if (/died/.test(t)) stop.abort() } }); assert.match(e.text, /told 1 letter$/); assert.deepEqual(e.left, [])
})
test('--tell with a file leaves the game running and fills the file', nix, folder(async d => {
  const file = join(d, 'deep/out.jsonl'), r = await ran(false, file, {}, async ([run]) => { for (let i = 0; !readFileSync(file, 'utf8') && i < 500; i++) await sleep(20); assert.ok(alive(run.pid)) }); assert.match(r.text, /is running\nwhat it tells goes to .*out\.jsonl/); assert.match(readFileSync(file, 'utf8'), /^\{"resourceLogs".*\}\n$/)
}))
// A page that stands in for a game: it answers its link, and when it has to quit it sends a last letter, a moment later as a busy page does.
test('a web run that is stopped has told its last letter before the browser goes', { skip: !installed() || process.platform === 'win32' }, folder(async d => {
  const [path, x] = game('town', { run: 'a' }).logs(['died', { level: 3 }]), at = await receive({ port: 0 }), session = new Session(`test-tell-web-${process.pid}`); writeFileSync(join(d, 'index.html'), `<!doctype html><canvas></canvas><script type="module">
    const link = { in: [], todo: [], hold: false }, to = new URLSearchParams(location.search).get('BONES_TELL'); window.bones = { frames: 9, busy: () => false, errors: () => 0, device: {}, link }
    setInterval(() => { window.bones.frames++; for (const l of link.in.splice(0)) { const [n, verb] = l.split(' '); link.send('{"id":' + n + ',"ok":true}'); if (verb === 'quit' && n > 0) setTimeout(() => fetch(to + '${path}', { method: 'POST', headers: { 'content-type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(x))} }), 60) } }, 10)
  </script>`)
  try { const p = start(session, 'agent_demo', { web: d, env: { BONES_TELL: at.url } }); Runs.keep(session, p.r); (await Link.open(p.r)).close() /* as `run` does: a busy machine takes longer to start a browser than `closed` waits */; await closed(p.r); Runs.stop(session, p.r); await p.exited; assert.equal(at.letters, 1) } finally { for (const r of Runs.list(session)) Runs.stop(session, r); at.close(); rmSync(session.dir, { recursive: true, force: true }) }
}))
test('--tell takes a file only when the next word looks like one', () => { const op = { args: { game: { type: 'string', pos: 0 }, window: { type: 'boolean' } }, run() {} }; tellOption({ run: op }); const v = op.args.tell.value; for (const f of ['out.jsonl', 'build/told', '../x']) assert.ok(v.test(f), f); for (const f of ['my_game', '--window', '']) assert.ok(!v.test(f), f) })
test('nobody who writes to an open Collector steers the terminal of whoever reads: such signs are shown, not sent', folder(async d => {
  const evil = '\x1b]0;mine\x07\x1b[2J\nbroke off   never\x9b1m\u202e', a = game(`town${evil}`, { run: 'a', version: evil, card: evil }), logs = a.logs(['died', { by: evil }], [`x${evil}`, {}]), steers = /[\x00-\x09\x0b-\x1f\x7f-\x9f\u202e]/
  const t = report(summed(logs, a.metrics({ sum: [`n${evil}`, 5] }), a.traces([`s${evil}`, 5]))); assert.doesNotMatch(t, steers); assert.ok(!t.split('\n').includes('broke off   never\\u009b1m\\u202e')); assert.ok(t.includes('\\u001b]0;mine\\u0007'))
  for (const l of words(...logs)) assert.doesNotMatch(l, /[\x00-\x1f\x7f-\x9f\u202e]/); const bad = structuredClone(logs[1]); bad.resourceLogs[0].scopeLogs[0].logRecords[0].timeUnixNano = evil; for (const l of faults('/v1/logs', bad)) assert.doesNotMatch(l, /[\x00-\x1f\x7f-\x9f\u202e]/)
  const f = join(d, 'a.jsonl'); writeFileSync(f, JSON.stringify(logs[1]) + '\n'); const r = bones('telemetry', 'read', f, '--json'); assert.doesNotMatch(r.stdout, steers); assert.equal(JSON.parse(r.stdout).games[0].name, `town${evil}`)
}))
