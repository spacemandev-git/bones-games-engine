// node --test tools/agent/test/font.test.mjs: cuts a small font and reads the result; builds games/font_tool once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT, exec } from '../core.mjs'

const dir = 'build/font-test', at = f => join(ROOT, dir, f), bones = (...a) => exec(join(ROOT, 'tools/bones'), ['font', ...a])
mkdirSync(at(''), { recursive: true })
const face = /pub const OUTLINES: str = """\n([^"]*)"""/.exec(readFileSync(join(ROOT, 'engine/letters/samples.blood'), 'utf8'))[1]
writeFileSync(at('whole.ttf'), Buffer.from(face, 'base64')); writeFileSync(at('a.json'), '{"a":"a"}'); writeFileSync(at('b.txt'), '\u4e2d')

test('a font is cut to the letters of several texts and says so', async () => {
  const r = await bones('cut', `${dir}/whole.ttf`, `${dir}/cut.ttf`, '--text', `${dir}/a.json`, `${dir}/b.txt`, '--range', '20', '--name', 'My Text')
  assert.equal(r.code, 0, r.all); assert.match(r.out, /cut\.ttf: [\d,]+ bytes instead of 2,756 bytes/); assert.match(r.out, /U\+4E2D/, 'the letter that no font of ours has'); assert.match(r.out, /Open Font License/)
  assert.equal(statSync(at('cut.ttf')).mode & 0o777, 0o644, 'a web server is another user'); assert.ok(readFileSync(at('cut.ttf')).length < 2756); const s = await bones('show', `${dir}/cut.ttf`); assert.match(s.out, /name: My Text/)
})
test('folders are made, and groups of scripts have names', async () => {
  rmSync(at('new'), { recursive: true, force: true })
  for (const s of ['Jpan', 'hans', 'Kore', 'Japanese']) { const r = await bones('cut', `${dir}/whole.ttf`, `${dir}/new/fonts/ja.ttf`, '--script', s); assert.equal(r.code, 0, r.all) }
  assert.ok(existsSync(at('new/fonts/ja.ttf')))
})
test('a font shows as many glyphs as were kept', async () => {
  const kept = r => /([\d,]+) of [\d,]+ glyphs/.exec(r.out)?.[1], post = /pub const POSTSCRIPT: str = """\n([^"]*)"""/.exec(readFileSync(join(ROOT, 'engine/letters/samples.blood'), 'utf8'))[1]; writeFileSync(at('post.otf'), Buffer.from(post, 'base64'))
  for (const f of ['whole.ttf', 'post.otf']) { const c = await bones('cut', `${dir}/${f}`, `${dir}/few-${f}`, '--range', '61'), s = await bones('show', `${dir}/few-${f}`); assert.ok(kept(c), c.all); assert.equal(kept(s), kept(c), c.all + s.all) }
})
test('a release has the fonts of a game once, and their licences where a player can read them', async () => {
  const d = at('game'), out = at('release'), put = (f, t) => { mkdirSync(dirname(join(d, 'assets', f)), { recursive: true }); writeFileSync(join(d, 'assets', f), t, { mode: 0o600 }) }
  const run = async deps => { rmSync(out, { recursive: true, force: true }); writeFileSync(join(d, 'package.blood'), deps); const r = await exec('tools/pack-assets.sh', [`../${dir}/game`, out]); assert.equal(r.code, 0, r.all); return r.all }
  rmSync(d, { recursive: true, force: true }); put('Text.ttf', readFileSync(at('whole.ttf'))); put('OFL.txt', 'of Text'); put('fonts/thai.ttf', readFileSync(at('whole.ttf'))); put('fonts/OFL.txt', 'of thai'); put('old/Runes.OTF', 'x'); put('rocks/LICENSE.txt', 'of rocks, no font'); put('two/a.ttf', 'x'); put('two/LICENCE', 'of a')
  const check = said => {
    assert.match(said, /no licence beside [^ ]*old\/Runes\.OTF: put its text there as OFL\.txt/); assert.doesNotMatch(said, /beside.*(Text|thai|a)\.ttf/)
    assert.deepEqual(readdirSync(join(out, 'licences')).sort(), ['font-OFL.txt', 'font-fonts-OFL.txt', 'font-two-LICENCE']); for (const [f, t] of [['font-OFL.txt', 'of Text'], ['font-fonts-OFL.txt', 'of thai'], ['font-two-LICENCE', 'of a']]) assert.equal(readFileSync(join(out, 'licences', f), 'utf8'), t)
    assert.deepEqual(readdirSync(join(out, 'assets/fonts')).sort(), ['OFL.txt', 'thai.ttf']); for (const f of ['licences/font-OFL.txt', 'assets/fonts/thai.ttf']) assert.equal(statSync(join(out, f)).mode & 0o777, 0o644, f)
  }
  check(await run('deps: [Dep { name: "asset" }]')); const packed = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')).assets.map(a => a.name); assert.ok(packed.includes('Text.ttf')); assert.deepEqual(packed.filter(n => n.startsWith('fonts/')), []); assert.ok(!existsSync(join(out, 'assets/Text.ttf')))
  check(await run('deps: []')); assert.ok(existsSync(join(out, 'assets/Text.ttf')) && !existsSync(join(out, 'assets/game.pack')))
})
test('what cannot be cut is refused with what to do', async () => {
  for (const [a, why] of [[['cut', `${dir}/a.json`, `${dir}/no.ttf`, '--range', '20'], /not a TrueType or OpenType file/], [['cut', `${dir}/whole.ttf`, '../no.ttf', '--range', '20'], /cannot be written/], [['cut', `${dir}/whole.ttf`, 'engine/no.ttf', '--range', '20'], /under games\/ or build\//],
    [['cut', `${dir}/whole.ttf`, `${dir}/no.ttf`], /say what to keep/], [['cut', `${dir}/whole.ttf`, `${dir}/no.ttf`, '--script', 'Klingon'], /no such script/], [['cut', '/etc/passwd', `${dir}/no.ttf`, '--range', '20'], /outside the workspace\nDo: copy the font into build\//], [['cut', `${dir}/whole.ttf`, 'games/no_such_game/assets/no.ttf', '--range', '20'], /there is no game no_such_game/], [['cut', `${dir}/whole.ttf`, `${dir}/no.ttf`, '--text', '/etc/passwd'], /outside/]]) {
    const r = await bones(...a); assert.notEqual(r.code, 0, a.join(' ')); assert.match(r.all, why)
  }
  assert.ok(!existsSync(at('no.ttf')))
})
test('a font of the game stays when a pack has its name, and so does its licence', async () => {
  rmSync(at('out'), { recursive: true, force: true }); mkdirSync(at('out/fonts'), { recursive: true }); writeFileSync(at('out/fonts/arabic.ttf'), 'mine'); writeFileSync(at('out/fonts/OFL.txt'), 'its licence')
  const r = await exec('node', ['tools/web-fonts.mjs', 'languages', `${dir}/out`]); assert.equal(r.code, 0, r.all); assert.match(r.out, /arabic\.ttf .*thai\.ttf/)
  assert.equal(readFileSync(at('out/fonts/arabic.ttf'), 'utf8'), 'mine'); assert.equal(readFileSync(at('out/fonts/OFL.txt'), 'utf8'), 'its licence')
  assert.ok(existsSync(at('out/fonts/thai.ttf'))); assert.match(readFileSync(at('out/fonts/OFL-packs.txt'), 'utf8'), /SIL OPEN FONT LICENSE/i)
})
