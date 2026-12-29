// `bones organ`: modules that extend the engine. The work is done by the Blood program tools/organs; this file only builds and calls it.
import { join } from 'node:path'
import { existsSync, mkdirSync, readFileSync, statSync, readdirSync } from 'node:fs'
import { ENGINE, HOME as AWAY, ROOT, Refusal, bare, exec, game, lock, ours, rel } from './core.mjs'

const HOME = join(ROOT, 'tools/organs'), EXE = join(ROOT, 'build/agent/bin/organs')
/// Built once for all sessions, and again when its source changed.
async function ready(ctx) {
  const newest = Math.max(...readdirSync(HOME).map(f => statSync(join(HOME, f)).mtimeMs)); if (existsSync(EXE) && statSync(EXE).mtimeMs > newest) return
  await lock('organs', async () => {
    mkdirSync(join(EXE, '..'), { recursive: true }); const r = await exec(join(ROOT, 'tools/blood'), ['build', 'organs.main', '-o', EXE], ctx)
    if (r.code !== 0) throw new Refusal(`tools/organs does not build:\n${r.all.trim().slice(0, 4000)}`)
  })
}
/// For programs that read scenes: the blocks which the organs of a game bring, in BLOCKS. `path` is a file of the game.
export async function blocksOf(ctx, path) {
  const home = /^(games\/[^/]+|organs\/[^/]+\/demo)\//.exec(rel(path))?.[1], own = home && join(ROOT, home, 'package.blood'), all = join(ROOT, 'organs')
  if (!own || !existsSync(own) || !existsSync(all)) return {}; const text = readFileSync(own, 'utf8'); if (!readdirSync(all).some(n => text.includes(`"${n}"`))) return {}
  await ready(ctx); const r = await exec(EXE, [ROOT, 'words', home], ctx); if (r.code !== 0) throw new Refusal(r.all.trim()); return { BLOCKS: r.all.trim() }
}
export const ORGAN = {
  organ: {
    about: 'Organs: modules that extend the engine, yours and those of others. new NAME makes one; add SOURCE GAME shows what one brings and may touch, and adds it with --yes; remove NAME GAME; list; demo NAME; undo. SOURCE is github:owner/repo@tag, an https address, a folder, or an organ that is here. See docs/ORGANS.md.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: ['new', 'add', 'remove', 'list', 'demo', 'undo'], about: 'what to do' },
      what: { type: 'string', pos: 1, rest: true, about: 'new, demo: a name; add: a source and the game that shall have it; remove: a name and a game, or only a name to take an added organ out of organs/' },
      yes: { type: 'boolean', about: 'for add: do what was shown' },
      allow: { type: 'string', about: 'for add: what else it may touch, in the words the tool gives, such as "net fs"' },
      keep: { type: 'boolean', about: 'for demo: take the edited copy in games/ back into the organ' }, fresh: { type: 'boolean', about: 'for demo: throw the edits of the copy away' }
    },
    run: async (ctx, a) => {
      await ready(ctx)
      // Organs lie in the engine. A game elsewhere takes and gives back those that are there; bringing in others changes the engine.
      if (AWAY && !['list', 'demo'].includes(a.do)) { const [name, g] = (a.what ?? '').split(/\s+/); if (!/^(add|remove)$/.test(a.do) || !g || !existsSync(join(ROOT, 'organs', name))) throw new Refusal(`organ ${a.do} ${a.what ?? ''} would write into the engine, which is only read from here`, `stand in the engine's folder for it: cd ${ENGINE}`); ours(join(ROOT, 'games', game(g))) }
      const words = [a.do, ...(a.what ?? '').split(/\s+/).filter(Boolean), ...(a.yes ? ['--yes'] : []), ...(a.allow ? ['--allow', a.allow] : []), ...(a.keep ? ['--keep'] : []), ...(a.fresh ? ['--fresh'] : [])]
      // One at a time: two that write into the same game would lose each other's lines.
      const r = await lock('organ-work', () => exec(EXE, [ROOT, ...words], { ...ctx, env: { GIT_TERMINAL_PROMPT: '0' } })); return { ok: r.code === 0, text: bare(r.all.trim()) }
    }
  }
}
