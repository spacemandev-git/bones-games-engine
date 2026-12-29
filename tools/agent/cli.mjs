// `bones COMMAND …`: turns words into arguments of an operation and prints the answer. Exit codes: 0 fine, 1 no or a finding, 2 wrong usage.
import { OPS, checked } from './ops.mjs'
import { HOME, ROOT, VERSION, Session, Refusal, rel, nearest, said, theOne, theirs } from './core.mjs'
import { USAGE as SHARE } from './share.mjs'
import { USAGE as MEASURE } from './measure.mjs'
import { USAGE as TELEMETRY } from './telemetry.mjs'
import { hasGuide } from './guide.mjs'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const usage = (k, o) => `bones ${k}${Object.entries(o.args).filter(([, s]) => s.pos !== undefined).sort((a, b) => a[1].pos - b[1].pos).map(([n, s]) => s.required ? ` ${n.toUpperCase()}` : ` [${n.toUpperCase()}]`).join('')}${Object.entries(o.args).filter(([, s]) => s.pos === undefined).map(([n, s]) => ` [--${n}${s.type === 'boolean' ? '' : s.type === 'object' ? ' KEY=VALUE' : ' …'}]`).join('')}`
export function help(name) {
  if (name && Object.hasOwn(OPS, name)) return `${usage(name, OPS[name])}\n${OPS[name].about}\n` + Object.entries(OPS[name].args).map(([n, s]) => `  ${n}: ${s.about.split('\n').join('\n    ')}${s.choices ? ` (${s.choices.join(', ')})` : ''}`).join('\n')
  if (name === 'share') return SHARE
  if (name === 'measure') return MEASURE
  if (name === 'telemetry') return TELEMETRY
  return `bones COMMAND: build, see, play and test games. "bones help COMMAND" explains one; "bones mcp" serves the same over MCP ("mcp --few": a short list, and one tool for the rest); "bones version" tells the version.\n` + Object.entries(OPS).map(([k, o]) => `  ${k.padEnd(11)}${o.about.split(/(?<=\.) |: /)[0]}`).join('\n') + '\n  share      Puts a game with its rooms on one port, for a tunnel of your choice: one link for all friends.\n  measure    Measures a command while nobody builds, or two by turns, and says how far the number can be trusted.\n  telemetry  Sums up what games and servers told: bones telemetry read FILE...'
}
/// What people write for an option or a command that has another name here: the first that the command has is meant.
const OPTION = { o: 'save out', out: 'save out', output: 'save out', file: 'save out script', to: 'save out', path: 'save out', dest: 'save out', export: 'save out', png: 'save out', s: 'seed seconds save', t: 'seconds', time: 'seconds', duration: 'seconds', secs: 'seconds', n: 'name count', type: 'kind', template: 'kind', starter: 'kind', browser: 'web', wasm: 'web', input: 'play keys', keys: 'keys play', script: 'script play', k: 'kind keys', w: 'web window', size: 'size width', v: 'view', camera: 'view', angle: 'view', e: 'env', find: 'find', search: 'find', q: 'find', query: 'find', verbose: 'more long', long: 'long more', all: 'all more', f: 'folder' }
const COMMAND = { shot: 'screenshot', picture: 'screenshot', snapshot: 'screenshot', capture: 'screenshot', photo: 'screenshot', image: 'screenshot', start: 'run', launch: 'run', open: 'run', serve: 'run', compile: 'build', make: 'build', create: 'new', init: 'new', scaffold: 'new', generate: 'new', verify: 'check', typecheck: 'check', validate: 'check', tests: 'test', search: 'api', find: 'api', lookup: 'api', doc: 'docs', help: 'help', texture: 'mat', material: 'mat', materials: 'mat', audio: 'sound', sfx: 'sound', sounds: 'sound', music: 'sound', particle: 'vfx', particles: 'vfx', effect: 'vfx', effects: 'vfx', land: 'terrain', landscape: 'terrain', person: 'character', people: 'character', npc: 'character', animal: 'character', creature: 'character', characters: 'character', asset: 'assets', library: 'assets', models: 'model', mesh: 'model', glb: 'model', export: 'model', icon: 'sprite', sprites: 'sprite', draw: 'sprite', perf: 'profile', benchmark: 'profile', kill: 'stop', quit: 'stop', logs: 'log', scenes: 'scene', levels: 'level', review: 'review', judge: 'review', inspect: 'review', web: 'build', release: 'preflight', ship: 'preflight', publish: 'preflight', tutorial: 'guide', howto: 'guide', learn: 'guide', examples: 'guide', ls: 'list', games: 'list' }
const quoted = w => /[\s"'$`\\!*?()<>|&;]/.test(w) || w === '' ? `"${w.replace(/(["\\$`])/g, '\\$1')}"` : w
/// The line with the word at `i`, the one before it and those after it up to the next option as one text in quotes.
function joined(words, i) { const a = Math.max(i - 1, 0); let z = i + 1; while (z < words.length && !words[z].startsWith('-')) z++; return [...words.slice(0, a).map(quoted), `"${words.slice(a, z).join(' ')}"`, ...words.slice(z).map(quoted)].join(' ') }
/// An option that the command does not have: the nearest by meaning or by letters, and the whole line put right.
function unknown(name, op, k, shown, words, i) {
  const all = Object.entries(op.args).filter(([, s]) => s.pos === undefined).map(([n]) => n), by = (OPTION[k] ?? '').split(' ').find(x => all.includes(x)), near = by ? [by] : nearest(k, all)
  const line = near.length ? `bones ${name} ${words.map((w, j) => j === i ? w.replace(/^--?[^=]+/, '--' + near[0]) : quoted(w)).join(' ')}` : usage(name, op)
  return new Refusal(`${name} has no option ${shown}${near.length ? `; near it: ${near.map(n => '--' + n).join(', ')}` : ''}`, `${line}${near.length ? `\nAll options: bones help ${name}` : ''}`)
}
/// The arguments, with the game in whose folder they were said when they name none.
export function meantGame(name, args) {
  const [first, s] = Object.entries(OPS[name].args).find(([, s]) => s.pos === 0) ?? [], mine = first === 'game' && s.required || /^(check|test|lint)$/.test(name) ? theOne() : undefined
  if (HOME && !mine && /^(check|test|lint)$/.test(name) && args?.[first] === undefined) throw new Refusal(`${name} of which game?`, `name one: ${theirs().join(', ') || 'there is none in ' + HOME}`)
  return mine && args?.[first] === undefined ? { ...args, [first]: mine } : args
}
export function parse(name, words) {
  const op = OPS[name], pos = Object.entries(op.args).filter(([, s]) => s.pos !== undefined).sort((a, b) => a[1].pos - b[1].pos), out = {}; let p = 0
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (w.startsWith('--') && w.length > 2) {
      const [, k, eq] = /^--([^=]+)(?:=([\s\S]*))?$/.exec(w), s = Object.hasOwn(op.args, k) ? op.args[k] : null; if (!s) throw unknown(name, op, k, '--' + k, words, i)
      if (s.type === 'boolean') { out[k] = eq === undefined || eq === 'true'; continue } let v = eq ?? (s.value && !s.value.test(words[i + 1] ?? '') ? '' : words[++i]); // `value`: how a value looks that may be left out
      if (v === undefined) throw new Refusal(`--${k} needs a value`, usage(name, op))
      // One option, many words: `--text a.json b.json`, also when it is given twice.
      if (s.many) { while (eq === undefined && i + 1 < words.length && !words[i + 1].startsWith('--')) v += '\n' + words[++i]; out[k] = out[k] === undefined ? v : `${out[k]}\n${v}`; continue }
      if (s.type === 'object') { const m = /^([^=]+)=([\s\S]*)$/.exec(v); if (!m) throw new Refusal(`--${k} needs KEY=VALUE, not "${v}"`); (out[k] ??= {})[m[1]] = m[2] } else out[k] = v
    } else if (/^-[A-Za-z][\w-]*(=|$)/.test(w)) { throw unknown(name, op, /^-([^=]+)/.exec(w)[1], w.split('=')[0] + ': options are written with two dashes', words, i)
    } else { const [k, s] = pos[Math.min(p, pos.length - 1)] ?? []; if (!k || p >= pos.length && !s.rest) throw new Refusal(`"${w}" is one word too many: ${name} takes ${pos.map(([n]) => n.toUpperCase()).join(' ') || 'no words'}, then options`, `put words that belong together in quotes, as in: bones ${name} ${joined(words, i)}\nAll options: bones help ${name}`); out[k] = out[k] === undefined ? w : `${out[k]} ${w}`; p++ }
  }
  // `bones play "hold W 2s"` means the running game.
  if (name === 'play' && p === 1 && out.script === undefined && /[\s(,]/.test(out.game)) { out.input = out.game; delete out.game }
  return checked(name, meantGame(name, out), true)
}
export function meansGuide(name) {
  if (!Object.hasOwn(OPS, name)) return hasGuide(name)
  const first = Object.entries(OPS[name].args).find(([, s]) => s.pos === 0); return first?.[0] === 'game' ? !existsSync(join(ROOT, 'games/guide')) : first?.[0] === 'do' && !first[1].choices.includes('guide')
}
/// The commands of the shell that are no tools: they go on until somebody ends them, or have options of their own.
export const SHELL = ['share', 'measure', 'telemetry', 'help', 'mcp']
/// What an unknown command is answered with: the nearest one, by meaning first, and the line to write.
export function noCommand(name, rest = []) { const all = [...Object.keys(OPS), ...SHELL], by = COMMAND[name.toLowerCase()], near = by ? [by] : nearest(name, all); return `there is no command "${name}"${near.length ? '; near it: ' + near.join(', ') : ''}\nDo: ${near.length ? `bones ${[near[0], ...rest.map(quoted)].join(' ')}\nAll commands: bones help` : `pick one of ${all.join(', ')}`}` }
export async function main(words) {
  const [name, ...rest] = words
  if (!name || name === 'help' || name === '--help' || name === '-h') { console.log(help(rest[0])); return 0 }
  if (name === 'version' || name === '--version') { console.log(VERSION); return 0 }
  if (name === 'mcp') { const { serve } = await import('./mcp.mjs'); return serve(process.stdin, process.stdout, rest.includes('--few') || process.env.BONES_MCP === 'few') }
  // Sharing a game goes on until somebody ends it, and tells links on the way. What is measured is any program, with options of its own. What was told may lie anywhere.
  if (name === 'share' || name === 'measure' || name === 'telemetry') { const { main } = await import(`./${name}.mjs`); if (name === 'share' ? rest.includes('--help') : rest[0] === '--help') { console.log(help(name)); return 0 } try { return await main(rest) } catch (e) { if (!e.refusal) throw e; console.error(e.message); return 1 } }
  // Recording episodes, testing with players and playing tasks are programs of their own, written in Blood: tools/record, tools/players, tools/bench and tools/bench_models.
  const own = { record: 'recorder.main', players: 'players.main', bench: 'bench_run.main', bench_models: 'model_bench.main' }
  if (name === 'bench' && rest[0] === 'models') return main(['bench_models', ...rest.slice(1)])
  if (Object.hasOwn(own, name)) { const { spawn, spawnSync } = await import('node:child_process'), b = spawnSync('tools/blood', ['build', own[name], '-o', `build/${name}`, '--release'], { cwd: ROOT, encoding: 'utf8' })
    if (b.status !== 0) { console.error((b.stdout ?? '') + (b.stderr ?? b.error)); return 1 }
    // Ctrl-C reaches the program by itself; other signals are passed on, or it would go on alone.
    const p = spawn(`build/${name}`, rest, { cwd: ROOT, stdio: 'inherit' }); process.on('SIGINT', () => {}); for (const s of ['SIGTERM', 'SIGHUP']) process.on(s, () => p.kill(s))
    return new Promise(done => { p.on('error', e => { console.error(e.message); done(1) }); p.on('close', (code, sig) => { if (sig) console.error(`build/${name} was ended by ${sig}`); done(code ?? 1) }) }) }
  // `bones terrain guide` means `bones guide terrain`, wherever the command has no guide of its own.
  if (rest.length === 1 && rest[0] === 'guide' && meansGuide(name)) return main(hasGuide(name) ? ['guide', name] : ['help', name])
  if (!Object.hasOwn(OPS, name)) { console.error(said(noCommand(name, rest))); return 2 }
  if (rest.includes('--help')) { console.log(help(name)); return 0 }
  let args, session; try { args = parse(name, rest); session = new Session() } catch (e) { if (!e.refusal) throw e; console.error(said(e.message)); return 2 }
  // The first signal stops the work in order, the second at once.
  const t0 = Date.now(), stop = new AbortController(); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { if (stop.signal.aborted) process.exit(130); stop.abort() })
  try {
    const r = await OPS[name].run({ session, signal: stop.signal, say: t => { process.stderr.write(`${process.stderr.isTTY ? '\r\x1b[K' : ''}${t}\n`) }, progress: t => { if (process.stderr.isTTY) process.stderr.write(`\r\x1b[K${t}`); else if (name === 'playtest' || name === 'go') process.stderr.write(`${Math.round((Date.now() - t0) / 1000)} s: ${t}\n`) } }, args); if (process.stderr.isTTY) process.stderr.write('\r\x1b[K')
    const more = (r.images || []).map(rel).filter(f => !r.text.includes(f)); console.log(said(r.text + (more.length ? '\npictures: ' + more.join(', ') : ''))); return r.ok === false ? 1 : 0
  } catch (e) { if (!e.refusal) throw e; console.error(said(e.message)); return 1 }
}
