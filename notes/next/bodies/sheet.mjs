#!/usr/bin/env node
// The judging sheets for bodies, drawn from the engine as it stands. See README.md beside this file.
//
//   node notes/next/bodies/sheet.mjs                        every sheet of every direction, into build/bodies
//   node notes/next/bodies/sheet.mjs --only bare,outline    some of: bare dressed outline walk run moves far stride wear (more in the code)
//   node notes/next/bodies/sheet.mjs --trial 0,1            some of the directions: 0 is the body of 0.8
//   node notes/next/bodies/sheet.mjs --who heavy,boy9       some of the people
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load, save, sheet } from '../../../tools/agent/png.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..'), run = promisify(execFile)
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d }
const only = arg('only', 'bare,dressed,outline,walk,run,moves,far').split(','), trials = arg('trial', '0,1').split(',').map(Number), who = arg('who', ''), OUT = join(ROOT, arg('out', 'build/bodies'))
const CALLED = ['0.8', 'now']

/// name, body, hair, colours of the shirt and the trousers
const PEOPLE_ALL = [
  ['average', 'sex=male age=32', 'hair crop', '#5a7486', '#3a3d47'], ['woman', 'sex=female age=30', 'hair bob', '#8a5a4a', '#3f434c'],
  ['strong', 'sex=male age=34 build=strong', 'hair crop', '#7b3f36', '#36393f'], ['slim', 'sex=female age=26 build=slim', 'hair ponytail', '#5f7a5a', '#3d4450'],
  ['lanky', 'sex=male age=28 build=lanky', 'hair swept', '#6c6a86', '#443c38'], ['heavy', 'sex=male age=45 build=heavy', 'hair crop', '#8a6d3e', '#3b3f45'],
  ['stout', 'sex=female age=48 build=stout', 'hair bun', '#6a4a68', '#41444c'], ['curvy', 'sex=female age=29 build=curvy', 'hair bob', '#3f6e74', '#4a3f3a'],
  ['child5', 'sex=female age=5', 'hair bob', '#a8743c', '#46506a'], ['boy9', 'sex=male age=9', 'hair crop', '#4f7d63', '#4a4640'],
  ['girl13', 'sex=female age=13', 'hair ponytail', '#7d5878', '#3c4658'], ['old75', 'sex=male age=75', 'hair crop grey=0.9', '#6b665c', '#3f3a36']
], PEOPLE = PEOPLE_ALL.filter(p => !who || who.split(',').includes(p[0]))
const colours = p => `colours skin=#b98a68 hair=#3b2a20 eyes=#5e4128 main=${p[3]} second=${p[4]} leather=#4a3022 trim=#c9b894`
const dark = 'colours skin=#000000 hair=#000000 eyes=#000000 main=#000000 second=#000000 leather=#000000 trim=#000000'
const BARE = 'torso\narms\nlegs\nfeet\nhands\nvest color=main of=linen ease=0.004 low=0.93 top=1.44 sleeves=0 hem=0 flare=0 pleats=6 depth=0.002\ntrousers color=second ease=0.004 low=1.50'
const DRESSED = 'arms\nhands\nwear trousers\nwear tshirt color=main\nwear shoes'
const recipe = (p, trial, clothes, paint) => `=== ${p[0]}_${trial}\nlook facet\n${paint ?? colours(p)}\nbody ${p[1]}\n${trial ? '' : 'drawn as=0.8\n'}face\n${paint ? p[2].replace(/ .*/, m => m.replace(/grey=\S+/, '')) : p[2]}\n${clothes}\nmood neutral\n`

