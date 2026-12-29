// `bones pack GAME`: what is handed out. tools/pack.sh makes it, and tools/pack-server.sh the server of a shared world alone; this is their door.
import { exec, game, lock, Refusal } from './core.mjs'

export const PACK = {
  pack: {
    about: 'Packs a game to hand out: a program for this machine and a zip of its page, or for Windows, or (server) only the server of a shared world, without the renderer, for any Linux container.',
    args: {
      game: { type: 'string', pos: 0, required: true, about: 'a game in games/' },
      title: { type: 'string', pos: 1, about: 'what stands on it; default the name of the game' },
      windows: { type: 'boolean', about: 'only a zip for Windows: docs/WINDOWS.md' },
      server: { type: 'boolean', about: 'only its server, in build/release/GAME-server: one file that needs nothing, realm-data, a Dockerfile and README.txt' }
    },
    run: (ctx, a) => {
      game(a.game); if (a.server && (a.windows || a.title !== undefined)) throw new Refusal('a server has no title, and there is none for Windows', `bones pack ${a.game} --server`)
      const words = a.server ? ['tools/pack-server.sh', [a.game]] : ['tools/pack.sh', [a.game, a.title ?? '', ...a.windows ? ['windows'] : []]]
      return lock('pack', async () => {
        const r = await exec(...words, { signal: ctx.signal, timeout: 3600000 }); if (r.code) throw new Refusal(r.err.trim().split('\n').slice(-40).join('\n') || `${words[0]} ended with ${r.code}`)
        return { text: r.out.trim() }
      })
    }
  }
}
