#!/usr/bin/env node
// The judging sheets for faces, drawn from the engine as it stands. See README.md beside this file for what to ask of each sheet.
//
//   node notes/next/faces/sheet.mjs                       look facet, into build/faces/facet, about a minute
//   node notes/next/faces/sheet.mjs --look all            facet, painted and real
//   node notes/next/faces/sheet.mjs --shuffle random      another order of the blind sheets (the key says which); default 1, always the same
//   node notes/next/faces/sheet.mjs --only who,moods      some of: who close match age moods shapes motion
//   node notes/next/faces/sheet.mjs --jpg                 small .jpg beside each .png (needs ImageMagick)
//
// The pictures carry numbers and letters only. `key.md` beside them says who and what is what: do not open it before you have answered.
// Sizes: the head, chin to crown without hair, is 400 pixels high in `close`, 150 in the others and 40 in every sheet called `-40`.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load, save, sheet } from '../../../tools/agent/png.mjs'

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../../..'), run = promisify(execFile)
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d }, has = k => process.argv.includes('--' + k)
const looks = arg('look', 'facet') === 'all' ? ['facet', 'painted', 'real'] : [arg('look', 'facet')], only = arg('only', 'who,close,match,age,moods,shapes,motion').split(',')
const seed = arg('shuffle', '1') === 'random' ? Date.now() % 1000000 : +arg('shuffle', '1'), base = arg('out', 'build/faces')
const bones = async a => (await run(process.execPath, [join(ROOT, 'tools/bones'), ...a], { cwd: ROOT, maxBuffer: 1 << 26 })).stdout

// Head heights in pixels, and the cell that gives them: the views face and quarter show 1.7 heads, profile 2.1.
const CLOSE = 400, TALK = 150, PLAY = 40, FAR = 26, cell = px => Math.round(px * 1.7), side = px => Math.round(px * 2.1)
const MOODS = ['neutral', 'happy', 'sad', 'angry', 'proud', 'tired', 'scared', 'sneaky', 'laugh', 'surprise', 'disgust', 'wink']
const SHAPES = ['oval', 'round', 'long', 'square', 'heart', 'broad']
/// Who is seen close, who is matched front against three quarters, who shows the moods and who moves.
const NEAR = ['S03', 'S06', 'S08', 'S11', 'P05', 'P10'], GROWN = ['S05', 'S06', 'S07', 'S08', 'S09', 'S10', 'P04', 'P05', 'P06', 'P07', 'P08', 'P09'], MOODY = ['S04', 'S07'], MOVER = 'S07'
const SAID = 'Hello_my_friend_we_meet_again'
const MOTION = [
  ...[0, 0.03, 0.07, 0.10, 0.14, 0.18, 0.23, 0.29].map(t => [`face:0:blink:${t}`, `blink ${t} s`]),
  ...Array.from({ length: 16 }, (_, i) => (0.1 + i * 0.12).toFixed(2)).map(t => [`face:0:say.${SAID}:${t}`, `says ${t} s`]),
  ...[0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.45, 0.7].map(t => [`face:0:gaze.-45.0:${t}`, `looks right ${t} s`]),
  ...[['wave', 0.9], ['punch', 0.35], ['hit', 0.2], ['cheer', 0.8], ['laugh', 0.8], ['talk', 0.8], ['nod', 0.5], ['shake_head', 0.5], ['think', 1.0], ['shrug', 0.6], ['cower', 0.8], ['death', 1.2], ['jump', 0.3], ['fall', 0.5], ['bow', 0.8], ['salute', 0.6]].map(([m, t]) => [`quarter:0:${m}:${t}`, `${m} ${t} s`])
]

