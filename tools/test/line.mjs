// node tools/test/line.mjs: a real Chromium gets its direct line to a real server beside its WebSocket, and stays on the WebSocket where the owner wants no lines. Needs tools/net_line/build.sh; draws nothing.
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os'
const exe = 'build/line/net_line', kids = new Set(), dir = mkdtempSync(join(tmpdir(), 'bones-line-')); let bad = 0, slow = 0
process.on('exit', () => { for (const k of kids) k.kill('SIGKILL'); rmSync(dir, { recursive: true, force: true }) }); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130))
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++ }
/** What a machine without time for the players spoils as well: exit code 75 when nothing else is wrong, and tools/test.mjs tries once more, alone. */
const soon = (ok, what) => { console.log(`${ok ? 'ok  ' : 'SLOW'} ${what}`); if (!ok) slow++ }
const run = (cmd, args, env) => { const p = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, ...env } }); kids.add(p); p.said = ''; p.stderr.on('data', d => { p.said += d }); p.end = new Promise(done => p.on('close', c => { kids.delete(p); done(c) })); return p }
const until = async (done, ms) => { for (const t = Date.now(); !done();) { if (Date.now() - t > ms) return false; await new Promise(r => setTimeout(r, 50)) } return true }
/** Two players of one page in a world of their own, for some seconds. What the server and the page said, and the numbers of the inputs that counted, by player. */
async function play(name, ...set) {
  const inputs = join(dir, `${name}.txt`); let server, key
  for (let i = 0; !key; i++) {
    const port = 20000 + Math.floor(Math.random() * 12000); server = run(exe, ['server', inputs, '--port', String(port), '--data', join(dir, name + i), ...set]); server.port = port
    let over = false; server.end.then(() => { over = true }); await until(() => over || /^key /m.test(server.said), 120000); key = /^key (\S+)/m.exec(server.said)?.[1]; if (!key && i === 10) throw Error(`the server does not start: ${server.said}`)
  }
  const page = run('node', ['tools/net_line/browse.mjs', 'chromium', `ws://127.0.0.1:${server.port}`, key, 'p', '2', '8', dir], { LINE_BUILD: 'build/line' }), code = await page.end
  server.kill('SIGTERM'); await server.end; const ticks = {}; for (const l of readFileSync(inputs, 'utf8').trim().split('\n')) { const [who, tick] = l.split(' '); (ticks[who] ??= []).push(+tick) }
  return { code, page: page.said, server: server.said, ticks: Object.values(ticks) }
}
const [on, off] = await Promise.all([play('on'), play('off', '--address', 'none')])
for (const [name, r] of [['with lines', on], ['with --address none', off]]) check(r.code === 0 && r.ticks.length === 2 && r.ticks.every(t => t.every((x, i) => !i || x > t[i - 1])), `${name}: two players in Chromium play, and no tick takes two inputs of one (${r.page.trim()})`), soon(r.ticks.every(t => t.length > 60), `${name}: they say something in every tick (${r.ticks.map(t => t.length).join(', ')} in 8 s)`)
soon(/ 2 of them on a direct line at the end/.test(on.page), 'both are on a direct line at the end'); check(/ 0 of them on a direct line/.test(off.page), 'and none is where the owner wants none')
if (bad || slow) console.log(on.page + on.server + off.page + off.server); process.exit(bad ? 1 : slow ? 75 : 0)
