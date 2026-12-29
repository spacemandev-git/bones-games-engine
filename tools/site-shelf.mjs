// node tools/site-shelf.mjs [--check]: makes site/shelf, the shared library as the page shows it: one picture per kind from
// library/thumbs, a sound for the ear from every .sfx, and index.json. The page searches it with the tool's own tools/agent/search.mjs.
// Tunes are not on it: the page has nothing yet that plays them. Needs ffmpeg and cwebp. --check makes nothing and fails when the library is newer than the copy.
import { createHash } from 'node:crypto'; import { execFileSync, execFile } from 'node:child_process'; import { mkdirSync, readFileSync, readdirSync, existsSync, rmSync, writeFileSync } from 'node:fs'
const SIDE = 144, WIDE = 10, dir = 'site/shelf', work = 'build/shelf', entries = JSON.parse(readFileSync('library/index.json', 'utf8')).entries.filter(e => e.kind !== 'tunes'), sum = createHash('sha256').update(JSON.stringify(entries)).digest('hex').slice(0, 16)
const old = existsSync(dir + '/index.json') ? JSON.parse(readFileSync(dir + '/index.json', 'utf8')) : {}
if (old.sum === sum) { if (!process.argv.includes('--check')) console.log(`${dir} is up to date`); process.exit(0) }
if (process.argv.includes('--check')) { console.error(`${dir} is behind library/index.json. Run node tools/site-shelf.mjs`); process.exit(1) }
for (const d of [work, dir + '/sounds']) mkdirSync(d, { recursive: true })
const run = (c, a) => new Promise((ok, no) => execFile(c, a, (e, out, err) => e ? no(Error(`${c} ${a.join(' ')}\n${err}`)) : ok(out)))
const of = k => entries.filter(e => e.kind === k)
for (const kind of ['models', 'materials', 'decals', 'effects']) {
  const list = of(kind).map((e, i) => ['-i', `library/thumbs/${kind}/${e.name}.png`]).flat(), n = of(kind).length
  const cells = Array.from({ length: n }, (_, i) => `[${i}]scale=${SIDE}:${SIDE}:flags=lanczos[t${i}]`).join(';'), at = Array.from({ length: n }, (_, i) => `${i % WIDE * SIDE}_${Math.floor(i / WIDE) * SIDE}`).join('|')
  await run('ffmpeg', ['-v', 'error', '-y', ...list, '-filter_complex', `${cells};${Array.from({ length: n }, (_, i) => `[t${i}]`).join('')}xstack=inputs=${n}:layout=${at}:fill=black`, '-frames:v', '1', `${work}/${kind}.png`])
  await run('cwebp', ['-quiet', '-q', '74', '-m', '6', `${work}/${kind}.png`, '-o', `${dir}/${kind}.webp`])
}
// Sounds: rendered by the engine; loops and long ones fade out after six seconds.
execFileSync('tools/blood', ['build', 'studio.main', '--release', '-o', 'build/studio'], { stdio: 'ignore' })
const jobs = of('sounds'); await Promise.all(Array.from({ length: 6 }, async () => { for (let e; (e = jobs.pop());) {
  const wav = `${work}/${e.name}.wav`, long = e.seconds > 6; await run('build/studio', ['sound', 'render', `library/sounds/${e.name}.sfx`, `${work}/${e.name}.png`, wav, '', '192'])
  await run('ffmpeg', ['-v', 'error', '-y', '-i', wav, ...(long ? ['-t', '6', '-af', 'afade=t=out:st=5:d=1'] : []), '-c:a', 'aac', '-b:a', '56k', '-movflags', '+faststart', '-map_metadata', '-1', `${dir}/sounds/${e.name}.m4a`])
} }))
for (const f of readdirSync(dir + '/sounds')) if (!of('sounds').some(e => e.name + '.m4a' === f)) rmSync(`${dir}/sounds/${f}`)
const fact = e => e.kind === 'models' ? `${e.triangles.toLocaleString('en-US')} triangles` : e.kind === 'materials' ? `${e.size} m a tile` : e.kind === 'decals' ? `${e.size} m wide` : `${e.seconds} s${e.loops ? ', loops' : ''}`
writeFileSync(dir + '/index.json', `{"sum":"${sum}","side":${SIDE},"wide":${WIDE},"entries":[\n${entries.map(e => JSON.stringify({ name: e.name, kind: e.kind, words: e.words, about: e.about, fact: fact(e) })).join(',\n')}\n]}\n`)
console.log(`${entries.length} entries in ${dir}`)