/// The people of people.txt: name, what is true of them, their lines; a `person:N` is asked of the engine.
async function people() {
  const all = []
  for (const block of readFileSync(join(HERE, 'people.txt'), 'utf8').split(/^=== /m).slice(1)) {
    const [name, ...lines] = block.split('\n'), is = {}, body = []; let wish = ''
    for (const l of lines) { const m = /^# is (.*)$/.exec(l), p = /^# (person:.*)$/.exec(l); if (m) for (const kv of m[1].trim().split(' ')) is[kv.split('=')[0]] = kv.split('=')[1]; else if (p) wish = p[1].trim(); else if (l.trim() && !l.startsWith('#')) body.push(l.trim()) }
    all.push({ name: name.trim(), is, wish, text: body.join('\n') })
  }
  for (let i = 0; i < all.length; i += 4) await Promise.all(all.slice(i, i + 4).filter(p => p.wish).map(async p => { p.text = (await bones(['character', 'text', p.wish])).trim() + '\nmood neutral' }))
  return all
}
/// A person for a look: `real=1` is the face of the real look alone.
const dressed = (p, look) => look === 'real' ? p.text : p.text.replace(/ real=1\b/, '')
/// The same face with everything else alike: one skin, one short cut, no beard, one shirt. What is left to tell people apart is the shape.
function alike(text) {
  const out = text.split('\n').filter(l => !/^(hair|beard|mood|colours)\b/.test(l)).map(l => l.startsWith('face') ? l.replace(/ stubble=\S+/, '').replace(/ freckles=\S+/, '') : l)
  return ['colours skin=#b98a68 hair=#3b2a20 eyes=#5e4128 main=#56707a second=#3a3d45 leather=#4a3022', ...out, 'hair crop', 'beard none', 'mood neutral', ...(/^(shirt|wear)\b/m.test(text) ? [] : ['wear tshirt color=main', 'wear trousers', 'wear shoes'])].join('\n')
}

// Pictures.
const blank = (w, h, v = 32) => { const px = Buffer.alloc(w * h * 4, 255); for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = v; return { w, h, px } }
function paste(to, im, ox, oy) { for (let y = 0; y < im.h; y++) im.px.copy(to.px, ((oy + y) * to.w + ox) * 4, y * im.w * 4, (y + 1) * im.w * 4); return to }
function part(im, x, y, w, h) { const px = Buffer.alloc(w * h * 4); for (let v = 0; v < h; v++) im.px.copy(px, v * w * 4, ((y + v) * im.w + x) * 4, ((y + v) * im.w + x + w) * 4); return { w, h, px } }
/// The middle of a picture, as large as a cell of the front views.
const middle = (im, w) => part(im, (im.w - w) >> 1, (im.h - w) >> 1, w, w)
/// Side by side, with room above for a caption when the pictures are too small to carry one.
function row(list, top = 0, gap = 2) { const h = Math.max(...list.map(i => i.h)), to = blank(list.reduce((s, i) => s + i.w, 0) + gap * (list.length - 1), h + top); let x = 0; for (const i of list) { paste(to, i, x, top + h - i.h); x += i.w + gap } return to }
/// Runs the studio on recipes and views, and gives the pictures as [person][view].
async function draw(dir, look, name, recipes, views, w, h) {
  const out = [], per = Math.max(1, Math.min(24, Math.floor(48 / views.length)))
  for (let at = 0; at < recipes.length; at += per) {
    const some = recipes.slice(at, at + per), f = join(dir, `tmp-${name}.txt`), raw = join(dir, `tmp-${name}.png`)
    writeFileSync(f, some.map(r => `=== ${r.name}\nlook ${look}\n${r.text}\n`).join(''))
    await bones(['character', 'sheet', relative(ROOT, f), '--view', views.join(','), '--size', `${w}x${h}`, '--cols', String(views.length), '--bare', '--out', relative(ROOT, raw)])
    const im = load(raw); some.forEach((_, i) => out.push(views.map((_, j) => part(im, j * w, i * h, w, h)))); rmSync(f); rmSync(raw)
  }
  return out
}
function shuffled(n, salt) { let s = (seed * 2654435761 + salt * 40503) >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }, o = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]] } return o }
const two = i => String(i + 1).padStart(2, '0'), letter = i => String.fromCharCode(97 + i)

