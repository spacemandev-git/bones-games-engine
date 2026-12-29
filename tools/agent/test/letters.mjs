// Letters of OTLP/JSON as a game or a server writes them, for tests. Every call of one sender is a moment later than the one before.
const at = t => `${Date.UTC(2026, 11, 20) / 1000 + t}000000000`, hex = (n, x) => x.toString(16).padStart(n, '0')
const value = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { boolValue: v } : Number.isInteger(v) ? { intValue: String(v) } : { doubleValue: v }, attributes = f => Object.entries(f ?? {}).map(([key, v]) => ({ key, value: value(v) }))
let ids = 0
export function game(name, { run, version = '', os = 'windows', card = '', zone }) {
  const resource = { attributes: attributes({ 'service.name': name, ...version ? { 'service.version': version } : {}, 'service.instance.id': run, 'os.type': os, 'bones.card': card, ...zone ? { 'bones.zone': zone } : {} }) }; let t = 0
  const letter = (kind, scope, things, l) => ({ [`resource${kind}`]: [{ resource, [`scope${kind}`]: [{ scope: { name: 'bones' }, [things]: l }] }] })
  return {
    /// [name, facts, severity]
    logs: (...l) => { t++; return ['/v1/logs', letter('Logs', '', 'logRecords', l.map(([eventName, f, severityNumber = 9]) => ({ timeUnixNano: at(t), observedTimeUnixNano: at(t), severityNumber, eventName, attributes: attributes(f) })))] },
    /// { sum | total | gauge: [name, n, facts], spread | run: [name, bounds, counts, min, max, sum] }; `total` and `run` run on, and `at` says when.
    metrics: (...l) => ['/v1/metrics', letter('Metrics', '', 'metrics', l.map(m => {
      const now = m.at ?? ++t, [k, a] = Object.entries(m).find(([k]) => k !== 'at'), on = k === 'total' || k === 'run', time = { startTimeUnixNano: at(on ? 0 : now - 1), timeUnixNano: at(now) }, aggregationTemporality = on ? 2 : 1
      if (k === 'gauge') return { name: a[0], gauge: { dataPoints: [{ ...time, asDouble: a[1], attributes: attributes(a[2]) }] } }
      if (k === 'sum' || k === 'total') return { name: a[0], sum: { isMonotonic: true, aggregationTemporality, dataPoints: [{ ...time, asInt: String(a[1]), attributes: attributes(a[2]) }] } }
      const [name, explicitBounds, c, min, max, sum = min] = a; return { name, unit: name.includes('.') ? 'ms' : '', histogram: { aggregationTemporality, dataPoints: [{ ...time, count: String(c.reduce((a, b) => a + b, 0)), sum, min, max, bucketCounts: c.map(String), explicitBounds }] } }
    }))],
    /// [name, milliseconds, facts]
    traces: (...l) => { t++; return ['/v1/traces', letter('Spans', '', 'spans', l.map(([name, ms, f]) => ({ traceId: hex(32, ++ids), spanId: hex(16, ids), kind: 1, name, startTimeUnixNano: at(t), endTimeUnixNano: String(BigInt(at(t)) + BigInt(Math.round(ms * 1e6))), attributes: attributes(f) })))] }
  }
}
