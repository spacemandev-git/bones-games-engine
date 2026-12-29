// Model Context Protocol over stdio: one JSON-RPC 2.0 message per line. Nothing else may be written to stdout.
import { existsSync, readdirSync, realpathSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { OPS, checked, pictureFor } from './ops.mjs'
import { ROOT, VERSION, Session, alive, said } from './core.mjs'
import { help, parse, noCommand, meansGuide, meantGame } from './cli.mjs'
import { hasGuide } from './guide.mjs'
import { Runs } from './link.mjs'

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'], LIMIT = 4 << 20
const INSTRUCTIONS = `Bones is a game engine in the Blood language, made to be driven by you. A game: guide with the topic third (or first, side, top, race, tiles, blocks, board) is one page with a whole running game, all you read before you write; guide with idea gives a plan for your words. Then new, edit the files, check after every edit, screenshot (look critically), playtest. A name, or a wish in plain words: api. "run" keeps a game open for play, look, state, set, call and time. Do not read the source in engine/ or library/: api and check answer. AGENTS.md says the same in one table, also for models, pictures, sounds, and what done means.`
const READ_ONLY = new Set(['list', 'api', 'docs', 'check', 'lint', 'status', 'state', 'log', 'guide'])
const LOCAL = new Set([...READ_ONLY, 'compare', 'stop'])
const MAX_CALLS = 16
// What the list says about an argument. A long text that several tools share (the steps of an input, the settings of a game, an art style) stands whole at one tool,
// and at the others with its beginning and the name of that tool: it was 4,000 letters said six times.
const HOME = { play: 'play', input: 'play', env: 'run', style: 'model', idea: 'new' }, first = t => t.split('\n')[0].split(/(?<=\.) |, such as |, for example | \(|; /)[0]
const told = (name, k, s) => HOME[k] && HOME[k] !== name && OPS[HOME[k]] && (s.about.length > 150 || s.about.length > 100 && OPS[HOME[k]].args[k]?.about === s.about) ? `${first(s.about).replace(/\.$/, '')}, as at the tool ${HOME[k]}${k === 'play' ? ': hold W 2s, press Space, click 320 180' : ''}` : s.about
const schema = (name, args) => ({ type: 'object', properties: Object.fromEntries(Object.entries(args).map(([k, s]) => [k, { type: s.type, description: told(name, k, s), ...(s.choices ? { enum: s.choices } : {}), ...(s.type === 'object' ? { additionalProperties: { type: 'string' } } : {}) }])), ...(Object.values(args).some(s => s.required) ? { required: Object.keys(args).filter(k => args[k].required) } : {}), additionalProperties: false })
// A tool with recipes names its page first: one call gives all for a first recipe. The list carried the beginning of both pages, 2,700 letters (held by make.test).
const about = (name, o) => o.paged ? `Begin with do=guide: one page, all you need for a first recipe. ${o.about}` : o.about
// A hint is written where it differs from what the protocol takes without it (not read-only, open world): it was 2,400 letters of `false` and `true`.
const hints = name => ({ ...(READ_ONLY.has(name) ? { readOnlyHint: true } : {}), ...(LOCAL.has(name) ? { openWorldHint: false } : {}) }), some = o => Object.keys(o).length ? { annotations: o } : {}
const tools = Object.entries(OPS).map(([name, o]) => ({ name, description: about(name, o), inputSchema: schema(name, o.args), ...some(hints(name)) }))
// `bones mcp --few`: the tools that every game needs, and one for all the others, written as on the command line. A sixth of the letters in a session that never makes a model.
// Every name is still answered when it is called.
const FEW = ['guide', 'api', 'new', 'go', 'check', 'test', 'screenshot', 'review', 'playtest', 'run', 'play', 'look', 'state', 'log', 'stop']
const REST = { name: 'bones', description: `Every other command of the engine, written as on its command line: "model look build/chair.txt", "assets search garden chair", "sound render \\"heavy wooden door slams\\" --save build/door.wav". Commands: ${Object.keys(OPS).filter(n => !FEW.includes(n)).join(', ')}. "help" lists them with a line each, "help model" explains one with its options, "model guide" is the page to read before a first recipe.`, inputSchema: { type: 'object', properties: { command: { type: 'string', description: 'the command and its words, without "bones" in front; words with spaces in quotes' } }, required: ['command'], additionalProperties: false }, annotations: { readOnlyHint: false, openWorldHint: true } }
const few = [...tools.filter(t => FEW.includes(t.name)), REST]
/// The words of a command line: quotes keep words together, a backslash keeps the next sign.
export function words(line) { const out = []; let w = '', q = '', any = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '\\' && i + 1 < line.length && q !== "'") { w += line[++i]; any = true } else if (q) { if (c === q) q = ''; else w += c } else if (c === '"' || c === "'") { q = c; any = true } else if (/\s/.test(c)) { if (any || w) out.push(w); w = ''; any = false } else w += c } if (any || w) out.push(w); return out }

// One bounded buffer per connection. Count bytes before decoding, including the last chunk of a line.
export function messages(input, receive, fail) {
  const buf = Buffer.allocUnsafe(LIMIT)
  let n = 0, skip = false
  input.on('data', chunk => {
    const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    for (let i = 0; i < data.length;) {
      const nl = data.indexOf(10, i), end = nl < 0 ? data.length : nl
      if (!skip && n + end - i > LIMIT) { skip = true; fail(null, -32600, `a message may be at most ${LIMIT} bytes`) }
      if (!skip) n += data.copy(buf, n, i, end)
      if (nl < 0) break
      const line = skip ? '' : buf.toString('utf8', 0, n).trim()
      skip = false; n = 0; i = nl + 1
      if (!line) continue
      let m
      try { m = JSON.parse(line) } catch { fail(null, -32700, 'this line is not JSON'); continue }
      receive(m)
    }
  })
}

