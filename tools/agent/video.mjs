// `bones video …`: the two files of a video that together play everywhere, made with one command. tools/videos.mjs does the work.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { ROOT, Refusal, exec, game, ours, rel } from './core.mjs'
import { calls, facts, judge, told } from '../videos.mjs'

const NO_FFMPEG = ['ffmpeg makes the two files, and it is not on this machine', 'install it: brew install ffmpeg, sudo apt install ffmpeg, sudo dnf install ffmpeg-free, sudo pacman -S ffmpeg or winget install ffmpeg. Then say the same again']
const mb = f => { const n = statSync(f).size; return n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1)} MB` }
export const VIDEO = {
  video: {
    about: 'Films for a game: add FILE GAME makes NAME.mp4 and NAME.webm in its assets from any film, which together play in every browser and on every system; the game only names NAME.mp4 (`k.roll("intro.mp4")`, `video file=news.mp4`). check GAME says which of its films do not play somewhere. engine/video/README.md tells the rest.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: ['add', 'check'], about: 'what to do' },
      what: { type: 'string', pos: 1, required: true, about: 'add: a film of any kind, .mov, .mp4, .mkv; check: a game' },
      game: { type: 'string', pos: 2, about: 'add: the game whose assets get it; not needed for a film that lies there already' },
      name: { type: 'string', about: 'add: another name for it, such as intro' },
      whole: { type: 'boolean', about: 'add: keep more than 1920 pixels a side, which not every machine plays smoothly' }
    },
    run: async (ctx, a) => {
      if (a.do === 'check') { const bad = judge(join(ROOT, 'games', game(a.what), 'assets')); return { ok: !bad.length, text: told(bad).join('\n') || `the films of ${a.what} play everywhere` } }
      const from = [resolve(a.what), join(ROOT, a.what)].find(f => existsSync(f) && statSync(f).isFile()); if (!from) throw new Refusal(`there is no file ${a.what}`, 'name the film with its folder')
      const at = /^games\/([\w-]+)\/assets\//.exec(rel(from)), g = a.game ?? at?.[1]; if (!g) throw new Refusal('which game gets it?', `bones video add ${a.what} GAME`); game(g)
      const name = a.name ?? basename(from, extname(from)).replace(/[^\w-]+/g, '_'); if (!/^[\w-]+$/.test(name)) throw new Refusal(`"${name}" is no name for a file`, 'letters, digits, - and _')
      const dir = at?.[1] === g ? dirname(from) : join(ROOT, 'games', g, 'assets'), to = join(dir, name)
      const list = await exec('ffmpeg', ['-hide_banner', '-encoders'], { signal: ctx.signal }).catch(e => { if (e.message === 'cancelled') throw e; throw new Refusal(...NO_FFMPEG) }), can = calls(from, '', list.out, { whole: a.whole }); if (can.lack) throw new Refusal(`this ffmpeg cannot write ${can.lack.join(' and ')}`, 'install a complete one')
      // Made beside and then moved: a film that is watched meanwhile, or that is its own source, stays whole. One that plays already stays as it is.
      mkdirSync(ours(dir), { recursive: true }); const tmp = mkdtempSync(join(dir, '.video-')); try {
        const c = calls(from, join(tmp, name), list.out, { whole: a.whole }), is = facts(from), keep = is && !is.fine && (/\.(mp4|m4v)$/i.test(from) && is.form === 'mp4' && is.picture === 'H.264' && [undefined, 'AAC'].includes(is.sound) ? 'mp4' : /\.webm$/i.test(from) && is.form === 'webm' && is.picture === 'AV1' && [undefined, 'Opus'].includes(is.sound) ? 'webm' : '')
        ctx.progress?.('video: makes the two files; a minute of film takes about as long')
        await Promise.all(['mp4', 'webm'].map(async k => { const out = join(tmp, `${name}.${k}`); if (k === keep) return copyFileSync(from, out)
          const r = await exec('ffmpeg', ['-threads', String(Math.max(2, availableParallelism() >> 1)), ...c[k]], { signal: ctx.signal, timeout: 6 * 3600e3 }); if (r.code || !facts(out)) throw new Refusal(`ffmpeg could not make ${name}.${k}: ${r.err.trim().split('\n').slice(-3).join('; ') || `it ended with ${r.code}`}`, 'look whether it is a film with ffprobe') }))
        for (const k of ['mp4', 'webm']) renameSync(join(tmp, `${name}.${k}`), `${to}.${k}`) } finally { rmSync(tmp, { recursive: true, force: true }) }
      return { text: `${rel(to)}.mp4 (${mb(to + '.mp4')}) for browsers, Macs, phones and Windows; ${rel(to)}.webm (${mb(to + '.webm')}) for Linux and for browsers without H.264. A release holds the one its system needs; the page has both and players fetch one.\nIn the code: k.roll("${name}.mp4") for an opening film, k.screen("${name}.mp4", kit.Screen { … }) for a television; in a scene: video file=${name}.mp4` }
    }
  }
}
