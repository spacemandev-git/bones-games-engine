// node --test tools/agent/test/font.test.mjs: cuts a small font and reads the result; builds games/font_tool once.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT, exec } from '../core.mjs'

const dir = 'build/font-test', at = f => join(ROOT, dir, f), bones = (...a) => exec(join(ROOT, 'tools/bones'), ['font', ...a])
const OPEN = process.platform === 'win32' ? 0o666 : 0o644 // Windows knows only "read-only" or not
mkdirSync(at(''), { recursive: true })
const face = /pub const OUTLINES: str = """\n([^"]*)"""/.exec(readFileSync(join(ROOT, 'engine/letters/samples.blood'), 'utf8'))[1]
writeFileSync(at('whole.ttf'), Buffer.from(face, 'base64')); writeFileSync(at('a.json'), '{"a":"a"}'); writeFileSync(at('b.txt'), '\u4e2d')

test('a font is cut to the letters of several texts and says so', async () => {
  const r = await bones('cut', `${dir}/whole.ttf`, `${dir}/cut.ttf`, '--text', `${dir}/a.json`, `${dir}/b.txt`, '--range', '20', '--name', 'My Text')
  assert.equal(r.code, 0, r.all); assert.match(r.out, /cut\.ttf: [\d,]+ bytes instead of 2,756 bytes/); assert.match(r.out, /U\+4E2D/, 'the letter that no font of ours has'); assert.match(r.out, /Open Font License/)
  assert.equal(statSync(at('cut.ttf')).mode & 0o777, OPEN, 'a web server is another user'); assert.ok(readFileSync(at('cut.ttf')).length < 2756); const s = await bones('show', `${dir}/cut.ttf`); assert.match(s.out, /name: My Text/)
})
test('only characters that no font of the game has are told', async () => {
  const d = 'build/font-test/lands'; mkdirSync(at('lands'), { recursive: true }); writeFileSync(at('lands/a.txt'), 'aП\u0628\u4e2d')
  const r = await bones('cut', `${dir}/whole.ttf`, `${dir}/lands.ttf`, '--text', `${d}/a.txt`); assert.equal(r.code, 0, r.all); assert.match(r.out, /use 1 characters that no font of the game has: U\+4E2D\./, 'the built-in font has П, a pack has the Arabic letter')
})
test('a font of a collection is taken by its number', async () => {
  const one = readFileSync(at('whole.ttf')), head = Buffer.alloc(20), fonts = [Buffer.from(one), Buffer.from(one)]; head.write('ttcf'); [0x10000, 2, 20, 20 + one.length].forEach((v, i) => head.writeUInt32BE(v, 4 + i * 4))
  fonts.forEach((f, k) => { for (let i = 0; i < f.readUInt16BE(4); i++) f.writeUInt32BE(f.readUInt32BE(20 + i * 16) + 20 + k * one.length, 20 + i * 16) }); writeFileSync(at('two.ttc'), Buffer.concat([head, ...fonts]))
  const cut = (...a) => bones('cut', `${dir}/two.ttc`, `${dir}/second.ttf`, '--range', '61', ...a), no = await cut(); assert.notEqual(no.code, 0); assert.match(no.all, /two\.ttc is a collection: 0 .+, 1 .+ --face 0/); assert.match((await bones('show', `${dir}/two.ttc`)).all, /--face 0/)
  for (const f of ['2', '-1', 'x', '99999999999999999999']) assert.notEqual((await cut('--face', f)).code, 0, f)
  const r = await cut('--face', '1'), whole = await bones('cut', `${dir}/whole.ttf`, `${dir}/alone.ttf`, '--range', '61'); assert.equal(r.code, 0, r.all); assert.equal(whole.code, 0); assert.deepEqual(readFileSync(at('second.ttf')), readFileSync(at('alone.ttf')))
  assert.match((await bones('show', `${dir}/two.ttc`, '--face', '0')).out, /glyphs/); assert.notEqual((await bones('show', `${dir}/whole.ttf`, '--face', '1')).code, 0)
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
    assert.match(said, /no licence beside [^ ]*old[/\\]Runes\.OTF: put its text there as OFL\.txt/); assert.doesNotMatch(said, /beside.*(Text|thai|a)\.ttf/)
    assert.deepEqual(readdirSync(join(out, 'licences')).sort(), ['font-OFL.txt', 'font-fonts-OFL.txt', 'font-two-LICENCE']); for (const [f, t] of [['font-OFL.txt', 'of Text'], ['font-fonts-OFL.txt', 'of thai'], ['font-two-LICENCE', 'of a']]) assert.equal(readFileSync(join(out, 'licences', f), 'utf8'), t)
    assert.deepEqual(readdirSync(join(out, 'assets/fonts')).sort(), ['OFL.txt', 'thai.ttf']); for (const f of ['licences/font-OFL.txt', 'assets/fonts/thai.ttf']) assert.equal(statSync(join(out, f)).mode & 0o777, OPEN, f)
  }
  check(await run('deps: [Dep { name: "asset" }]')); const packed = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')).assets.map(a => a.name); assert.ok(packed.includes('Text.ttf')); assert.deepEqual(packed.filter(n => n.startsWith('fonts/')), []); assert.ok(!existsSync(join(out, 'assets/Text.ttf')))
  check(await run('deps: []')); assert.ok(existsSync(join(out, 'assets/Text.ttf')) && !existsSync(join(out, 'assets/game.pack')))
})
test('what cannot be cut is refused with what to do', async () => {
  for (const [a, why] of [[['cut', `${dir}/a.json`, `${dir}/no.ttf`, '--range', '20'], /not a TrueType or OpenType file/], [['cut', `${dir}/whole.ttf`, '../no.ttf', '--range', '20'], /the font to write .* is outside the workspace/], [['cut', `${dir}/whole.ttf`, 'engine/no.ttf', '--range', '20'], /under games\/ or build\//],
    [['cut', `${dir}/whole.ttf`, `${dir}/no.ttf`], /say what to keep/], [['cut', `${dir}/whole.ttf`, `${dir}/no.ttf`, '--script', 'Klingon'], /no such script/], [['cut', '/etc/passwd', `${dir}/no.ttf`, '--range', '20'], /outside the workspace\nDo: copy the font into build\//], [['cut', `${dir}/whole.ttf`, 'games/no_such_game/assets/no.ttf', '--range', '20'], /there is no game no_such_game/], [['cut', `${dir}/whole.ttf`, `${dir}/no.ttf`, '--text', '/etc/passwd'], /outside/]]) {
    const r = await bones(...a); assert.notEqual(r.code, 0, a.join(' ')); assert.match(r.all, why)
  }
  assert.ok(!existsSync(at('no.ttf')))
})
test('a font of the game stays when a pack has its name, and so does its licence', async () => {
  rmSync(at('out'), { recursive: true, force: true }); mkdirSync(at('out/fonts'), { recursive: true }); const mine = readFileSync(at('whole.ttf')); writeFileSync(at('out/fonts/arabic.ttf'), mine); writeFileSync(at('out/fonts/OFL.txt'), 'its licence')
  const r = await exec('node', ['tools/web-fonts.mjs', 'gputest', `${dir}/out`]); assert.equal(r.code, 0, r.all); assert.match(r.out, /arabic\.ttf .*thai\.ttf/)
  assert.ok(mine.equals(readFileSync(at('out/fonts/arabic.ttf')))); assert.equal(readFileSync(at('out/fonts/OFL.txt'), 'utf8'), 'its licence')
  assert.ok(existsSync(at('out/fonts/thai.ttf'))); assert.match(readFileSync(at('out/fonts/OFL-packs.txt'), 'utf8'), /SIL OPEN FONT LICENSE/i)
  // One that is no font gives way to the pack of its name, and is told.
  writeFileSync(at('out/fonts/arabic.ttf'), 'broken'); const b = await exec('node', ['tools/web-fonts.mjs', 'gputest', `${dir}/out`]); assert.equal(b.code, 0, b.all); assert.match(b.all, /arabic\.ttf is no font, or cut off: the engine's pack takes its place/)
  assert.ok(readFileSync(at('out/fonts/arabic.ttf')).length > 1000)
})
test('the display face a game names goes into its build, with its licence, and no other', async () => {
  rmSync(at('out'), { recursive: true, force: true }); mkdirSync(at('out'), { recursive: true }); writeFileSync(at('out/host.js'), 'const FONTS = []')
  const r = await exec('node', ['tools/web-fonts.mjs', 'start_race', `${dir}/out`]); assert.equal(r.code, 0, r.all)
  assert.deepEqual(readdirSync(at('out/fonts')).sort(), ['OFL-faces.txt', 'racing.ttf']); assert.equal(readFileSync(at('out/host.js'), 'utf8'), 'const FONTS = ["racing.ttf"]')
})
test('every face a game asks for by name goes along; those drawn for Bones need no licence of others', async () => {
  const fonts = async code => {
    rmSync(at('out'), { recursive: true, force: true }); mkdirSync(at('out'), { recursive: true }); mkdirSync('games/zz_faces', { recursive: true })
    try { writeFileSync('games/zz_faces/zz_faces.blood', code); const r = await exec('node', ['tools/web-fonts.mjs', 'zz_faces', `${dir}/out`]); assert.equal(r.code, 0, r.all) } finally { rmSync('games/zz_faces', { recursive: true, force: true }) }
    return existsSync(at('out/fonts')) ? readdirSync(at('out/fonts')).sort() : []
  }
  assert.deepEqual(await fonts('let a = c.face("pixel5")\nlet b = u.canvas.face("seven")'), ['pixel5.ttf', 'seven.ttf'])
  assert.deepEqual(await fonts('let a = c.face("comic")\nlet b = c.face("terminal")'), ['OFL-faces.txt', 'comic.ttf', 'terminal.ttf'])
  assert.deepEqual(await fonts('hero.face(to)\nlet t = "pixel5"'), [])
})
