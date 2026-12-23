// node tools/test/hot-art.mjs: 2D art that is saved while the game runs. Starts games/show_sprites once, in a copy of its assets, and lets a "painter" save files under it:
// the courier in other colours, a map with more planks, half a file, and the whole one again. Pictures of each moment lie in build/hot-art. Needs a graphics card.
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { join } from 'node:path'
import { ROOT, Session, sleep } from '../agent/core.mjs'; import { build } from '../agent/build.mjs'; import { start, using, discard } from '../agent/link.mjs'; import { compile } from '../agent/script.mjs'; import { load } from '../agent/png.mjs'
const out = join(ROOT, 'build/hot-art'), assets = join(out, 'assets'); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); cpSync(join(ROOT, 'games/show_sprites/assets'), assets, { recursive: true })
const ctx = { session: new Session('hot-art') }, exe = await build(ctx, 'show_sprites', false), brush = await build(ctx, 'show_sprites_art', false)
const g = start(ctx.session, 'show_sprites', { exe, assets, paused: true, lazy: true, size: '1280x720' }).r, log = () => readFileSync(g.log, 'utf8'), said = [], bad = []
const check = (ok, what) => { said.push(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad.push(what) }
try {
  await using(g, async l => {
    const play = async words => { const i = compile(words); await l.play(i.events, i.frames) }, look = async name => { const f = join(out, name + '.png'); await l.ask('shot ' + f); return readFileSync(f) }
    // The game looks at one file every fourth picture, and takes a file that has rested between two looks.
    const settle = async (done, most = 40) => { const t = Date.now(); for (let i = 0; i < most; i++) { await play('wait 30f'); await sleep(20); if (done()) return Date.now() - t } return -1 }
    await play('wait 30f'); await sleep(300); await play('wait 30f, press enter, wait 40f, hold D 1.2s, wait 30f'); await look('1-before'); const [red0, green0] = scarf('1-before')
    check(red0 > 20 && green0 === 0, `a red scarf at first (${red0} pixels red, ${green0} green)`)
    const [a, b] = [await look('same-a'), await look('same-b')]; check(a.equals(b), 'nothing moves between two looks while the clock stands')
    const n = () => (log().match(/^art: .* is read again$/gm) ?? []).length; let was = n()
    execFileSync(brush, [assets, 'moss']); let ms = await settle(() => n() > was); check(ms >= 0, `the courier in other colours is there${ms >= 0 ? ` (${n() - was} file)` : ''}`); await look('2-green-scarf'); const [red, green] = scarf('2-green-scarf'); check(green > 20 && red === 0, `the scarf is green (${red} pixels red, ${green} green)`)
    was = n(); const tmx = join(assets, 'village.tmx'), map = readFileSync(tmx, 'utf8'); writeFileSync(tmx, bridge(map)); ms = await settle(() => n() > was); check(ms >= 0, 'the map with a new way of planks is there'); await look('3-planks')
    was = n(); const hero = readFileSync(join(assets, 'hero.aseprite')); writeFileSync(join(assets, 'hero.aseprite'), hero.subarray(0, hero.length / 2)); ms = await settle(() => /hero\.aseprite.*\(the last good one stays\)/.test(log())); check(ms >= 0, 'half a file: ' + (log().match(/^art: .*the last good one stays\)/m)?.[0] ?? 'nothing was said')); check(n() === was, 'the last good one stays'); await look('4-broken')
    execFileSync(brush, [assets]); writeFileSync(tmx, map); ms = await settle(() => n() > was + 1); check(ms >= 0, 'whole again'); await look('5-again')
  })
  check(!/\[bones gpu\]|trap/.test(log()), 'no GPU error and no trap')
} catch (e) { check(false, e.message) } finally { discard(g) }
console.log(said.join('\n')); process.exit(bad.length ? 1 : 0)

/// How much of the picture has the red and the green of the scarf, around the courier.
function scarf(name) {
  const im = load(join(out, name + '.png')), n = im.px.length / im.w / im.h; let red = 0, green = 0
  for (let y = 400; y < 490; y++) for (let x = 550; x < 610; x++) { const i = (y * im.w + x) * n, [r, g, b] = im.px.subarray(i, i + 3); if (r > 190 && g < 95 && b < 95) red++; if (g > 150 && g > 1.2 * r && g > 2 * b) green++ }
  return [red, green]
}
/// Planks (tiles 13, 14, 14, 15) in the layer "land", in an empty row above the street.
function bridge(t) {
  const at = t.indexOf('<data', t.indexOf('name="land"')), end = t.indexOf('</data>', at), rows = t.slice(at, end).split('\n'), y = 9, cells = rows[y + 1].split(',')
  for (let x = 6; x < 20; x++) cells[x] = x === 6 ? 13 : x === 19 ? 15 : 14; rows[y + 1] = cells.join(','); return t.slice(0, at) + rows.join('\n') + t.slice(end)
}
