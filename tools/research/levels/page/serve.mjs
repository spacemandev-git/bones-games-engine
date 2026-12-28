#!/usr/bin/env node
// page/serve.mjs [port=8090] [host=ADDRESS]: the page for people. Two levels, play both, which one again? Answers go to page/answers.jsonl, one line each.
// For the local network only: it listens on one private address of this machine (the first it finds, or host=…) and turns away every caller whose address is not private.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import crypto from 'node:crypto'
const here = new URL('.', import.meta.url).pathname, opt = Object.fromEntries(process.argv.slice(2).map(a => a.split('=')))
const priv = a => { a = a.replace(/^::ffff:/, ''); return a === '::1' || /^127\./.test(a) || /^10\./.test(a) || /^192\.168\./.test(a) || /^172\.(1[6-9]|2\d|3[01])\./.test(a) || /^169\.254\./.test(a) || /^f[cd]|^fe80/i.test(a) }
const own = Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal && priv(i.address)).map(i => i.address)
const host = opt.host ?? own[0] ?? '127.0.0.1', port = +(opt.port ?? 8090)
if (!priv(host)) { console.error(`${host} is not an address of a local network; the page is not for the internet`); process.exit(1) }
const pairs = JSON.parse(fs.readFileSync(here + '../build/page/pairs.json')), open = new Map()
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)) }
http.createServer((req, res) => {
  if (!priv(req.socket.remoteAddress ?? '')) return send(res, 403, { error: 'this page is for the local network only' })
  const url = new URL(req.url, 'http://x')
  if (req.method === 'GET' && url.pathname === '/') return send(res, 200, fs.readFileSync(here + 'index.html'), 'text/html; charset=utf-8')
  if (req.method === 'GET' && url.pathname === '/pair') {
    // Which pair, and which of the two is A, is thrown here; the page learns who made what only with the answer.
    const n = url.searchParams.has('n') ? Math.abs(+url.searchParams.get('n')) % pairs.length : crypto.randomInt(pairs.length), flip = crypto.randomInt(2) === 1, p = pairs[n], token = crypto.randomBytes(8).toString('hex')
    open.set(token, { n, flip, at: Date.now() }); if (open.size > 5000) open.delete(open.keys().next().value)
    return send(res, 200, { token, A: (flip ? p.b : p.a).level, B: (flip ? p.a : p.b).level })
  }
  if (req.method === 'POST' && url.pathname === '/answer') { let body = ''; req.on('data', c => { body += c; if (body.length > 20000) req.destroy() }); req.on('end', () => {
      let a; try { a = JSON.parse(body) } catch { return send(res, 400, { error: 'not JSON' }) }
      const o = open.get(a.token); if (!o || !['A', 'B', 'none'].includes(a.again)) return send(res, 400, { error: 'unknown pair or answer' }); open.delete(a.token)
      const p = pairs[o.n], A = o.flip ? p.b : p.a, Bq = o.flip ? p.a : p.b
      const row = { at: new Date().toISOString(), who: String(a.who ?? '').slice(0, 40), again: a.again, why: String(a.why ?? '').slice(0, 400), A: A.who, idA: A.id, B: Bq.who, idB: Bq.id, played: a.played ?? null, input: String(a.input ?? '').slice(0, 20) }
      fs.appendFileSync(here + 'answers.jsonl', JSON.stringify(row) + '\n'); send(res, 200, { A: A.who, B: Bq.who }) }); return }
  send(res, 404, { error: 'nothing here' })
}).listen(port, host, () => console.log(`which again? http://${host}:${port}/   (local network only; answers in page/answers.jsonl; stop with Ctrl-C)`))
