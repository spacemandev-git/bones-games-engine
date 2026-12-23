#!/usr/bin/env node
// node tools/trailer-list.mjs [CUT…] [--missing|--order=FACTOR]: what makes every picture of a cut of the trailer, line by line, and what is still missing; without a name for
// games/trailer/cut_next.txt and cut_mid.txt. Ends with 1 when a picture has nothing that makes it, when a recording it shows is not there, or when it is shorter than its place.
// A picture with figures in it says `figures`: film it again when `cast` or `anim` changed; the others stay. --order=4: in what order to film them on two cards, first those without figures, when the other card is 4 times as fast.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), at = p => join(root, p)
const args = process.argv.slice(2), only = args.includes('--missing'), order = args.some(a => a.startsWith('--order')), cuts = args.filter(a => !a.startsWith('--')).map(a => a.replace(/^cut_?|\.txt$/g, '')), BEAT = 36
const all = (text, key) => text.split('\n').filter(l => l.startsWith(key + ' ')).map(l => l.slice(key.length + 1).trim())
// Shots that come with the branch of their feature.
const LATE = { sprites: 'sprite-import', languages: 'lines', fbx: 'fbx', screens: 'views' }
// Of the games that can draw figures, the pictures in which none is to be seen; and films made of recordings, by their game.
const NOBODY = /^(card_.*|mark_.*|names.*|playtest|hamlet|raise|plan|drop|flat_tiles|sprites)$/, RECORDED = { layers: 'show_neon', seeds: 'show_neon', variants: 'show_ruins', wall: 'show_ruins', branches: 'rally', twins: 'trailer_games', same_world: 'trailer_games', screens: 'kit', languages: 'cast', fbx: 'cast' }
// Games whose figures are left out of most pictures: here one is to be seen, small.
const SOMEBODY = /^(split|graft_a)$/
const uses = new Map(['engine', 'games', 'site/scene'].flatMap(d => readdirSync(at(d)).filter(g => existsSync(at(`${d}/${g}/package.blood`))).map(g => {
  const [me, ...deps] = [...readFileSync(at(`${d}/${g}/package.blood`), 'utf8').matchAll(/name: "(\w+)"/g)].map(m => m[1]); return [me, deps] })))
const reaches = (g, seen = new Set()) => g === 'cast' || g === 'anim' || (!seen.has(g) && (seen.add(g), (uses.get(g) ?? []).some(d => reaches(d, seen))))
const gameOf = name => RECORDED[name] ?? (existsSync(at(`games/trailer/shots/${name}.shot`)) ? /^game (\w+)/m.exec(readFileSync(at(`games/trailer/shots/${name}.shot`), 'utf8'))[1] : '')
const figures = name => SOMEBODY.test(name) || (!NOBODY.test(name) && reaches(gameOf(name)))
const named = d => existsSync(at(d)) ? readdirSync(at(d)).flatMap(g => existsSync(at(`${d}/${g}/package.blood`)) ? /name: "(\w+)"/.exec(readFileSync(at(`${d}/${g}/package.blood`), 'utf8'))?.[1] ?? [] : []) : []
const games = new Set([...named('games'), ...named('site/scene')])
const worlds = readFileSync(at('tools/film-worlds.mjs'), 'utf8')

