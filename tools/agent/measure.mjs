// `bones measure -- COMMAND`: a number that can be trusted while others build on the same machine. It takes the turn (tools/quiet.mjs), so no compiler begins, waits until those that run are through, and
// says beside the number how far it scatters, how busy the rest of the machine was, and how fast the graphics card ran its clock. A word of the command line only: it starts any program.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'
import { Refusal, Session, exec, rel, sleep } from './core.mjs'; import { minutes, running, take } from '../quiet.mjs'

export const USAGE = `bones measure [OPTIONS] -- COMMAND …
bones measure --pair [OPTIONS] COMMAND … -- OTHER COMMAND …
Measures while nobody builds: waits until the compilers that run are through, lets none begin, runs the command and gives the machine back. Whoever waits is told
who measures, what, and for how long at most. The quality of games is held at High meanwhile; BONES_QUALITY=0 to 3 in front holds another.
  --pair        two commands by turns, A B B A …, and whether they differ by more than they scatter
  --read TEXT   the number to compare: the first one behind this text in what the command says, a regular expression; with a group in it, the group. Without --read: the seconds it takes
  --times N     how often, 3 unless you say so; with --pair 4 of each
  --for 10m     the longest turn, 10m unless you say so, 30m at most: what is not through by then is stopped
  --label NAME  what the others are told`
const MOST = 1800000, DRAIN = 600000, WIN = process.platform === 'win32'

export function parse(words) {
  const o = { times: 0, ms: 600000 }, no = why => new Refusal(why, USAGE); let i = 0
  for (; i < words.length && words[i] !== '--' && words[i].startsWith('--'); i++) {
    const [, k, eq] = /^--([a-z]+)(?:=([\s\S]*))?$/.exec(words[i]) ?? []; if (k === 'pair' && eq === undefined) { o.pair = true; continue }
    const v = ['read', 'times', 'for', 'label'].includes(k) ? eq ?? words[++i] : undefined; if (!v) throw no(`measure does not understand ${words[i] ?? `--${k} without a value`}`)
    if (k === 'for') { const m = /^(\d+(?:\.\d+)?)(s|m)$/.exec(v); o.ms = m ? m[1] * (m[2] === 'm' ? 60000 : 1000) : 0; if (!(o.ms > 0 && o.ms <= MOST)) throw no(`--for ${v}: write it like 90s or 10m, 30m at most, for all others wait meanwhile`) }
    else if (k === 'times') { o.times = +v; if (!(Number.isInteger(o.times) && o.times > 0 && o.times <= 100)) throw no(`--times ${v}: a number from 1 to 100`) }
    else if (k === 'read') { try { o.read = new RegExp(v, 'm') } catch (e) { throw no(`--read: ${e.message}`) } }
    else o.label = v
  }
  const rest = words.slice(i), cut = rest.indexOf('--')
  o.commands = o.pair ? [rest.slice(0, cut < 0 ? 0 : cut), rest.slice(cut + 1)] : [rest[0] === '--' ? rest.slice(1) : rest]
  if (o.commands.some(c => !c.length)) throw no(o.pair ? 'a pair needs two commands with -- between them' : 'measure what?')
  o.times ||= o.pair ? 4 : 3; o.label ??= o.commands.map(c => c.join(' ').slice(0, 60)).join(' | '); return o
}

/// The number behind `read` in what a program said: `{ value }`, or nothing.
export function found(text, read) { const m = read.exec(text), t = m && (m[1] ?? /-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/i.exec(text.slice(m.index + m[0].length))?.[0]); return t && Number.isFinite(+t) ? +t : undefined }
const sorted = v => [...v].sort((a, b) => a - b); export const middle = v => { const s = sorted(v), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2 }
/** The middle, both ends, and the spread in percent: from the lowest to the highest, of the middle. */
export function summary(v) { const s = sorted(v), mid = middle(v); return { mid, low: s[0], high: s.at(-1), n: v.length, spread: mid ? 100 * (s.at(-1) - s[0]) / Math.abs(mid) : 0 } }
const T = [0, 12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23]
/** How much B is above A in percent, judged by turns that stood side by side: the mean, and the range that holds the truth 19 times of 20. */
export function difference(a, b) {
  const d = a.map((x, i) => 100 * (b[i] - x) / Math.abs(x)), n = d.length, mean = d.reduce((s, x) => s + x, 0) / n
  const half = n > 1 ? (T[n - 1] ?? 2.2) * Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) / n) : Infinity; return { mean, half, sure: Math.abs(mean) > half }
}

