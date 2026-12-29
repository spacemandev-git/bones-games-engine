// What games and servers tell about themselves, as OTLP/JSON: checked, said in words, and summed up over many files. The receiver of `bones run GAME --tell` (tools/telemetry.mjs) and
// `bones telemetry read` share it. Names that begin with `bones.`, `session.`, `app.` or `realm.` are the engine's own, see engine/telemetry/names.blood; all others are the game's.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { Refusal } from './core.mjs'

export const USAGE = `bones telemetry read FILE... [--json]
Sums up what games and servers told: the files of bones run GAME --tell FILE, and those that an OpenTelemetry Collector writes (docs/TELEMETRY.md has the recipe).
How many starts, when the players began, how fast it runs on which card, stops, rounds, the game's own events and numbers, where it broke off, and what was left out.
  --json   the same with every row and every bucket, for programs`

/// A text for a terminal: signs that steer one, or turn the order of letters round, stand there as they are written in JSON. Anybody can write to an open Collector.
export const harmless = t => t.replace(/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))
/// The three addresses that OTLP knows, and where in a letter its things lie.
export const KINDS = { '/v1/logs': ['resourceLogs', 'scopeLogs', 'logRecords'], '/v1/metrics': ['resourceMetrics', 'scopeMetrics', 'metrics'], '/v1/traces': ['resourceSpans', 'scopeSpans', 'spans'] }
const value = v => v?.stringValue ?? v?.boolValue ?? (v?.intValue !== undefined ? Number(v.intValue) : v?.doubleValue ?? '')
export const facts = l => Object.fromEntries((l ?? []).map(a => [a.key, value(a.value)]))
const nano = t => Number(BigInt(t || 0) / 1000000n), time = t => new Date(nano(t)).toISOString().slice(11, 23), point = p => Number(p.asInt ?? p.asDouble ?? 0)
/// Every thing of a letter with the facts of who sent it: [facts of the sender, thing].
function* things([a, b, c], x) { for (const r of x[a] ?? []) { const who = facts(r.resource?.attributes); for (const s of r[b] ?? []) for (const e of s[c] ?? []) yield [who, e] } }

/// What is wrong with a letter by the specification: whole numbers of 64 bits as text, ids in hexadecimal, enums as numbers. A Collector refuses such a letter or misreads it.
export function faults(path, x) {
  const bad = new Set(), kind = KINDS[path], c = kind[2]; if (!Array.isArray(x?.[kind[0]])) return [`no ${kind[0]}`]
  const id = (t, n, what) => { if (typeof t !== 'string' || !new RegExp(`^[0-9a-f]{${n}}$`, 'i').test(t) || /^0+$/.test(t)) bad.add(`${what} is no id of ${n} letters: ${t}`) }, big = (t, what) => { if (typeof t !== 'string' || !/^-?\d+$/.test(t)) bad.add(`${what} is no whole number written as text: ${JSON.stringify(t)}`) }
  const attrs = l => { for (const f of l ?? []) { if (!f.key || Object.keys(f.value ?? {}).length !== 1) bad.add(`a fact without name or value: ${JSON.stringify(f)}`); else if ('intValue' in f.value) big(f.value.intValue, f.key) } }
  for (const r of x[kind[0]]) attrs(r.resource?.attributes)
  for (const [, e] of things(kind, x)) {
    attrs(e.attributes)
    if (c === 'logRecords') { big(e.timeUnixNano, 'the time of an event'); if (typeof e.severityNumber !== 'number') bad.add('severityNumber is no number') }
    if (c === 'spans') { id(e.traceId, 32, 'traceId'); id(e.spanId, 16, 'spanId'); if (e.parentSpanId) id(e.parentSpanId, 16, 'parentSpanId'); big(e.startTimeUnixNano, 'the start of a span'); big(e.endTimeUnixNano, 'the end of a span'); if (!e.name || typeof e.kind !== 'number') bad.add('a span without name or kind') }
    if (c === 'metrics') {
      const d = e.sum ?? e.histogram ?? e.gauge; if (!e.name || !Array.isArray(d?.dataPoints)) { bad.add(`${e.name || 'a number without name'} has no data`); continue }
      if (!e.gauge && ![1, 2].includes(d.aggregationTemporality)) bad.add(`${e.name} does not say whether it runs on (aggregationTemporality)`)
      for (const p of d.dataPoints) {
        attrs(p.attributes); big(p.timeUnixNano, `the time of ${e.name}`); if (!e.histogram) { if ('asInt' in p) big(p.asInt, e.name); else if (typeof p.asDouble !== 'number') bad.add(`${e.name} has no value`); continue }
        big(p.count, `the count of ${e.name}`); const n = p.bucketCounts ?? [], b = p.explicitBounds ?? []; for (const k of n) big(k, `a bucket of ${e.name}`)
        if (n.length && n.length !== b.length + 1) bad.add(`${e.name} has ${n.length} buckets for ${b.length} bounds`); else if (n.length && /^\d+$/.test(p.count) && n.every(k => /^\d+$/.test(k)) && n.reduce((s, k) => s + BigInt(k), 0n) !== BigInt(p.count)) bad.add(`the buckets of ${e.name} are not its count`)
      }
    }
  }
  return [...bad].map(harmless)
}

