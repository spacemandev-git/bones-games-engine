// What the suites in tools/test/suites share. Each file there is one suite of tools/test.mjs, under the name of the file, and says:
//   parts   instead of one command: a name for each piece that can run beside the others, with its own `run`, and `bare`, `guess` or `card` where they differ. `docs:rest` is one of them, `docs` all
//   run     the command. Exit 0: passed. 75: only what measures time was too slow, so it is tried once more, alone. Anything else: wrong
//   of      what it tests, for `--changed`: packages, how paths begin, or `*` for everything
//   reads   what else its result depends on: the same, `*.blood` for every file with that ending, and `!` before the beginning of a path that does not count.
//           A pass is kept until one of these files changes. Without `reads` that is any file at all. `node tools/test/audit.mjs NAME` finds what is missing here
//   guess   seconds, for the order; `limit` the minutes after which it is stopped
//   games   (names) => what is left of it with `--changed` where only these games differ, and those that use them: a longer `run`, `true` for all of it, or nothing
//   quick   it takes a few seconds and finds what an edit breaks at once, so `--quick` runs it too
//   card    it opens a graphics card or a browser; `bare` is what it can do without one
//   db      the store of the compiler, where suites share one: they go one after another then, and what one worked out the next need not
//   extra   only by name or with `all`; `alone` after everything else, with nothing beside it
//   never   why its passes are not kept
//   system  the only system that can run it, as Node calls it, and why: ['linux', 'a server for …']. Anywhere else it does not run, by its name neither, and the last line says so
//   judge   (job, text) => what is wrong, or '', where the exit code does not say it
// A line `NOTE …` in what a suite prints stands in the last line of the run, too, when it passed.
import { readdirSync } from 'node:fs'
/** All suites, each part as one of its own: name to what stands above, and `file`, the name of its file. */
export async function suites() {
  const at = new URL('./suites/', import.meta.url), all = await Promise.all(readdirSync(at).filter(f => f.endsWith('.mjs')).sort().map(async f => { const file = f.slice(0, -4), { parts, ...s } = (await import(new URL(f, at))).default
    return parts ? Object.entries(parts).map(([p, own]) => [`${file}:${p}`, { ...s, ...own, file }]) : [[file, { ...s, file }]] }))
  return Object.fromEntries(all.flat())
}
/// Tests of Node: `f` in tools/agent/test and more files. tools/test/node.mjs ends with 75 where only time was at fault.
export const node = (f, ...a) => ['node', 'tools/test/node.mjs', `tools/agent/test/${f}.test.mjs`, ...a]
/// Not every package under agent_demo: those two test the tools, which only these can break.
export const played = ['tools/agent', 'engine/agent', 'engine/app', 'engine/input', 'engine/plat', 'engine/rhi', 'games/agent_demo']
/// What makes a browser build, and what plays a game from outside.
export const web = ['engine/plat/', 'engine/rhi/', 'wgsl_lab', 'tools/build-web.sh', 'tools/bake.sh', 'tools/wasm', 'tools/wgsl-wasm.sh', 'tools/web-fonts.mjs', 'tools/web-version.mjs', 'tools/web-app.mjs', 'tools/web-styles.mjs', 'tools/library-files.mjs', 'tools/browser.mjs', 'engine/ui/packs/', 'package.json'], bones = [...web, 'tools/agent/', 'tools/bones', '*package.blood']
/// The tools for agents search all sources and all texts.
export const whole = ['*', '!site/', '!CHANGELOG.md', '!changes/', '!README.md', '!.github/']
