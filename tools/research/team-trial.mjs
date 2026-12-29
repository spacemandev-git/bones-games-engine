// node tools/research/team-trial.mjs FOLDER [--runs 2] [--agent 'COMMAND'] [--start]: is a game sooner done, and as well, when five agents add a feature each at the same time (bones team, bones join)
// than when one agent adds the five one after the other? Without --start it only says what it would do: it costs money. FOLDER lies outside the engine and gets a game for each run and result.json.
// COMMAND is started in the folder of a game with the brief on its standard input, and prints JSON as `claude -p --output-format json` does. Give each a home of its own and only the rights it needs:
// nothing here widens them. The two arms run one after the other and change places in every second run; nothing else should keep the machine busy.
import { spawn, execFileSync } from 'node:child_process'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { join, resolve } from 'node:path'; import { parseArgs } from 'node:util'

const { values: o, positionals: [to] } = parseArgs({ allowPositionals: true, options: { runs: { type: 'string', default: '2' }, agent: { type: 'string', default: 'claude -p --output-format json --model claude-opus-5-6' }, start: { type: 'boolean' } } })
const bones = resolve(import.meta.dirname, '../bones'), runs = +o.runs
const IDEA = 'an island at dusk where a traveller gathers shells, seen from behind'
// Each has a rule to test, something to see and a key or a sound, and three of them want the same key and the same place on the screen: that is where features meet.
const WISHES = {
  stall: 'A stall by the path. Near it, B buys a lamp for 5 shells; without enough shells it says so and takes none. A lamp in the hand lights the ground.',
  night: 'Day and night: a day lasts 90 s. At night it is dark, the sky changes evenly, and a word at the upper right tells the hour. B at a bench skips to morning.',
  crabs: 'Four crabs walk about. Whoever touches one loses a shell and is safe for 2 s after. By night they walk twice as fast if the game has a night.',
  dog: 'A dog follows the traveller without walking through things. B calls it; then it brings the nearest shell within 15 m, which counts.',
  list: 'A list of three tasks at the upper right: gather 10 shells, walk to the far end, stand still for 5 s. A done task is struck out with a sound; all three win the round.'
}
const common = 'Read AGENTS.md first. The game stands already; `bones guide` tells how things are done. Write tests for the rules of what you add. You are done when `bones check` and `bones test` are clean and a picture (`bones screenshot`) shows it. Commit your work with git on the branch you stand on; do not push. Do not ask, decide.'
const wish = n => `\n\n${n}: ${WISHES[n]}`, names = Object.keys(WISHES)
const BRIEF = { one: `Add five features to this game, one after the other, with a commit after each: \`bones feature add NAME\` begins one.${names.map(wish).join('')}\n\n${common}`, five: n => `Add one feature to this game: \`bones feature add ${n}\` begins it. Four others add theirs at this moment, each on a branch of their own.${wish(n)}\n\n${common}`,
  mend: said => `Five people have added features to this game, each on a branch with a checkout of its own. \`bones join\` brings them together; it said:\n\n${said}\n\nDo what it says until \`bones join\` is clean and every feature works as its author meant. Change no more than that needs. Commit.` }

if (!to || !o.start) {
  // From eight sessions that made a whole small game each: 14 to 24 min, 106 to 172 thousand new tokens and 35 to 51 thousand written ones, 1.9 to 3.3 $. A feature is guessed at half to two thirds of that.
  const n = runs * 2; console.log(`${runs} runs of each arm: one agent for five features (guess: 50 to 80 min, 8 to 12 $), and five agents at once with a sixth who joins (15 to 25 min, 8 to 13 $).\nTogether about ${Math.round(runs * 65 / 60 * 10) / 10} to ${Math.round(runs * 105 / 60 * 10) / 10} h and ${n * 8} to ${Math.round(n * 12.5)} $, ${(n * 0.4).toFixed(1)} to ${(n * 0.7).toFixed(1)} million new tokens and ${(n * 0.12).toFixed(1)} to ${(n * 0.18).toFixed(1)} million written ones.\nIt starts with: node tools/research/team-trial.mjs FOLDER --runs ${runs} --agent '${o.agent}' --start`); process.exit(to ? 0 : 2)
}
const base = resolve(to); if (existsSync(join(base, 'result.json'))) { console.error(`${base} holds a trial already`); process.exit(2) } mkdirSync(base, { recursive: true })
const git = (at, ...a) => execFileSync('git', a, { cwd: at, encoding: 'utf8', maxBuffer: 1e8 }).trim(), min = ms => +(ms / 60000).toFixed(1)
/// Runs a program to its end, keeps all it says in a file: { code, out, ms }.
const run = (at, cmd, args, log, input = '') => new Promise(done => { const t = Date.now(), p = spawn(cmd, args, { cwd: at, shell: !args.length, stdio: ['pipe', 'pipe', 'pipe'] }); let out = '', err = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d); p.stdin.on('error', () => {}); p.stdin.end(input)
  p.on('error', e => { err += e.message }); p.on('close', code => { writeFileSync(log, `${out}\n${err}`); done({ code, out: out + err, only: out, ms: Date.now() - t }) }) })
