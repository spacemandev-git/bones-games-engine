// `bones graft …`: grafts are mods for Bones games. The work is done by games/graft_tool; this is its door for people and agents.
import { ENGINE, HOME, exec, lock, Refusal } from './core.mjs'

const DO = ['new', 'build', 'play', 'check', 'test', 'pack', 'list']
export const GRAFT = {
  graft: {
    about: 'Mods for finished games, here called grafts: make one (new NAME GAME), build it, play the game with it, check, test it against the game without a window, pack it to share, list. docs/GRAFTS.md begins at nothing.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: DO, about: 'what to do' },
      what: { type: 'string', pos: 1, rest: true, about: 'new: a name and a game, such as "my_wolf start_top"; build: a name in grafts/ or all; play, check, test: a name; pack: a name, and where to: a FILE.graft, or a game whose menu shall list it; list: nothing, a game, a .graft file or a folder' }
    },
    // A game that is being played must not keep others from building.
    run: (ctx, a) => { if (HOME && a.do === 'new') throw new Refusal('a graft is made in grafts/ of the engine, which is only read from here', `stand in the engine's folder for it: cd ${ENGINE}`); return (a.do === 'play' ? (_, f) => f() : lock)('graft', async () => {
      const r = await exec('tools/graft.sh', [a.do, ...(a.what ?? '').trim().split(/\s+/).filter(Boolean)], { signal: ctx.signal, timeout: a.do === 'play' ? 86400000 : 600000 })
      const text = `${r.out ?? ''}${r.err ?? ''}`.split('\n').filter(l => !/^ok: built graft_tool/.test(l)).join('\n').trim()
      if (r.code !== 0 && a.do !== 'test') throw new Refusal(text || `graft ${a.do} ended with ${r.code}`)
      return { ok: r.code === 0, text }
    }) }
  },
  mod: {
    about: 'Mods are called grafts here: bones graft.',
    args: { words: { type: 'string', pos: 0, rest: true, about: 'what you would tell bones graft' } },
    run: (ctx, a) => ({ ok: false, text: `Mods for Bones games are called grafts.\nDo: bones graft ${a.words ?? 'list'}\nto begin: bones graft new my_first start_top; docs/GRAFTS.md tells the rest` })
  }
}
