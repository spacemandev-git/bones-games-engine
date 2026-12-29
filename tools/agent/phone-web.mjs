// `bones phone … --web`: a game in the browser of a real phone, over the cable. A small server on this computer gives the page away and hears what it says; android.mjs (Chrome) and ios.mjs (WebKit) know how a phone
// comes to it, each with the same few words: `page` there. After an edit the same command builds what changed, and the page is loaded again: nothing is packed, signed or installed.
//   node phone-web.mjs     the server, a run of link.mjs: what to serve comes in BONES_PAGE, and it takes orders on the private socket in BONES_LINK
import { createServer, request } from 'node:http'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, realpathSync, statSync, watch } from 'node:fs'
import { extname, join, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ISOLATED } from '../browser.mjs'
import { ROOT, Refusal, rel, settings, sleep } from './core.mjs'
import * as blood from './build.mjs'
import { Runs, readLog, start } from './link.mjs'
import { load, suspicious } from './png.mjs'
import { dial } from './cable.mjs'
import { shotFile, spent, step } from './phone.mjs'

/// The port of the page on the phone. Always the same one, for a browser keeps saves and compiled shaders by the address. The next one is for the cable of an iPhone.
export const PORT = 8126
const KIND = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8' }

// ---- what the page and its workers are given on the way: they say here what they print and what goes wrong, and hear when to load again
const EARS = `if(!self.bonesEars){self.bonesEars=1;let q=[],on=0;const at=self.origin+'/bones/',load=()=>self.bonesLoad??0,send=()=>{on=0;const b=JSON.stringify({load:load(),said:q});q=[];fetch(at+'said',{method:'POST',body:b,keepalive:b.length<6e4}).catch(()=>{})},text=x=>{try{return typeof x==='string'?x:x?.stack?(String(x.stack).includes(String(x.message))?x.stack:x+'\\n'+x.stack):x&&typeof x==='object'?JSON.stringify(x):String(x)}catch{return String(x)}};
const say=self.bonesSay=(kind,...a)=>{if(q.length<500)q.push([kind,Math.round(performance.now()),a.map(text).join(' ').slice(0,4000)]);on||=setTimeout(send,40)};for(const k of['log','info','warn','error']){const f=console[k];console[k]=(...a)=>{say(k,...a);f.apply(console,a)}}
addEventListener('error',e=>say('fault',e.error??e.message??'did not load: '+(e.target?.src||e.target?.href||'?')),true);addEventListener('unhandledrejection',e=>say('fault',e.reason));new BroadcastChannel('bones').onmessage=e=>{self.bonesNew={...self.bonesNew,...e.data}}}`
const PAGE = `const news=new EventSource('/bones/news?load='+bonesLoad);news.addEventListener('again',()=>location.reload());const all=new BroadcastChannel('bones');news.addEventListener('files',e=>all.postMessage(JSON.parse(e.data)));const wake=()=>document.visibilityState==='visible'&&navigator.wakeLock?.request('screen').catch(()=>{});wake();addEventListener('visibilitychange',wake);
{let told='';const look=setInterval(()=>{const b=self.bones,m=document.getElementById('m'),w=m?.style.display==='grid'?m.textContent:'';if(w&&w!==told)bonesSay('fault',told=w);if(b?.stands()){clearInterval(look);bonesSay('first',innerWidth+'x'+innerHeight+(b.errors()?', '+b.errors()+' errors: '+b.text():''))}},50)}`
/// A file of the build as the phone gets it. The names in the page go without the mark of the build: it would fetch and compile a program of many megabytes again because a line of a level changed. The server says what changed.
export function dressed(name, b, n) {
  if (name === 'host.js') { // a browser tells a game no time of a file, so nothing is taken over while it runs: here it hears those of what an edit changed
    const t = b.toString().replace(/\b(asset|file)_time: \(\) => -1/g, '$1_time: (p, n) => self.bonesNew?.[str(p, n)] ?? -1'); if (t.split('self.bonesNew').length !== 3) throw Error('host.js names the times of files in another way now'); return Buffer.from(EARS.replaceAll('\n', '') + t)
  }
  if (name !== 'index.html') return b; const t = b.toString().replace(/('\.\/(?:host\.js|game\.wasm))\?v=\w*'/g, "$1'"), head = '<meta charset="utf-8">'
  if (!t.includes(head)) throw Error('the page of the build has no place for its ears any more'); return Buffer.from(t.replace(head, `${head}<script>self.bonesLoad=${n};${EARS}${PAGE}</script>`))
}
/// The server. `ask` gives its state: { port, load: how often the page was opened, seen, gone, said: [[load, kind, ms, text]] }.
export async function serve({ game, dir, say = console.log }) {
  let root = realpathSync(dir), used = Date.now(), n = 0, kept = {}, had = new Set(), again = new Set(); const said = [], open = new Set(), tags = new Map(), one = `/${game}/`
  const hear = (load, kind, ms, text) => { said.push([load || n, kind, ms, text]); if (said.length > 4000) said.splice(0, 1000); used = Date.now(); for (const [i, l] of text.split('\n').entries()) say(i ? `  ${l}` : `+${ms}ms ${{ fault: 'page error:', first: 'first picture,' }[kind] ?? kind} ${l}`) }
  const body = q => new Promise((ok, no) => { const l = []; let size = 0; q.on('data', d => { if ((size += d.length) > 4 << 20) q.destroy(); else l.push(d) }); q.on('end', () => { try { ok(JSON.parse(Buffer.concat(l))) } catch (e) { no(e) } }); q.on('error', no) })
  const tagOf = f => { const s = statSync(f), key = `${s.mtimeMs} ${s.size}`; let t = tags.get(f); if (t?.key !== key) tags.set(f, t = { key, tag: `"${createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 20)}"` }); return t.tag }
  const give = async (q, r) => {
    // Another site that this phone visits must not read here: its own name would stand there.
    if (!/^(localhost|127\.0\.0\.1):\d+$/.test(q.headers.host ?? '')) throw 0; used = Date.now(); const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname); for (const k in ISOLATED) r.setHeader(k, ISOLATED[k])
    if (p === '/bones/said' && q.method === 'POST') { const o = await body(q); for (const [k, ms, t] of o.said) hear(+o.load, String(k), +ms || 0, String(t)); return r.end() }
    if (p === '/bones/news') { r.setHeader('content-type', 'text/event-stream'); r.setHeader('cache-control', 'no-store'); r.write(': hello\n\n'); r.load = +u.searchParams.get('load'); open.add(r); q.on('close', () => { open.delete(r); used = Date.now(); if (r.load === n) kept.left = Date.now() }); return }
    if (p === '/favicon.ico') { r.statusCode = 204; return r.end() }
    if (!p.startsWith(one)) throw 0; const name = p === one ? 'index.html' : p.slice(one.length); let f; had.add(name); again.add(name); try { f = realpathSync(join(root, name)); if (!f.startsWith(root + sep) || !statSync(f).isFile()) throw 0 } catch { if (!name.endsWith('.baked')) hear(0, 'warn', 0, `the build has no ${name}`); throw 0 } // levels worked out beforehand are for players: a quick build has none
    r.setHeader('content-type', KIND[extname(f)] ?? 'application/octet-stream'); if (name === 'index.html') { n++; delete kept.left; had.clear(); r.setHeader('cache-control', 'no-store'); return r.end(dressed(name, readFileSync(f), n)) }
    const tag = tagOf(f); r.setHeader('etag', tag); r.setHeader('cache-control', 'no-cache'); if (q.headers['if-none-match'] === tag) { r.statusCode = 304; return r.end() }
    const b = dressed(name, readFileSync(f)), [, a, z] = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range ?? '') ?? []; r.setHeader('accept-ranges', 'bytes')
    if (a === undefined || +a >= b.length) { r.setHeader('content-length', b.length); return r.end(b) } const to = Math.min(z ? +z : Infinity, b.length - 1); r.statusCode = 206; r.setHeader('content-range', `bytes ${a}-${to}/${b.length}`); r.end(b.subarray(+a, to + 1))
  }
  const srv = createServer((q, r) => { q.socket.taken?.(); give(q, r).catch(() => { r.statusCode = 404; r.end() }) }); srv.keepAliveTimeout = srv.headersTimeout = srv.requestTimeout = 0 // connections through a cable wait for the browser
  await new Promise((ok, no) => srv.listen(0, '127.0.0.1', ok).once('error', no))
  const state = from => ({ port: srv.address().port, load: n, seen: [...open].some(r => r.load === n), gone: kept.left && ![...open].some(r => r.load === n) ? Date.now() - kept.left : 0, note: kept.note, asked: [...again], had: [...had], lines: said.length, said: said.filter(s => s[0] >= from) })
  return { srv, state, idle: () => open.size ? 0 : Date.now() - used,
    /// An order: `dir`, the folder of a new build; `again`, whether the page is loaded again; `files`, what has changed and may be taken over as it runs: `asked` then has what the page fetched since; `note`, what the caller wants to find here next time.
    order(o) { used = Date.now(); if (o.dir) root = realpathSync(o.dir); if (o.note) kept.note = o.note; if (o.files) { again.clear(); const at = Date.now(); for (const r of open) r.write(`event: files\ndata: ${JSON.stringify(Object.fromEntries(o.files.map(f => [f, at])))}\n\n`) } if (o.again) for (const r of open) r.write('event: again\ndata: \n\n'); return state(o.from ?? 0) } }
}
/// Keeps connections to the page's app on an iPhone waiting (tools/ios/page.m): it joins each of its browser's to one of them, for a phone cannot call this computer through its cable.
export async function wait(srv, udid, port, secret, { idle = 6, over = () => false } = {}) {
  let free = 0; while (!over()) {
    if (free >= idle) { await sleep(20); continue } const s = await dial(udid, port); if (!s) { await sleep(300); continue }
    free++; s.taken = () => { s.taken = () => {}; free-- }; s.on('close', () => s.taken()); s.on('error', () => {}); s.write(secret + '\n'); srv.emit('connection', s); s.resume()
  }
}

