// `bones COMMAND …`: turns words into arguments of an operation and prints the answer. Exit codes: 0 fine, 1 no or a finding, 2 wrong usage.
import { OPS, checked } from './ops.mjs'
import { ROOT, VERSION, Session, Refusal, rel } from './core.mjs'
import { USAGE as SHARE } from './share.mjs'

const usage = (k, o) => `bones ${k}${Object.entries(o.args).filter(([, s]) => s.pos !== undefined).sort((a, b) => a[1].pos - b[1].pos).map(([n, s]) => s.required ? ` ${n.toUpperCase()}` : ` [${n.toUpperCase()}]`).join('')}${Object.entries(o.args).filter(([, s]) => s.pos === undefined).map(([n, s]) => ` [--${n}${s.type === 'boolean' ? '' : s.type === 'object' ? ' KEY=VALUE' : ' …'}]`).join('')}`
function help(name) {
  if (name && Object.hasOwn(OPS, name)) return `${usage(name, OPS[name])}\n${OPS[name].about}\n` + Object.entries(OPS[name].args).map(([n, s]) => `  ${n}: ${s.about.split('\n').join('\n    ')}${s.choices ? ` (${s.choices.join(', ')})` : ''}`).join('\n')
  if (name === 'share') return SHARE
  return `bones COMMAND: build, see, play and test games. "bones help COMMAND" explains one; "bones mcp" serves the same over MCP; "bones version" tells the version.\n` + Object.entries(OPS).map(([k, o]) => `  ${k.padEnd(11)}${o.about.split(/(?<=\.) |: /)[0]}`).join('\n') + '\n  share      Puts a game with its rooms on one port, for a tunnel of your choice: one link for all friends.'
}
function parse(name, words) {
  const op = OPS[name], pos = Object.entries(op.args).filter(([, s]) => s.pos !== undefined).sort((a, b) => a[1].pos - b[1].pos), out = {}; let p = 0
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (w.startsWith('--') && w.length > 2) {
      const [, k, eq] = /^--([^=]+)(?:=([\s\S]*))?$/.exec(w), s = Object.hasOwn(op.args, k) ? op.args[k] : null; if (!s) throw new Refusal(`${name} has no option --${k}`, usage(name, op))
      if (s.type === 'boolean') { out[k] = eq === undefined || eq === 'true'; continue } let v = eq ?? words[++i]; if (v === undefined) throw new Refusal(`--${k} needs a value`, usage(name, op))
      // One option, many words: `--text a.json b.json`, also when it is given twice.
      if (s.many) { while (eq === undefined && i + 1 < words.length && !words[i + 1].startsWith('--')) v += '\n' + words[++i]; out[k] = out[k] === undefined ? v : `${out[k]}\n${v}`; continue }
      if (s.type === 'object') { const m = /^([^=]+)=([\s\S]*)$/.exec(v); if (!m) throw new Refusal(`--${k} needs KEY=VALUE, not "${v}"`); (out[k] ??= {})[m[1]] = m[2] } else out[k] = v
    } else { const [k, s] = pos[Math.min(p, pos.length - 1)] ?? []; if (!k || p >= pos.length && !s.rest) throw new Refusal(`"${w}" is one word too many`, usage(name, op)); out[k] = out[k] === undefined ? w : `${out[k]} ${w}`; p++ }
  }
  // `bones play "hold W 2s"` means the running game.
  if (name === 'play' && p === 1 && out.script === undefined && /[\s(,]/.test(out.game)) { out.input = out.game; delete out.game }
  return checked(name, out, true)
}
export async function main(words) {
  const [name, ...rest] = words
  if (!name || name === 'help' || name === '--help' || name === '-h') { console.log(help(rest[0])); return 0 }
  if (name === 'version' || name === '--version') { console.log(VERSION); return 0 }
  if (name === 'mcp') { const { serve } = await import('./mcp.mjs'); return serve(process.stdin, process.stdout) }
  // Sharing a game goes on until somebody ends it, and tells links on the way.
  if (name === 'share') { const { main } = await import('./share.mjs'); if (rest.includes('--help')) { console.log(SHARE); return 0 } try { return await main(rest) } catch (e) { if (!e.refusal) throw e; console.error(e.message); return 1 } }
  // Recording episodes, testing with players and playing tasks are programs of their own, written in Blood: tools/record, tools/players, tools/bench and tools/bench_models.
  const own = { record: 'record.main', players: 'players.main', bench: 'bench_run.main', bench_models: 'bench_models.main' }
  if (name === 'bench' && rest[0] === 'models') return main(['bench_models', ...rest.slice(1)])
  if (Object.hasOwn(own, name)) { const { spawn, spawnSync } = await import('node:child_process'), b = spawnSync('tools/blood', ['build', own[name], '-o', `build/${name}`, '--release'], { cwd: ROOT, encoding: 'utf8' })
    if (b.status !== 0) { console.error((b.stdout ?? '') + (b.stderr ?? b.error)); return 1 }
    // Ctrl-C reaches the program by itself; other signals are passed on, or it would go on alone.
    const p = spawn(`build/${name}`, rest, { cwd: ROOT, stdio: 'inherit' }); process.on('SIGINT', () => {}); for (const s of ['SIGTERM', 'SIGHUP']) process.on(s, () => p.kill(s))
    return new Promise(done => { p.on('error', e => { console.error(e.message); done(1) }); p.on('close', (code, sig) => { if (sig) console.error(`build/${name} was ended by ${sig}`); done(code ?? 1) }) }) }
  if (!Object.hasOwn(OPS, name)) { console.error(`there is no command "${name}"\nDo: pick one of ${Object.keys(OPS).join(', ')}, mcp`); return 2 }
  if (rest.includes('--help')) { console.log(help(name)); return 0 }
  let args, session; try { args = parse(name, rest); session = new Session() } catch (e) { if (!e.refusal) throw e; console.error(e.message); return 2 }
  // The first signal stops the work in order, the second at once.
  const t0 = Date.now(), stop = new AbortController(); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (stop.signal.aborted) process.exit(130); stop.abort() })
  try {
    const r = await OPS[name].run({ session, signal: stop.signal, progress: t => { if (process.stderr.isTTY) process.stderr.write(`\r\x1b[K${t}`); else if (name === 'playtest') process.stderr.write(`${Math.round((Date.now() - t0) / 1000)} s: ${t}\n`) } }, args); if (process.stderr.isTTY) process.stderr.write('\r\x1b[K')
    const more = (r.images || []).map(rel).filter(f => !r.text.includes(f)); console.log(r.text + (more.length ? '\npictures: ' + more.join(', ') : '')); return r.ok === false ? 1 : 0
  } catch (e) { if (!e.refusal) throw e; console.error(e.message); return 1 }
}