/// What all processors have done since the machine began, in seconds.
const work = () => cpus().reduce((s, { times: t }) => s + t.user + t.nice + t.sys + t.irq, 0) / 1000
/// The graphics card: { mhz, busy } of the one that works most, or nothing where the driver does not tell. NVIDIA everywhere; AMD and Intel on Linux.
let blind = false
async function card() {
  if (blind) return
  const l = await exec('nvidia-smi', ['--query-gpu=clocks.gr,utilization.gpu', '--format=csv,noheader,nounits'], { timeout: 5000 }).then(r => r.code ? [] : r.out.trim().split('\n').map(t => t.split(',').map(Number)), () => [])
  const read = f => { try { return readFileSync(f, 'utf8') } catch { return '' } }, at = '/sys/class/drm'
  if (!l.length && existsSync(at)) for (const c of readdirSync(at).filter(n => /^card\d+$/.test(n))) { const mhz = /(\d+)Mhz \*/i.exec(read(`${at}/${c}/device/pp_dpm_sclk`))?.[1] ?? read(`${at}/${c}/gt_act_freq_mhz`).trim(); if (mhz) l.push([+mhz, +read(`${at}/${c}/device/gpu_busy_percent`) || 0]) }
  const [mhz, busy] = l.filter(x => x[0] >= 0).sort((a, b) => b[1] - a[1])[0] ?? []; if (mhz === undefined) { blind = true; return } return { mhz, busy: busy || 0 }
}
/// How many cores are busy, for a moment.
async function look(ms = 500) { const w = work(), t = performance.now(); await sleep(ms); return (work() - w) / (performance.now() - t) * 1000 }

/** One run of a program: { out, s, others, cards }. `others`: how many cores worked for somebody else. Where the shell cannot tell what the program itself took, it is all of them, and `whole` says so. */
async function once(cmd, { ms, signal, env, cwd }) {
  const cards = []; let on = true; const watch = (async () => { while (on) { const c = await card(); if (c && on) cards.push(c); for (let i = 0; on && i < 10; i++) await sleep(50) } })()
  const w = work(), t = performance.now(), how = { env, cwd, signal, timeout: ms }
  try {
    // `times` tells what everything took that the program started and waited for.
    const r = WIN ? await exec(cmd[0], cmd.slice(1), how) : await exec('sh', ['-c', '"$@"; r=$?; echo >&2; times >&2; exit $r', 'sh', ...cmd], how), s = (performance.now() - t) / 1000, all = work() - w
    const own = /\n[^\n]*\n(\d+)m([\d.]+)s (\d+)m([\d.]+)s\n$/.exec(r.err), out = r.out + (own ? r.err.slice(0, own.index) : r.err); if (r.code) throw new Refusal(`${cmd.join(' ')} ended with ${r.code}:\n${out.trim().split('\n').slice(-15).join('\n')}`)
    return { out, s, others: Math.max(0, all - (own ? own[1] * 60 + +own[2] + own[3] * 60 + +own[4] : 0)) / s, whole: !own, cards }
  } finally { on = false; await watch }
}

/** Takes the turn and runs `commands` by turns, A B B A. { runs: a list for each command, before, after, short }: `short` when the time was over before all of them. */
export async function measure({ commands, times, ms = 600000, label, signal, say, name = 'somebody', cwd }) {
  const turn = await take(name, label, DRAIN + ms, { say, signal })
  try {
    for (let told, t0 = Date.now(), l; (l = running()).length; await sleep(250)) {
      const who = l.map(r => `  ${r.what}${r.s ? `, for ${r.s} s` : ''} (process ${r.pid})`).join('\n'); if (signal?.aborted) throw new Refusal('cancelled')
      if (Date.now() - t0 > DRAIN) throw new Refusal(`nothing was measured: after ${DRAIN / 60000} minutes there still runs\n${who}`, 'measure later, or on another machine')
      if (!told) say(`waiting for the compilers that run already; no new one begins:\n${who}`); told = true
    }
    turn.until(ms); const end = Date.now() + ms, runs = commands.map(() => []), env = { BONES_MEASURING: '1', BONES_QUALITY: process.env.BONES_QUALITY || '2' }, [before, idle] = await Promise.all([look(), card()]); let longest = 0, short = false
    for (let i = 0; i < times && !short; i++) {
      if (i && Date.now() + longest > end) { short = true; break } const t = Date.now(), order = commands.map((_, k) => k); if (i % 2) order.reverse()
      for (const k of order) runs[k].push(await once(commands[k], { ms: Math.max(1, end - Date.now()), signal, env, cwd }).catch(e => { throw Date.now() < end ? e : new Refusal(`${label} was stopped: the turn of ${minutes(ms)} was over`, 'take a longer one with --for, or fewer --times') }))
      longest = Math.max(longest, Date.now() - t)
    }
    return { runs, before, card: idle?.busy ?? 0, after: await look(), short, blind, quality: env.BONES_QUALITY }
  } finally { turn.free() }
}

