// tools/web-kept.mjs DIR: works out beforehand what the game in DIR makes at its start, so that no player's phone has to. It plays the finished DIR/game.wasm without a card (tools/wasm/alone.mjs)
// and puts what the game hands to `app.keep` into DIR/game.kept, where `app.recall` finds it at the first visit. One way for all that has a key: people with their moves, ground, models, ways, land.
// What counts as the same:
// - A result has the key that the game gave it: the engine's version and every word, file and setting it was made from. A file that was changed later has another key, and the game makes it anew.
// - The whole file counts only for the very game.wasm it came from. Both carry one name, made from all of the game's code, game.kept in its head and game.wasm in a section `bones.kept`; host.js compares them.
// - The game is played twice, as on a phone and as on a desktop, with other clocks. What is not the same to the bit in both, or asked for in one alone, stays out.
// Only what comes sooner over a phone's line than a phone makes it goes in. A build with BONES_BAKE=0 has none of it. A fault here stops no build: the game then makes everything itself.
import { createHash } from 'node:crypto'; import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { gzipSync } from 'node:zlib'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { CARDS, alone } from './wasm/alone.mjs'
const SECTION = 'bones.kept', MARK = 'BONESKPT', LINE = 20e6 / 8000 // bytes in a millisecond at 20 Mbit/s
const CLEAR = 1.5 // how many times longer than its way a result has to take: one that takes about as long gains nothing, and would be in the file or not as the machine is busy
const LEAST = 5, PHONE = 2 // ms here: less is not worth a line in the list; and a phone's browser takes at least twice as long as this machine, whose start is timed without what stands in its way
const leb = n => { const o = []; do { o.push(n & 127 | (n > 127 ? 128 : 0)); n >>>= 7 } while (n); return o }
/** A game.wasm without the name that an earlier run gave it. */
export const bare = b => { for (let p = 8; p < b.length;) { const from = p, id = b[p++]; let n = 0, s = 0, x; do { x = b[p++]; n += (x & 127) * 2 ** s; s += 7 } while (x & 128); if (id === 0 && b.toString('latin1', p + 1, p + 1 + b[p]) === SECTION) return Buffer.concat([b.subarray(0, from), b.subarray(p + n)]); p += n } return b }
/** The same with a name. */
export const named = (b, name) => { const body = Buffer.from([SECTION.length, ...Buffer.from(SECTION + name)]); return Buffer.concat([bare(b), Buffer.from([0, ...leb(body.length)]), body]) }
// Two ways to lie in the file, whichever gzip makes smaller: as it is, or each word of four bytes as its step from the one before, first all lowest bytes, then all second ones. Lists of numbers halve so.
export const steps = b => { const m = b.length >> 2, o = Buffer.from(b); let last = 0; for (let i = 0; i < m; i++) { const w = b.readInt32LE(i * 4), d = w - last | 0, z = d << 1 ^ d >> 31; last = w; for (let k = 0; k < 4; k++) o[k * m + i] = z >>> k * 8 } return o }
/** The file: MARK, the name, how many; then for each its key, its length and the way it lies; then all of them one after the other, and gzip around it. */
export const pack = (name, all) => { const head = Buffer.alloc(44 + all.length * 40); head.write(MARK + name, 'latin1'); head.writeUInt32LE(all.length, 40); all.forEach(([key, b, way], i) => { const at = 44 + i * 40; head.write(key, at, 'latin1'); head.writeUInt32LE(b.length, at + 32); head.writeUInt32LE(way, at + 36) })
  return gzipSync(Buffer.concat([head, ...all.map(([, b, way]) => way ? steps(b) : b)]), { level: 9 }) }
/** What is worth its way out of two rounds of the same game: [key, bytes, way, ms, size]. */
export const worth = ([a, b]) => { const other = new Map(b.map(r => [r[0], r])), out = []; for (const [key, x, ms] of a) { const o = other.get(key); if (!o || Buffer.compare(x, o[1])) continue
    const [plain, stepped] = [x, steps(x)].map(y => gzipSync(y, { level: 9 }).length), size = Math.min(plain, stepped), least = Math.min(ms, o[2]); if (least >= LEAST && least * PHONE >= size / LINE * CLEAR) out.push([key, x, +(stepped < plain), least, size]) } return out }

// What this thread itself has worked, in ms. By the clock on the wall the same game brought two results or three, as busy as the machine was. Before node 23.9 there is only that one.
const worked = () => { const u = process.threadCpuUsage?.(); return u ? (u.user + u.system) / 1000 : performance.now() }

// One round: until nothing new has come for two seconds of the game, and no more than twenty.
const round = async ({ dir, phone, bytes }) => { const asked = new Map(), got = [], from = worked(), ahead = phone ? 0 : 86400000 // the desktop's clock is a day later
  const g = await alone(await WebAssembly.compile(bytes), dir, { card: phone ? CARDS.phone : CARDS.desktop, size: phone ? [2796, 1290] : [1280, 800], now: () => worked() - from + ahead,
    // A game asks once whether a result is there, makes it, and asks again when it hands it over: between the two lies what it takes.
    get: k => { const a = asked.get(k); if (!a) asked.set(k, [worked()]); else a[1] ??= worked() - a[0] }, put: (k, b) => { if (b.length && !got.some(r => r[0] === k)) got.push([k, b, asked.get(k)?.[1] ?? 0]) } })
  for (let n = 0, still = 0; n < 1200 && still < 120; n++) { const was = got.length; g.frame(); still = got.length > was ? 0 : still + 1 } return got }
const play = data => new Promise((yes, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { kept: data } }), bell = setTimeout(() => { w.terminate(); no(Error('it took more than two minutes')) }, 120000); w.once('message', m => { clearTimeout(bell); w.terminate(); yes(m.map(([k, b, ms]) => [k, Buffer.from(b), ms])) }); w.once('error', e => { clearTimeout(bell); no(e) }) })

if (!isMainThread && workerData?.kept) parentPort.postMessage(await round(workerData.kept))
else if (import.meta.main ?? process.argv[1]?.endsWith('web-kept.mjs')) { const dir = process.argv[2], wasm = join(dir, 'game.wasm'), file = join(dir, 'game.kept'), page = join(dir, 'host.js'), bytes = bare(readFileSync(wasm)), LINE_OF = /^const AHEAD = '\w*'$/m
  const tell = name => { const h = readFileSync(page, 'utf8'); if (!LINE_OF.test(h)) throw Error('host.js has no place for the name of game.kept any more'); writeFileSync(page, h.replace(LINE_OF, `const AHEAD = '${name}'`)) }
  rmSync(file, { force: true }); tell(''); writeFileSync(wasm, bytes)
  if (process.env.BONES_BAKE !== '0') try { const rounds = await Promise.all([true, false].map(phone => play({ dir, phone, bytes }))), all = worth(rounds)
    if (all.length) { const name = createHash('sha256').update(bytes).digest('hex').slice(0, 32), b = pack(name, all); writeFileSync(file, b); writeFileSync(wasm, named(bytes, name)); tell(name)
      console.log(`game.kept: ${all.length} of ${rounds[0].length} results made beforehand, ${Math.round(b.length / 1024)} KB for ${Math.round(all.reduce((a, r) => a + r[3], 0))} ms of work here`) }
  } catch (e) { rmSync(file, { force: true }); tell(''); writeFileSync(wasm, bytes); console.error(`tools/web-kept.mjs: ${String(e.message ?? e).split('\n')[0]}; the game makes everything at its start by itself`) } }
