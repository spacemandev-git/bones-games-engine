#!/usr/bin/env node
// The faces in every art style, drawn by the place `portraits` of games/show_styles, on labelled sheets. See styles.md beside this file.
//
//   node notes/next/faces/styles.mjs                    the head that the engine draws, into build/styles/usual: a sheet a style, and `all-1`, `all-2` for one look
//        --head NAME                                    `face try=NAME` beside it, for an engine that has a head on trial
//        --beside NAME                                  another one to stand beside that, instead of the usual
//        --only who,moods,motion,kin                    parts: every style; faces of three looks; a turning head with a blink; people of `look painted` and `look real`;
//        night,levels,beasts                            and by night between two lamps; the mesh for far away; four animals
//        --styles "cel,cel + tape"                      some styles instead of all
//        --jobs 4                                       programs at a time
//        --out DIR --keep                               another folder; keeps the whole pictures, for comparing before and after
//        --only pairs --with DIR                         no drawing: each look of this folder beside the one of DIR (both `who --keep`), as A and B in an order that says nothing; key in pairs.txt
//        --assets DIR                                   a copy of the game's assets with other looks in DIR/styles, to draw what was before
// Build first: tools/blood build show_styles.main -o build/show_styles. The hair is the one of the checkout. Nothing here measures time.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load, save, sheet, shrink } from '../../../tools/agent/png.mjs'

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../../..'), run = promisify(execFile)
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d }, has = k => process.argv.includes('--' + k)
const head = arg('head', ''), beside = arg('beside', ''), only = arg('only', 'who').split(','), jobs = +arg('jobs', 4), words = h => h ? `try=${h}` : ''
const dir = join(ROOT, arg('out', `build/styles/${head || 'usual'}`)), raw = join(dir, 'raw'), PEOPLE = join(ROOT, 'games/show_styles/assets/portraits.txt')
mkdirSync(raw, { recursive: true })
// From the files themselves: a new look is on the sheets without a word here.
const STYLES = join(ROOT, 'library/styles'), names = word => readdirSync(STYLES).filter(f => f.endsWith('.style') && new RegExp(`^${word} `, 'm').test(readFileSync(join(STYLES, f), 'utf8'))).map(f => f.slice(0, -6)).sort(), looks = names('game')
const styles = has('styles') ? arg('styles').split(',').map(s => s.trim()) : ['', ...looks, ...names('camera').filter(n => !looks.includes(n)), 'cel + tape']
const file = s => (s || 'plain').replace(/[^a-z0-9]+/g, '-'), label = s => s || 'the light of the engine'
const W = 1920, H = 1080, FOUR = [[0, 1, 2, 3], [4, 5, 6, 7]], SHOWN = [0, 3, 6, 4]   // the girl of 6, the man of 25, the woman of 75, the man of 45

