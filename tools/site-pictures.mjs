// node tools/site-pictures.mjs [--check]: makes the copies for phones, 800 pixels wide, in site/img/small from the pictures of
// the page in site/img. Only what changed is made again; from.json holds a sum of each source. Needs cwebp.
// --check makes nothing and fails when a copy is older than its picture. The upright opening picture gets 720 pixels.
import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
const dir = 'site/img/small', list = dir + '/from.json', old = existsSync(list) ? JSON.parse(readFileSync(list)) : {}, now = {}, check = process.argv.includes('--check')
/** Width of a WebP file, from its first bytes. */
const width = b => { const k = b.toString('latin1', 12, 16); return k === 'VP8X' ? b.readUIntLE(24, 3) + 1 : k === 'VP8L' ? (b.readUInt16LE(21) & 0x3fff) + 1 : b.readUInt16LE(26) & 0x3fff }
let late = []; mkdirSync(dir, { recursive: true })
for (const f of readdirSync('site/img').filter(f => f.endsWith('.webp') && !/^(hero(-1280)?\.|bone-)/.test(f)).sort()) {
  const b = readFileSync('site/img/' + f); if (width(b) < 900) continue; const tall = f === 'hero-tall.webp'
  now[f] = createHash('sha256').update(b).digest('hex').slice(0, 16)
  if (old[f] === now[f] && existsSync(`${dir}/${f}`)) continue
  late.push(f); if (!check) execFileSync('cwebp', ['-quiet', '-q', tall ? '66' : '72', '-m', '6', '-resize', tall ? '720' : '800', '0', 'site/img/' + f, '-o', `${dir}/${f}`])
}
if (check) { if (late.length) { console.error(`site/img/small is behind: ${late.join(', ')}. Run node tools/site-pictures.mjs`); process.exit(1) } } else {
  for (const f of readdirSync(dir)) if (f.endsWith('.webp') && !now[f]) rmSync(`${dir}/${f}`)
  writeFileSync(list, JSON.stringify(now, null, 1) + '\n'); console.log(`${late.length} made, ${Object.keys(now).length} in ${dir}`)
}
