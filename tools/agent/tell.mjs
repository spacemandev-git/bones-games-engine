// `bones run GAME --tell`: what a game tells its maker, in words in this terminal, or in a file. A word of the command line only: it stays in front, or writes a file anywhere.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { ROOT, Refusal, alive, sleep } from './core.mjs'
import { Link, Runs } from './link.mjs'

/// Ends a game in order when it has something to tell: its last letter leaves when it is closed, and a game that is killed tells no more.
export async function closed(r) {
  if (!r.env?.BONES_TELL || r.part || !r.linked) return; let l
  try { l = await Link.open(r, { timeout: 2000 }); await l.ask(r.web ? 'leave' : 'quit', { timeout: 3000 }) } catch {} finally { l?.close() }
  if (!r.web) for (const t0 = Date.now(); alive(r.pid) && Date.now() - t0 < 3000;) await sleep(20)
}
/// The receiver as a process of its own, for a game that goes on when the command is over. It ends by itself after the game: `of(pid)` says which.
async function besides(file) {
  try { mkdirSync(dirname(file), { recursive: true }); appendFileSync(file, '') } catch (e) { throw new Refusal(`${file} cannot be written: ${e.message}`) }
  const p = spawn(process.execPath, [join(ROOT, 'tools/telemetry.mjs'), '0', '--file', file, '--with'], { stdio: ['pipe', 'pipe', 'ignore'], detached: true }), url = await new Promise(ok => { createInterface({ input: p.stdout }).once('line', ok); p.once('exit', () => ok('')); p.once('error', () => ok('')) })
  if (!url) throw new Refusal('the receiver did not start', 'try it alone: node tools/telemetry.mjs 0'); return { url, of: pid => { p.stdin.end(`${pid}\n`); p.unref() }, close: () => p.kill() }
}
export function tellOption(ops) {
  const op = ops.run, run = op.run
  op.args.tell = { type: 'string', value: /\.\w+$|[\\/]/, about: 'what the game tells about itself (docs/TELEMETRY.md): in words here, until the game ends or Ctrl-C ends it. With a file, --tell out.jsonl, the command returns and the letters go there: bones telemetry read out.jsonl. The game asks nobody then and sends nothing elsewhere' }
  op.run = async (ctx, a) => {
    if (a.tell === undefined) return run(ctx, a); if (a.crowd !== undefined) throw new Refusal('--tell is for one game, and a crowd has none', 'leave out --crowd'); const file = a.tell && resolve(a.tell), at = file ? await besides(file) : await (await import('../telemetry.mjs')).receive({ port: 0, say: l => { for (const x of l) ctx.say(x) } })
    let r, mine; try { r = await run({ ...ctx, tell: at.url }, a); mine = Runs.list(ctx.session).filter(x => x.game === a.game && x.env.BONES_TELL === at.url).at(-1) } catch (e) { at.close(); throw e }
    if (file) { at.of(mine?.pid ?? 0); return { ...r, text: `${r.text}\nwhat it tells goes to ${a.tell}: bones telemetry read ${a.tell}` } }
    ctx.say(`${r.text}\nlistening to what it tells: a first letter after about 15 s, then one a minute, and the last when the game ends. Ctrl-C ends it`)
    while (mine && alive(mine.pid) && !ctx.signal.aborted) await sleep(100)
    if (mine && alive(mine.pid)) await closed(mine); await sleep(300); if (mine) Runs.stop(ctx.session, mine); at.close()
    return { text: `${a.game} has ended. It told ${at.letters} letter${at.letters === 1 ? '' : 's'}${at.bad ? `, and ${at.bad} that a Collector would not take` : ''}`, ok: !at.bad }
  }
}
