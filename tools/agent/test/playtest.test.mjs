// node --test --test-force-exit tools/agent/test/playtest.test.mjs (one alone: --test-name-pattern="dead|fall"): every bug games/agent_demo can switch on is found, and the healthy game passes.
import { test, before, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { Session, asks, busy, Refusal, ROOT } from '../core.mjs'
import { build } from '../build.mjs'
import { start, ahead, loaded, unwanted, Link, forget } from '../link.mjs'
import { Lab } from '../lab.mjs'
import { load } from '../png.mjs'
import { fromFile } from '../script.mjs'
import { playtest, judged, signature, keepsAhead, bendSpeed, Pilot, helping, placing, unled, hop, between } from '../playtest.mjs'

let exe; before(async () => { exe = await build({ session: new Session('test-play') }, 'agent_demo', false) })
/// Frame times are judged where they are what is tested, at `spike` and `late`. Everywhere else a slow frame says something about the programs beside this one, and is only told.
const UNTIMED = { crowded: 'frame times are another test\'s matter' }, TIMED = { crowded: '', load: '' }
/// A folder of its own for every bug, so that they can be looked for side by side.
const own = bug => ({ session: new Session(`test-play-${bug || 'none'}`) })
const run = async bug => { const r = await playtest(own(bug), 'agent_demo', { exe, env: bug ? { BUG: bug } : {}, ...(bug === 'spike' ? TIMED : UNTIMED) }); console.log(r.text.split('\n').slice(0, 3).join('\n')); return r }
const ctx = own('more')
/// Replays the input file of a finding on a fresh game.
async function replay(f, bug) { const p = start(own(bug).session, 'agent_demo', { exe, size: '64x64', env: { BUG: bug }, paused: true }); try { const l = await Link.open(p.r), h = fromFile(readFileSync(f.script, 'utf8')); return await l.play(h.events, Math.max(1, f.history.t), { draw: 'none' }) } finally { forget(p.r) } }

test('a marker that travels with the player is one to follow, not to walk to', () => {
  assert.ok(keepsAhead([0, 0, 0, 0], [0, 0, -5, 0], [0, 0, -14], [1, 0, -20])); assert.ok(!keepsAhead([0, 0, 0, 0], [0, 0, -5, 0], [0, 0, -14], [0, 0, -14]))
  assert.ok(!keepsAhead([0, 0, 0, 0], [0, 0, -1, 0], [0, 0, -14], [0, 0, -15])); assert.ok(!keepsAhead([0, 0, 0, 0], [0, 0, -5, 0], [0, 0, -14], [6, 0, -14]))
})
test('a marker that goes on to the next place while the hands are tried is followed', async () => {
  // Four beds, each sown by whoever stands in it for a second and a half; the marker is the nearest that is bare.
  const meadow = moves => {
    const beds = [[0, -1.6], [1, -1.6], [1, -0.6], [0, -0.6]], p = [0, 0, 0, 0], keys = { 26: [0, -1], 22: [0, 1], 4: [-1, 0], 7: [1, 0] }; let stood = 0
    const near = () => beds.map(b => [b[0], 0, b[1]]).sort((a, b) => Math.hypot(a[0] - p[0], a[2] - p[2]) - Math.hypot(b[0] - p[0], b[2] - p[2]))[0] ?? [0, 0, 0]
    const run = { t: 0, round: 0, met: new Set(), state: null, history: { events: [], t: 0 }, guide() { }, keep() { this.kept = this.t }, close() { },
      step(n, held = []) { for (let i = 0; i < n; i++) { for (const k of held) if (keys[k]) { p[0] += keys[k][0] * 0.09; p[2] += keys[k][1] * 0.09 } const m = near(); stood = beds.length && Math.hypot(m[0] - p[0], m[2] - p[2]) < 0.62 ? stood + 1 : 0; if (moves && stood > 90) { beds.splice(beds.findIndex(b => b[0] === m[0] && b[1] === m[2]), 1); stood = 0; if (!beds.length) this.met.add('beds') } } this.t += n; this.say() },
      say() { this.state = { tick: this.t, player: [...p], values: {}, notes: {}, goals: { beds: false }, markers: { beds: near() } } } }; run.say()
    const movers = Object.entries(keys).map(([k, v]) => ({ key: +k, move: [v[0] * 0.09, v[1] * 0.09], turn: 0 }))
    const pilot = new Pilot({ losses: 2, falls: 0, floor: -9, closest: { d: Infinity }, report() { } }, { speed: 0.09, yaw: () => 0, mouse: 0, movers, turners: [], jumps: [], controls: [...movers, { key: 44, name: 'jump' }] }, run); pilot.restore = () => { }; return pilot
  }
  assert.deepEqual(await meadow(true).seek('beds', s => s.markers.beds, 3600), { done: true })
  assert.match((await meadow(false).seek('beds', s => s.markers.beds, 3600)).why, /nothing the player can press completes it\. Tried: jump \(Space\), each tapped, and held 4 s turned to it, from up to four sides; standing on it, to eight sides$/, 'one that stays is still given up')
})
/// A field with a stone to touch, then a lever: whoever stands within 1.6 m of it, but not on it, and faces it holds E for two seconds; then a bell that F rings. `first`: the mouse turns the view and the figure with it, else a figure turns to where it walks.
const field = (first, { levers = [[4, 0, -7]], by } = {}) => {
  const p = [0, 0, 0, 0], at = { stone: [0, 0, -4], lever: levers[0], bell: [-3, 0, -9] }, keys = { 26: [0, -1], 22: [0, 1], 4: [-1, 0], 7: [1, 0] }; let held = 0
  const run = { t: 0, round: 0, met: new Set(), state: null, held: [], get history() { return { events: this.held.map(h => ({ ...h, kind: 1, x: 0, y: 0 })), t: this.t } }, guide() { }, keep() { this.kept = this.t }, close() { },
    step(n, down = [], extra = []) {
      for (const e of extra) if (first && e.x) p[3] -= e.x * 0.0025
      for (const k of down) this.held.push({ t: this.t, code: k })
      for (let i = 0; i < n; i++) {
        let x = 0, z = 0; for (const k of down) if (keys[k]) { x += keys[k][0]; z += keys[k][1] } const l = Math.hypot(x, z)
        if (l) { if (first) [x, z] = [x * Math.cos(p[3]) + z * Math.sin(p[3]), z * Math.cos(p[3]) - x * Math.sin(p[3])]; else p[3] = Math.atan2(-x, -z); p[0] += x / l * 0.09; p[2] += z / l * 0.09 }
        const far = m => Math.hypot(m[0] - p[0], m[2] - p[2]), ahead = m => Math.cos(Math.atan2(p[0] - m[0], p[2] - m[2]) - p[3])
        if (far(at.stone) < 1) this.met.add('stone'); held = down.includes(8) && far(at.lever) > 0.4 && far(at.lever) < 1.6 && ahead(at.lever) > 0.8 ? held + 1 : 0; if (held > 120) { held = 0; levers = levers.slice(1); if (levers.length) at.lever = levers[0]; else this.met.add('lever') }
        if (this.met.has('lever') && down.includes(9) && far(at.bell) < 2) this.met.add('bell')
      }
      this.t += n; this.say()
    }, async follow(events, frames, piece, each) { const down = new Set(); for (let t = 0; t < frames; t++) { for (const e of events) if (e.t === t) e.kind === 1 ? down.add(e.code) : down.delete(e.code); this.step(1, [...down]) } each(this.state) },
    say() { this.state = { tick: this.t, player: [...p], values: {}, notes: by ? { 'lever by': by } : {}, goals: {}, markers: { ...at } } } }; run.say()
  const movers = Object.entries(keys).map(([k, v]) => ({ key: +k, name: k, move: [v[0] * 0.09, v[1] * 0.09], turn: 0 })), w = { look: first ? 0.0025 : 0, losses: 2, falls: 0, floor: -9, closest: { d: Infinity }, report() { }}
  const pilot = new Pilot(w, { speed: 0.09, yaw: first ? s => s.player[3] : () => 0, mouse: first ? -0.0025 : 0, movers, turners: [], jumps: [], controls: [...movers, { key: 9, name: 'ring' }, { key: 8, name: 'use' }] }, run)
  return { pilot, w, go: goal => pilot.seek(goal, s => s.markers[goal], 3600) }
}
for (const first of [false, true]) test(`a lever that wants to be faced and held is pulled, and remembered, ${first ? 'through the eyes' : 'from behind'}`, async () => {
  const play = async () => { const f = field(first), ends = []; for (const g of ['stone', 'lever', 'bell']) { assert.deepEqual(await f.go(g), { done: true }, g); ends.push(f.pilot.run.t) } assert.match(f.w.learned, /^hold "use" 2\.\d s, turned to it$/); return ends }
  assert.deepEqual(await play(), await play(), 'the same every time')
})
test('levers that share one goal are pulled one after the other', async () => { const f = field(false, { levers: [[4, 0, -7], [0, 0, -12], [-5, 0, -6]] }); assert.deepEqual(await f.go('lever'), { done: true }); assert.ok(f.pilot.run.t < 2400, `${f.pilot.run.t}`) })
test('what the game notes beside a goal is played first, and what cannot be read is refused', async () => {
  const f = field(false, { by: 'wait 100ms, hold use 2.2s' }), g = field(false, { by: 'hold usee 2s' }); assert.deepEqual(await f.go('lever'), { done: true }); assert.equal(f.w.learned, undefined, 'nothing had to be found out')
  await assert.rejects(g.go('lever'), e => e.refusal && /the note "lever by" of the game: "usee" is not a key/.test(e.message))
})
test('a maker hears what was tried and how to give a hand', () => {
  assert.match(helping('moor', 'lever', true), /^say in `frame` what completes it: agent\.note\("lever by", "hold use 3s"\).* bones playtest moor --play "/); assert.match(helping('moor', 'lever', false), /^open the way/); assert.equal(helping('moor', 'bell', true, true), 'as above, with agent.note("bell by", …)')
})
/// A boat on a flat sea: it answers its helm only while its screw turns, drifts on after a turn, and cannot leave the water, x -20 to 20.
const sail = (buoy, reach = 3) => {
  const p = [0, 0, 0, 0], v = [0, 0], keys = { 26: 'go', 22: 'back', 4: 'left', 7: 'right' }
  const run = { t: 0, round: 0, met: new Set(), state: null, history: { events: [], t: 0 }, guide() { }, keep() { this.kept = this.t }, close() { }, aground: 0,
    step(n, held = []) {
      const on = Object.fromEntries(held.map(k => [keys[k], true])), power = on.go ? 6 : on.back ? -3 : 0
      for (let i = 0; i < n; i++) {
        const ahead = [-Math.sin(p[3]), -Math.cos(p[3])], along = v[0] * ahead[0] + v[1] * ahead[1]
        p[3] += (on.left ? 1 : on.right ? -1 : 0) * Math.sign(power) * 0.3 / 60
        for (const k of [0, 1]) v[k] += (ahead[k] * power - v[k] * 0.35 - (v[k] - ahead[k] * along) * 0.8) / 60
        const x = p[0] + v[0] / 60; if (Math.abs(x) > 20) { v[0] = v[1] = 0; this.aground++ } else { p[0] = x; p[2] += v[1] / 60 }
        if (Math.hypot(p[0] - buoy[0], p[2] - buoy[1]) < reach) this.met.add('buoy')
      }
      this.t += n; this.say()
    }, say() { this.state = { tick: this.t, player: [...p], values: {}, notes: {}, goals: { buoy: false }, markers: { buoy: [buoy[0], 0, buoy[1]] } } } }; run.say()
  const c = (key, move, turn) => ({ key, name: keys[key], move, turn }), movers = [c(26, [0, -0.027], 0), c(22, [0, 0.013], 0)], turners = [c(4, [0, 0], 0.005), c(7, [0, 0], -0.005)]
  return new Pilot({ losses: 2, falls: 0, floor: -9, closest: { d: Infinity }, report() { } }, { speed: 0.027, yaw: s => s.player[3], mouse: 0, movers, turners, best: movers[0], drives: true, jumps: [], controls: [...movers, ...turners] }, run)
}
test('a boat reaches a buoy wherever it lies, and comes off the shore again', async () => {
  let there = 0, aground = 0
  for (let i = 0; i < 24; i++) for (const far of [7, 14]) {
    const a = i / 24 * 2 * Math.PI, one = sail([Math.sin(a) * far, Math.cos(a) * far]), r = await one.seek('buoy', s => s.markers.buoy, 3600)
    if (r.done) { there++; aground += one.run.aground > 0 } else assert.match(r.why, /not there after/)
  }
  assert.ok(there >= 46, `${there} of 48`); assert.ok(aground > 10, `${aground} ran ashore and still came there`)
})
// Three at once, more are no faster: each starts up to eight games together, and a graphics driver opens them one after the other.
describe('playtest', { concurrency: 3 }, () => {
  test('a vehicle brakes for a bend before it is in it', () => {
  const straight = n => Array.from({ length: n }, (_, i) => [0, 0, -5 * i - 5]), corner = n => Array.from({ length: 12 }, (_, i) => [5 * i + 5, 0, -5 * n]), at = [0, 0, 0, 0]
  assert.ok(bendSpeed(at, straight(20)) > 60); const near = bendSpeed(at, [...straight(4), ...corner(4)]), far = bendSpeed(at, [...straight(16), ...corner(16)])
  assert.ok(near < 18, `${near}`); assert.ok(far > near + 10, `${far}`); assert.equal(bendSpeed(at, []), Infinity)
})
test('the healthy game passes and is won', async () => { const r = await run(''); assert.ok(r.ok, r.text); assert.equal(r.done.length, 2); assert.deepEqual(r.missed, []) })
  const want = { dead: ['dead control', /"dash" \(Shift\)/], softlock: ['soft lock', /no input changes anything/], fall: ['fell out of the world', /left the world/], stuck: ['stuck', /cannot leave \(\S+ \S+ -3[45]/], spike: ['frame spike', /slow frame/], gpu: ['GPU error', /bad handle/], silent: ['silent sound', /nothing was audible/], unreachable: ['goal not reached', /"finish"/], nan: ['broken number', /"player" became NaN/], random: ['not deterministic', /sweeper/], crash: ['crash', /bounds_check.*course\.blood/], pad: ['dead gamepad control', /"dash" works on Shift but not on the pad \(L1\)/], camera: ['camera jumps', /from 5\.\d m to 2\.\d m away from the player in one frame/], lost: ['camera loses the player', /for 1 s the player is not in the picture/] }
  for (const [bug, [kind, text]] of Object.entries(want)) test(`BUG=${bug} is found as "${kind}", with a picture and a replay`, async () => {
    const r = await run(bug), f = r.findings.find(f => f.kind === kind); assert.ok(f, r.text); assert.match(f.text, text); assert.ok(f.script); if (bug !== 'crash') assert.ok(f.picture); assert.deepEqual(r.findings.filter(x => x !== f).map(x => `${x.kind}: ${x.text}`), [], 'no false alarms')
    if (bug === 'camera') { const s = await replay(f, bug); assert.ok(s.camera.faults.some(c => c[0] === 'jumps'), 'the replay shows the jump') }
    if (bug === 'fall') { const s = await replay(f, bug); assert.ok(s.player[1] < -9) } if (bug === 'stuck') { const a = await replay(f, bug), b = await replay(f, bug); assert.equal(signature(a), signature(b)); assert.ok(a.player[2] < -33.9) }
  })
  // A quick run knows the way of last time and draws a moment here and there: it has to find the same.
  test('every one of these bugs is found by a quick run, too, that knows the way of the healthy game', async () => {
    const quick = bug => ({ session: new Session(`test-quick-${bug}`), quick: true }), file = bug => quick(bug).session.path('playtest', 'agent_demo-way.json'), good = await playtest(quick('none'), 'agent_demo', { exe, ...UNTIMED }), way = JSON.parse(readFileSync(file('none'), 'utf8')), bugs = Object.keys(want), missed = []; assert.ok(good.ok, good.text)
    await Promise.all([1, 2].map(async () => { for (let bug; (bug = bugs.shift());) { writeFileSync(file(bug), JSON.stringify({ ...way, asked: JSON.stringify({ BUG: bug }), env: { BUG: bug } })); const r = await playtest(quick(bug), 'agent_demo', { exe, again: true, env: { BUG: bug }, ...(bug === 'spike' ? TIMED : UNTIMED) }), f = r.findings.find(f => f.kind === want[bug][0]); if (!f || !want[bug][1].test(f.text) || bug !== 'crash' && !f.picture) missed.push(`${bug}: ${r.text}`) } }))
    assert.deepEqual(missed, [])
  })
})
test('the games of a playtest load all at once, not each when it is wanted', async () => {
  const w = { session: own('load').session, game: 'agent_demo', exe, env: {}, runs: new Set(), starts: [], brief: true, say() { } }, lab = w.lab = new Lab(w, 2)
  try { lab.fill(true); const all = [...lab.all]; assert.equal(all.length, 3); await Promise.all(all.map(h => h.up)); assert.deepEqual(all.map(h => [h.t, h.saves.length, h.used]), [[1, 1, 0], [1, 1, 0], [1, 1, 0]]) } finally { for (const r of w.runs) forget(r) }
})
test('a game begun ahead plays on from its first tick to the same state, and is no use to one who presses in that tick', async () => {
  const { session } = own('ahead'), o = { exe, size: '64x64', paused: true }, at100 = async p => { const from = await loaded(p), l = await Link.open(p.r); try { return [from, signature(await l.play([], 100, { from, draw: 'none' }))] } finally { l.close(); forget(p.r) } }
  const [, plain] = await at100(start(session, 'agent_demo', o)); ahead(session, 'agent_demo', o, true); assert.deepEqual(await at100(start(session, 'agent_demo', o)), [1, plain])
  ahead(session, 'agent_demo', o, true); assert.deepEqual(await at100(start(session, 'agent_demo', o, true)), [0, plain]); unwanted(session)
})
// The driver keeps what it once compiled: without its memory every run is somebody's first.
test('a pipeline first drawn with in the middle of play is no slow frame: players have it from the start', async () => {
  const r = await playtest(own('late'), 'agent_demo', { exe, env: { LATE: '1', __GL_SHADER_DISK_CACHE: '0', MESA_SHADER_CACHE_DISABLE: 'true' }, ...TIMED }); if (r.ok) return
  // Only time went wrong while others had the processor: tools/test/node.mjs makes one more run of it, alone.
  assert.ok(!(busy() && r.findings.every(f => f.kind === 'frame spike')), `too slow: ${busy()}\n${r.text}`); assert.fail(r.text)
})
test('without copies of the game the same is found', async () => { const r = await playtest(ctx, 'agent_demo', { exe, copies: false, env: { BUG: 'unreachable' }, ...UNTIMED }); assert.deepEqual(r.findings.map(f => f.kind), ['goal not reached'], r.text); assert.equal(r.done.length, 1) })
// "All coins" beside the coins: a goal that has no place waits until those that have one are played, and is then found done.
test('a goal that is the sum of the others and is told first is reached after them', async () => { const r = await playtest(own('sum'), 'agent_demo', { exe, draw: false, env: { SUM: '1' } }); assert.ok(r.ok, r.text); assert.deepEqual(r.done.map(d => d[0]), ['lever', 'finish', 'all of it'], r.text) })
test('who has a marker and is not reached for want of a player is told so', () => { assert.match(unled('fed', true, { player: null }), /^it has a marker, but the game does not tell where the player is/); assert.match(unled('fed', true, { player: [0, 0, 0] }), /no key moves the player/); assert.match(unled('fed', false, {}), /^it has no marker and no value named "fed distance"/) })
test('a goal without a place is told how to give it one', () => { assert.match(placing('all coins') + helping('g', 'all coins', false, false), /^say where it is, every tick: agent\.marker\("all coins", PLACE\), for things to gather the nearest one that is left .*; or open the way/) })
test('paths are written for every run', async () => { const r = await playtest(own('paths'), 'agent_demo', { exe, draw: false, paths: true }), t = readFileSync(own('paths').session.path('playtest', 'agent_demo-paths.txt'), 'utf8'); assert.match(r.text, /\npaths: /); assert.ok(t.split('\n').filter(l => /^run /.test(l)).length > 10); assert.equal(t.split('\n').filter(l => /^reached /.test(l)).length, 2) })
test('without drawing goals and controls are still judged', async () => { const r = await playtest(ctx, 'agent_demo', { exe, draw: false, env: { BUG: 'dead' } }); assert.deepEqual(r.findings.map(f => f.kind), ['dead control'], r.text); assert.deepEqual(r.images, []); assert.match(r.text, /nothing was drawn/) })
test('the browser build does the same, and is caught when it does not', async () => {
  const web = await build(ctx, 'agent_demo', true), good = await playtest(ctx, 'agent_demo', { exe, web, ...UNTIMED }); assert.ok(good.ok, good.text); assert.match(good.text, /browser: 7 keys and 3 pad inputs do the same as natively, the best run ends in the same state there, no page or GPU errors/)
  const bad = await playtest(ctx, 'agent_demo', { exe, web, env: { BUG: 'web' }, ...UNTIMED }), f = bad.findings[0]; assert.deepEqual(bad.findings.map(f => f.kind), ['browser differs'], bad.text); assert.match(f.text, /the player.*after "dash" on the keyboard \(Shift\)/); assert.match(bad.text, /--web/)
  // A page that waits is not drawn over and over, whatever was drawn before; the picture that is asked for then shows the present all the same.
  const p = start(ctx.session, 'agent_demo', { web, size: '320x180', paused: true }), shown = async (l, f) => { await l.ask('shot ' + f); return load(f) }; try {
    const l = await Link.open(p.r), frames = async () => (await l.ask('frames 0')).frames, at = n => ctx.session.path('shots', `wait-${n}.png`); await l.ask('step 60 settle'); const a = await frames(); await new Promise(ok => setTimeout(ok, 300)); assert.ok(await frames() - a < 3)
    const one = await shown(l, at(1)); await l.ask('step 60 none 1:26:0:0'); const two = await shown(l, at(2)); l.close(); assert.ok(new Set(one.px).size > 8, 'a picture, no plain colour'); assert.ok(!one.px.equals(two.px), 'a second of walking shows')
  } finally { forget(p.r) }
})
test('whoever waits for a process does not end the one that is drawn', async () => {
  const w = {}, lab = new Lab(w, 1), host = (timed, ends = []) => ({ timed, t: 9, used: 1, saves: [], best: () => -1, p: {}, end: () => ends.push(timed), ends }), out = host(false), drawn = host(true); lab.all.add(out); lab.all.add(drawn); lab.free.push(drawn)
  let got; lab.take({ events: [], t: 1 }).then(h => { got = h }); await new Promise(ok => setImmediate(ok)); assert.deepEqual(drawn.ends, []); assert.equal(got, undefined); out.saves.push({ t: 1 }); lab.give(out); await new Promise(ok => setImmediate(ok)); assert.equal(got, out)
})
test('play begins before the browser build is there, and one that fails is told', async () => {
  let begun = ''; const progress = t => { if (/controls/.test(t)) begun ||= t }, web = new Promise((_, no) => { const at = setInterval(() => { if (begun) { clearInterval(at); no(new Refusal('no browser build')) } }, 5) })
  await assert.rejects(playtest({ ...own('later'), progress }, 'agent_demo', { exe, web, draw: false }), /no browser build/); assert.match(begun, /controls/)
})
test('ticks that nobody sees are asked for by themselves, so that a page need not play them at the pace of the screen', async () => {
  const said = [], play = (events, ...a) => Link.prototype.play.call({ ask: async t => { said.push(t.trim()); return {} } }, events, ...a); await play([], 300); await play([{ t: 5, kind: 1, code: 26, x: 0, y: 0 }], 300, { from: 290 })
  assert.deepEqual(said, ['step 276 none', 'step 24 all', 'step 10 all'])
})
test('GPU=webgl2 plays a browser build as without WebGPU', () => {
  const r = spawnSync(process.execPath, ['tools/bones', 'screenshot', 'agent_demo', '--web', '--size', '320x180'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, GPU: 'webgl2', BONES_SESSION: ctx.session.name } })
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /\.png: agent_demo at frame 60, web/)
})
test('slow frames are told but not judged while others use the GPU', async () => { const r = await playtest(ctx, 'agent_demo', { exe, env: { BUG: 'spike' }, crowded: 'other programs already use 90% of the GPU: x' }); assert.ok(r.ok, r.text); assert.match(r.text, /slow frames? \(\d+ ms at [\d.]+ s\) not judged, because other programs already use 90% of the GPU: test again/) })
test('a cancelled test tells what it knows by then', async () => {
  const stop = new AbortController(), said = [], progress = t => { said.push(t); if (t === 'random input') stop.abort() }
  await assert.rejects(playtest({ ...ctx, signal: stop.signal, progress }, 'agent_demo', { exe }), e => e.refusal && /cancelled after \d+ s; goals reached so far 2\/2: /.test(e.message)); assert.ok(said.includes('learning the controls'))
})
test('one lone slow frame on a busy machine is a note; several, or one on a calm machine, count', () => {
  const load = 'the machine is busy (load 41 on 10 cores): times are too high', one = [[323, 27.2]], two = [...one, [400, 60]]
  assert.deepEqual(judged(one, '', load), { spikes: [], note: 'one slow frame (27 ms at 5.4 s) not judged, because the machine is busy (load 41 on 10 cores): test again when it is calm' })
  assert.deepEqual(judged(one, '', ''), { spikes: one }); assert.deepEqual(judged(two, '', load), { spikes: two }); assert.deepEqual(judged([], 'x', load), { spikes: [] })
})
test('a small hop of the camera is slight; a real one comes with what else changed', () => {
  const at = (z, x = 0, more = {}) => ({ player: [0, 0, 0], camera: { at: [x, 0.9, z] }, notes: {}, goals: {}, ...more })
  assert.equal(hop(at(5.4), at(5.7)).slight, true)
  const wall = hop(at(5.7), at(2.2)); assert.equal(wall.slight, false); assert.match(wall.text, /^0 degrees round them; in that frame nothing else changed, so it looks like a wall that came between them or a zoom$/)
  const cut = hop(at(5), at(0, 5, { notes: { room: 'cellar' } })); assert.equal(cut.slight, false); assert.match(cut.text, /^90 degrees round them; in that frame room became "cellar"$/)
  assert.match(hop(at(5), at(0, 5)).text, /another camera$/); assert.equal(hop(at(5), {}), null)
})
test('go is check, tests, playtest and one picture in one short answer', async () => {
  const { OPS } = await import('../ops.mjs'), r = await OPS.go.run(ctx, { game: 'agent_demo' }), lines = r.text.split('\n')
  assert.match(lines[0], /^(PASS agent_demo: check, tests, playtest, picture|FAIL agent_demo: playtest)$/); assert.match(lines[1], /^check: agent_demo type checks/); assert.match(lines[2], /^tests: (\d+ tests pass|none yet)/)
  assert.ok(lines.some(l => /^playtest: /.test(l)), r.text); assert.ok(lines.some(l => /^picture: \S+\.png: agent_demo at frame \d+, a moment before the end of the best run$/.test(l)), r.text); assert.ok(r.images.length >= 1)
  assert.equal(lines.at(-1), 'played: QUICK builds, for trying only. Before you hand it in: bones go agent_demo --full')
  // All well, it is short: one line a step, the last lines that the game logged, a moment that the best run does not pass, and how a person plays it.
  if (r.ok) { assert.ok(lines.length <= 16, r.text); assert.ok(lines.some(l => /^a moment that this run does not pass: bones screenshot agent_demo --until "gate changes" \(or "NAME < 3", "goal NAME", "time >= 30"; --play "hold W 2s" leads there first\)$/.test(l)), r.text); assert.ok(lines.some(l => /^to play it yourself: tools\/bones run agent_demo --window; in a browser: tools\/build-web\.sh agent_demo, then python3 -m http\.server -d build\/web\/agent_demo 8000 and open http:\/\/localhost:8000$/.test(l)), r.text) }
  // A game that is not there is refused as everywhere.
  await assert.rejects(() => OPS.go.run(ctx, { game: 'agent_demi' }), e => e.refusal && /agent_demo/.test(e.message))
})
test('a picture waits for a moment that no time names, and says what was the case when it does not come', async () => {
  const { OPS } = await import('../ops.mjs'), shot = a => OPS.screenshot.run(ctx, { game: 'agent_demo', ...a }), no = (a, want) => assert.rejects(() => shot(a), e => e.refusal && want.test(e.message), JSON.stringify(a))
  // A time, and a value that input changes: filmed in the tick in which it was seen, with the state of that tick.
  const r = await shot({ until: 'time >= 2' }); assert.ok(r.ok, r.text); assert.match(r.text, /^\S+\.png: agent_demo at frame 120 \(2\.0 s\), time is 2\ntick 120 /)
  const v = await shot({ until: 'speed > 1', play: 'hold W 2s' }); assert.match(v.text, /^\S+\.png: agent_demo at frame (\d+) \(\d\.\d s\), speed is [\d.]+\ntick \1 /); assert.ok(+/frame (\d+)/.exec(v.text)[1] < 120, v.text)
  // A slip in a name is told at once; what never comes, with what was the case; a game without rounds, with what to wait for.
  await no({ until: 'goal levr' }, /^agent_demo tells no goal "levr"; near it: lever\nDo: write: bones screenshot agent_demo --until "goal lever"$/)
  await no({ until: 'goal lever', frame: 600 }, /^goal "lever" is done: that did not happen in 10 s of play without any input\nDo: at the end: values: gate 0.*; goals: lever open, finish open\nlead it there: --play "hold W 3s" is played first, then no key; more time: --frame 1800$/)
  await no({ until: 'lost', frame: 300 }, /^a round is lost: that did not happen in 5 s of play without any input\nDo: no round ended\. A game on engine\/kit ends one with k\.ended or k\.over; another game tells a value to wait for/)
  // `--menus` beside it is taken: it asks for nothing that a round's end does not get anyway, and before another moment the answer says that it was left out.
  const m = await shot({ until: 'time >= 2', menus: true }); assert.ok(m.ok, m.text); assert.match(m.text, /at frame 120 \(2\.0 s\), time is 2; --menus was left out: [^\n]*--until lost, won or over\)\ntick 120 /)
  await no({ until: 'lost', menus: true, frame: 300 }, /^a round is lost: that did not happen in 5 s of play/); await no({ until: 'soon' }, /"soon" is not a moment to wait for\nDo: write: lost, won or over/)
})
test('a jump for a thing of the scene names it, its line and the one line to write', t => {
  const root = mkdtempSync(join(tmpdir(), 'bones-between-')); t.after(() => rmSync(root, { recursive: true, force: true })); mkdirSync(join(root, 'games/yard/assets'), { recursive: true })
  writeFileSync(join(root, 'games/yard/yard.blood'), 'fn init() {\n    let d = kit.KitDesc {\n        camera: "orbit distance 5.2 height 1.5 pitch -14 recenter 2.5"\n    }\n}\n')
  writeFileSync(join(root, 'games/yard/assets/world.scene'), 'entity start at=0,0.1,10\n  spawn who=player\n\nentity wall_a at=6.75,0,12   // the yard\n  mesh box size=10.5,2.2,0.3\n\nentity tower at=3,0,3 yaw=20\n  mesh box size=2,6,2\n')
  // What is low the camera looks over, with the game's own line made steeper.
  assert.deepEqual(between('wall_a', 'yard', root), { text: '"wall_a" (games/yard/assets/world.scene:4) came between the camera and the player', hint: 'it is 2.2 m high: let the camera look over it, games/yard/yard.blood:3: camera: "orbit distance 5.2 height 1.5 pitch -30 recenter 2.5"' })
  // What is high it must not begin behind.
  assert.equal(between('tower', 'yard', root).hint, 'if the camera begins behind it, turn the start, games/yard/assets/world.scene:1: entity start at=0,0.1,10 yaw=180, or keep 6 m between it and where the player starts')
  assert.match(between('a rock of the land', 'yard', root).text, /^"a rock of the land" came between/)
  const at = (z, more = {}) => ({ player: [0, 0, 0], camera: { at: [0, 0.9, z], ...more }, notes: {}, goals: {} }), h = hop(at(5.7), at(2.2, { met: 'wall_a' }))
  assert.equal(h.met, 'wall_a'); assert.match(h.text, /in that frame nothing else changed$/)
  // Going out again it is not the thing that came between.
  assert.equal(hop(at(2.2, { met: 'wall_a' }), at(5.7)).met, undefined)
})
test('a control that the game asks for by its name is told from one that nothing reads', () => { assert.equal(asks('agent_demo', 'dash'), false); assert.equal(asks('start_first', 'use'), true) })
test('the way that won last time is played first, and one that wins no more is looked for as ever', async () => {
  const c = own('way'), file = c.session.path('playtest', 'agent_demo-way.json'), play = (env, more) => playtest(c, 'agent_demo', { exe, draw: false, again: true, env, ...more }), kept = () => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return null } }; rmSync(file, { force: true })
  const first = await play({}), way = kept(); assert.ok(first.ok, first.text); assert.doesNotMatch(first.text, /last time/); assert.equal(way.t, first.frames)
  const second = await play({}); assert.ok(second.ok, second.text); assert.match(second.text, /the way that won last time still wins/); assert.ok(!second.laps.some(l => /^goal /.test(l[0]))); assert.equal(second.frames, first.frames)
  for (const [i, d] of first.done.entries()) assert.ok(second.done[i][0] === d[0] && Math.abs(second.done[i][1] - d[1]) <= 30, `${second.done[i]}, before ${d}`)
  const whole = await play({}, { again: false }); assert.ok(whole.ok, whole.text); assert.ok(whole.laps.some(l => /^goal /.test(l[0])))
  // What an edit does to a game its switch does here: the same way, in a game whose goal nobody can reach, and in one that stops.
  const after = async bug => { writeFileSync(file, JSON.stringify({ ...way, asked: JSON.stringify({ BUG: bug }), env: { BUG: bug } })); return play({ BUG: bug }) }
  const shut = await after('unreachable'); assert.ok(!shut.ok); assert.match(shut.text, /the way that won last time wins no more \("[^"]+"\), so another was looked for/); assert.deepEqual(shut.findings.map(f => f.kind), ['goal not reached'], shut.text); assert.equal(shut.missed.length, 1); assert.equal(kept(), null, 'after a fault the next one looks again')
  const dead = await after('crash'); assert.deepEqual(dead.findings.map(f => f.kind), ['crash'], dead.text)
})
