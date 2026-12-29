// node tools/site-pictures.mjs [--check]: makes the copies of the pictures in site/img that the page loads instead of them:
//   small/  800 pixels wide, for phones; the upright opening picture gets 720;
//   thumb/  320 pixels wide, for the features of site/features.tsv that show a picture.
// Only what changed is made again; small/from.json holds a sum of each source. Needs cwebp, or ffmpeg with libwebp.
// --check makes nothing and fails when a copy is older than its picture.
import { createHash } from 'node:crypto'; import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { read, picture } from './site-features.mjs'
const list = 'site/img/small/from.json', old = existsSync(list) ? JSON.parse(readFileSync(list)) : {}, now = {}, check = process.argv.includes('--check'), late = [], made = new Set()
/** Width of a WebP file, from its first bytes. */
const width = b => { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? b.readUIntLE(24, 3) + 1 : k === 'VP8L' ? (b.readUInt16LE(21) & 0x3fff) + 1 : b.readUInt16LE(26) & 0x3fff }
const has = spawnSync('cwebp', ['-version']).status === 0
const copy = (b, from, to, name, wide, q) => {
  now[name] = createHash('sha256').update(b).digest('hex').slice(0, 16); made.add(to); if (old[name] === now[name] && existsSync(to)) return
  late.push(name); if (check) return
  if (has) execFileSync('cwebp', ['-quiet', '-q', q, '-m', '6', '-resize', wide, '0', from, '-o', to].map(String)); else execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', from, '-vf', `scale=${wide}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', q, '-compression_level', '6', to].map(String))
}
for (const d of ['small', 'thumb']) mkdirSync('site/img/' + d, { recursive: true })
for (const f of readdirSync('site/img').filter(f => f.endsWith('.webp') && !/^(hero(-1280)?\.|bone-)/.test(f)).sort()) {
  const b = readFileSync('site/img/' + f), tall = f === 'hero-tall.webp'; if (width(b) >= 900) copy(b, 'site/img/' + f, 'site/img/small/' + f, f, tall ? 720 : 800, tall ? 66 : 72)
}
for (const p of new Map(read().flatMap(g => g.rows).filter(r => r.shows).map(r => [picture(r).name, picture(r)])).values()) copy(readFileSync(p.small), p.small, `site/img/thumb/${p.name}.webp`, `thumb/${p.name}`, 320, 68)
if (check) { if (late.length) { console.error(`site/img/small or thumb is behind: ${late.join(', ')}. Run node tools/site-pictures.mjs`); process.exit(1) } } else {
  for (const d of ['small', 'thumb']) for (const f of readdirSync('site/img/' + d)) if (f.endsWith('.webp') && !made.has(`site/img/${d}/${f}`)) rmSync(`site/img/${d}/${f}`)
  writeFileSync(list, JSON.stringify(now, null, 1) + '\n'); console.log(`${late.length} made, ${made.size} in all`)
}
