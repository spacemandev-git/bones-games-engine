// node tools/telemetry.mjs [PORT] [--file OUT.jsonl] [--fail N [SECONDS]]: takes what a game or a server on this machine tells about itself, OTLP/JSON over HTTP, and says it in words. `bones run GAME --tell` starts it by itself.
//   PORT     4318 unless you say so, where a Collector listens too; 0 takes a free one
//   --file   keeps each letter as a line of this file instead of saying it, as the file exporter of an OpenTelemetry Collector does: bones telemetry read OUT.jsonl
//   --fail   answers the first N letters with 503, and that they may come again after so many seconds: to see that a game comes to no harm by it
// It listens on 127.0.0.1 alone, and nothing it hears goes anywhere else.
import { createServer } from 'node:http'
import { appendFileSync } from 'node:fs'
import { KINDS, faults, words } from './agent/telemetry.mjs'

const MOST = 4 << 20 // bytes of a letter; those of a game have about 20,000

/// Answers { url, letters, bad, close }. `say` gets lines of words, `file` whole letters. Pages of any address of this machine may send, others not.
export function receive({ port = 4318, file, fail = 0, retry = 0, say = () => {} } = {}) {
  const at = { letters: 0, bad: 0 }, ours = o => /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(o)
  const server = createServer((q, r) => {
    const from = q.headers.origin, cors = from && ours(from) ? { 'Access-Control-Allow-Origin': from, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Expose-Headers': 'Retry-After', 'Access-Control-Max-Age': '7200', Vary: 'Origin' } : {}, end = (code, text = '', more = {}) => { r.writeHead(code, { ...cors, ...more, 'Content-Type': code === 200 ? 'application/json' : 'text/plain' }).end(text) }
    if (from && !ours(from)) { q.resume(); return end(403, 'only pages of this machine') }
    if (q.method === 'OPTIONS') return end(204)
    const path = q.url.split('?')[0]; if (q.method !== 'POST' || !KINDS[path]) { q.resume(); return end(404, `POST to ${Object.keys(KINDS).join(', ')}`) }
    const parts = []; let size = 0; q.on('data', d => { size += d.length; if (size <= MOST) parts.push(d) }); q.on('end', () => {
      if (size > MOST) return end(413, 'too large')
      if (at.letters + at.bad < fail) { at.bad++; say([`${path}: answered 503, as asked`]); return end(503, '', retry ? { 'Retry-After': String(retry) } : {}) }
      if (!/^application\/json\b/.test(q.headers['content-type'] ?? '')) { at.bad++; say([`WRONG  a letter as ${q.headers['content-type'] ?? 'nothing'}: this one reads application/json`]); return end(415, 'application/json only') }
      const body = Buffer.concat(parts).toString('utf8'); let x, bad; try { x = JSON.parse(body); bad = faults(path, x) } catch (e) { bad = [`no JSON: ${e.message}`] }
      if (bad.length) { at.bad++; say(bad.map(b => `WRONG  ${path}: ${b}`)); return end(400, bad.join('\n')) }
      at.letters++; if (file) appendFileSync(file, JSON.stringify(x) + '\n'); else say(words(path, x)); end(200, '{}')
    })
  })
  return new Promise((ok, no) => { server.on('error', no); server.listen(port, '127.0.0.1', () => ok(Object.assign(at, { url: `http://127.0.0.1:${server.address().port}`, close: () => { server.close(); server.closeIdleConnections() } }))) })
}

if (process.argv[1] === import.meta.filename) {
  const args = process.argv.slice(2), o = { say: l => { for (const x of l) console.log(x) } }, usage = t => { console.error(`${t}\nnode tools/telemetry.mjs [PORT] [--file OUT.jsonl] [--fail N [SECONDS]]`); process.exit(2) }, whole = () => /^\d+$/.test(args[0] ?? '') ? +args.shift() : undefined; let game
  while (args.length) { const a = args.shift(); if (a === '--file') o.file = args.shift() ?? usage('--file needs a name'); else if (a === '--fail') { o.fail = whole() ?? usage('--fail needs a number'); o.retry = whole() } else if (a === '--with') game = true; else if (/^\d+$/.test(a)) o.port = +a; else usage(`not understood: ${a}`) }
  let at; try { at = await receive(o) } catch (e) { console.error(e.code === 'EADDRINUSE' ? `port ${o.port ?? 4318} is taken: name another one, or 0 for a free one` : e.message); process.exit(1) }
  console.log(game ? at.url : `listens on ${at.url}${o.file ? `, writes to ${o.file}` : ''}; Ctrl-C ends it`)
  // --with: from tools/agent/tell.mjs. The first line it hears is the process of the game; when that has ended, it waits for the last letters and ends too.
  if (game) {
    const pid = await new Promise(ok => { let t = ''; process.stdin.on('data', d => { t += d; if (t.includes('\n')) ok(+t) }).on('end', () => ok(+t)) }); process.stdin.destroy()
    const alive = () => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
    const look = setInterval(() => { if (pid && alive()) return; clearInterval(look); setTimeout(() => process.exit(0), 1000) }, 250)
  }
}