for (const look of looks) {
  const dir = join(ROOT, base, look), key = [`# Key to the sheets of ${look}`, '', `Order ${seed}. Drawn ${new Date().toISOString().slice(0, 16)}.`, ''], from = Date.now(); mkdirSync(dir, { recursive: true })
  const put = async (name, im) => { const f = join(dir, `${name}.png`); save(f, im); if (has('jpg')) await run('magick', [f, '-quality', '84', f.replace(/\.png$/, '.jpg')]); console.log(relative(ROOT, f), `${im.w}x${im.h}`) }
  const all = (await people()).map(p => ({ ...p, text: dressed(p, look) })), by = n => all.find(p => p.name === n), order = shuffled(all.length, 1), code = Object.fromEntries(order.map((p, i) => [all[p].name, two(i)]))
  key.push('## who, close, age: the people', '', '| number | who | age | sex | from |', '| --- | --- | --- | --- | --- |', ...order.map((p, i) => `| ${two(i)} | ${all[p].name} | ${all[p].is.age} | ${all[p].is.sex} | ${all[p].wish || 'seed'} |`), '')
  if (only.includes('who')) {
    const some = order.map(p => all[p]), f = await draw(dir, look, 'who', some, ['face', 'quarter'], cell(TALK), cell(TALK)), s = await draw(dir, look, 'whos', some, ['profile'], side(TALK), side(TALK))
    await put('1-who', sheet(some.map((_, i) => row([...f[i], middle(s[i][0], cell(TALK))])), some.map((_, i) => two(i)), 3 * cell(TALK) + 4, 2))
    const g = await draw(dir, look, 'who40', some, ['face', 'quarter'], cell(PLAY), cell(PLAY)), t = await draw(dir, look, 'who40s', some, ['profile'], side(PLAY), side(PLAY)), far = await draw(dir, look, 'whofar', some, ['face:1'], cell(FAR), cell(FAR))
    await put('1-who-40', sheet(some.map((_, i) => row([...g[i], middle(t[i][0], cell(PLAY)), far[i][0]], 18)), some.map((_, i) => two(i)), 4 * cell(PLAY), 6))
  }
  if (only.includes('close')) {
    const some = NEAR.map(by), f = await draw(dir, look, 'close', some, ['face', 'quarter'], cell(CLOSE), cell(CLOSE)), s = await draw(dir, look, 'closes', some, ['profile'], side(CLOSE), side(CLOSE))
    await put('2-close', sheet(some.map((_, i) => row([...f[i], middle(s[i][0], cell(CLOSE))])), some.map(p => code[p.name]), 3 * cell(CLOSE) + 4, 1))
  }
  if (only.includes('match')) {
    const some = GROWN.map(by).map(p => ({ ...p, text: alike(p.text) })), f = await draw(dir, look, 'match', some, ['face', 'quarter'], cell(TALK), cell(TALK)), a = shuffled(some.length, 2), b = shuffled(some.length, 3)
    await put('3-match', sheet([...a.map(i => f[i][0]), ...b.map(i => f[i][1])], [...a.map((_, i) => two(i)), ...b.map((_, i) => letter(i))], cell(TALK), 6))
    key.push('## match: which letter is which number', '', a.map((p, i) => `${two(i)} = ${letter(b.indexOf(p))} (${some[p].name})`).join(', '), '')
  }
  if (only.includes('age')) {
    const o = shuffled(all.length, 4), some = o.map(p => ({ ...all[p], text: alike(all[p].text) })), f = await draw(dir, look, 'age', some, ['face', 'quarter'], cell(TALK), cell(TALK))
    await put('4-age', sheet(some.map((_, i) => row(f[i])), some.map((_, i) => two(i)), 2 * cell(TALK) + 2, 4))
    const g = await draw(dir, look, 'age40', some, ['face'], cell(PLAY), cell(PLAY))
    await put('4-age-40', sheet(some.map((_, i) => row(g[i], 18)), some.map((_, i) => two(i)), cell(PLAY), 12))
    key.push('## age: how old, man or woman', '', '| number | age | sex | who |', '| --- | --- | --- | --- |', ...some.map((p, i) => `| ${two(i)} | ${p.is.age} | ${p.is.sex} | ${p.name} |`), '')
  }
  if (only.includes('moods')) {
    const some = MOODY.map(by), o = some.map((_, i) => shuffled(MOODS.length, 5 + i)), big = [], small = []
    for (const [i, p] of some.entries()) {
      const views = o[i].map(m => `face:0:face.${MOODS[m]}:0.6`); big.push(...(await draw(dir, look, 'moods', [p], views, cell(TALK), cell(TALK)))[0]); small.push(...(await draw(dir, look, 'moods40', [p], views, cell(PLAY), cell(PLAY)))[0].map(im => row([im], 18)))
      key.push(`## moods, row ${i + 1} (${p.name})`, '', o[i].map((m, j) => `${letter(i)}${two(j)} = ${MOODS[m]}`).join(', '), '')
    }
    const names = some.flatMap((_, i) => MOODS.map((_, j) => `${letter(i)}${two(j)}`))
    await put('5-moods', sheet(big, names, cell(TALK), 6)); await put('5-moods-40', sheet(small, names, cell(PLAY), 12))
  }
  if (only.includes('shapes')) {
    const o = shuffled(SHAPES.length, 9), some = o.map(i => ({ name: SHAPES[i], text: `body age=30 height=1.76\ncolours main=#4a6a86 second=#3a3d4a hair=#4a2f1d\nwear tshirt color=main\nwear jeans\nwear trainers\nhair crop\nface shape=${SHAPES[i]}` })), f = await draw(dir, look, 'shapes', some, ['face', 'quarter'], cell(TALK), cell(TALK))
    await put('6-shapes', sheet(some.map((_, i) => row(f[i])), some.map((_, i) => two(i)), 2 * cell(TALK) + 2, 3))
    key.push('## shapes', '', o.map((s, i) => `${two(i)} = ${SHAPES[s]}`).join(', '), '')
  }
  if (only.includes('motion')) {
    // The studio keeps about a thousand letters of its list of cells: a strip at a time.
    const f = []; for (let i = 0; i < MOTION.length; i += 8) f.push(...(await draw(dir, look, 'motion', [by(MOVER)], MOTION.slice(i, i + 8).map(m => m[0]), cell(TALK), cell(TALK)))[0])
    await put('7-motion', sheet(f, MOTION.map(m => m[1]), cell(TALK), 8))
  }
  writeFileSync(join(dir, 'key.md'), key.join('\n') + '\n'); console.log(`${look}: ${((Date.now() - from) / 1000).toFixed(0)} s; the key is ${relative(ROOT, join(dir, 'key.md'))}`)
}
