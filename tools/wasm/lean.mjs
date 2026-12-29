// Takes the comments out of the shaders in a finished browser build: blanks take their place, so lines and columns in messages stay, and a server's gzip makes nothing of them.
//   node tools/wasm/lean.mjs FILE MAP     changes FILE, which wasm-ld wrote beside the map MAP. BONES_SOUGHT names a file with what --sought printed
//   node tools/wasm/lean.mjs --page DIR   takes the comments that have a line of their own out of the page's scripts in DIR: a quarter of what they weigh when packed
//   node tools/wasm/lean.mjs --sought GAME  prints, as JSON, what the code of GAME and of the engine looks for in texts. A comment that holds one of these stays
// A text is a shader when it says so itself (`shader`). `//#later` and its kind, which engine/rhi/web/host.js reads, stay, and so do the notes of parameters (`note`). BONES_COMMENTS=1 leaves every comment in.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { sources } from './held.mjs'

/** Whether a text is WGSL: an attribute only WGSL has, or a function with types only WGSL has whose lines end in semicolons. Blood has no semicolons. */
export const shader = t => /@(vertex|fragment|compute|group|binding|builtin|location|workgroup_size)\b/.test(t) || /\bfn\s+\w+\s*\([^{}]*\{[^}]*;/.test(t) && /\b(vec[234]([fuih]\b|<)|mat[234]x[234]|[fui]32\b)/.test(t)

/** What `annotate` in engine/mat/shade.blood reads from the comment behind a parameter: without it every value is held between 0 and 1. */
const note = /[\s/]@(range|default|color)\b/

/** The text with blanks for its comments, as long as before. A comment that ends the text stays: the linker lets a text that ends like another live in the end of that one, and
 * its last words may be a text of their own. */
export const lean = (t, sought = []) => { let out = '', at = 0
  for (const start = /\/[/*]/g; ;) { start.lastIndex = at; const m = start.exec(t); if (!m) return out + t.slice(at)
    let end = t.indexOf('\n', m.index)
    if (m[0] === '/*') { let deep = 0; const mark = /\/\*|\*\//g; mark.lastIndex = m.index; end = -1; for (let k; (k = mark.exec(t));) if (!(deep += k[0] === '/*' ? 1 : -1)) { end = mark.lastIndex; break } }
    if (end < 0) return out + t.slice(at)
    const c = t.slice(m.index, end), stays = c.startsWith('//#') || note.test(c) || sought.some(s => c.includes(s))
    out += t.slice(at, m.index) + (stays ? c : c.replace(/[^\n]/g, ' ')); at = end } }

/** What a file of Blood looks for in texts, as far as it stands there in one line: what it hands to `replace` and `split`, itself or by a name, with `wide` also
 * to what finds, and all that has a comment's beginning. The engine finds words in many other texts, so it is not asked widely.
 * A single small word is no mark: comments are full of them, and putting another for it changes nothing. Capitals, `//` and several words are. */
export const seeks = (code, wide = true) => { const all = new Set(), mark = /\/\/.*\S|[A-Z_@]{3}|[a-z]\S* +\S*[a-z]/, add = s => { for (const l of s.replaceAll('\\"', '"').split('\\n')) if (mark.test(l)) all.add(l) }, names = new Set()
  code = code.replace(/"""[^]*?"""/g, '""').replace(/^\s*\/\/.*$/gm, '')
  for (const m of code.matchAll(new RegExp(`\\b(?:${wide ? 'replace\\w*|r?find\\w*|split\\w*|contains' : 'replace|split'})\\(\\s*(?:"((?:[^"\\\\\\n]|\\\\.)*)"|([A-Za-z_]\\w*)\\s*[,)])`, 'g'))) if (m[2]) names.add(m[2]); else add(m[1])
  // From every quotation mark to the next: in "${a.split("// here")}" the inner text counts too.
  for (const m of code.matchAll(/(?:\b(\w+)\s*(?::\s*str\s*)?=\s*)?"(?=((?:[^"\\\n]|\\.)*)")/g)) if (names.has(m[1]) || /(^|[^:])\/\/(?!#)/.test(m[2]) && m[2].length < 200) add(m[2])
  return [...all] }

/** The scripts of a page, those of engine/rhi/web, and one of them without its comments, as far as each has a line of its own. The empty lines stay, so messages name the same line. */
export const SCRIPTS = ['host.js', 'webgl.js', 'perf.js', 'perf-overlay.js', 'isolate.js', 'video.js']
export const page = t => t.replace(/^[ \t]*\/\/\/? .*$/gm, '')

const root = process.env.BONES_PLACE || join(dirname(fileURLToPath(import.meta.url)), '../..'), blood = dir => readdirSync(join(root, dir), { recursive: true }).map(f => join(root, dir, f)).filter(f => /\.blood$/.test(f) && !/tests?\.blood$/.test(f))
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, map] = process.argv.slice(2)
  if (file === '--sought') console.log(JSON.stringify([...new Set([...blood('engine').flatMap(f => seeks(readFileSync(f, 'utf8'), false)), ...sources(map).filter(f => /\.blood$/.test(f)).flatMap(f => seeks(readFileSync(f, 'utf8')))])].sort()))
  else if (file === '--page') { for (const f of SCRIPTS.map(f => join(map, f)).filter(existsSync)) writeFileSync(f, page(readFileSync(f, 'utf8'))) }
  else {
    // The linker lays all plain texts end to end in one block, each with a zero behind it, so none can run into another.
    const m = /^\s*\S+\s+([0-9a-f]+)\s+([0-9a-f]+)\s+<internal>:\(\.rodata\)$/m.exec(readFileSync(map, 'utf8')); if (!m) { console.error('lean: the linker\'s map has no block of texts; the comments stay'); process.exit() }
    const b = readFileSync(file), from = parseInt(m[1], 16), to = from + parseInt(m[2], 16), sought = process.env.BONES_SOUGHT ? JSON.parse(readFileSync(process.env.BONES_SOUGHT, 'utf8')) : []
    const texts = []; for (let i = from, z; i < to; i = z + 1) { z = b.indexOf(0, i); if (z < 0 || z >= to) break; texts.push([i, b.toString('latin1', i, z)]) }
    let n = 0; for (const [at, t] of texts) if (shader(t)) { const s = lean(t, sought); if (s !== t) { b.write(s, at, 'latin1'); n++ } }
    if (n) writeFileSync(file, b)
  }
}