// ---- the command
/// Speaks to the server of a page: an order, or with nothing in it a question. Gives its state.
const orders = (r, o = {}) => new Promise((ok, no) => { const q = request({ socketPath: r.sock, method: 'POST', path: '/' }, a => { let t = ''; a.setEncoding('utf8').on('data', d => { t += d }).on('end', () => ok(JSON.parse(t))) }); q.on('error', no); q.setTimeout(20000, () => q.destroy(Error('it does not answer'))); q.end(JSON.stringify(o)) })
const runs = (ctx, s) => Runs.list(ctx.session).filter(r => r.part === 'page' && r.system === s), found = (ctx, g, s) => runs(ctx, s).filter(r => r.game === g).at(-1)
const closed = (g, s) => new Refusal(`the page of ${g} is not open on a phone`, `tools/bones phone start ${g} --web --system ${s}`)
const line = ([, k, ms, t]) => `${(ms / 1000).toFixed(1).padStart(6)} s  ${{ log: '', info: '', fault: 'ERROR ' }[k] ?? k + ': '}${t}`
/// What every file of a build holds, to say what an edit changed: { name: digest }.
const files = (d, at = '') => Object.fromEntries(readdirSync(join(d, at), { withFileTypes: true }).flatMap(e => e.isDirectory() ? Object.entries(files(d, at + e.name + '/')) : [[at + e.name, createHash('sha256').update(readFileSync(join(d, at, e.name))).digest('hex').slice(0, 16)]]))
export const differ = (was, now) => [...new Set([...Object.keys(was), ...Object.keys(now)])].filter(f => f !== 'index.html' && was[f] !== now[f]).sort()
/// Waits until the page that was opened as number `load` shows its first picture, or says that it cannot. `heard` gets each line until then. Gives { first, faults, lines }.
export async function until(ask, load, { heard = () => {}, signal, most = 300000, tick = 60 } = {}) {
  let told = 0; const t0 = Date.now(), look = async () => { const s = await ask(load), mine = s.said.filter(x => x[0] === load); for (const x of mine.slice(told)) if (x[1] !== 'first') heard(x); told = mine.length; return { s, first: mine.find(x => x[1] === 'first'), faults: mine.filter(x => x[1] === 'fault') } }
  for (; ; await sleep(tick)) {
    if (signal?.aborted) throw new Refusal('cancelled'); const { s, first, faults } = await look(), took = Date.now() - t0
    // One that stands may still say in its first moments what is wrong, and one that failed says more than one thing.
    if (first) { await sleep(300); return { first, faults: (await look()).faults, lines: told } } if (faults.length && took > 3000) return { faults, lines: told }
    if (s.load < load && took > 20000) throw new Refusal('the phone did not ask for the page', 'look at its screen: it must be unlocked, and the browser may ask something. Then the same command again')
    if (s.gone > 4000) throw new Refusal('the page is gone: somebody closed it, or the phone ended it, as a rule for want of memory', 'the same command opens it again'); if (took > most) throw new Refusal(`the page showed nothing in ${most / 1000} s`, 'the same command with "log" in place of "start" gives what it said')
  }
}
/// One round, the same for the first start and after each edit: build, hand over, load, first picture. `only`: null when the build brought nothing new.
async function round(ctx, a, args, s, page, only) {
  const g = a.game, set = new URLSearchParams(settings(g, args.env)).toString(), path = `/${g}/${set && '?' + set}`; let r = found(ctx, g, s), was = r && await orders(r).catch(() => null); if (r && !was) { Runs.stop(ctx.session, r); r = null }
  const dir = await step(ctx, 'build', () => blood.build({ ...ctx, quick: !args.full }, g, true)), now = files(dir), fresh = was && differ(was.note?.files ?? {}, now); if (only && was?.seen && !fresh.length) return null
  if (!r) {
    for (const o of runs(ctx, s)) { await page.close(ctx, args, (await orders(o).catch(() => ({}))).note ?? {}); Runs.stop(ctx.session, o) } // one page at a time has the port
    const p = start(ctx.session, g, { child: { cmd: process.execPath, args: [import.meta.filename], env: { BONES_PAGE: JSON.stringify({ game: g, dir, cable: await page.cable?.(ctx, args) }) } }, part: 'page', headless: false, idle: 0 }); p.r.system = s; Runs.keep(ctx.session, p.r); r = p.r
    for (const t0 = Date.now(); !was; await sleep(20)) { was = await orders(r).catch(() => null); if (!was && (p.code !== undefined || Date.now() - t0 > 20000)) { const why = readLog(r); Runs.stop(ctx.session, r); throw new Refusal(`the server of the page did not start\n${why}`) } }
  }
  const text = `; new: ${fresh?.slice(0, 5).join(', ')}${fresh?.length > 5 ? ` and ${fresh.length - 5} more` : ''}`
  // Files alone go into the game as it runs. One that it had and does not fetch again now, it reads only at its start.
  if (r && was.seen && fresh?.length && was.note.path === path && !!was.note.safari === !!args.safari && fresh.every(f => now[f] && !/\.(wasm|js|json)$/.test(f))) {
    const note = { ...was.note, files: now }, want = fresh.filter(f => was.had.includes(f)); await orders(r, { dir, note, files: fresh }); let s_; const all = await step(ctx, 'take over', async () => { for (const t0 = Date.now(); Date.now() - t0 < 2500; await sleep(30)) { s_ = await orders(r, { from: was.load }); if (want.every(f => s_.asked.includes(f))) return true } return false })
    if (all) { await sleep(400); s_ = await orders(r, { from: was.load }); const heard = s_.said.slice(was.lines - s_.lines || s_.said.length), faults = heard.filter(x => x[1] === 'fault'); return { r, note, load: was.load, lines: args.follow ? undefined : s_.said.length, ok: !faults.length, text: `${want.length ? `${g} took it over as it runs` : `${g} has not needed it yet`}${text}${args.follow || !heard.length ? '' : `\n${heard.slice(-12).map(line).join('\n')}`}` } }
  }
  const load = was.load + 1, note = { ...was.note, path, files: now }, same = was.seen && was.note.path === path && !!was.note.safari === !!args.safari, at = { path, port: was.port, secret: r.token }; await orders(r, { dir, note, again: same })
  // Opened by its own hand it goes on as it is; only what the system forgets with each page is done again.
  if (same) await page.again?.(ctx, a, args, note, () => orders(r).then(x => x.load >= load)); else { Object.assign(note, await step(ctx, 'phone', () => page.open(ctx, a, args, note, at))); await orders(r, { note }) }
  const heard = [], u = await step(ctx, 'load', () => until(from => orders(r, { from }), load, { heard: x => { heard.push(x); if (args.follow) ctx.say(line(x)) }, signal: ctx.signal }))
  return { r, note, load, lines: u.lines, ok: !!u.first && !u.faults.length, text: `${u.first ? `${g} shows its first picture ${(u.first[2] / 1000).toFixed(1)} s after the page was opened, ${u.first[3]}` : `${g} did not start`}${fresh?.length ? text : ''}${args.follow || !heard.length ? '' : `\n${heard.slice(-12).map(line).join('\n')}`}` }
}
/// The folders whose files end up in the page, watched together.
function edits(g, heard) {
  const dirs = [...new Set([...blood.madeOf(g, false), 'engine/rhi/web', 'library/models', 'library/styles', 'library/effects'])].filter(d => existsSync(join(ROOT, d))), all = dirs.map(d => watch(join(ROOT, d), { recursive: true }, (_, f) => { if (!f || !/(^|[\\/])(\.|third_party[\\/])|~$|\.(tmp|swp)$/.test(f)) heard() })); return () => { for (const w of all) w.close() }
}
const next = (g, s) => `next: edit, then the same command again, or add --follow; bones phone picture|play|log|stop ${g} --web --system ${s}`
async function begin(ctx, a, args, s, page) {
  if (args.follow && ctx.say === ctx.progress) throw new Refusal('--follow goes on until somebody ends it, so it is not served here', 'after each edit give the same command without it') // an agent's client has one voice for both
  let last = 0; const end = args.follow ? edits(a.game, () => { last = Date.now() }) : () => {} // from here on: somebody may save while the first page loads
  try {
  const first = await round(ctx, a, args, s, page), kind = args.full ? '' : '\na QUICK build: one thread, larger and slower than what players get. For a judgement of speed: --full'
  if (!args.follow) return { ok: first.ok, text: `${first.text}${kind}\n${next(a.game, s)}` }
  ctx.say(`${first.text}${kind}\n${spent(ctx)}\nwaiting for edits; Ctrl-C ends that, and the page stays open`); let { r, load, lines } = first, gone = false
  while (!ctx.signal?.aborted) {
    await sleep(80); const st = await orders(r, { from: load }).catch(() => null); if (!st) return { ok: false, text: `the page of ${a.game} was stopped` }
    if (st.load > load) { load = st.load; lines = 0 } const mine = st.said.filter(x => x[0] === load); for (const x of mine.slice(lines)) if (x[1] !== 'first') ctx.say(line(x)); lines = mine.length
    if (st.gone > 4000 && !gone) ctx.say('the page is gone: somebody closed it, or the phone ended it. The next edit opens it again'); gone = st.gone > 4000
    if (!last || Date.now() - last < 120) continue; last = 0; const c = { ...ctx, steps: [], began: performance.now() } // an editor writes a file in more than one step
    try { const n = await round(c, a, args, s, page, true); if (n) { r = n.r; load = n.load; lines = n.lines ?? lines; ctx.say(`${n.text}\n${spent(c)}`) } else ctx.say('built, and the page is the same as before') } catch (e) { if (!e.refusal || ctx.signal?.aborted) throw e; ctx.say(e.message) }
  } return { text: '' }
  } catch (e) { if (!args.follow || !ctx.signal?.aborted) throw e; return { text: '' } } finally { end() }
}
/// The state of the page and what was noted when it was opened, for a command that needs it there.
async function opened(ctx, g, s) { const r = found(ctx, g, s), st = r && await orders(r).catch(() => null); if (!st?.seen) throw closed(g, s); return { r, st, note: st.note } }
async function seen(ctx, a, args, s, page, todo) {
  const { st, note } = await opened(ctx, a.game, s), f = shotFile(ctx, a, args.out, `${s}-web`); await page.film(ctx, a, args, note, f, todo); const im = load(f), bad = suspicious(im), { said } = await orders(found(ctx, a.game, s), { from: st.load }), faults = said.slice(st.said.filter(x => x[0] >= st.load).length).filter(x => x[1] === 'fault')
  return { ok: !bad && !faults.length, images: [f], text: [`${rel(f)}: ${im.w}x${im.h}`, bad && `PROBLEM ${bad}`, ...faults.map(line)].filter(Boolean).join('\n') }
}
export const web = {
  start: begin,
  picture: (ctx, a, args, s, page) => seen(ctx, a, args, s, page),
  async play(ctx, a, args, s, page) { if (!await opened(ctx, a.game, s).catch(e => { if (!e.refusal) throw e })) await round(ctx, a, args, s, page); return seen(ctx, a, args, s, page, args.play) },
  async log(ctx, a, args, s) { const r = found(ctx, a.game, s); if (!r) throw closed(a.game, s); return { text: readLog(r, Math.min(Math.max(Math.round(args.lines ?? 40), 1), 2000)) || 'the log is empty' } },
  async stop(ctx, a, args, s, page) { const r = found(ctx, a.game, s); if (!r) throw closed(a.game, s); await page.close(ctx, args, (await orders(r).catch(() => ({}))).note ?? {}); Runs.stop(ctx.session, r); return { text: `the page of ${a.game} is closed` } }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const o = JSON.parse(process.env.BONES_PAGE), secret = process.env.BONES_LINK_TOKEN, s = await serve(o); if (o.cable) wait(s.srv, o.cable, PORT + 1, secret)
  createServer((q, r) => { let t = ''; q.setEncoding('utf8').on('data', d => { t += d }).on('end', () => { try { r.end(JSON.stringify(s.order(JSON.parse(t || '{}')))) } catch (e) { r.statusCode = 400; r.end(JSON.stringify({ error: e.message })) } }) }).listen(process.env.BONES_LINK)
  // Nobody has looked for half an hour, or the checkout is gone: the server goes, too.
  setInterval(() => { if (s.idle() > 1800000 || !existsSync(o.dir)) process.exit(0) }, 60000); process.on('SIGTERM', () => process.exit(0))
}