/// Serves until the input ends. Every server is its own session, so assistants do not disturb each other.
export async function serve(input, output, short = process.env.BONES_MCP === 'few') {
  const session = new Session(process.env.BONES_SESSION || `mcp-${process.pid}`), running = new Map(); let ready = false
  // Folders and games of servers that are gone.
  try {
    for (const d of readdirSync(join(ROOT, 'build/agent'))) {
      const m = /^mcp-(\d+)$/.exec(d)
      if (!m || alive(+m[1])) continue
      const s = new Session(d), records = join(s.dir, 'run')
      if (realpathSync(s.dir) !== s.dir) continue
      for (const r of Runs.list(s)) Runs.stop(s, r)
      if (existsSync(records) && readdirSync(records).length) continue
      rm(s.dir, { recursive: true, force: true }).catch(() => {})
    }
  } catch {}
  const send = m => output.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n'), fail = (id, code, message) => send({ id, error: { code, message } })
  async function call(id, p) {
    let name = p?.name, given = p?.arguments ?? {}
    // One tool for every command: its line is read as the command line reads it.
    if (name === 'bones') { let w = words(String(given.command ?? '')).filter((x, i) => i || x !== 'bones'); const say = (text, isError) => send({ id, result: { content: [{ type: 'text', text: said(text) }], ...(isError ? { isError } : {}) } })
      if (w.length === 2 && w[1] === 'guide' && meansGuide(w[0])) w = hasGuide(w[0]) ? ['guide', w[0]] : ['help', w[0]]
      if (!w.length || w[0] === 'help' || w.includes('--help')) return say(help(w[0] === 'help' ? w[1] : w[0]))
      if (w[0] === 'share' || w[0] === 'mcp') return say(`"${w[0]}" goes on until somebody ends it, so it is not served here\nDo: start it in a terminal: tools/bones ${w.join(' ')}`, true)
      if (!Object.hasOwn(OPS, w[0])) return say(noCommand(w[0], w.slice(1)), true)
      // The page as it is delivered is visited from the command line alone: a folder from outside must never become an argument here.
      const page = ['build', 'screenshot', 'playtest'].includes(w[0]) && w.find(x => /^--(quick|keys|folder)(=|$)/.test(x)); if (page) return say(`${page.split('=')[0]} of ${w[0]} visits the page with a real browser, which the command line does and this server does not\nDo: run it in a terminal: tools/bones ${w.map(x => /[\s"]/.test(x) ? JSON.stringify(x) : x).join(' ')}`, true)
      try { name = w[0]; given = parse(name, w.slice(1)) } catch (e) { if (!e.refusal) throw e; return say(e.message, true) } }
    if (typeof name !== 'string' || !Object.hasOwn(OPS, name)) return fail(id, -32602, `there is no tool "${name}". Tools: ${Object.keys(OPS).join(', ')}`)
    const stop = new AbortController(), token = p._meta?.progressToken; let step = 0; running.set(id, stop)
    const progress = t => { if (token !== undefined) send({ method: 'notifications/progress', params: { progressToken: token, progress: ++step, message: t } }) }
    try {
      const r = await OPS[name].run({ session, signal: stop.signal, progress, say: progress }, checked(name, meantGame(name, given))); if (stop.signal.aborted) return
      send({ id, result: { content: [{ type: 'text', text: said(r.text) }, ...(r.images || []).map(f => ({ type: 'image', data: pictureFor(f).toString('base64'), mimeType: 'image/png' }))], isError: r.ok === false } })
    } catch (e) {
      if (stop.signal.aborted) return; if (!e.refusal) console.error(e)
      send({ id, result: { content: [{ type: 'text', text: e.refusal ? said(e.message) : `internal error in ${name}: ${e.message}\nDo: report this; the server is still running` }], isError: true } })
    } finally { running.delete(id) }
  }
  function handle(m) {
    if (m === null || typeof m !== 'object' || Array.isArray(m) || m.jsonrpc !== '2.0') return fail(m?.id ?? null, -32600, Array.isArray(m) ? 'batches are not supported: send one message per line' : 'a message needs "jsonrpc": "2.0"')
    if (m.method === undefined && ('result' in m || 'error' in m)) return
    const { id, method, params } = m; if (typeof method !== 'string') return fail(id ?? null, -32600, 'a request needs a method')
    if (id === undefined) { if (method === 'notifications/cancelled') running.get(params?.requestId)?.abort(); return }
    if (typeof id !== 'string' && typeof id !== 'number') return fail(null, -32600, 'the id must be a text or a number')
    if (method === 'initialize') { ready = true; const v = params?.protocolVersion; return send({ id, result: { protocolVersion: VERSIONS.includes(v) ? v : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'bones', version: VERSION }, instructions: INSTRUCTIONS } }) }
    if (method === 'ping') return send({ id, result: {} })
    if (!ready) return fail(id, -32002, 'send initialize first')
    if (method === 'tools/list') return send({ id, result: { tools: short ? few : tools } })
    if (method === 'tools/call') {
      if (running.has(id)) return fail(id, -32600, 'this id is already in use')
      if (running.size >= MAX_CALLS) return fail(id, -32000, `at most ${MAX_CALLS} calls can run together`)
      return call(id, params)
    }
    fail(id, -32601, `there is no method "${method}"`)
  }
  return new Promise(done => {
    messages(input, handle, fail)
    const end = () => { for (const s of running.values()) s.abort(); for (const r of Runs.list(session)) Runs.stop(session, r); done(0) }
    input.on('end', end); output.on('error', end); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, end)
  })
}