const num = x => Math.abs(x) >= 1000 ? x.toFixed(0) : +x.toPrecision(4) + '', one = x => x.toFixed(1), clock = l => { const c = l.flatMap(r => r.cards), b = c.filter(x => x.busy > 0), u = b.length ? b : c; return u.length ? { ...summary(u.map(x => x.mhz)), busy: middle(c.map(x => x.busy)) } : null }
/** The answer in words. */
export function report(m, values, o) {
  const n = cpus().length, all = m.runs.flat(), long = all.reduce((s, r) => s + r.s, 0) > 0.3, during = long ? middle(all.map(r => r.others)) : 0, whole = all.some(r => r.whole), unit = o.read ? '' : ' s', clocks = m.runs.map(clock), notes = [], sum = values.map(summary)
  const line = (s, k) => `${o.pair ? 'AB'[k] + ' ' : ''}${num(s.mid)}${unit} (${s.n > 1 ? `${num(s.low)} to ${num(s.high)}, spread ${one(s.spread)} %; ${values[k].map(num).join(' ')}` : 'one run: how far it scatters is not known'})${clocks[k] ? `, card at ${num(clocks[k].mid)} MHz (${num(clocks[k].low)} to ${num(clocks[k].high)}), ${Math.round(clocks[k].busy)} % busy` : ''}: ${o.commands[k].join(' ')}`
  const out = sum.map(line)
  if (o.pair) { const d = difference(...values), way = x => `${x > 0 ? '+' : ''}${one(x)}`; out.push(!Number.isFinite(d.half) ? 'B - A: one turn of each shows no difference; take more --times' : d.sure ? `B - A: ${way(d.mean)} %, between ${way(d.mean - d.half)} and ${way(d.mean + d.half)}` : `B - A: no difference that this can show (${way(d.mean)} %, but the turns scatter by ${one(d.half)})`)
    const [a, b] = clocks; if (a?.busy > 10 && b?.busy > 10 && Math.abs(a.mid - b.mid) > 0.05 * Math.max(a.mid, b.mid)) notes.push('the card ran at different clocks for A and B: its times do not compare, for the slower clock makes the cheaper picture look dear') }
  else if (clocks[0]?.busy > 10 && clocks[0].high - clocks[0].low > 0.1 * clocks[0].mid) notes.push('the card changed its clock meanwhile: its times say less than pictures a second')
  out.push(`busy for others: ${one(m.before)} of ${n} cores before, ${!long ? 'too short a time to tell' : one(during)} ${whole ? 'during, with the program itself' : 'during'}, ${one(m.after)} after${m.card ? `; the card was ${Math.round(m.card)} % busy before` : ''}`)
  if (m.blind) out.push('the clock of the graphics card is not told here'); out.push(`quality of games held at ${m.quality}`)
  if (Math.max(m.before, whole ? 0 : during, m.after) > 0.1 * n || m.card > 10) notes.push('the machine was not quiet: other programs worked beside it, and times are too long'); if (m.short) notes.push(`the turn was over after ${sum[0].n} of ${o.times} runs`)
  return [...out, ...notes.map(t => `note: ${t}`)].join('\n')
}

export async function main(words) {
  const o = parse(words), session = new Session(), stop = new AbortController(); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => stop.abort())
  const m = await measure({ ...o, name: session.name, cwd: process.cwd(), signal: stop.signal, say: t => console.error(t) }), log = session.path('measure.log')
  writeFileSync(log, m.runs.map((l, k) => l.map((r, i) => `== ${o.pair ? 'AB'[k] : ''}${i + 1}: ${o.commands[k].join(' ')}\n${r.out}`).join('\n')).join('\n'))
  const values = m.runs.map((l, k) => l.map(r => { const v = o.read ? found(r.out, o.read) : r.s; if (v === undefined) throw new Refusal(`no number behind ${o.read} in what ${o.commands[k].join(' ')} said`, `look at it: ${rel(log)}`); return v }))
  console.log(`${report(m, values, o)}\nall that was said: ${rel(log)}`); return 0
}
