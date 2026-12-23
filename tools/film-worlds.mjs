#!/usr/bin/env node
// node tools/film-worlds.mjs [new] [draft] variants|seeds|branches|wall…: films of the trailer about training data, out of real recordings of episodes.
//   variants  one drive of games/rally in sixteen worlds: other place, season, hour and weather, the same car, the same input in the same tick; at the end worlds of four other games around them.
//   seeds     one walk through games/show_neon, run three times: seed 1, seed 13 and seed 1 again. What shows where two lie over each other is their difference, three times amplified.
//   branches  one moment of the rally and its eight continuations, as `tools/bones record rally --branches 8 --players random --seed 2` recorded them: the same past, then eight players.
//             games/trailer/data/branches keeps what they pressed; `record --again` drives it in the game of today and stops where the game goes another way.
//   wall      sixty-four episodes of five games side by side.
// Every run is a process of its own. The recordings stay in build/worlds and are used again; `new` records them anew, and so does a change to a game. 2560x1440 into build/trailer/2k, `draft` in 1080p into
// build/trailer/shots, 60 frames a second; beside each film its length and the times of what wants a sound. Needs ffmpeg, about 50 GB of disk, and a GPU with 8 GB or more. Prints the hash of every run.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Session } from './agent/core.mjs'
import { start, Link, forget } from './agent/link.mjs'

const session = new Session(), OUT = join(ROOT, 'build/worlds')
const [PRESS, FREE] = [1, 2], [A, D, S, W, SPACE] = [4, 7, 22, 26, 44]
/// [tick, press or free, key]
const DRIVE = [[0, PRESS, W], [80, FREE, W], [170, PRESS, W], [215, FREE, W], [231, PRESS, A], [240, FREE, A], [241, PRESS, D], [258, FREE, D], [259, PRESS, A], [267, FREE, A], [279, PRESS, S],
  [330, FREE, S], [345, PRESS, W], [350, PRESS, D], [358, FREE, D], [359, PRESS, A], [371, FREE, A], [372, PRESS, D], [375, FREE, W], [377, FREE, D]]
const [summer, autumn, winter] = [0, 1, 2], [mist, golden, storm] = [0, 1, 2], night = -28
// Place on the road, season, weather, seconds into it, turn of the sun, its height above the usual, seat: 2 far behind the car, 1 on the bonnet. The first fills the picture at
// the beginning. Words of the trailer lie at the lower left, so what comes to lie there (2 of the four, 12 and 13 of the sixteen) is seen from the bonnet: only road.
const WORLDS = [
  [525, autumn, golden, 20, 5, 0, 2], [215, winter, mist, 40, 0, 0, 2], [205, summer, mist, 50, 0, 0, 1], [236, summer, mist, 20, 0, night, 2],
  [2290, winter, storm, 75, 0, 0, 2], [1545, summer, mist, 30, 0, 8, 2], [525, summer, storm, 75, 0, 0, 2], [930, winter, golden, 20, 0, night, 2],
  [440, winter, golden, 30, 0, 0, 2], [2830, summer, golden, 20, 90, 35, 2], [806, winter, mist, 20, 180, 0, 2], [230, autumn, golden, 20, 0, night, 2],
  [2015, winter, mist, 50, 0, 0, 1], [930, autumn, mist, 50, 0, 0, 1], [2010, autumn, mist, 10, 0, 0, 2], [3655, winter, golden, 20, 0, 2, 2]]
const drive = ([place, season, weather, time, sun, lift, seat], paint = 0) => `1 7 place=${place} season=${season} weather=${weather} time=${time} sun=${sun} lift=${lift} car=0 paint=${paint} seat=${seat} rivals=0 speed=11`
// The wall, row by row: the game and its variant, or w and a world from above. The four in the middle come first; the calm ones lie at the lower left. No game lies beside itself.
const WALL = `
  jungle4  neon7    rally19  ruins12  w5       isle24   rally12  isle9
  isle5    ruins3   isle25   neon14   isle23   neon6    ruins7   jungle12
  neon3    isle17   neon12   w1       jungle2  w4       isle22   ruins13
  w8       jungle10 rally5   jungle1  isle15   jungle7  neon13   isle1
  ruins14  isle2    ruins1   neon1    ruins10  neon8    ruins8   w9
  jungle13 neon9    isle12   w14      isle6    rally3   isle30   ruins11
  neon2    ruins6   jungle5  isle7    neon10   ruins2   rally21  jungle3
  w12      isle8    neon4    rally22  jungle9  w15      isle18   ruins4`.trim().split(/\s+/)
