// Asks one model for one screen in one way: `node ask.mjs WAY TASK MODEL`. The answer lies in `answers/WAY-TASK-MODEL.md`, with a line of tokens in `answers/log.txt`.
import { execFile } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url)), [way, task, model] = process.argv.slice(2), read = f => readFileSync(join(here, f), 'utf8')
const text = way === 'a' || way === 'c', out = join(here, 'answers', `${way}-${task}-${model}.md`); mkdirSync(dirname(out), { recursive: true }); if (existsSync(out)) process.exit(0)
const need = text
  ? 'Answer with these fenced blocks and nothing else: one ```ui block for every screen file, its first line `screen NAME`; one ```fields block with the fields you add to `Game` (may be empty); one ```blood block with `fn Game.screens(mut g: Game) { … }`, which is called every frame and shows each screen.'
  : way === 'b' ? 'Answer with these fenced blocks and nothing else: one ```fields block with the fields you add to `Game` (may be empty); one ```blood block with `fn Game.screens(mut g: Game) { … }`, which is called every frame, and any functions of yours.'
  : 'Answer with these fenced blocks and nothing else: one ```fields block with the fields you add to `Game` (may be empty); one ```blood block with `enum Msg`, `draw`, `on` and `key`, and any functions of yours.'
const has = text ? '`g.ui` (the interface), `g.s: ui.Screens` (all `.ui` files are loaded into it) and `g.run: Run`' : way === 'b' ? '`g.ui` (the interface), `g.run: Run`, and `g.pressed("j") -> bool` for a key' : '`g.run: Run`'
const prompt = `${read(`pages/${way}.md`)}\n# The language\n${read('pages/blood.md')}\n${read(`tasks/${task}.md`)}\nThe structs are there already, with \`@derive(ui.Shown)\`; do not repeat them. \`Game\` has ${has}. The screens have to fit a wide window and a phone.\n\n${need}\nYou cannot run anything: be exact.`
const id = { haiku: 'claude-haiku-5-5', sonnet: 'claude-sonnet-5-6' }[model], from = Date.now()
const cwd = join(tmpdir(), 'uiways', 'empty'); mkdirSync(cwd, { recursive: true })
const p = execFile(process.env.CLAUDE ?? 'claude', ['-p', '--model', id, '--tools', '', '--setting-sources', '', '--no-session-persistence', '--output-format', 'json', '--system-prompt', 'You write interfaces for games. Answer only with what is asked for.'], { cwd, timeout: 280000, maxBuffer: 1 << 26 }, (e, said) => {
  let r; try { r = JSON.parse(said) } catch { console.log(`${way}-${task}-${model}: no answer: ${e?.message.slice(0, 200)} ${said.slice(0, 300)}`); process.exit(1) }
  writeFileSync(out, r.result + '\n'); const line = `${way} ${task} ${model}: in ${r.usage.input_tokens + (r.usage.cache_read_input_tokens ?? 0) + (r.usage.cache_creation_input_tokens ?? 0)} out ${r.usage.output_tokens}, ${((Date.now() - from) / 1000).toFixed(1)} s\n`
  appendFileSync(join(here, 'answers', 'log.txt'), line); process.stdout.write(line)
}); p.stdin.end(prompt)
