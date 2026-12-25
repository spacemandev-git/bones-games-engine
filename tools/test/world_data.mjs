// node tools/test/world_data.mjs: is docs/WORLD_DATA.md true? Its Python is quoted from docs/world_data.py, and that file reads a set as a stranger would.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '../..'), set = 'build/test/world_data', read = f => readFileSync(join(root, f), 'utf8')
let bad = 0
const tell = (ok, what, why = '') => { bad += !ok; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : '\n  ' + why}`) }
const within = (ms, ...a) => { const r = spawnSync(a[0], a.slice(1), { cwd: root, encoding: 'utf8', timeout: ms }); return { ok: r.status === 0, text: (r.stdout ?? '') + (r.stderr ?? '') + (r.error ?? '') } }
const run = (...a) => within(0, ...a)

const guide = read('docs/WORLD_DATA.md'), code = read('docs/world_data.py')
const quotes = [...guide.matchAll(/^```python\n([\s\S]*?)^```/gm)].map(m => m[1])
for (const q of quotes) tell(code.includes(q), `the guide quotes ${q.match(/def \w+/)?.[0]} as it is`, 'docs/world_data.py has it otherwise')
tell(quotes.length > 0, 'the guide shows how to read')

rmSync(join(root, set), { recursive: true, force: true })
const built = run('tools/blood', 'build', 'record_check.main', '-o', 'build/record_check'); if (!built.ok) { console.log(built.text); process.exit(1) }
const made = run('build/record_check', '--sample', set); tell(made.ok, 'a sample is written', made.text)
const fine = run('build/record_check', set); tell(fine.ok, 'record_check finds no fault in it', fine.text)
if (!run('python3', '--version').ok) console.log('skip no python3 here')
else {
  // With and without numpy, where there is numpy: -S hides what is installed.
  for (const how of run('python3', '-c', 'import numpy').ok ? [[], ['-S']] : [[]]) {
    const r = run('python3', ...how, 'docs/world_data.py', set), off = r.text.match(/agree within ([\d.]+) pixels at (\d+) places/)
    tell(r.ok && off && +off[1] < 0.05 && +off[2] > 500 && /a clip: 8 pictures/.test(r.text), `docs/world_data.py reads it ${how.length ? 'without numpy' : ''}`, r.text)
  }
}
// The way of a model through tools/bench_models, on the same set: questions, answers in files, the report.
const model = run('tools/blood', 'build', 'bench_models.main', '--release', '-o', 'build/bench_models'), ask = (...a) => run('build/bench_models', ...a); tell(model.ok, 'bench_models is built', model.text)
const plan = ask('plan', set, '--seconds', '2', '--shown', '0.5'); tell(plan.ok && / questions, 0 of them/.test(plan.text), 'bench models writes questions', plan.text)
const told = read(`${set}/questions/plan.jsonl`) + read(`${set}/questions/plan.json`) + run('tar', 'tf', `${set}/questions/shown.tar`).text
tell(!/episode|variant|world|known|tests|from|moment|\.json/.test(told) && existsSync(join(root, `${set}/questions.key`)), 'what a model gets does not say what is asked', told.slice(0, 300))
const key = read(`${set}/questions.key`).trim().split('\n').slice(1).map(l => JSON.parse(l))
tell(key.length > 1 && !key.some(a => key.some(b => a.id !== b.id && a.episode === b.episode && a.from < b.from + b.seen + b.frames && b.from + b.seen < a.from + a.seen)), 'no shown frame lies in the answer to another question', JSON.stringify(key))
const given = kind => { const f = ask('fake', kind, set, `${set}/${kind}`), r = ask('score', set, `${set}/${kind}`); tell(f.ok && r.ok, `the answers of ${kind} are read`, f.text + r.text); return +r.text.match(/^drift +([\d.]+)/m)?.[1] }
const [truth, late] = [given('truth'), given('late')]; tell(truth === 100 && late < 90, 'the truth gets 100, a second too late does not', `${truth} and ${late}`)
const proof = ask('proof', set); tell(proof.ok && /\nno verdict, for there are too few worlds/.test(proof.text) && !/WRONG/.test(proof.text), 'proof finds nothing wrong, and gives no verdict from one world', proof.text)
const none = ask('score', set, 'docs'); tell(!none.ok && /holds no answer/.test(none.text), 'a folder without answers is refused', none.text)
if (process.platform === 'win32') console.log('skip a pipe and a link are refused: Windows has no pipes in folders, and links to files only with special rights')
else {
  mkdirSync(join(root, `${set}/odd`)); run('mkfifo', `${set}/odd/a.tar`); run('ln', '-s', '/dev/zero', `${set}/odd/b.tar`)
  const odd = within(20000, 'build/bench_models', 'score', set, `${set}/odd`)
  tell(!odd.ok && /a.tar is no ordinary file/.test(odd.text) && /b.tar is a link/.test(odd.text), 'a pipe and a link are refused and do not hang', odd.text)
}
const example = existsSync(join(root, 'docs/BENCH.md')) && read('docs/BENCH.md').match(/^```python\n([\s\S]*?)^```/m)?.[1]
if (!example || !run('python3', '-c', 'import PIL').ok) console.log('skip the program in docs/BENCH.md: no guide, or no Pillow')
else { const r = run('python3', '-c', example, `${set}/questions`, `${set}/mine`), s = ask('score', set, `${set}/mine`); tell(r.ok && s.ok && !/missing/.test(s.text), 'the program in docs/BENCH.md answers', r.text + s.text) }
rmSync(join(root, set), { recursive: true, force: true })
process.exit(bad ? 1 : 0)