// Who walks off an island with the jump key held glides.
const GAMES = { jungle: ['show_jungle', []], ruins: ['show_ruins', []], neon: ['show_neon', []], isle: ['show_isle', [[20, PRESS, SPACE]]], rally: ['rally', [[200, FREE, W]]] }
const ring = i => Math.max(Math.abs(i % 8 - 3.5), Math.abs((i >> 3) - 3.5))
const tile = (cell, i) => {
  const [, kind, n] = /^(\D+)(\d+)$/.exec(cell), name = `wall-${cell}`
  const size = ring(i) < 2 ? '1920x1080' : '960x540'
  if (kind === 'w') return { name, game: 'rally', line: drive(WORLDS[n], n % 6), draw: '1920x1080', keep: size }
  return { name, game: GAMES[kind][0], line: `1 ${n}`, draw: size, keep: size, warm: 90, input: [[0, PRESS, W], ...GAMES[kind][1]] }
}
// Around the sixteen worlds of the rally stand the outer tiles of the wall, with other games where the wall has the rally too.
const OTHERS = 'jungle2 neon8 jungle7 isle15 jungle1 neon1 ruins10 ruins1 neon12'.split(' ')
const around = () => { let k = 0; return WALL.map((cell, i) => [cell, i]).filter(([, i]) => ring(i) > 2).map(([cell, i]) => /^(w|rally)\d/.test(cell) ? { ...tile(OTHERS[k++], i), name: `around-${i}` } : tile(cell, i)).map(run => ({ ...run, frames: 312 })) }
// Everything a film needs stands here. `line` is the world: seed, variant, what is given. `input` counts ticks from the start of the episode, and frame 0 of the film is tick `warm`
// (30, in the tiles of other games 90); `branches` has world, input and moment in games/trailer/data/branches, and its frame 0 is 36 ticks before that moment: tick 161.
const FILMS = {
  // Every picture is drawn twice as wide as it is seen, but for the one that fills the film.
  variants: { game: 'rally', frames: 456, warm: 30, input: DRIVE, runs: WORLDS.map((world, i) => ({
    name: `world-${i}`, line: drive(world), draw: i < 4 ? '3840x2160' : '1920x1080', keep: i === 0 ? '3840x2160' : i < 4 ? '1920x1080' : '960x540' })).concat(around()),
    sounds: [[0, 'one car on a village road, engine, wheels on asphalt'], [3.00, 'the camera begins to draw back to four worlds'], [3.28, 'fastest'], [3.55, 'at rest: rain, wind and night join'],
      [3.35, 'all cars swerve, left, right, left, until 3.95'], [4.15, 'all brake, until 5.00'], [4.80, 'the camera begins to draw back to sixteen'], [5.08, 'fastest'], [5.35, 'at rest'], [5.25, 'all on the gas, until 5.75'],
      [6.00, 'the camera begins to draw back to sixty-four: four other games join'], [6.28, 'fastest'], [6.55, 'at rest']] },
  // From tick 30 on: who comes too near to the camera is hidden from one picture to the next, and here that happens after all is black. Black from frame 223 on.
  seeds: { game: 'show_neon', frames: 456, warm: 30, input: [[0, PRESS, W]], runs: [1, 13, 1].map((seed, i) => ({ name: `seed-${'abc'[i]}`, line: `${seed} 3`, draw: '3840x2160', keep: '3840x2160' })),
    sounds: [[0, 'rain in a street at night, steps of the courier'], [1.33, 'a neon sign flickers, until 1.52'], [1.80, 'the right half begins to slide over the left'], [2.15, 'fastest'], [2.50, 'they lie on each other: what differs glows'],
      [3.00, 'the same seed begins to slide over it, black behind it'], [3.35, 'fastest'], [3.70, 'black, and silence if you like, to the end']] },
  // `order` is which episode is where, row by row; the lower left corner keeps the moment itself.
  branches: { game: 'rally', frames: 240, order: [1, 4, 0, 5, 3, 6, 2, 7],
    sounds: [[0, 'a car in a village, another one beside it'], [0.60, 'all stands still, the camera begins to draw back'], [0.85, 'fastest'], [1.00, 'eight go on from the same moment'], [1.10, 'at rest']] },
  wall: { frames: 312, warm: 30, input: DRIVE, runs: WALL.map(tile),
    sounds: [[0, 'four worlds: waterfalls, wind over clouds, rain, a ruined church'], [0.30, 'the camera begins to draw back'], [2.00, 'fastest'], [4.20, 'at rest: sixty-four worlds']] },
}

