// Art styles for drawings and models: finds the style files and a game's styles.txt, and hands them to our programs as one text.
import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { ROOT, rel } from './core.mjs'

export const STYLE = { type: 'string', about: 'an art style for this one time, with settings of your own after it, such as "comic-ink" or "comic-ink@1 main=#bc3541 contour=2"; it counts before the recipe\'s own. bones style list names them' }
const files = d => existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.style')).sort().map(f => join(d, f)) : []
/// The game a file belongs to and its path as `styles.txt` names it: that inside of assets/ (or art/).
function place(f) { const m = f && /^games\/([^/]+)\/(?:(?:assets|art)\/)?(.+)$/.exec(rel(f)); return m && { game: m[1], path: m[2] } }
/// Everything known about styles for one result, as text: the library, the game's own styles, its styles.txt, the command line. `save` is the file to
/// make and `recipe` what it is made from; where it is kept says which collection it belongs to.
export function choice({ recipe, save, style, game, styles }) {
  // `styles`: only them, without the game's styles.txt.
  const p = place(save) ?? place(recipe) ?? (game && { game, path: '' }), out = []; const add = (head, text) => out.push(`=== ${head}`, text.replace(/^=== /gm, ' === '))
  for (const f of [...files(join(ROOT, 'library/styles')), ...p ? files(join(ROOT, 'games', p.game, 'assets/styles')) : []]) add(`style ${rel(f).replaceAll(' ', '_')}`, readFileSync(f, 'utf8'))
  const project = !styles && p && join(ROOT, 'games', p.game, 'assets/styles.txt'); if (project && existsSync(project)) add(`project ${rel(project)} ${p.path}`, readFileSync(project, 'utf8'))
  if (style?.trim()) add('command', style.replace(/\s+/g, ' '))
  return out.join('\n') + '\n'
}
/// The same as a file for a program; what was asked before is there already.
export function choiceFile(ctx, what) { const t = choice(what), f = ctx.session.path('styles', createHash('sha1').update(t).digest('hex').slice(0, 16) + '.txt'); if (!existsSync(f)) writeFileSync(f, t); return f }