const blank = (w, h, v = 32) => { const px = Buffer.alloc(w * h * 4, 255); for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = v; return { w, h, px } }
function paste(to, im, ox, oy) { for (let y = 0; y < im.h; y++) im.px.copy(to.px, ((oy + y) * to.w + ox) * 4, y * im.w * 4, (y + 1) * im.w * 4); return to }
function part(im, x, y, w, h) { const px = Buffer.alloc(w * h * 4); for (let v = 0; v < h; v++) im.px.copy(px, v * w * 4, ((y + v) * im.w + x) * 4, ((y + v) * im.w + x + w) * 4); return { w, h, px } }
function row(list, gap = 0) { const h = Math.max(...list.map(i => i.h)), to = blank(list.reduce((s, i) => s + i.w, 0) + gap * (list.length - 1), h); let x = 0; for (const i of list) { paste(to, i, x, h - i.h); x += i.w + gap } return to }
function column(list, gap = 4) { const to = blank(Math.max(...list.map(i => i.w)), list.reduce((s, i) => s + i.h, 0) + gap * (list.length - 1)); let y = 0; for (const i of list) { paste(to, i, 0, y); y += i.h + gap } return to }
let count = 0
/// The studio on some recipes and views: pictures as [recipe][view].
async function draw(recipes, views, w, h, env = {}) {
  const name = `tmp-${process.pid}-${count++}`, f = join(OUT, name + '.txt'), raw = join(OUT, name + '.png'); writeFileSync(f, recipes.join(''))
  try {
    await run(process.execPath, [join(ROOT, 'tools/bones'), 'character', 'sheet', relative(ROOT, f), '--view', views.join(','), '--size', `${w}x${h}`, '--cols', String(views.length), '--bare', '--out', relative(ROOT, raw)], { cwd: ROOT, maxBuffer: 1 << 26, env: { ...process.env, ...env } })
    const im = load(raw); return recipes.map((_, i) => views.map((_, j) => part(im, j * w, i * h, w, h)))
  } finally { rmSync(f, { force: true }); rmSync(raw, { force: true }) }
}
const put = (name, im) => { save(join(OUT, name + '.png'), im); console.log(name, `${im.w}x${im.h}`) }

/// A dark figure on a bright sky: every pixel darker than half of the left edge of its row is figure. Cut to the figure, then set in a cell on one ground line.
function outline(im, w, h, k) {
  const on = []; for (let y = 0; y < im.h; y++) { const o = y * im.w * 4, edge = im.px[o] + im.px[o + 1] + im.px[o + 2]; for (let x = 0; x < im.w; x++) { const i = o + x * 4; on.push(im.px[i] + im.px[i + 1] + im.px[i + 2] < edge * 0.55) } }
  let low = 0; for (let i = 0; i < on.length; i++) if (on[i]) low = Math.floor(i / im.w)
  const to = blank(w * k, h * k, 236), dx = (im.w - w) >> 1, dy = low - (h - 3)
  for (let y = 0; y < h * k; y++) for (let x = 0; x < w * k; x++) { const u = Math.floor(x / k) + dx, v = Math.floor(y / k) + dy; if (v >= 0 && v < im.h && u >= 0 && u < im.w && on[v * im.w + u]) { const i = (y * w * k + x) * 4; to.px[i] = to.px[i + 1] = to.px[i + 2] = 24 } }
  return to
}

