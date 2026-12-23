// Shared worlds (engine/realm): one program is server and player. `bones run` starts what is missing: a server on this machine, a player, a crowd.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { ROOT, Refusal, sleep, hasAgent } from './core.mjs'
import { Runs, start, reason } from './link.mjs'

/// A game that serves its own world: `PROGRAM serve` is the server, `PROGRAM crowd N` simulated players, and REALM_URL and REALM_KEY lead a player there.
export const isWorld = g => { const d = join(ROOT, 'games', g); return hasAgent(g) && readdirSync(d).some(f => f.endsWith('.blood') && /\brealm\.serve(_as)?\(/.test(readFileSync(join(d, f), 'utf8'))) }

const freePort = () => new Promise((ok, no) => { const s = createServer(); s.on('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)) }) })
/// The settings that lead a player to this session's server of `g`. Starts one when none runs. What it keeps stays in the session's folder.
export async function serverOf(ctx, g, exe) {
  const old = Runs.parts(ctx.session, g, 'server').at(-1); if (old) return { env: old.leads, fresh: false }
  const port = await freePort(), data = ctx.session.path('world', g, 'x').slice(0, -2)
  // Everybody here comes from one address, a crowd too.
  const p = start(ctx.session, g, { exe, part: 'server', args: ['serve', '--port', String(port), '--data', data, '--per-address', '2000'] })
  for (const t0 = Date.now(); ; await sleep(20)) {
    const key = existsSync(p.r.log) && /^key (\S+)$/m.exec(readFileSync(p.r.log, 'utf8'))?.[1]
    if (key) { p.r.leads = { REALM_URL: `udp://127.0.0.1:${port}`, REALM_KEY: key }; Runs.keep(ctx.session, p.r); return { env: p.r.leads, fresh: true } }
    if (p.code !== undefined || Date.now() - t0 > 30000) { Runs.stop(ctx.session, p.r); throw new Refusal(`the server of ${g} did not start`, `read what it said:\n${reason(p.r)}`) }
  }
}
/// One process holds 64 connections at most, so a crowd is several.
export function crowd(ctx, g, exe, env, many) {
  const out = []; for (let left = many; left > 0; left -= 50) { const p = start(ctx.session, g, { exe, env, part: 'crowd', args: ['crowd', String(Math.min(left, 50))] }); Runs.keep(ctx.session, p.r); out.push(p.r) } return out
}
