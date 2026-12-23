// `bones font …`: cuts a font down to the letters a game needs, and shows what a font holds and allows. The work is done by games/font_tool.
import { dirname, join } from 'node:path'
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { ROOT, exec, inside, lock, Refusal } from './core.mjs'

/// A file outside the workspace is refused with the place to copy it to: in the assets the whole font would ship too.
const whole = f => { try { return inside(f, ROOT, 'font') } catch (e) { if (!(e instanceof Refusal)) throw e; throw new Refusal(`${f} is outside the workspace`, 'copy the font into build/ first, not into the assets of a game, or the whole font ships too') } }
/// The fonts that a game has besides the one being cut: those in its assets, the packs of the engine, which come by themselves, and the built-in one.
const beside = (files, to) => {
  const games = new Set(files.map(f => f.slice(ROOT.length + 1).split(/[/\\]/)).filter(p => p[0] === 'games' && p.length > 2).map(p => join(ROOT, 'games', p[1], 'assets')))
  const inner = join(ROOT, 'build/font_tool-sans.ttf'); mkdirSync(dirname(inner), { recursive: true }); writeFileSync(inner, Buffer.from(/FONT_SANS: str = "([^"]*)"/.exec(readFileSync(join(ROOT, 'engine/ui/font_sans.blood'), 'utf8'))[1], 'base64'))
  return [inner, ...[...games, join(ROOT, 'engine/ui/packs')].flatMap(d => existsSync(d) ? readdirSync(d, { recursive: true }).filter(f => /\.(ttf|otf)$/i.test(f)).map(f => join(d, f)) : []).filter(f => f !== to)]
}
const words = s => (s ?? '').split(/[\n,]+/).map(w => w.trim()).filter(Boolean)
const list = about => ({ type: 'string', many: true, about: `${about}; several with spaces between, or with commas` })
export const FONT = {
  font: {
    about: 'Fonts for games: cut IN.ttf OUT.ttf leaves only the letters that the texts of a game can need, with everything shaping makes of them; show FONT tells size, contents and what the licence says. engine/letters/README.md shows how a game loads its own font.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: ['cut', 'show'], about: 'what to do' },
      font: { type: 'string', pos: 1, required: true, about: 'the font, a .ttf, .otf or .ttc file in the workspace' },
      out: { type: 'string', pos: 2, about: 'cut: the file to write, under games/ or build/' },
      text: list('cut: files whose every character is kept, such as the texts of the game in all its languages; the best way for Japanese, Chinese and Korean'),
      range: list('cut: characters by number, such as 20-7e or U+0400-04FF; give 20-7e besides texts, for words and capitals that only the code makes'),
      script: list('cut: whole scripts for what players type, such as Latn, Arabic, Deva, or Jpan, Hans, Hant, Kore for groups of them'),
      feature: list('cut: features that the game turns on by itself, such as smcp'),
      name: { type: 'string', about: 'cut: a new name for the font, when its licence asks for one' },
      face: { type: 'string', about: 'which font of a collection, a .ttc file: 0 is the first; show lists them' }
    },
    run: (ctx, a) => lock('font', async () => {
      const from = whole(a.font); let go = ['show', from]; const face = a.face == null ? [] : ['--face', String(a.face)]; if (face[1] && !/^\d+$/.test(face[1])) throw new Refusal(`--face ${face[1]} is no number`, 'bones font show FONT.ttc lists the fonts in it')
      if (a.do === 'cut') {
        if (!a.out) throw new Refusal('font cut needs two files: the whole font and the one to write', 'bones font cut IN.ttf games/NAME/assets/OUT.ttf --text games/NAME/texts.json')
        const [top] = a.out.replace(/^\.\//, '').split(/[/\\]/); if (top !== 'games' && top !== 'build' || !/\.(ttf|otf)$/i.test(a.out)) throw new Refusal(`"${a.out}" cannot be written`, 'name a .ttf or .otf file under games/ or build/')
        const to = inside(a.out, `${ROOT}/${top}`, 'the font to write'); const at = a.out.replace(/^\.\//, '').split(/[/\\]/); if (top === 'games' && !(at.length > 2 && existsSync(join(ROOT, 'games', at[1], 'package.blood')))) throw new Refusal(`there is no game ${at[1]}`, 'write into the assets of a game: games/NAME/assets/fonts/OUT.ttf')
        go = ['cut', from, to]; const texts = words(a.text).map(f => inside(f, ROOT, 'text'))
        for (const [k, v] of [['text', texts], ['range', words(a.range)], ['script', words(a.script)], ['feature', words(a.feature)], ['name', a.name ? [a.name] : []]]) if (v.length) { if (v.some(w => w.startsWith('--'))) throw new Refusal(`"${v.find(w => w.startsWith('--'))}" is no ${k}`); go.push('--' + k, ...v) }
        const others = beside([to, ...texts], to); if (others.length) go.push('--beside', ...others)
      }
      go.push(...face)
      if (a.do === 'cut') mkdirSync(dirname(go[2]), { recursive: true })
      const b = await exec('tools/blood', ['build', '--release', 'font_tool.main', '-o', 'build/font_tool'], { signal: ctx.signal }); if (b.code !== 0) throw new Refusal(`font_tool does not build: ${b.all.slice(0, 600)}`)
      const r = await exec('build/font_tool', go, { signal: ctx.signal, timeout: 120000 }), text = r.all.trim().replaceAll(ROOT + '/', '')
      if (r.code !== 0) throw new Refusal(text || `font ${a.do} ended with ${r.code}`)
      if (a.do === 'cut') chmodSync(go[2], 0o644) // programs in Blood write for their own user only, but a web server may be another
      return { ok: true, text }
    })
  }
}