// A recording belongs to the program that made it: after a change to a game or to the engine it is made anew.
const programs = new Map(), built = game => { if (!programs.has(game)) programs.set(game, createHash('sha256').update(readFileSync(join(ROOT, 'build', game))).digest('hex').slice(0, 16)); return programs.get(game) }
// What this run has recorded: `variants` and `wall` share episodes.
const fresh = new Set()
async function record(f, run, anew) {
  const { game, frames, warm, input } = { ...f, ...run }, path = join(OUT, run.name), note = path + '.json', key = JSON.stringify([{ ...run, frames: undefined }, frames, warm, input, built(game)])
  if ((!anew || fresh.has(run.name)) && existsSync(path + '.tar') && existsSync(note)) { const old = JSON.parse(readFileSync(note)); if (old.key === key) return old }
  const p = start(session, game, { exe: join(ROOT, 'build', game), size: run.draw, env: { BONES_EPISODE: run.line }, paused: true, idle: 600, lazy: true })
  try {
    const link = await Link.open(p.r, { dead: () => p.code !== undefined }), wait = { timeout: 600000 }
    let state = await link.ask('episode ' + run.line, wait); if (state.again) await link.ask('episode ' + run.line, wait)
    const act = (from, n) => link.ask(`act ${n} ${input.filter(e => e[0] >= from && e[0] < from + n).map(([t, kind, key]) => `${kind}:${key}:0:0@${t - from}`).join(' ')}`.trim(), wait)
    await act(0, warm)
    await link.ask(`watch rgb ${run.keep} 1 ${path}.part`)
    for (let t = 0; t < frames; t += 60) { state = await act(warm + t, Math.min(60, frames - t)); if (state.done) throw new Error(`${run.name} ended early: ${state.done}`) }
    const end = await link.ask('watch off', wait); if (end.lost || state.gpuErrors) throw new Error(`${run.name}: ${end.lost} pictures lost, ${state.gpuErrors} GPU errors`)
    // A long recording lies in pieces.
    for (let i = 1; existsSync(`${path}.${i}.tar`); i++) rmSync(`${path}.${i}.tar`)
    for (let i = 1; i <= (end.parts ?? 0); i++) renameSync(`${path}.part.${i}.tar`, `${path}.${i}.tar`)
    renameSync(path + '.part.tar', path + '.tar'); const out = { key, hash: state.hash }; writeFileSync(note, JSON.stringify(out)); fresh.add(run.name); link.close(); return out
  } finally { forget(p.r) }
}
/// Records the eight continuations, unless they are there, and tells how the moment before them is played again and where each lies.
function branches({ game, order }, anew) {
  const dir = join(OUT, 'branches'), note = join(OUT, 'branches.of'); if (anew || !existsSync(note) || readFileSync(note, 'utf8') !== built(game)) rmSync(dir, { recursive: true, force: true })
  if (!existsSync(join(dir, 'dataset.json')) && spawnSync('tools/bones', ['record', '--again', 'games/trailer/data/branches', '--size', '1280x720', '--jobs', '2', '--out', dir], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] }).status) throw new Error('tools/bones record failed')
  writeFileSync(note, built(game))
  const all = readFileSync(join(dir, 'episodes.jsonl'), 'utf8').trim().split('\n').map(JSON.parse), { seed: s, variant, given, t0, hash, actions } = all[0]
  for (const e of all) { console.log(`${e.id}  ${e.hash[0]} at the moment, ${e.last} at the end  ${e.seed} ${e.variant} ${e.given}`); if (e.hash[0] !== hash[0] || e.frames < 180) throw new Error(`${e.id} is no continuation of the same moment, or too short`) }
  return { begins: hash[0], tars: order.map(k => `${join(dir, all[k].shard)}:${all[k].id}`),
    runs: [{ name: 'moment', line: `${s} ${variant} ${given}`, draw: '3840x2160', keep: '3840x2160', warm: t0 - 36, frames: 36, input: actions.filter(e => e[0] < t0).map(([t, kind, key]) => [t, kind, key]) }] }
}
async function film(name, draft, anew) {
  const f = { ...FILMS[name] }, size = draft ? '1920x1080' : '2560x1440', dir = join(ROOT, 'build/trailer', draft ? 'shots' : '2k'), out = join(dir, name + '.mkv'); mkdirSync(dir, { recursive: true }); mkdirSync(OUT, { recursive: true })
  for (const [main, exe, ...more] of [...new Set((f.runs ?? [f]).map(r => r.game ?? f.game))].map(g => [g + '.main', g]).concat([['film_worlds.main', 'film_worlds', '--release']])) if (spawnSync('tools/blood', ['build', main, ...more, '-o', 'build/' + exe], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] }).status) throw new Error(`${main} does not build`)
  if (f.order) Object.assign(f, branches(f, anew))
  // Two at a time: more do not make a GPU faster.
  const todo = [...f.runs], one = async () => { for (let run; run = todo.shift();) { const { hash } = await record(f, run, anew); console.log(`${run.name}  ${hash}  ${run.line}`); if (f.begins && hash !== f.begins) throw new Error('the moment is another one when played again') } }
  await Promise.all([one(), one()])
  // As tools/film.sh has it.
  const nvenc = !draft && !spawnSync('ffmpeg', '-v error -f lavfi -i color=s=256x256:d=0.1 -c:v hevc_nvenc -f null -'.split(' ')).status
  const enc = (nvenc ? '-c:v hevc_nvenc -preset p5 -profile:v main10 -rc constqp -qp 9' : '-c:v libx264 -preset veryfast -crf 7').split(' ')
  const a = spawn(join(ROOT, 'build/film_worlds'), [name, size, String(f.frames), ...f.runs.map(r => join(OUT, r.name + '.tar')), ...f.tars ?? []], { stdio: ['ignore', 'pipe', 'inherit'] })
  const b = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgb48le', '-video_size', size, '-framerate', '60', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le', ...enc,
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', out], { stdio: [a.stdout, 'inherit', 'inherit'] })
  const codes = await Promise.all([a, b].map(p => new Promise(ok => p.on('exit', ok)))); if (codes.some(Boolean)) throw new Error(`${name}: film_worlds ${codes[0]}, ffmpeg ${codes[1]}`)
  const say = `# ${name}: made by node tools/film-worlds.mjs ${name}, out of ${f.runs.length + (f.tars?.length ?? 0)} recorded episodes.\nseconds ${(f.frames / 60).toFixed(1)}\n`
  writeFileSync(join(dir, name + '.shot'), say); writeFileSync(join(dir, name + '.sounds.txt'), f.sounds.sort((x, y) => x[0] - y[0]).map(([t, what]) => `${t.toFixed(2)}  ${what}\n`).join(''))
  console.log(out)
}
const names = process.argv.slice(2), word = w => names[0] === w && !!names.shift(), anew = word('new'), draft = word('draft')
if (!names.length || names.some(n => !FILMS[n])) { console.error('node tools/film-worlds.mjs [new] [draft] variants|seeds|branches|wall…'); process.exit(2) }
for (const n of names) await film(n, draft, anew)
process.exit()
