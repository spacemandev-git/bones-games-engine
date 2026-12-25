// Model Context Protocol over stdio: one JSON-RPC 2.0 message per line. Nothing else may be written to stdout.
import { existsSync, readdirSync, realpathSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { OPS, checked, pictureFor } from './ops.mjs'
import { ROOT, VERSION, Session, alive } from './core.mjs'
import { Runs } from './link.mjs'

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'], LIMIT = 4 << 20
const INSTRUCTIONS = `Bones is a game engine in the Blood language, made to be driven by you. For game descriptions call guide with idea first, then implement the relevant mechanics and checks. Pass the same idea to new for starter selection. Respect explicit exclusions. Loop: api (what the engine offers: signatures, fields, defaults) and docs (guides) -> edit files -> check -> screenshot or sheet (look critically) -> play or playtest -> profile -> preflight. "run" keeps a game open for play, look, state, set, call and time. Read AGENTS.md before writing Blood, docs/AGENTS_GUIDE.md for the way from an idea to a tested game.`
const READ_ONLY = new Set(['list', 'api', 'docs', 'check', 'lint', 'status', 'state', 'log', 'guide'])
const LOCAL = new Set([...READ_ONLY, 'compare', 'stop'])
const MAX_CALLS = 16
const schema = args => ({ type: 'object', properties: Object.fromEntries(Object.entries(args).map(([k, s]) => [k, { type: s.type, description: s.about, ...(s.choices ? { enum: s.choices } : {}), ...(s.type === 'object' ? { additionalProperties: { type: 'string' } } : {}) }])), required: Object.keys(args).filter(k => args[k].required), additionalProperties: false })
const tools = Object.entries(OPS).map(([name, o]) => ({ name, description: o.about, inputSchema: schema(o.args), annotations: { readOnlyHint: READ_ONLY.has(name), openWorldHint: !LOCAL.has(name) } }))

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
export async function serve(input, output) {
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
    const name = p?.name; if (typeof name !== 'string' || !Object.hasOwn(OPS, name)) return fail(id, -32602, `there is no tool "${name}". Tools: ${Object.keys(OPS).join(', ')}`)
    const stop = new AbortController(), token = p._meta?.progressToken; let step = 0; running.set(id, stop)
    const progress = t => { if (token !== undefined) send({ method: 'notifications/progress', params: { progressToken: token, progress: ++step, message: t } }) }
    try {
      const r = await OPS[name].run({ session, signal: stop.signal, progress }, checked(name, p.arguments ?? {})); if (stop.signal.aborted) return
      send({ id, result: { content: [{ type: 'text', text: r.text }, ...(r.images || []).map(f => ({ type: 'image', data: pictureFor(f).toString('base64'), mimeType: 'image/png' }))], isError: r.ok === false } })
    } catch (e) {
      if (stop.signal.aborted) return; if (!e.refusal) console.error(e)
      send({ id, result: { content: [{ type: 'text', text: e.refusal ? e.message : `internal error in ${name}: ${e.message}\nDo: report this; the server is still running` }], isError: true } })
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
    if (method === 'tools/list') return send({ id, result: { tools } })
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
