// node tools/test/world_data.mjs: is docs/WORLD_DATA.md true? Its Python is quoted from docs/world_data.py, and that file reads a set as a stranger would.
import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '../..'), set = 'build/test/world_data', read = f => readFileSync(join(root, f), 'utf8')
let bad = 0
const tell = (ok, what, why = '') => { bad += !ok; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : '\n  ' + why}`) }
const run = (...a) => { const r = spawnSync(a[0], a.slice(1), { cwd: root, encoding: 'utf8' }); return { ok: r.status === 0, text: (r.stdout ?? '') + (r.stderr ?? '') + (r.error ?? '') } }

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
rmSync(join(root, set), { recursive: true, force: true })
process.exit(bad ? 1 : 0)