mkdirSync(OUT, { recursive: true }); const from = Date.now(), jobs = []
for (const [name, clothes] of [['bare', BARE], ['dressed', DRESSED]]) if (only.includes(name)) for (const t of trials) jobs.push(async () => {
  const got = await draw(PEOPLE.map(p => recipe(p, t, clothes)), ['front', 'side', 'back'], 210, 400, { TALL: '1.98' })
  put(`${name}-${t}`, sheet(got.map(v => row(v)), PEOPLE.map(p => `${p[0]} (${CALLED[t]})`), 630, 4))
})
// The people side by side, a line for each direction: what is judged at a glance.
for (const [name, clothes, v] of [['front', BARE, 'front'], ['side', BARE, 'side'], ['dressed', DRESSED, 'three']]) if (only.includes('line')) jobs.push(async () => put(`line-${name}`, column(await Promise.all(trials.map(async t => row((await draw(PEOPLE.map(p => recipe(p, t, clothes)), [v], 200, 390, { TALL: '1.96' })).map(q => q[0])))))))
// One person walking and one running in every direction, and shoulders and chest from near.
if (only.includes('film')) jobs.push(async () => put('film', column((await Promise.all([['strong', 'walk', 1.05], ['heavy', 'run', 0.7]].map(([n, move, long]) => Promise.all(trials.map(async t => row((await draw([recipe(PEOPLE.find(p => p[0] === n), t, move === 'run' ? DRESSED : BARE)], Array.from({ length: 10 }, (_, i) => `three:0:${move}:${(1 + i * long / 10).toFixed(2)}`), 210, 300))[0])))))).flat())))
if (only.includes('near')) jobs.push(async () => put('near', column(await Promise.all(trials.map(async t => row((await draw(PEOPLE.filter(p => ['strong', 'heavy', 'curvy', 'boy9', 'old75'].includes(p[0])).map(p => recipe(p, t, BARE)), ['chest'], 480, 440)).map(q => q[0])))))))
if (only.includes('outline')) jobs.push(async () => {
  const all = await Promise.all(trials.map(async t => {
    // Everybody is in the same step and as large, 60 pixels from sole to crown: what is left is form alone.
    const got = await draw(PEOPLE.map(p => recipe(p, t, BARE, dark)), ['front:0:walk:0.25', 'side:0:walk:0.25'], 70, 70, { SHAPE: '1' }), dressed = await draw(PEOPLE.map(p => recipe(p, t, DRESSED, dark)), ['front:0:walk:0.25'], 70, 70, { SHAPE: '1' })
    // How far everybody is from who resembles them most: pixels that differ, front and side together, as a share of the figure.
    const seen = got.map(g => [outline(g[0], 38, 66, 1), outline(g[1], 38, 66, 1)].flatMap(o => Array.from({ length: o.w * o.h }, (_, i) => o.px[i * 4] < 99)))
    console.log(CALLED[t].padEnd(9), seen.map((a, i) => { let best = [9, '']; seen.forEach((b, j) => { if (i === j) return; let d = 0, n = 0; for (let k = 0; k < a.length; k++) { d += a[k] !== b[k]; n += a[k] || b[k] } best = d / n < best[0] ? [d / n, PEOPLE[j][0]] : best }); return `${PEOPLE[i][0]} ${(best[0] * 100).toFixed(0)}% ${best[1]}` }).join(', '))
    return row(got.map((g, i) => row([outline(g[0], 38, 66, 3), outline(g[1], 26, 66, 3), column([outline(g[0], 38, 98, 1), outline(dressed[i][0], 38, 98, 1)], 2)])), 2)
  }))
  put('outline', column(all, 6))
})
for (const move of ['walk', 'run']) if (only.includes(move)) for (const t of trials) jobs.push(async () => {
  const some = PEOPLE.filter(p => who || ['strong', 'woman', 'heavy', 'boy9'].includes(p[0])), n = move === 'walk' ? 1.05 : 0.70
  const got = await draw(some.map(p => recipe(p, t, BARE)), Array.from({ length: 8 }, (_, i) => `three:0:${move}:${(1 + i * n / 8).toFixed(2)}`), 230, 340)
  put(`${move}-${t}`, column(got.map(g => row(g))))
})
if (only.includes('moves')) for (const t of trials) jobs.push(async () => {
  const some = PEOPLE.filter(p => who || ['strong', 'curvy', 'heavy', 'boy9'].includes(p[0]))
  const views = ['three:0:sit:1.2', 'side:0:sit:1.2', 'three:0:climb:0.6', 'back:0:climb:0.9', 'side:0:pick_up:0.6', 'front:0:cheer:0.8', 'three:0:crouch:0.8', 'side:0:punch:0.3']
  const got = await draw(some.map(p => recipe(p, t, BARE)), views, 230, 340); put(`moves-${t}`, column(got.map(g => row(g))))
})
if (only.includes('far')) for (const t of trials) jobs.push(async () => {
  const some = PEOPLE.filter(p => who || ['average', 'strong', 'curvy', 'heavy', 'child5', 'old75'].includes(p[0]))
  const got = await draw(some.map(p => recipe(p, t, DRESSED)), ['three:0', 'three:1', 'three:2', 'back:1', 'back:2'], 200, 360); put(`far-${t}`, sheet(got.map(g => row(g)), some.map(p => `${p[0]} (${CALLED[t]}): near, middle, far`), 1000, 2))
})
// What a shirt does when a thigh is raised.
if (only.includes('stride')) for (const t of trials) jobs.push(async () => {
  const some = PEOPLE.filter(p => who || ['average', 'strong', 'curvy', 'heavy', 'boy9'].includes(p[0]))
  const views = ['side:0:walk:0.25', 'side:0:run:0.15', 'three:0:run:0.35', 'side:0:sit:1.2', 'three:0:sit:1.2', 'three:0:climb:0.6', 'side:1:run:0.15', 'side:2:run:0.15']
  const got = await draw(some.map(p => recipe(p, t, DRESSED)), views, 230, 340); put(`stride-${t}`, column(got.map(g => row(g))))
})
// Everything else that people wear, on bodies that are far apart.
const WORN = {
  dress: ['curvy', 'arms\nhands\nwear dress\nwear shoes'], girl: ['child5', 'arms\nhands\nwear dress\nwear shoes'], skirt: ['stout', 'hands\nwear undershirt\nwear skirt\nwear shoes'], gown: ['woman', 'hands\nwear gown\nwear shoes'],
  coat: ['heavy', 'hands\nwear trousers\nwear uniform_shirt\nwear coat\nwear shoes'], jacket: ['strong', 'hands\nwear jeans\nwear tshirt color=white\nwear jacket\nwear trainers'], tunic: ['strong', 'arms\nhands\nwear hose\nwear tunic\nwear sword_belt\nwear long_boots'], jerkin: ['average', 'hands\nwear hose\nwear undershirt\nwear jerkin\nbelt\nwear long_boots'],
  armour: ['strong', 'hands\nwear hose\nwear undershirt\nwear full_armour'], half: ['woman', 'hands\nwear hose\nwear undershirt\nwear half_armour\nbelt\nwear long_boots'], cape: ['old75', 'hands\nwear hose\nwear undershirt\nwear cape\nwear long_boots'], shawl: ['stout', 'hands\nwear undershirt\nwear skirt\nshawl color=second trim=trim low=1.21 point=0.14\nwear shoes'],
  shawl2: ['curvy', 'hands\nwear gown\nshawl color=second trim=trim low=1.18 point=0.05\nwear shoes'], apron: ['heavy', 'hands\nwear trousers\nwear undershirt\nwear apron\nwear work_boots'], overall: ['boy9', 'hands\nwear overall\nwear work_boots'], shorts: ['girl13', 'arms\nhands\nwear shorts\nwear tanktop\nwear trainers']
}
if (only.includes('wear')) for (const t of trials) for (const [q, names] of Object.keys(WORN).reduce((l, k, i) => { (l[i >> 2] ??= []).push(k); return l }, []).entries()) jobs.push(async () => {
  const some = names.filter(n => !who || who.split(',').includes(n)); if (!some.length) return
  const all = PEOPLE_ALL, views = ['three', 'side', 'back', 'three:0:walk:0.25', 'side:0:run:0.15', 'three:0:sit:1.2', 'three:1', 'three:2']
  const got = await draw(some.map(n => recipe(all.find(p => p[0] === WORN[n][0]), t, WORN[n][1])), views, 230, 340); put(`wear-${t}-${q}`, column(got.map(g => row(g))))
})
// Any views of anybody: --only look --views chest,chest:0:climb:0.6 --size 400x400 --wear coat; a column for each view, a row for each person and direction.
if (only.includes('look')) jobs.push(async () => {
  const [w, h] = arg('size', '400x400').split('x').map(Number), worn = arg('wear', 'dressed'), views = arg('views', 'chest,three').split(',')
  const rows = await Promise.all(trials.map(t => draw(PEOPLE.map(p => recipe(p, t, worn === 'dressed' ? DRESSED : worn === 'bare' ? BARE : WORN[worn][1])), views, w, h)))
  put(arg('name', 'look'), column(PEOPLE.flatMap((_, i) => rows.map(g => row(g[i])))))
})
// Shoulders, chest and feet from near, and the shoulder with the arm up.
// The ready ones and villagers, by name, old over new: --only named --names a,b,c --views three,side
if (only.includes('named')) jobs.push(async () => {
  const names = arg('names', 'fighter,archer,mender,veteran,wayfarer,wanderer,rambler,smith-3,baker-1,guard-2,elder-1,child-2').split(','), views = arg('views', 'three,side').split(','), [w, h] = arg('size', '200x390').split('x').map(Number)
  const all = await Promise.all(names.map(async n => [n, (await run(process.execPath, [join(ROOT, 'tools/bones'), 'character', 'text', n], { cwd: ROOT, maxBuffer: 1 << 26 })).stdout.replace(/\r/g, '')]))
  const texts = trials.map(t => all.map(([n, x]) => `=== ${n.replace(/\W/g, '_')}_${t}\n${x.trim()}\n${t ? '' : 'drawn as=0.8\n'}`))
  put(arg('name', 'named'), column((await Promise.all(texts.map(async list => { const im = await draw(list, views, w, h); return views.map((_, j) => row(im.map(q => q[j]))) }))).flat()))
})
if (only.includes('close')) for (const t of trials) jobs.push(async () => {
  const some = PEOPLE.filter(p => who || ['average', 'strong', 'heavy', 'curvy'].includes(p[0]))
  const got = await draw(some.map(p => recipe(p, t, arg('clothes', 'bare') === 'bare' ? BARE : DRESSED)), ['chest', 'three', 'behind', 'feet', 'chest:0:cheer:0.8'], 420, 420); put(`close-${t}`, column(got.map(g => row(g))))
})
// Four at a time: each is a small program with a window that nobody sees.
let at = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (at < jobs.length) await jobs[at++]() }))
console.log(`${((Date.now() - from) / 1000).toFixed(0)} s, in ${relative(ROOT, OUT)}`)