/// Draws lists of shots, `jobs` programs at a time; a list belongs to one style, for a change of look is what takes time.
async function draw(lists, people, heads, more = {}) {
  const queue = lists.slice(), part = async n => {
    const mine = lists.filter((_, i) => i % jobs === n).flat(); if (!mine.length) return
    const f = join(raw, `list-${n}.txt`); writeFileSync(f, mine.join('\n') + '\n')
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(BONES|SHOW|KIT)_/.test(k)))
    const { stdout, stderr } = await run(join(ROOT, 'build/show_styles'), [], { cwd: ROOT, maxBuffer: 1 << 26, timeout: 600000, env: { ...env, KIT_MENU: 'play', BONES_HEADLESS: '1', BONES_SIZE: `${W}x${H}`, BONES_FRAMES: '1000000', BONES_ASSETS: join(ROOT, arg('assets', 'games/show_styles/assets')), SHOW_PLACE: '3', SHOW_PEOPLE: people, SHOW_HEAD: heads.join('|'), SHOW_SHEET: f, ...more } })
    const said = (stdout + stderr).split('\n').filter(l => /portraits:|style:|error|cannot/i.test(l)); rmSync(f); if (said.length) console.log(said.slice(0, 12).join('\n'))
    if (said.some(l => l.includes('portraits:'))) throw new Error('somebody is missing from the pictures: a recipe or a word of a shot was refused')
  }
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, (_, n) => part(n)))
}
const blank = (w, h, v = 24) => { const px = Buffer.alloc(w * h * 4, 255); for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = v; return { w, h, px } }
function paste(to, im, ox, oy) { for (let y = 0; y < im.h; y++) im.px.copy(to.px, ((oy + y) * to.w + ox) * 4, y * im.w * 4, (y + 1) * im.w * 4); return to }
function part(im, x, y, w, h) { const px = Buffer.alloc(w * h * 4); for (let v = 0; v < h; v++) im.px.copy(px, v * w * 4, ((y + v) * im.w + x) * 4, ((y + v) * im.w + x + w) * 4); return { w, h, px } }
const across = list => { const to = blank(list.reduce((s, i) => s + i.w, 0), Math.max(...list.map(i => i.h))); let x = 0; for (const i of list) { paste(to, i, x, 0); x += i.w } return to }
const down = list => { const to = blank(Math.max(...list.map(i => i.w)), list.reduce((s, i) => s + i.h + 4, 0)); let y = 0; for (const i of list) { paste(to, i, 0, y); y += i.h + 4 } return to }
/// The head of the `i`th of four in a close picture, and the heads of the row far away.
const one = (im, i, turned = false, w = 240, h = 290) => part(im, 276 + 456 * i - (w >> 1) - (turned ? 22 : 0), 390, w, h), row = im => part(im, 480, 480, 960, 210)
const shot = s => join(raw, `${s}.png`)
async function jpg(f, q = 4) { await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-q:v', String(q), f.replace(/\.png$/, '.jpg')]) }
async function put(name, im, q) { const f = join(dir, `${name}.png`); save(f, im); await jpg(f, q); console.log(relative(ROOT, f), `${im.w}x${im.h}`) }

const from = Date.now(), sets = head === beside ? [head] : [beside, head], at = (set, who) => who.map(i => i + set * 8).join(',')
if (only.includes('who')) {
  await draw(styles.map(s => sets.flatMap((_, k) => [...FOUR.flatMap((q, n) => [0, 35].map(t => `out=${shot(`${file(s)}-${k}-${n}-${t}`)} who=${at(k, q)} turn=${t} style=${s}`)), `out=${shot(`${file(s)}-${k}-far`)} who=${at(k, [0, 1, 2, 3, 4, 5, 6, 7])} far=1 style=${s}`])), PEOPLE, sets.map(words))
  const all = []
  for (const s of styles) {
    const got = sets.map((_, k) => ({ close: [0, 35].map(t => FOUR.map((_, n) => load(shot(`${file(s)}-${k}-${n}-${t}`)))), far: load(shot(`${file(s)}-${k}-far`)) }))
    const line = (k, t) => across(FOUR.flatMap((_, n) => [0, 1, 2, 3].map(i => one(got[k].close[t][n], i, t > 0))))
    await put(file(s), down([...[0, 1].flatMap(t => sets.map((_, k) => line(k, t))), across(got.map(g => row(g.far)))]), 3)
    all.push(across(SHOWN.map((p, i) => one(got.at(-1).close[i % 2][p >> 2], p % 4, i % 2 > 0))))
  }
  const half = Math.ceil(styles.length / 2)
  for (const [n, a] of [[1, 0], [2, half]]) if (styles.length > a) await put(`all-${n}`, sheet(all.slice(a, a + half), styles.slice(a, a + half).map(label), 790, 3), 3)
}
// Three looks at rest, happy, angry and with shut eyes: the girl of 6, the man of 25, the woman of 75, the man of 45.
const MOODS = ['neutral', 'happy', 'angry', 'blink_l+blink_r'], LAST = sets.length - 1
if (only.includes('moods')) {
  const some = has('styles') ? styles : ['pencil', 'cel', 'halftone']
  await draw(some.map(s => MOODS.map((m, n) => `out=${shot(`mood-${file(s)}-${n}`)} who=${at(LAST, SHOWN)} face=${m} style=${s}`)), PEOPLE, sets.map(words))
  await put('moods', down(some.map(s => across(MOODS.map((_, n) => { const im = load(shot(`mood-${file(s)}-${n}`)); return shrink(across([0, 1, 2, 3].map(i => one(im, i))), 720) })))), 3)
}
// A turning head that blinks. The number says how much of a face changes from picture to picture, in shares of what the plain light changes: marks that swim or flicker cost more than the head itself.
if (only.includes('motion')) {
  const N = 9, faces = [0, 1, 2, 3], film = s => Array.from({ length: N }, (_, n) => load(shot(`film-${file(s)}-${n}`)))
  await draw(styles.map(s => [`out=${shot(`film-${file(s)}`)} who=${at(LAST, SHOWN)} film=${N} every=3 sweep=50 blink=1 style=${s}`]), PEOPLE, sets.map(words))
  const change = (a, b, i) => { let d = 0, m = 0; for (let y = 420; y < 640; y++) for (let x = 206 + 456 * i; x < 346 + 456 * i; x++) { const k = (y * a.w + x) * 4; for (let c = 0; c < 3; c++) { d += Math.abs(a.px[k + c] - b.px[k + c]); m += Math.abs(a.px[k + c] - 128) } } return d / (140 * 220 * 3) }
  const all = [], told = []
  for (const s of styles) {
    const f = film(s), sum = faces.map(i => f.slice(1).reduce((t, im, n) => t + change(f[n], im, i), 0) / (N - 1))
    told.push([label(s), ...sum]); all.push(across([1, 2].flatMap(i => [0, 2, 3, 4, 5, 8].map(n => one(f[n], i, false, 200, 270)))))
  }
  const plain = told.find(t => t[0] === label(''))
  console.log(told.sort((a, b) => b[1] + b[2] + b[3] + b[4] - a[1] - a[2] - a[3] - a[4]).map(t => `${t[0].padEnd(24)} ${t.slice(1).map((v, i) => `${v.toFixed(1)}${plain ? ` (${(v / plain[i + 1]).toFixed(1)}x)` : ''}`.padStart(13)).join('')}`).join('\n'))
  const third = Math.ceil(styles.length / 3); for (let n = 0; n * third < styles.length; n++) await put(`motion-${n + 1}`, sheet(all.slice(n * third, (n + 1) * third), styles.slice(n * third, (n + 1) * third).map(label), 960, 2), 3)
}
// The other two kinds of people, only to see whether a look breaks them.
if (only.includes('kin')) {
  const text = readFileSync(PEOPLE, 'utf8').split(/^=== /m).slice(1), pick = [2, 4], f = join(raw, 'kin.txt')
  writeFileSync(f, ['painted', 'real'].flatMap(l => pick.map(i => '=== ' + text[i].replace('look facet', `look ${l}`))).join(''))
  await draw(styles.map(s => [`out=${shot(`kin-${file(s)}`)} who=0,1,2,3 style=${s}`]), f, [''])
  await put('kin', sheet(styles.map(s => { const im = load(shot(`kin-${file(s)}`)); return across([0, 1, 2, 3].map(i => one(im, i))) }), styles.map(label), 480, 5), 3)
}
// What people use most, at night between a warm and a cold lamp: from the front and turned.
const MOST = ['cel', 'clear-line', 'comic-ink', 'halftone', 'watercolour', 'clay']
if (only.includes('night')) {
  const some = has('styles') ? styles : ['', ...MOST]
  await draw(some.map(s => [0, 35].map(t => `out=${shot(`night-${file(s)}-${t}`)} who=${at(LAST, SHOWN)} turn=${t} style=${s}`)), PEOPLE, sets.map(words), { SHOW_NIGHT: '1' })
  await put('night', sheet(some.map(s => across([0, 35].flatMap(t => { const im = load(shot(`night-${file(s)}-${t}`)); return [0, 1, 2, 3].map(i => one(im, i, t > 0)) }))), some.map(label), 960, 2), 3)
}
// The mesh for far away: at its own distance, and close, where nobody should ever see it.
if (only.includes('levels')) {
  const some = has('styles') ? styles : ['', ...MOST, 'woodcut', 'one-bit']
  await draw(some.map(s => [`out=${shot(`level-${file(s)}-far`)} who=${at(LAST, [0, 1, 2, 3, 4, 5, 6, 7])} far=1 level=2 style=${s}`, `out=${shot(`level-${file(s)}`)} who=${at(LAST, SHOWN)} level=2 style=${s}`]), PEOPLE, sets.map(words))
  await put('levels', sheet(some.map(s => { const im = load(shot(`level-${file(s)}`)); return down([across([0, 1, 2, 3].map(i => one(im, i))), row(load(shot(`level-${file(s)}-far`)))]) }), some.map(label), 960, 2), 3)
}
if (only.includes('beasts')) {
  const f = join(raw, 'beasts.txt'), kinds = {
    dog: 'beast form=canine height=0.6\ncolours coat=#5a3a22 under=#9b8a7c mark=#322013 dark=#17100d eye=#5a3416\nears kind=hanging long=1.35\ncoat pattern=patches size=1.2',
    cat: 'beast form=feline height=0.4\ncolours coat=#d9701e under=#e1a77a mark=#773e11 dark=#241a17 eye=#8fbf4a\ncoat pattern=tabby',
    sheep: 'beast form=deer height=0.7\ncolours coat=#ece8e0 under=#ece9e5 mark=#82807b dark=#241d1a eye=#241510\nhorns kind=none\nbody wide=1.32 deep=1.15 belly=0.4\nlegs long=0.72\nneck long=0.62 thick=1.3\ncoat kind=shaggy pattern=points',
    horse: 'beast form=horse height=1.2\ncolours coat=#808488 under=#b0b2b5 mark=#46494b dark=#1a1210 eye=#2a160d\ncoat pattern=socks' }
  writeFileSync(f, Object.entries(kinds).map(([n, t]) => `=== ${n}\n${t}\nlook name=facet\n`).join(''))
  await draw(styles.map(s => [`out=${shot(`beasts-${file(s)}`)} who=0,1,2,3 turn=50 far=1 style=${s}`]), f, [''])
  await put('beasts', sheet(styles.map(s => part(load(shot(`beasts-${file(s)}`)), 390, 510, 1460, 400)), styles.map(label), 730, 3), 3)
}
// For eyes that shall not know which is which.
if (only.includes('pairs')) {
  const key = [], other = join(ROOT, arg('with'), 'raw'), rows = styles.map(s => {
    const strip = d => { const at = n => load(join(d, `${file(s)}-${LAST}-${n}.png`)); const near = across(SHOWN.map((p, i) => one(at(`${p >> 2}-${i % 2 ? 35 : 0}`), p % 4, i % 2 > 0))); return down([near, row(at('far'))]) }
    const turn = [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) >> 3 & 1, two = [raw, other]; key.push(`${s}: A ${turn ? 'other' : 'this'}, B ${turn ? 'this' : 'other'}`)
    return across([strip(two[turn]), blank(12, 504), strip(two[1 - turn])])
  })
  await put('pairs', sheet(rows, styles.map(s => `${s}   A left, B right`), 960, 2), 3); writeFileSync(join(dir, 'pairs.txt'), `this: ${relative(ROOT, raw)}, other: ${arg('with')}\n${key.join('\n')}\n`)
}
if (!has('keep')) rmSync(raw, { recursive: true })
console.log(`${((Date.now() - from) / 1000).toFixed(0)} s`)
