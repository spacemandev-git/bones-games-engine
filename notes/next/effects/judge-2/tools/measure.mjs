#!/usr/bin/env node
// node measure.mjs ROOT RAW_DIR > rows.tsv: numbers from the raw frames of sheet.mjs --raw (480x270, near by).
// cover = share of pixels more than 30/255 off the empty set; white = share of pixels with every channel over 235 that are not so in the empty set.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
const [root, raw] = process.argv.slice(2)
const { decode } = await import(join(root, 'tools/agent/png.mjs'))
console.log(['effect', 'frames', 'cover_first', 'cover_max', 'first/max', 'cover_last', 'last/max', 'white_max', 'white_frames', 'biggest_jump'].join('\t'))
for (const name of readdirSync(raw).sort()) {
  const d = join(raw, name), empty = decode(readFileSync(join(d, 'empty.png'))), fs = readdirSync(d).filter(f => f.startsWith('near_')).sort()
  const cov = [], wh = []
  for (const f of fs) { const im = decode(readFileSync(join(d, f))); let c = 0, w = 0, n = im.w * im.h
    for (let i = 0; i < im.px.length; i += 4) { const r = im.px[i], g = im.px[i + 1], b = im.px[i + 2], e0 = empty.px[i], e1 = empty.px[i + 1], e2 = empty.px[i + 2]
      if (Math.max(Math.abs(r - e0), Math.abs(g - e1), Math.abs(b - e2)) > 30) c++
      if (r > 235 && g > 235 && b > 235 && !(e0 > 235 && e1 > 235 && e2 > 235)) w++ }
    cov.push(c / n); wh.push(w / n) }
  const max = Math.max(...cov, 1e-9); let jump = 0; for (let i = 1; i < cov.length; i++) jump = Math.max(jump, Math.abs(cov[i] - cov[i - 1]))
  const p = v => (v * 100).toFixed(1)
  console.log([name, fs.length, p(cov[0]), p(max), (cov[0] / max).toFixed(2), p(cov.at(-1)), (cov.at(-1) / max).toFixed(2), p(Math.max(...wh)), wh.filter(v => v > 0.1).length, p(jump)].join('\t'))
}
