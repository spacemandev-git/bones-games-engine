// node tools/web-settings.mjs GAME [host.js]: which settings a link may give to a delivered game, beside how it looks and runs. The game names them in a line of its package.blood, a remark, for the compiler knows
// no such field:   // web_settings: ["LEVEL", "SEED"]
// They go into `NAMED` of host.js, which leaves out of the address whatever else stands there.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
/// A link that says one of these plays the game for whoever clicks it, leads them to a server of its writer, or has the game tell about them unasked.
const NEVER = /^BONES_(LINK|PAGE|SHARE|STUN|LEAVING|ASSETS|TELL)$|(^|_)(SCRIPT|RELAY|SERVER|HOST|URL|KEY|TOKEN|SECRET|PASSWORD)$/
/// The names in the text of a package. Throws with a sentence about the first that cannot be.
export const named = text => { const m = /\bweb_settings\s*:\s*\[([^\]]*)\]/.exec(text); if (!m) return []
  const all = m[1].split(',').map(s => s.trim()).filter(Boolean).map(s => { const n = /^"([A-Z][A-Z0-9_]*)"$/.exec(s)?.[1]; if (!n) throw Error(`web_settings: ${s} is no name of a setting, such as "LEVEL"`)
    if (NEVER.test(n)) throw Error(`web_settings: a link may not say ${n}, for anybody can write one. The page says it: <meta name="bones-set" content="${n}=…">`); return n })
  return [...new Set(all)] }
export const write = (host, names) => { const mark = "const NAMED = ''"; if (host.split(mark).length !== 2) throw Error('host.js has no place for web_settings any more'); return host.replace(mark, () => `const NAMED = '${names.join(' ')}'`) }
if (process.argv[1] === import.meta.filename) { const [, , game, file] = process.argv // without a file it only looks whether the names can be
  try { const names = named(readFileSync(join(process.env.BONES_PLACE || join(import.meta.dirname, '..'), 'games', game, 'package.blood'), 'utf8')); if (file) writeFileSync(file, write(readFileSync(file, 'utf8'), names)) } catch (e) { console.error(`games/${game}/package.blood: ${e.message}`); process.exit(1) } }
