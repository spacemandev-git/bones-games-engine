// node --test --test-force-exit tools/agent/test/mcp.test.mjs: talks the protocol to a real server, and rough handling to a real game.
import { test, before, after, describe } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { connect } from 'node:net'
import { statSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT, Session, alive, sleep, exec, lock } from '../core.mjs'
import { OPS } from '../ops.mjs'
import { start, Link, Runs, discard, forget } from '../link.mjs'
import { build } from '../build.mjs'
import { decode } from '../png.mjs'

// Every server has a session of its own, named by its number: with BONES_SESSION from outside all would share one, and the first to close would stop the games of the others.
const all = [], own = () => { const { BONES_SESSION: _, ...env } = process.env; return env }
class Client {
  constructor(...more) { all.push(this); this.p = spawn(join(ROOT, 'tools/bones'), ['mcp', ...more], { env: own(), stdio: ['pipe', 'pipe', 'inherit'] }); this.id = 0; this.wait = new Map(); this.loose = []; this.bad = []; let b = ''; this.p.stdout.setEncoding('utf8').on('data', d => { b += d; let i; while ((i = b.indexOf('\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); let m; try { m = JSON.parse(l) } catch { this.bad.push(l); continue } const w = this.wait.get(m.id); if (w) { this.wait.delete(m.id); w(m) } else this.loose.push(m) } }) }
  raw(t) { this.p.stdin.write(t + '\n') }
  ask(method, params) { const id = ++this.id; this.raw(JSON.stringify({ jsonrpc: '2.0', id, method, params })); return new Promise(ok => this.wait.set(id, ok)) }
  async tool(name, args) { const m = await this.ask('tools/call', { name, arguments: args }); return m.error ? { error: m.error } : { ...m.result, text: m.result.content[0].text } }
  async init() { const r = await this.ask('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } }); this.raw('{"jsonrpc":"2.0","method":"notifications/initialized"}'); return r.result }
  /// What it has said without being asked. It answers line by line, so whatever it has to say to the lines so far stands before the answer to a ping.
  async next() { await this.ask('ping'); return this.loose.splice(0) }
}
// The game is built before the clock of any test runs: the first build is the long one.
let c; before(async () => { for (const web of [false, true]) await build({ session: new Session('test') }, 'agent_demo', web); c = new Client() }); after(() => { for (const x of all) x.p.kill('SIGTERM') })

/// Processes of the program at `path`.
const running = async path => (await exec('pgrep', ['-f', path])).out.split('\n').filter(Boolean).length
/// Whether `f` comes true. A minute is for the busiest machine: whoever waits here goes on with the sign, and only a fault takes all of it.
const until = async (f, ms = 60000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (await f()) return true; return false }

// The first four talk to one server, one after the other; everybody else brings their own.
describe('mcp', { concurrency: 4 }, () => {
describe('one server', { concurrency: 1 }, () => {
test('the handshake', async () => {
  assert.equal((await c.ask('tools/list')).error.code, -32002); const r = await c.init(); assert.equal(r.protocolVersion, '2025-03-26'); assert.ok(r.capabilities.tools); assert.equal(r.serverInfo.name, 'bones'); assert.deepEqual((await c.ask('ping')).result, {})
  const { tools } = (await c.ask('tools/list')).result; for (const n of ['new', 'check', 'test', 'lint', 'run', 'stop', 'screenshot', 'sheet', 'play', 'profile', 'build', 'list', 'api', 'docs', 'compare', 'playtest', 'assets']) assert.ok(tools.some(t => t.name === n), n)
  const hints = name => tools.find(t => t.name === name).annotations
  // A hint is written where it differs from what the protocol takes without it: not read-only, open world.
  for (const name of ['test', 'preflight', 'compare']) assert.ok(!hints(name)?.readOnlyHint)
  assert.deepEqual(tools.filter(t => t.annotations?.readOnlyHint).map(t => t.name).sort(), ['api', 'check', 'docs', 'guide', 'lint', 'list', 'log', 'state', 'status'])
  assert.deepEqual(tools.filter(t => t.annotations?.openWorldHint === false).map(t => t.name).sort(), ['api', 'check', 'compare', 'docs', 'guide', 'lint', 'list', 'log', 'state', 'status', 'stop'])
  assert.equal(hints('organ'), undefined); assert.deepEqual(hints('check'), { readOnlyHint: true, openWorldHint: false }); assert.deepEqual(hints('compare'), { openWorldHint: false })
  assert.deepEqual(hints('docs'), { readOnlyHint: true, openWorldHint: false })
  for (const t of tools) { assert.equal(t.inputSchema.type, 'object'); assert.ok(t.description.length > 15) }
})
// The list is read by every session before its first word, so it is held to a size: it was 62,286 letters, then 59,300; `phone` and `go` came after that (2,300).
// `world` and three options of `vfx` (2,100) were paid for by shorter texts: what many tools say alike, the arguments of `model`, no empty `required`.
// 0.10 brought it to 65,600; shorter texts to 60,700. A new command finds its room there: the line about a command says what it does and an argument says how, neither says both,
// an argument for some of the verbs begins with them (`look, view: …`), and an example stands without "such as". `team` and `join` then brought it to 62,500; `additionalProperties: false`, once for each command, went (1,600): the call itself refuses an argument that is none.
test('the list names every command and argument, and says a shared text once', async () => {
  const { tools } = (await c.ask('tools/list')).result, size = JSON.stringify(tools).length
  assert.deepEqual(tools.map(t => t.name), Object.keys(OPS)); assert.ok(size < 62000, `the list has ${size} letters`)
  for (const t of tools) { assert.deepEqual(Object.keys(t.inputSchema.properties), Object.keys(OPS[t.name].args), t.name); for (const [k, v] of Object.entries(t.inputSchema.properties)) assert.ok(v.description.length > 2, `${t.name}.${k}`) }
  // The steps of an input stand whole at `play`, the settings at `run`; the others say what it is, show one line and name that tool.
  const at = (n, k) => tools.find(t => t.name === n).inputSchema.properties[k].description
  assert.equal(at('play', 'input'), OPS.play.args.input.about); assert.equal(at('run', 'env'), OPS.run.args.env.about)
  for (const n of ['screenshot', 'playtest', 'review']) { assert.match(at(n, 'play'), /, as at the tool play: hold W 2s, press Space/); assert.ok(at(n, 'play').length < 200) }
})
test('the short list has what every game needs, and one tool for every other command', async () => {
  const f = new Client('--few'); await f.init(); const { tools } = (await f.ask('tools/list')).result, size = JSON.stringify(tools).length
  assert.ok(size < 17000, `the short list has ${size} letters`); for (const n of ['guide', 'api', 'new', 'go', 'check', 'test', 'screenshot', 'playtest', 'run', 'play', 'stop', 'bones']) assert.ok(tools.some(t => t.name === n), n)
  for (const n of Object.keys(OPS)) assert.ok(tools.some(t => t.name === n) || tools.find(t => t.name === 'bones').description.includes(n), n)
  // The line is read as the command line reads it: quotes, guides, help, and a refusal that carries the line to write.
  assert.match((await f.tool('bones', { command: 'list' })).text, /^games\n/); assert.match((await f.tool('bones', { command: 'help model' })).text, /^bones model DO/)
  assert.match((await f.tool('bones', { command: 'model guide' })).text, /^A recipe is text/); assert.match((await f.tool('bones', { command: 'api --find "shake the camera"' })).text, /shake/i)
  let r = await f.tool('bones', { command: 'modle look build/chair.txt' }); assert.equal(r.isError, true); assert.match(r.text, /near it: model\nDo: bones model look build\/chair\.txt/)
  r = await f.tool('bones', { command: 'model export build/chair.txt -o build/chair.glb' }); assert.equal(r.isError, true); assert.match(r.text, /near it: --save\nDo: bones model export build\/chair\.txt --save build\/chair\.glb/)
  for (const [command, said] of [['model export barrel --atlas --no-maps --save build/x.glb', /are opposites/], ['model export barrel --map 300 --atlas --save build/x.glb', /300/], ['model export barrel,crate --save build/x.obj', /need a \.glb file/], ['sculpt export knight --exact --for web --save build/x.glb', /are opposites/], ['sculpt look knight --for web', /takes no --for/]]) {
    r = await f.tool('bones', { command }); assert.equal(r.isError, true, command); assert.match(r.text, said, command)
  }
  r = await f.tool('bones', { command: 'share agent_demo' }); assert.equal(r.isError, true); assert.match(r.text, /Do: start it in a terminal: tools\/bones share agent_demo/)
  r = await f.tool('bones', { command: 'playtest agent_demo --quick --keys "Enter, hold W 2s"' }); assert.equal(r.isError, true); assert.match(r.text, /Do: run it in a terminal: tools\/bones playtest agent_demo --quick --keys "Enter, hold W 2s"/)
  // A tool that the short list leaves out is still answered by its name: a paper that names it stays right.
  assert.match((await f.tool('list', {})).text, /^games\n/)
})
test('malformed input gets the right error and the server lives on', async () => {
  c.raw('{nope'); c.raw('[{"jsonrpc":"2.0","id":1,"method":"ping"}]'); c.raw('null'); c.raw('{"id":7000,"method":"ping"}'); c.raw('{"jsonrpc":"2.0","id":7001}'); c.raw('{"jsonrpc":"2.0","id":{"a":1},"method":"ping"}'); c.raw(''); c.raw('"text"'); c.raw('\u0000\u0001')
  assert.deepEqual((await c.next()).map(m => m.error.code), [-32700, -32600, -32600, -32600, -32600, -32600, -32600, -32700]); assert.equal((await c.ask('tools/explode')).error.code, -32601); assert.equal((await c.ask('tools/call', { name: 'constructor' })).error.code, -32602); assert.equal((await c.ask('tools/call')).error.code, -32602)
  c.raw('{"jsonrpc":"2.0","method":"notifications/unknown"}'); c.raw('x'.repeat(5 << 20)); assert.match((await c.next())[0].error.message, /at most/); assert.deepEqual((await c.ask('ping')).result, {})
})
test('refusals say why and what to do', async () => {
  const cases = [['screenshot', { game: 'nope' }, /no game "nope"[\s\S]*Do: all \d+ games: bones list/], ['screenshot', { game: '$(touch /tmp/bones-pwned)' }, /no game/], ['screenshot', {}, /needs "game"/], ['screenshot', { game: 'starter', frame: 'x' }, /must be a number/], ['screenshot', { game: 'starter', size: '1x1; ls' }, /not a picture size/], ['screenshot', { game: 'starter', out: '../../x.png' }, /outside/], ['screenshot', { game: 'starter', script: '/etc/passwd' }, /outside/], ['screenshot', { game: 'starter', env: { PATH: '/x' } }, /reads no setting/], ['compare', { a: '/etc/passwd', b: 'x' }, /outside/], ['compare', { a: 'AGENTS.md', b: 'AGENTS.md' }, /not a PNG/], ['new', { name: '../evil' }, /cannot be a game name/], ['test', { package: '--help' }, /no package/], ['state', {}, /not? .*running/], ['playtest', { game: 'starter' }, /agent/], ['play', { game: 'starter', input: 'dance' }, /"dance" is not a step/], ['docs', { query: 'zzzzqqqq' }, /nothing found/]]
  for (const [n, a, re] of cases) { const r = await c.tool(n, a); assert.equal(r.isError, true, `${n} ${JSON.stringify(a)}: ${r.text}`); assert.match(r.text, re) } assert.ok(!existsSync('/tmp/bones-pwned'))
})
test('a game is built, filmed, driven and closed over the protocol', async () => {
  assert.match((await c.tool('docs', { query: 'Batch.push' })).text, /fn Batch\.push/); assert.match((await c.tool('list', {})).text, /agent_demo/)
  const s = await c.tool('screenshot', { game: 'agent_demo', play: 'hold W 1s', size: '640x360' }); assert.ok(!s.isError, s.text); const im = s.content.find(x => x.type === 'image'); assert.equal(im.mimeType, 'image/png'); assert.equal(decode(Buffer.from(im.data, 'base64')).w, 640); assert.match(s.text, /player \(0, 0, -4\.5\)/)
  const r = await c.tool('run', { game: 'agent_demo', size: '640x360' }); assert.ok(!r.isError, r.text); const pid = +/process (\d+)/.exec(r.text)[1]; assert.match((await c.tool('play', { input: 'hold D 1s' })).text, /player \(4\.5, /); assert.match((await c.tool('set', { name: 'walk speed', value: 99 })).text, /is 20/); assert.match((await c.tool('set', { name: 'nope', value: 1 })).text, /Settable: jump speed, walk speed/)
  assert.match((await c.tool('call', { name: 'restart' })).text, /player \(0, 0, 0\)/); assert.ok((await c.tool('look', { camera: '8,6,8,0,0,-4' })).content.some(x => x.type === 'image')); assert.match((await c.tool('state', { entities: true })).text, /lever .* m away "waiting for E"/); assert.match((await c.tool('time', { action: 'resume' })).text, /no real time/); assert.match((await c.tool('status', {})).text, new RegExp(String(pid)))
  // Two calls at once on one game take turns.
  const [x, y] = await Promise.all([c.tool('time', { action: 'step', amount: 30 }), c.tool('time', { action: 'step', amount: 30 })]); assert.notEqual(/tick (\d+)/.exec(x.text)[1], /tick (\d+)/.exec(y.text)[1])
  assert.match((await c.tool('stop', {})).text, /stopped/); assert.ok(await until(() => !alive(pid))); assert.deepEqual(c.bad, [], 'only protocol on stdout')
})
})
test('busy servers still accept ping and cancellation', async () => {
  const d = new Client(); await d.init()
  await lock(`mcp-${d.p.pid}-agent_demo-native`, async () => {
    const ids = []
    for (let i = 0; i < 16; i++) {
      d.ask('tools/call', { name: 'playtest', arguments: { game: 'agent_demo' } })
      ids.push(d.id)
    }
    assert.equal((await d.ask('tools/call', { name: 'list' })).error?.code, -32000)
    assert.deepEqual((await d.ask('ping')).result, {})
    for (const requestId of ids) d.raw(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId } }))
    assert.ok(await until(async () => !(await d.ask('tools/call', { name: 'guide' })).error))
    d.p.stdin.end(); await new Promise(ok => d.p.on('exit', ok))
  })
})
test('a call that waits for the compiler says so at once and keeps saying it', { skip: process.platform === 'win32' }, async () => {
  // Compilers of others hold every slot, here the only one, so the server cannot get past the build.
  const tmp = mkdtempSync(join(tmpdir(), 'bones-slots-')), slots = join(tmp, `bones-slots-${process.getuid()}`); mkdirSync(slots); const tool = process.platform === 'darwin' ? ['lockf', '-k'] : ['flock']
  const busy = spawn(tool[0], [...tool.slice(1), join(slots, '1'), 'sh', '-c', 'echo held; exec sleep 100'], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] }); await new Promise(ok => busy.stdout.once('data', ok))
  const was = { TMPDIR: process.env.TMPDIR, BONES_SLOTS: process.env.BONES_SLOTS }; Object.assign(process.env, { TMPDIR: tmp, BONES_SLOTS: '1' }); let d; try { d = new Client() } finally { for (const k in was) if (was[k] === undefined) delete process.env[k]; else process.env[k] = was[k] }
  await d.init(); const said = () => d.loose.filter(m => m.method === 'notifications/progress' && m.params.progressToken === 'w')
  try {
    d.ask('tools/call', { name: 'playtest', arguments: { game: 'agent_demo' }, _meta: { progressToken: 'w' } }); const id = d.id; await until(() => said().length >= 2)
    // Cancelled, it leaves the queue and is silent. It has left when its number is free for another call: with it ended the clock that speaks every 10 s.
    const free = async () => { const m = await new Promise(ok => { d.wait.set(id, ok); d.raw(JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'list' } })) }); return m.error?.code !== -32600 }
    d.raw(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: id } })); await d.ask('ping'); const n = said().length; assert.ok(await until(free), 'the cancelled call has ended'); assert.equal(said().length, n)
  } finally { process.kill(-busy.pid, 'SIGKILL') }
  assert.ok(said().length >= 2, `${said().length} messages while it waited`); assert.match(said()[0].params.message, /building agent_demo/); assert.match(said()[1].params.message, /had to wait for compilers of others/); d.p.stdin.end(); await new Promise(ok => d.p.on('exit', ok)); rmSync(tmp, { recursive: true, force: true })
})
test('a cancelled call stops, and a closed server leaves nothing behind', async () => {
  const d = new Client(); await d.init(); const id = d.id + 1; let answered = false; d.ask('tools/call', { name: 'playtest', arguments: { game: 'agent_demo' }, _meta: { progressToken: 'p' } }).then(() => { answered = true }); 
  // It builds first, for as long as that takes, but it is never silent for long. Then it plays, and is cancelled there.
  const said = () => d.loose.filter(m => m.params?.progressToken === 'p').map(m => m.params.message), plays = () => said().some(t => !t.startsWith('building')); for (let n = 0, t = Date.now(); !plays() && Date.now() - t < 60000; await sleep(50)) if (said().length > n) { n = said().length; t = Date.now() }
  assert.ok(plays(), `the last word: ${said().at(-1)}`)
  d.raw(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: id } })); assert.deepEqual((await d.ask('ping')).result, {})
  const r = await d.tool('run', { game: 'agent_demo' }), pid = +/process (\d+)/.exec(r.text)[1]; assert.ok(alive(pid)); assert.equal(answered, false); d.p.stdin.end(); await new Promise(ok => d.p.on('exit', ok)); assert.ok(await until(() => !alive(pid))); assert.equal((await exec('pgrep', ['-f', `mcp-${d.p.pid}/`])).out, '')
})
test('several assistants build and run the same game at once', async () => {
  const l = [new Client(), new Client(), new Client()]; await Promise.all(l.map(x => x.init())); const r = await Promise.all(l.map((x, i) => x.tool('screenshot', { game: 'agent_demo', size: '320x180', play: `hold W ${i * 300 + 300}ms` }))); r.forEach(x => assert.ok(!x.isError, x.text)); assert.equal(new Set(r.map(x => /player \S+ \S+ \S+/.exec(x.text)[0])).size, 3); for (const x of l) x.p.stdin.end()
})
test('an interrupted command takes its game with it', async () => {
  // A Mac starts the game from an app bundle when there is one already.
  const s = 'test-int', exe = join(new Session(s).dir, '(bin|apps/starter.app/Contents/MacOS)/starter'); await build({ session: new Session(s) }, 'starter', false)
  const p = spawn(join(ROOT, 'tools/bones'), ['screenshot', 'starter', '--frame', '108000'], { env: { ...process.env, BONES_SESSION: s }, stdio: 'ignore' }), gone = new Promise(ok => p.on('exit', ok))
  assert.ok(await until(async () => await running(exe) > 0)); p.kill('SIGTERM'); assert.ok(await Promise.race([gone.then(() => true), sleep(60000)]), 'the command ended, long before its picture'); assert.ok(await until(async () => await running(exe) === 0), 'the game ended')
})
test('a new server stops the games of one that was killed', async () => {
  const dead = spawn('true'); await new Promise(ok => dead.on('exit', ok)); const s = new Session('mcp-' + dead.pid), exe = await build({ session: new Session('test') }, 'agent_demo', false), p = start(s, 'agent_demo', { exe, size: '64x64', paused: true })
  Runs.keep(s, p.r); const d = new Client(); await d.init(); assert.ok(await until(() => p.code !== undefined || p.sig)); assert.ok(await until(() => !existsSync(s.dir)))
})
test('a web game serves its callers in turn', async () => {
  const s = new Session('test'), p = start(s, 'agent_demo', { web: await build({ session: s }, 'agent_demo', true), size: '64x64', paused: true })
  try {
    const a = await Link.open(p.r); await a.ask('state'); const long = a.ask('step 3000 none', { timeout: 240000 }), b = Link.open(p.r).then(l => l.ask('speed 0.5', { timeout: 240000 }))
    assert.equal((await long).tick, 3000); assert.equal((await a.ask('state')).tick, 3000); a.close(); assert.equal((await b).tick, undefined)
  } finally { discard(p.r) }
})
test('the socket of a game lets only the token in', async () => {
  const ctx = { session: new Session('test') }, exe = await build(ctx, 'agent_demo', false), p = start(ctx.session, 'agent_demo', { exe, size: '64x64', paused: true })
  try {
    const l = await Link.open(p.r); await l.ask('state'); assert.equal(statSync(p.r.sock).mode & 0o777, 0o600); assert.equal(statSync(p.r.dir).mode & 0o777, 0o700); l.close()
    // Whoever is refused is hung up on, so every case ends by itself: with an answer, or with a closed door and ''.
    const say = t => new Promise(ok => { const s = connect(p.r.sock); let got = ''; const late = setTimeout(() => { s.destroy(); ok('neither answered nor hung up on') }, 60000); s.on('connect', () => s.write(t)); s.on('data', d => { got += d; if (got.includes('\n')) s.destroy() }); s.on('error', () => {}); s.on('close', () => { clearTimeout(late); ok(got) }) })
    assert.equal(await say('1 state\n'), ''); assert.equal(await say('x'.repeat(48) + '\n1 state\n'), ''); assert.equal(await say(p.r.token.slice(0, -1) + '\n1 state\n'), ''); assert.equal(await say(p.r.token + 'x\n1 state\n'), ''); assert.equal(await say('\n1 state\n'), ''); assert.match(await say(p.r.token + '\n1 state\n'), /"ok":true/)
    assert.match(await say(p.r.token + '\nrubbish\n'), /"ok":false/); assert.match(await say(p.r.token + '\n1 step 999999999999999999999 none\n'), /from 1 to 36000/); assert.match(await say(p.r.token + '\n1 step 2 none 9999999999999:1:nan:x 1:999999:0:0\n'), /"id":1/); assert.match(await say(p.r.token + '\n1 camera 1 2\n'), /needs eye/); assert.match(await say(p.r.token + '\n1 speed -4\n'), /0.01 to 4/); assert.match(await say(p.r.token + '\n1 speed nan\n'), /0.01 to 4/); assert.match(await say(p.r.token + '\n1 camera 1e999 0 0 0 0 nan\n'), /needs eye/); assert.equal(await say(p.r.token + '\n' + 'y'.repeat(70000)), '')
    assert.match(await say(p.r.token + '\n2 state\n'), /"ok":true/); assert.equal(p.code, undefined)
    const w = await Link.open(p.r); process.kill(p.r.pid, 'SIGKILL'); await assert.rejects(w.ask('state'), /stopped while/)
  } finally { discard(p.r) }
})
test('the token never reaches a log or a command line', async () => {
  const ctx = { session: new Session('test') }, exe = await build(ctx, 'agent_demo', false), p = start(ctx.session, 'agent_demo', { exe, size: '64x64', paused: true })
  try { const l = await Link.open(p.r); await l.ask('step 5 all'); l.close(); assert.ok(!(await exec('ps', ['-o', 'command=', '-p', String(p.r.pid)])).out.includes(p.r.token)); assert.ok(!readFileSync(p.r.log, 'utf8').includes(p.r.token)); assert.ok(!readdirSync(ctx.session.dir).includes(p.r.token)) } finally { forget(p.r) }
})
})