const num = x => !Number.isFinite(x) ? '?' : String(Math.abs(x) >= 100 ? Math.round(x) : +x.toPrecision(3)), said = f => Object.entries(f).map(([k, v]) => `${k}=${typeof v === 'number' ? num(v) : v}`).join(' '), unit = u => u && u !== '1' && !/^\{/.test(u) ? ' ' + u : ''
/// A letter in words, a line for each thing in it.
export function words(path, x) {
  const out = []; for (const [, e] of things(KINDS[path], x)) {
    const f = said(facts(e.attributes)), more = f && ' ' + f
    if (path === '/v1/logs') out.push(`${time(e.timeUnixNano)}  ${e.severityNumber > 16 ? 'ERROR ' : ''}${nameOf(e)}${more.replaceAll(` ${nameOf(e)}.`, ' ')}`)
    else if (path === '/v1/traces') out.push(`${time(e.startTimeUnixNano)}  ${e.name} took ${num(Number(BigInt(e.endTimeUnixNano) - BigInt(e.startTimeUnixNano)) / 1e6)} ms${more}`)
    else for (const p of (e.sum ?? e.histogram ?? e.gauge).dataPoints) { const f = said(facts(p.attributes)), n = Number(p.count), s = Spread.of(p)
      out.push(`${' '.repeat(12)}  ${e.name}${f && ' ' + f} ${e.histogram ? n ? `${many(n, 'time')}: half under ${num(s.at(0.5))}, 95 % under ${num(s.at(0.95))}${p.max === undefined ? '' : `, most ${num(p.max)}`}${unit(e.unit)}` : 'not once' : `${e.sum ? e.sum.aggregationTemporality === 2 ? 'so far ' : '+' : 'now '}${num(point(p))}${unit(e.unit)}`}`) }
  }
  return out.map(harmless)
}
const nameOf = e => e.eventName || facts(e.attributes)['event.name'] || value(e.body) || '(no name)'

/// How values are spread, from histograms whose bounds need not be the same: buckets { from, to, n }.
export class Spread {
  constructor() { this.n = 0; this.sum = 0; this.min = Infinity; this.max = -Infinity; this.buckets = new Map() }
  static of(p) { return new Spread().add(p) }
  /// A point of a histogram. An open end reaches to the least and the greatest that was told.
  add(p) {
    const n = Number(p.count ?? 0), b = p.explicitBounds ?? [], c = (p.bucketCounts ?? []).map(Number); if (!n) return this
    this.n += n; this.sum += p.sum ?? 0; const first = c.findIndex(k => k), last = c.findLastIndex(k => k), min = p.min ?? b[first - 1] ?? Math.min(0, b[0] ?? 0), max = p.max ?? b[last] ?? b.at(-1) ?? (p.sum ?? 0) / n
    this.min = Math.min(this.min, min); this.max = Math.max(this.max, max)
    if (first < 0) this.put(min, max, n); else c.forEach((k, i) => { if (k) this.put(Math.max(b[i - 1] ?? min, min), Math.min(b[i] ?? max, max), k) }); return this
  }
  one(x) { this.n++; this.sum += x; this.min = Math.min(this.min, x); this.max = Math.max(this.max, x); this.put(x, x, 1); return this }
  put(from, to, n) { const k = `${from}|${to}`, b = this.buckets.get(k); if (b) b.n += n; else this.buckets.set(k, { from, to, n }) }
  join(o) { if (!o.n) return this; this.n += o.n; this.sum += o.sum; this.min = Math.min(this.min, o.min); this.max = Math.max(this.max, o.max); for (const b of o.buckets.values()) this.put(b.from, b.to, b.n); return this }
  /// The value under which this share of all lies, exact to the width of its bucket. Within a bucket they are taken as spread evenly.
  at(share) {
    if (!this.n) return NaN; const l = [...this.buckets.values()], want = share * this.n, under = x => l.reduce((s, b) => s + (b.to <= x ? b.n : b.from >= x ? 0 : b.n * (x - b.from) / (b.to - b.from)), 0)
    const ends = [...new Set(l.flatMap(b => [b.from, b.to]))].sort((a, b) => a - b); let i = ends.findIndex(x => under(x) >= want - 1e-9); if (i < 0) return this.max; if (!i) return ends[0]
    const a = under(ends[i - 1]), z = under(ends[i]), here = l.reduce((s, b) => s + (b.from === b.to && b.to === ends[i] ? b.n : 0), 0); return want > z - here ? ends[i] : ends[i - 1] + (ends[i] - ends[i - 1]) * (want - a) / (z - here - a)
  }
  json() { return { count: this.n, sum: this.sum, min: this.min, half: this.at(0.5), p95: this.at(0.95), max: this.max, buckets: [...this.buckets.values()].sort((a, b) => a.from - b.from || a.to - b.to) } }
}

const get = (m, k, make) => { let v = m.get(k); if (v === undefined) m.set(k, v = make()); return v }, more = (m, k, n = 1) => m.set(k, (m.get(k) ?? 0) + n), top = m => [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), key = f => Object.keys(f).sort().map(k => `${k}=${f[k]}`).join(' ')
/// A fact of an engine's event by the end of its name: `count` is also `app.jank.count`, as OpenTelemetry writes it.
const fact = (f, k) => f[k] ?? f[Object.keys(f).find(n => n.endsWith('.' + k) || n.endsWith('_' + k))]
const VALUES = 1000 // most values of one fact that are kept apart

/// Letters of any number of games, summed up. What comes twice, because an answer was lost and the letter was sent again, counts once.
export class Sum {
  constructor() { this.games = new Map(); this.letters = 0; this.bad = new Map() }
  take(path, x) {
    this.letters++; const mine = new Map() // events of this letter that look the same: more of them than in any letter before are new
    for (const [who, e] of things(KINDS[path], x)) {
      const g = get(this.games, String(who['service.name'] ?? '(no name)'), () => new Game()), id = String(who['service.instance.id'] ?? key(who)), run = get(g.runs, id, () => ({ who, group: [who['os.type'] ?? '?', who['bones.card'] || '?'].join(', '), since: undefined })), at = `${id}\0${nameOf0(path, e)}\0`
      if (path === '/v1/logs') {
        const f = facts(e.attributes), k = `${at}${e.timeUnixNano}\0${key(f)}`, n = (mine.get(k) ?? 0) + 1; mine.set(k, n); if (n <= (g.seen.get(k) ?? 0)) { g.twice++; continue } g.seen.set(k, n); g.when(e.timeUnixNano); g.event(run, nameOf(e), f, e.severityNumber > 16)
      } else if (path === '/v1/traces') {
        const k = `${e.traceId}${e.spanId}`; if (g.seen.has(k)) { g.twice++; continue } g.seen.set(k, 1); g.when(e.startTimeUnixNano); const s = get(g.spans, e.name, () => ({ spread: new Spread(), wrong: 0 })); s.spread.one(Number(BigInt(e.endTimeUnixNano) - BigInt(e.startTimeUnixNano)) / 1e6); if (e.status?.code === 2) s.wrong++
      } else {
        const d = e.sum ?? e.histogram ?? e.gauge, runs = d.aggregationTemporality === 2; for (const p of d.dataPoints) {
          const f = key(facts(p.attributes)), k = `${at}${f}\0${p.startTimeUnixNano ?? ''}${runs || e.gauge ? '' : '\0' + p.timeUnixNano}`; g.when(p.timeUnixNano)
          // What runs on holds all that came before it: the latest counts, and so it is for what there is now.
          if (runs || e.gauge) { const old = g.last.get(k); if (!old || BigInt(old.p.timeUnixNano) < BigInt(p.timeUnixNano)) g.last.set(k, { run, e, p, f, most: Math.max(old?.most ?? -Infinity, point(p)) }); else if (old.p.timeUnixNano === p.timeUnixNano) g.twice++; else old.most = Math.max(old.most, point(p)); continue }
          if (g.seen.has(k)) { g.twice++; continue } g.seen.set(k, 1); g.number(run, e, p, f)
        }
      }
    }
  }
  wrong(why, n = 1) { more(this.bad, why, n) }
  results() { return [...this.games].sort((a, b) => b[1].runs.size - a[1].runs.size).map(([name, g]) => g.result(name)) }
}
const nameOf0 = (path, e) => path === '/v1/logs' ? nameOf(e) : e.name
const number = () => ({ spread: new Spread(), total: 0, by: new Map() })
class Game {
  constructor() { this.runs = new Map(); this.seen = new Map(); this.last = new Map(); this.events = new Map(); this.spans = new Map(); this.numbers = new Map(); this.from = Infinity; this.to = 0; this.twice = 0; this.stops = []; this.over = []; this.broke = []; this.began = new Map(); this.trouble = new Map(); this.tiers = new Map(); this.why = new Map(); this.lost = new Map() }
  when(t) { const x = nano(t); if (x) { this.from = Math.min(this.from, x); this.to = Math.max(this.to, x) } }
  event(run, name, f, error) {
    if (name === 'session.start') run.since = fact(f, 'since')
    else if (name === 'app.jank') this.stops.push([run, Number(fact(f, 'count') ?? 1), fact(f, 'threshold')])
    else if (name === 'app.crash') this.broke.push([run, Number(fact(f, 'after'))])
    else if (name === 'bones.round') more(this.began, String(f.name ?? ''))
    else if (name === 'bones.round_over') this.over.push([f.won === true, Number(f.seconds)])
    else if (name === 'bones.lost') more(this.lost, String(f.kind ?? '?'), Number(f.count ?? 1))
    else if (name === 'bones.trouble') more(this.trouble, String(f.kind ?? '?'), Number(f.count ?? 1))
    else if (name === 'bones.quality') { this.tiers.set(run, f.tier); more(this.why, String(f.why ?? '?')) }
    else { const e = get(this.events, name, () => ({ n: 0, errors: 0, facts: new Map() })); e.n++; if (error) e.errors++; for (const [k, v] of Object.entries(f)) { const m = get(e.facts, k, () => new Map()), v0 = typeof v === 'number' ? v : String(v); more(m, m.has(v0) || m.size < VALUES ? v0 : '(others)') } }
  }
  number(run, e, p, f, most) {
    const kind = e.histogram ? 'spread' : e.gauge ? 'gauge' : 'sum', x = get(this.numbers, e.name, () => ({ kind, unit: e.unit ?? '', rows: new Map() })), zone = run.who['bones.zone'], r = get(x.rows, [zone && `zone ${zone}`, f].filter(Boolean).join(' '), number), g = get(r.by, run.group, number)
    for (const n of [r, g]) if (e.histogram) n.spread.add(p); else if (e.gauge) { n.spread.one(point(p)); n.total = Math.max(n.total || -Infinity, most) } else n.total += point(p)
  }
  result(name) {
    // What ran on is added now, when its last word is known. A second reading of the same game begins with none of it.
    for (const { run, e, p, f, most } of this.last.values()) this.number(run, e, p, f, most); this.last.clear()
    const runs = [...this.runs.values()], own = k => this.numbers.get(k), whole = k => [...own(k)?.rows.values() ?? []].reduce((s, r) => s.join(r.spread), new Spread()), of = (k, g) => [...own(k)?.rows.values() ?? []].reduce((s, r) => r.by.has(g) ? s.join(r.by.get(g).spread) : s, new Spread()), hours = s => s.sum / 3600000
    const table = l => { const m = new Map(); for (const x of l) if (x !== undefined && x !== '') more(m, String(x)); return Object.fromEntries(top(m)) }, stops = l => l.reduce((m, [, n, t]) => { m[t ?? '?'] = (m[t ?? '?'] ?? 0) + n; return m }, {}), groups = new Map(); for (const r of runs) more(groups, r.group)
    const speed = (all, l) => ({ first: all('bones.start').json(), frame: all('bones.frame').json(), page: all('bones.page').json(), gpu: all('bones.gpu').json(), memory: all('bones.memory').json(), hours: hours(all('bones.frame')), stops: stops(this.stops.filter(([r]) => l(r))), broke_off: this.broke.filter(([r]) => l(r)).length })
    const won = this.over.filter(o => o[0]), took = l => l.reduce((s, [, t]) => Number.isFinite(t) ? s.one(t) : s, new Spread()).json(), sum = m => [...m.values()].reduce((a, b) => a + b, 0)
    const server = [...this.numbers.keys()].some(k => k.startsWith('realm.')) || this.events.has('realm.trouble')
    return { name, server, from: this.from === Infinity ? 0 : this.from, to: this.to, starts: runs.length, versions: table(runs.map(r => r.who['service.version'] || '?')), engines: table(runs.map(r => r.who['bones.version'])), since: table(runs.map(r => r.since)), systems: table(runs.map(r => r.who['os.type'])), windows: table(runs.map(r => r.who['bones.window'])), touch: runs.filter(r => r.who['bones.touch'] === true).length,
      speed: { all: speed(whole, () => true), by: top(groups).map(([group, starts]) => ({ group, starts, ...speed(k => of(k, group), r => r.group === group) })) },
      quality: { tiers: table(this.tiers.values()), changes: Object.fromEntries(top(this.why)) }, rounds: { began: sum(this.began), names: Object.fromEntries(top(this.began)), won: won.length, lost: this.over.length - won.length, seconds: took(this.over), seconds_won: took(won) },
      broke_off: { times: this.broke.length, after: this.broke.map(b => b[1]).filter(Number.isFinite).sort((a, b) => a - b), versions: table(this.broke.map(([r]) => r.who['service.version'] || '?')) }, trouble: Object.fromEntries(top(this.trouble)),
      events: [...this.events].sort((a, b) => b[1].n - a[1].n).map(([name, e]) => ({ name, times: e.n, errors: e.errors, facts: Object.fromEntries([...e.facts].map(([k, m]) => [k, top(m)])) })),
      spans: [...this.spans].map(([name, s]) => ({ name, wrong: s.wrong, ms: s.spread.json() })),
      numbers: [...this.numbers].filter(([k]) => !ENGINE.has(k)).flatMap(([name, x]) => [...x.rows].map(([of, r]) => ({ name, of, kind: x.kind, unit: x.unit, ...x.kind === 'sum' ? { total: r.total } : { spread: r.spread.json(), ...x.kind === 'gauge' ? { most: r.total } : {} } }))), left_out: Object.fromEntries(top(this.lost)), twice: this.twice }
  }
}
const ENGINE = new Set(['bones.start', 'bones.frame', 'bones.page', 'bones.gpu', 'bones.memory']), SINCE = { day: 'first day', week: 'first week', month: 'first month', later: 'later' }

const list = (o, name = k => k, most = 6) => { const l = Object.entries(o); return l.slice(0, most).map(([k, n]) => `${name(k)} ${num(n)}`).join(', ') + (l.length > most ? `, ${l.length - most} more` : '') }, day = t => new Date(t).toISOString().slice(0, 10), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const both = (s, u = '') => s.count ? `${num(s.half)} / ${num(s.p95)}${u}` : '', perHour = (s, t) => s.hours > 0 ? num((s.stops[t] ?? 0) / s.hours) : s.stops[t] ? '?' : ''
/// Names that may end in digits, or hold spaces, with how often.
const counted = (o, most = 5) => { const l = Object.entries(o); return l.slice(0, most).map(([k, n]) => `${k} (${n})`).join(', ') + (l.length > most ? `, ${l.length - most} more` : '') }
/// Rows with a first column for words and the others for numbers.
const grid = rows => { const w = rows[0].map((_, i) => Math.max(...rows.map(r => r[i].length))); return rows.map(r => '  ' + r.map((c, i) => i ? c.padStart(w[i]) : c.padEnd(w[i])).join('  ').trimEnd()) }
/// The same for people: a line for each question, and none for what nobody told.
export function report(sum) {
  const out = []; for (const r of sum.results()) {
    const line = (k, t) => { if (t) out.push(`${k.padEnd(12)}${t}`) }, since = Object.fromEntries(Object.keys(SINCE).filter(k => r.since[k]).map(k => [k, r.since[k]])), odd = r.starts - Object.values(since).reduce((a, b) => a + b, 0), when = r.from ? `, ${day(r.from)}${day(r.to) === day(r.from) ? '' : ` to ${day(r.to)}`}` : ''
    if (out.length) out.push(''); const v = Object.keys(r.versions)
    out.push(`${r.name}: ${many(r.starts, 'start')}${r.server ? ' of the server' : ''}${when}${v.join() === '?' ? '' : v.length === 1 ? `, version ${v[0]}` : `, versions ${counted(r.versions)}`}`)
    if (Object.keys(since).length) line('starts', list({ ...since, ...odd ? { odd } : {} }, k => SINCE[k] ?? 'not told')); if (!r.server) { line('systems', list(r.systems)); line('windows', list(r.windows) + (r.touch ? `; with fingers ${r.touch}` : '')) }
    const all = r.speed.all; if (all.first.count || all.frame.count || Object.keys(all.stops).length) {
      const rows = r.speed.by, over = Object.keys(all.stops).sort((a, b) => a - b), cells = s => [String(s.starts), both(s.first), both(s.frame), both(s.page), both(s.gpu), ...over.map(t => perHour(s, t)), s.broke_off ? String(s.broke_off) : '']; out.push('speed       in ms: half of them under / 95 % under')
      const t = [['', 'starts', 'first picture', 'picture to picture', 'own work', 'card', ...over.map(t => `stops over ${num(t * 1000)} ms an hour`), 'broke off'], ...rows.slice(0, 12).map(s => [s.group, ...cells(s)]), ...rows.length > 1 ? [['all', ...cells({ ...all, starts: r.starts })]] : []]; out.push(...grid(t.map(row => row.filter((_, i) => i < 2 || t.some((x, j) => j && x[i]))))); if (rows.length > 12) out.push(`  ${rows.length - 12} more: --json has them`)
      if (all.memory.count) line('memory', `${both(all.memory)} MB, most ${num(all.memory.max)}`)
    }
    line('quality', Object.keys(r.quality.tiers).length ? `at the end tier ${counted(r.quality.tiers)}; it changed because of ${counted(r.quality.changes)}` : '')
    const o = r.rounds, open = o.began - o.won - o.lost; if (o.began || o.won || o.lost) line('rounds', `${o.began} began${Object.keys(o.names).filter(Boolean).length ? ` (${counted(o.names)})` : ''}, ${o.won} won, ${o.lost} lost${open > 0 ? `, ${open} not played to the end` : ''}${o.seconds.count ? `; half took under ${num(o.seconds.half)} s, 95 % under ${num(o.seconds.p95)} s` : ''}`)
    const b = r.broke_off; if (!r.server) line('broke off', b.times ? `${many(b.times, 'time')} in ${many(r.starts, 'start')}${b.after.length ? `, after ${b.after.slice(0, 8).map(num).join(', ')}${b.after.length > 8 ? ' …' : ''} minutes` : ''}` : 'never'); line('faults', list(r.trouble))
    for (const [i, e] of r.events.entries()) line(i ? '' : 'events', `${e.name} ${many(e.times, 'time')}${e.errors ? e.errors === e.times ? ', an error' : `, ${e.errors} of them errors` : ''}${Object.entries(e.facts).map(([k, l]) => `; ${k}: ${valued(l)}`).join('')}`)
    for (const [i, s] of r.spans.entries()) line(i ? '' : 'took', `${s.name}: half under ${num(s.ms.half)} ms, 95 % under ${num(s.ms.p95)}, most ${num(s.ms.max)} (${s.ms.count} told${s.wrong ? `, ${s.wrong} went wrong` : ''})`)
    for (const [i, n] of r.numbers.entries()) { const u = unit(n.unit), who = `${n.name}${n.of && ' ' + n.of}`; line(i ? '' : 'numbers', n.kind === 'sum' ? `${who} ${num(n.total)}${u}${r.server ? '' : `, ${num(n.total / r.starts)} a start`}` : n.kind === 'gauge' ? `${who}: ${n.spread.count > 1 ? `at the end half under ${num(n.spread.half)}` : `at the end ${num(n.spread.half)}`}, most ${num(n.most)}${u}` : `${who} ${many(n.spread.count, 'time')}: half under ${num(n.spread.half)}, 95 % under ${num(n.spread.p95)}, most ${num(n.spread.max)}${u}`) }
    line('left out', list(r.left_out) + (Object.keys(r.left_out).length ? ': too much waited, or nobody took it' : '')); line('came twice', r.twice ? `${r.twice}, counted once` : '')
  }
  if (!out.length) out.push('nothing was told'); for (const [why, n] of sum.bad) out.push(`not read: ${many(n, 'line')}: ${why}`); return out.map(harmless).join('\n')
}
/// The values of a fact: the most frequent ones, or where numbers are many, how they are spread.
function valued(l) { const nums = l.filter(([v]) => typeof v === 'number'); if (l.length > 12 && nums.length === l.length) { const s = new Spread(); for (const [v, n] of l) { s.one(v); s.n += n - 1; s.buckets.get(`${v}|${v}`).n += n - 1 } return `half under ${num(s.at(0.5))}, ${num(s.min)} to ${num(s.max)}` } return l.slice(0, 5).map(([v, n]) => `${v} (${n})`).join(', ') + (l.length > 5 ? `, ${l.length - 5} more` : '') }

/// Reads files line by line, so that they may be large. A line is a letter, as the receiver and the file exporter of the Collector write it.
export async function read(names) {
  const sum = new Sum(); for (const f of names) {
    if (!existsSync(f) || !statSync(f).isFile()) throw new Refusal(`there is no file ${f}`, 'bones run GAME --tell out.jsonl writes one')
    let n = 0; for await (const l of createInterface({ input: createReadStream(f), crlfDelay: Infinity })) {
      n++; if (!l.trim()) continue; let x; try { x = JSON.parse(l) } catch { if (n === 1 && /[\0\x01-\x08\x0e-\x1f\ufffd]/.test(l.slice(0, 200))) throw new Refusal(`${f} is packed or no text`, 'let the file exporter write format: json without compression, or unpack it first (zstd -d)'); sum.wrong('no whole JSON, as when a writer was cut off'); continue }
      const path = Object.keys(KINDS).find(k => x?.[KINDS[k][0]]); if (!path) { sum.wrong('no letter of OTLP'); continue }
      const bad = faults(path, x); if (bad.length) sum.wrong(bad[0]); else sum.take(path, x)
    }
  }
  return sum
}
export async function main(args) {
  const json = args.includes('--json'), [what, ...files] = args.filter(a => a !== '--json'), odd = files.find(f => f.startsWith('--'))
  if (what !== 'read' || !files.length || odd) throw new Refusal(odd ? `telemetry read has no option ${odd}` : what === 'read' ? 'read which file?' : what ? `telemetry has no word "${what}"` : 'telemetry read', USAGE)
  const sum = await read(files); console.log(json ? harmless(JSON.stringify({ letters: sum.letters, not_read: Object.fromEntries(sum.bad), games: sum.results() })) : report(sum)); return sum.letters ? 0 : 1
}
