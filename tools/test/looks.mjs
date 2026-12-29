// node tools/test/looks.mjs [NAME…]: every look of library/styles on a graphics card: the yard of games/show_styles, which has people, houses, grass, water and sky. No shader may fail, no two looks may be alike.
import { execFileSync, spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'
import { decode } from '../agent/png.mjs'
const LIB = 'library/styles', all = readdirSync(LIB).filter(f => f.endsWith('.style') && /^game\b/m.test(readFileSync(join(LIB, f), 'utf8'))).map(f => f.slice(0, -6)), names = process.argv.length > 2 ? process.argv.slice(2) : all
const exe = `build/test/looks${process.platform === 'win32' ? '.exe' : ''}`, dir = mkdtempSync(join(tmpdir(), 'bones-looks-')), found = new Map(); let bad = 0
const fail = (l, why) => { bad++; console.error(`${l}: ${why}`) }
const draw = l => new Promise(ok => {
  const shot = join(dir, `${l}.png`), p = spawn(exe, { env: { ...process.env, BONES_STYLE: l, BONES_SHOT: shot, BONES_HEADLESS: '1', BONES_FRAMES: '40', BONES_SIZE: '320x180', BONES_ASSETS: 'games/show_styles/assets', KIT_MENU: 'play', HUD: '0' } }), said = []
  const t = setTimeout(() => p.kill(), 300000); for (const s of [p.stdout, p.stderr]) s.on('data', d => said.push(d))
  p.on('close', code => {
    clearTimeout(t); const wrong = Buffer.concat(said).toString().split('\n').filter(x => /^style:|\[bones gpu\]|trap/.test(x))
    if (code !== 0 || wrong.length) { fail(l, `exit ${code}\n  ${wrong.slice(0, 6).join('\n  ').slice(0, 900)}`); return ok() }
    const { px, w, h } = decode(readFileSync(shot)), n = w * h, step = px.length / n; let sum = 0, sq = 0; for (let i = 0; i < px.length; i += step) { sum += px[i + 1]; sq += px[i + 1] ** 2 }
    const spread = Math.sqrt(sq / n - (sum / n) ** 2); if (spread < 8) fail(l, `an even picture: ${spread.toFixed(1)} of 255`); found.set(l, px); ok()
  })
})
try {
  execFileSync('sh', ['tools/blood', 'build', 'show_styles.main', '-o', exe], { stdio: ['ignore', 'ignore', 'inherit'] })
  const queue = [...names]; await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await draw(queue.shift()) }))
  const got = [...found]; for (let i = 0; i < got.length; i++) for (let j = 0; j < i; j++) { let d = 0; for (let k = 0; k < got[i][1].length; k++) d += Math.abs(got[i][1][k] - got[j][1][k]); if (d / got[i][1].length < 2) fail(got[i][0], `draws the same as ${got[j][0]}`) }
} finally { rmSync(dir, { recursive: true, force: true }) }
console.log(bad ? `FAIL: ${bad} of ${names.length} looks` : `ok: ${names.length} looks`); process.exit(bad ? 1 : 0)