/// How a picture is made, how many frames it has, and what is wrong.
function made(name) {
  const file = `games/trailer/shots/${name}.shot`
  if (name === 'black') return { by: 'nothing: black' }
  const pair = { twins: ['coop0', 'coop1'], same_world: ['same_native', 'same_web'], split: ['split', 'split'] }[name]
  if (pair) {
    const two = pair.map(film), web = name !== 'twins'
    return { by: `tools/film.sh ${pair[0]}, ${web ? `node tools/film-web.mjs ${pair[1]}` : `tools/film.sh ${pair[1]}`}; tools/trailer.sh joins them`, frames: Math.min(...two.map(t => t.frames ?? 0)), bad: two.map(t => t.bad).filter(Boolean).join('; ') }
  }
  if (name === 'bench') return { ...film(name), by: 'tools/film-bench.sh', bad: existsSync(at('games/trailer/data/bench.json')) ? '' : 'games/trailer/data/bench.json, the table of bench, is not there' }
  if (name === 'layers') return { by: 'tools/film-layers.sh', frames: 456, bad: ['tools/film-layers.sh', 'games/trailer/data/layers/episodes.jsonl'].filter(f => !existsSync(at(f))).map(f => `${f} is not there`).join('; ') }
  if (!existsSync(at(file)) && new RegExp(`^  ${name}: \\{`, 'm').test(worlds)) return { by: `node tools/film-worlds.mjs ${name}`, frames: +new RegExp(`^  ${name}: \\{[^\\n]*?frames: (\\d+)`, 'm').exec(worlds)?.[1] || undefined }
  return film(name)
}
function film(name) {
  const file = `games/trailer/shots/${name}.shot`
  if (!existsSync(at(file))) return { by: '-', bad: LATE[name] ? `comes with branch ${LATE[name]}` : 'no shot file and no tool' }
  const text = readFileSync(at(file), 'utf8'), game = all(text, 'game')[0], bad = []
  if (!games.has(game)) bad.push(`no game ${game}`)
  for (const e of all(text, 'env')) { const [, key, path] = /^(\w+)=(.*)$/.exec(e) ?? []; if (path?.includes('/') && /^(games|build)\//.test(path) && !existsSync(at(path))) bad.push(`${key}: ${path} is not there`) }
  return { by: `tools/film.sh ${name}   (${game})`, frames: Math.ceil((+all(text, 'seconds')[0] || 0) * (+all(text, 'fps')[0] || 60) - 0.001), bad: bad.join('; ') }
}

let missing = 0
const all_names = new Set()
for (const cut of cuts.length ? cuts : ['next', 'mid']) {
  const file = `games/trailer/cut${cut && '_' + cut}.txt`, seen = new Set(), rows = []
  let beat = 0
  const row = (where, name, want) => {
    if (name !== 'black') all_names.add(name)
    const m = made(name), short = m.frames && want > m.frames ? `${want - m.frames} frames too short` : '', bad = [m.bad, short].filter(Boolean).join('; ')
    if (bad) { missing++; seen.add(name) }
    if (bad || !only) rows.push(`${String(where).padStart(5)}  ${name.padEnd(14)} ${(bad ? 'MISSING ' : 'ok      ')} ${figures(name) ? 'figures' : '-      '} ${m.by}${bad ? `   ${bad}` : ''}`)
  }
  for (const line of readFileSync(at(file), 'utf8').split('\n')) {
    const [word, a, b, c] = line.split(/\s+/)
    if (word === 'shot') { row(beat, b, a * BEAT + (+c || 0)); beat += +a }
    if (word === 'card') row(a, b, 0)
    if (word === 'mark') row(a, c, 0)
  }
  row('', cut ? `names_${cut}` : 'names', 0)
  if (!order) console.log(`${file}: ${beat} beats. The beat, the picture, and what makes it\n${rows.join('\n')}\n${seen.size ? `missing for ${file}: ${[...seen].join(' ')}` : `${file}: everything can be made`}\n`)
}
// The seconds each film took on one card, by games/trailer/times.txt, share the work out between that card and one FACTOR times as fast: the longest first, each to where it is done sooner.
if (order) {
  const factor = +args.find(a => a.startsWith('--order')).slice(8) || 1, times = new Map(readFileSync(at('games/trailer/times.txt'), 'utf8').split('\n').filter(l => /^\w/.test(l)).map(l => { const [n, s, where] = l.split(' '); return [n, { s: +s, here: where === 'here' }] }))
  for (const [title, some] of [['without figures', false], ['with figures', true]]) {
    const cards = [{ name: 'this card', speed: 1, s: 0, films: [] }, { name: `the other, ${factor} times as fast`, speed: factor, s: 0, films: [] }], list = [...all_names].filter(n => figures(n) === some).map(n => ({ n, ...times.get(n) ?? { s: 60, guess: true } })).sort((a, b) => b.here - a.here || b.s - a.s)
    for (const f of list) { const c = f.here ? cards[0] : cards.reduce((a, b) => a.s + f.s / a.speed <= b.s + f.s / b.speed ? a : b); c.s += f.s / c.speed; c.films.push(f) }
    console.log(`${title}: ${list.length} films, ${Math.round(list.reduce((a, f) => a + f.s, 0) / 60)} min on this card alone, ${Math.ceil(Math.max(...cards.map(c => c.s)) / 60)} min on both`)
    for (const c of cards) console.log(`  ${c.name}, ${Math.ceil(c.s / 60)} min: ${c.films.map(f => f.n + (f.guess ? '?' : '')).join(' ')}`)
  }
}
process.exit(missing ? 1 : 0)