const tool = (at, log, ...a) => run(at, bones, a, log)
async function agent(at, brief, log) {
  const r = await run(at, o.agent, [], log, brief); let j = {}; try { j = JSON.parse(r.only.trim().split('\n').at(-1)) } catch {} const u = j.usage ?? {}
  return { min: min(r.ms), ok: r.code === 0 && !j.is_error, read: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), again: u.cache_read_input_tokens ?? 0, wrote: u.output_tokens ?? 0, price: j.total_cost_usd ?? 0, turns: j.num_turns ?? 0 }
}
/// Lines added and taken away: `git log` or `git diff` with these words, in files that `keep` wants.
const lines = (at, keep, ...a) => git(at, ...a).split('\n').map(l => l.split('\t')).filter(l => l.length === 3 && keep(l[2])).reduce((n, [x, y]) => n + (+x || 0) + (+y || 0), 0)

async function arm(how, i, first) {
  const box = join(base, `${how}-${i}`), at = join(box, 'isle'), log = n => join(box, n + '.log'); mkdirSync(box, { recursive: true }); execFileSync('cp', ['-r', first, at]); const from = git(at, 'rev-parse', 'HEAD')
  const t = Date.now(), all = []; let out = 0, byHand = 0
  if (how === 'one') all.push(await agent(at, BRIEF.one, log('agent')))
  else {
    await tool(at, log('team'), 'team', '5'); const seat = n => join(box, 'isle-team', String(names.indexOf(n) + 1))
    all.push(...await Promise.all(names.map(n => agent(seat(n), BRIEF.five(n), log(n))))); const ends = names.map(n => git(seat(n), 'rev-parse', 'HEAD'))
    const j = await tool(at, log('join'), 'join', '--check'); out = (j.out.match(/ stays out: /g) ?? []).length
    if (j.code) { const main = git(at, 'rev-parse', 'HEAD'); all.push(await agent(at, BRIEF.mend(j.out), log('mend')))
      // What the mending wrote itself: its commits, and of its merges what Git had not done alone.
      for (const [k, n] of names.entries()) byHand += lines(seat(n), () => true, 'log', '--first-parent', '--remerge-diff', '--numstat', '--format=', `${ends[k]}..HEAD`); byHand += lines(at, () => true, 'log', '--first-parent', '--remerge-diff', '--numstat', '--format=', `${main}..HEAD`) }
  }
  const took = Date.now() - t, had = new Set(git(at, 'ls-tree', '-r', '--name-only', from).split('\n')), sum = k => all.reduce((n, a) => n + a[k], 0)
  // The same questions to both, by nobody who took part.
  const test = await tool(at, log('end-test'), 'test'), go = await tool(at, log('end-go'), 'go'), src = git(at, 'ls-files', '*_tests.blood').split('\n').filter(Boolean).map(f => readFileSync(join(at, f), 'utf8')).join('\n')
  return { arm: how, run: i, minutes: min(took), 'agent minutes': +sum('min').toFixed(1), 'k tokens new': Math.round(sum('read') / 1000), 'k tokens written': Math.round(sum('wrote') / 1000), 'k tokens read again': Math.round(sum('again') / 1000), price: +sum('price').toFixed(2), 'failed sessions': all.filter(a => !a.ok).length,
    'branches out at first': out, 'lines by hand': byHand, 'lines in shared files': lines(at, f => had.has(f), 'diff', '--numstat', from, 'HEAD'), features: names.filter(n => existsSync(join(at, n + '.blood'))).length, tests: (src.match(/^test "/gm) ?? []).length, 'tests green': test.code === 0, 'go green': go.code === 0, 'not committed': git(at, 'status', '--porcelain').split('\n').filter(Boolean).length }
}
// The same game for all, made and built once, so that no arm pays for the first build.
const first = join(base, 'isle'), made = await tool(base, join(base, 'new.log'), 'new', 'isle', '--empty', '--kind', 'third', '--idea', IDEA); if (made.code) { console.error(made.out); process.exit(1) }
git(first, 'init', '-q', '-b', 'main'); git(first, 'add', '-A'); git(first, 'commit', '-qm', 'isle'); await tool(first, join(base, 'warm.log'), 'test')
const rows = []; for (let i = 1; i <= runs; i++) for (const how of i % 2 ? ['one', 'five'] : ['five', 'one']) { rows.push(await arm(how, i, first)); writeFileSync(join(base, 'result.json'), JSON.stringify({ agent: o.agent, idea: IDEA, wishes: WISHES, rows }, null, 1)); console.error(`${how} ${i}: ${rows.at(-1).minutes} min`) }
console.log(`| what counts | ${rows.map(r => `${r.arm} ${r.run}`).join(' | ')} |\n|---|${rows.map(() => '---|').join('')}\n${Object.keys(rows[0]).slice(2).map(k => `| ${k} | ${rows.map(r => r[k] === true ? 'yes' : r[k] === false ? 'no' : r[k]).join(' | ')} |`).join('\n')}\n\nWhether each feature does what was wished, somebody has to see who does not know the arm: the games lie in ${base}, their pictures are named in end-go.log.`)
