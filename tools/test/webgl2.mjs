// node tools/test/webgl2.mjs [-v] [--built]: every shader the engine makes in a browser without WebGPU, turned into GLSL. No browser, no graphics card: games/webgl2_lab opens each package that draws,
// node answers for the card, first as a browser with WebGL2 alone does and then as one with WebGPU, and wgsl.wasm, the one browsers fetch, translates what the first has made.
// Wrong are: a shader that is refused, for a game that draws with it ends with "This game needs WebGPU"; and one that stands in the engine and was made neither way, so that nobody knows.
// A new shader takes a line in games/webgl2_lab/lab.blood that makes it, or one in `APART` with the reason why it is not made there.
import '../windows.mjs'
import { existsSync, readFileSync, readdirSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url'
process.chdir(join(import.meta.dirname, '../..')); const loud = process.argv.includes('-v'), DIR = 'build/test/webgl2'
/// Refused, and right so. Of a file: only its compute shaders, for a package that leaves that work out where there is none. `file:entry`: a single one, whatever it is.
const REFUSED = {
  'engine/fluid/coat_wgsl.blood:fs': 'reads four texels at once: `Coat.can` leaves it out', 'engine/fluid/coat_wgsl.blood:fs_solid': 'as `fs`',
  'engine/fluid/gas_wgsl.blood': 'smoke and fire are left out', 'engine/fluid/liquid_wgsl.blood': 'liquids are left out', 'engine/fluid/liquid_look.blood': 'liquids are left out', 'engine/fluid/solids.blood': 'nothing flows around them', 'engine/fluid/strands_wgsl.blood': 'hair is left out',
  'engine/gfx/sky.blood:harmonics': '`HarmonicsTwin` does it there', 'engine/mat/kernel.blood': 'baked by the processor (`by_hand`)', 'engine/vgeo/shaders.blood': 'chosen by the processor (`by_hand`)',
  'engine/water/lens_wgsl.blood:survey': 'drawn only where the sea has no twin, so with WebGPU',
}
const LABELS = 'pictures that name what they show (`Frame.labels`), which need WebGPU', WORDS = 'made here, but with other words put into its text'
/// Made neither way here. What is called `known…` and nothing else tells the same as `LABELS`.
const APART = {
  'engine/gfx/known.blood': LABELS, 'engine/gfx/labels.blood': LABELS, 'engine/gfx/twin.blood': LABELS, 'engine/sky/sky.blood:front_rim': LABELS,
  'engine/gfx/textures.blood:dent_astc': '`dent` with another swizzle, for a picture packed for phones',
  'engine/press/kernel.blood': 'textures are packed only where there are compute shaders', 'engine/press/read.blood': 'for native tools and tests', 'engine/rays/shaders.blood': 'rays traced by the card, native only',
  'engine/mat/screen.blood': WORDS, 'engine/mat/surface.blood': WORDS, 'engine/terrain/wgsl.blood:bake': WORDS, 'engine/water/clip_wgsl.blood:main': WORDS,
  'engine/vfx/plate.blood': 'the studio for effects, a tool', 'engine/vgeo/shaders.blood:fs_dressed': 'ends in a text of the game; the rest is that of `fs`', 'engine/water/surface_wgsl.blood:probe': 'for tests',
}
if (!process.argv.includes('--built')) try { execFileSync('tools/build-web.sh', ['webgl2_lab', DIR], { env: { ...process.env, BONES_THREADS: '0', BONES_WITHOUT: '', BONES_COMMENTS: '1' }, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }) } catch (e) { console.error(`games/webgl2_lab does not build: ${(`${e.stdout ?? ''}${e.stderr ?? ''}` || e.message).slice(-1500)}`); process.exit(1) }

/// Without comments and with one blank for any: browser builds leave comments out.
const bare = s => s.replace(/\/\/.*/g, '').replace(/\s+/g, ' ')
const enc = new TextEncoder(), dec = new TextDecoder()
/// The translator, called as engine/rhi/web/webgl.js calls it, which leaves `@diagnostic` out: what is wrong with `entry` of `code`, or ''.
const G = (await WebAssembly.instantiate(readFileSync(join(DIR, 'wgsl.wasm')), {})).instance.exports; G.__wasm_call_ctors?.()
/// An array written with its values in one go, of which one is no constant: Mali's driver refuses the whole shader. The first in `t`, or ''.
const atOnce = t => { for (const m of t.matchAll(/\w+\[\d+\]\(/g)) { let n = m.index + m[0].length, deep = 1; const from = n; while (deep) deep += { '(': 1, ')': -1 }[t[n++]] ?? 0
  if (/[a-z_]/i.test(t.slice(from, n).replace(/\b(?:[biu]?vec\d|mat\d(?:x\d)?|float|u?int|bool|true|false|[Sc]_\w+|0x[\da-f]+u?|\d[\d.]*(?:e[-+]?\d+)?[uf]?)(?!\w)/gi, ''))) return `an array is written in one go, ${t.slice(m.index, n).slice(0, 120)}` } return '' }
const wrong = (code, entry) => { code = code.replace(/@diagnostic\([^)]*\)/g, ''); const s = enc.encode(entry + '\n' + code), at = G.blood_alloc(s.length, 16) >>> 0; new Uint8Array(G.memory.buffer, at, s.length).set(s)
  const h = G.wgsl_run(at, s.length), n = Number(G.wgsl_len(h)), to = G.blood_alloc(n, 16) >>> 0; G.wgsl_take(h, to, n); const t = dec.decode(new Uint8Array(G.memory.buffer, to, n)); G.blood_free(at, s.length, 16); G.blood_free(to, n, 16)
  if (t.startsWith('ok')) return atOnce(t.slice(t.indexOf('\n\n'))); const [, line, why] = /^no (\d+) ([^]*)$/.exec(t); return `${why}: ${code.split('\n')[line - 1]?.trim().slice(0, 160) ?? ''}` }

// A page keeps one translator for as long as it is open, and every level, look and window size asks it for more.
const bad = []; try { for (let i = 0; i < 5000; i++) wrong('@fragment fn fs() -> @location(0) vec4f { return vec4f(1.0); }', 'fs') } catch (e) { console.error(`the translator ends when it is asked again and again: ${e.message}`); process.exit(1) }

/// What stands in a file the lab asks for.
const SCENE = 'scene lab min=-90,-40,-90 max=90,40,90\n\nentity ground\n  terrain size=130 relief=6 scale=30 flat=30 seed=11\n  cover meadow\n', LIB = 'library/styles'
/// Every drawn look and every camera, one a line.
const LOOKS = readdirSync(LIB).filter(f => f.endsWith('.style') && /^(game|camera)\b/m.test(readFileSync(join(LIB, f), 'utf8'))).map(f => f.slice(0, -6))
const file = path => { const s = /(?:^|\/)styles\/([\w.-]+)$/.exec(path)?.[1]; return path === 'looks' ? LOOKS.join('\n') : !s ? SCENE : existsSync(join(LIB, s)) ? readFileSync(join(LIB, s), 'utf8') : '' }
/// The parts of a shader between //#NAME and //#end, as host.js has them. The part `ink` is there only under a drawn look, all others at some time.
const plain = code => { let t = '', at = 0, open = null; for (const m of code.matchAll(/^[ \t]*\/\/#([a-z]+)[ \t]*\r?$/gm)) if (m[1] === 'end') { if (open?.[1] === 'ink') { t += code.slice(at, open.index) + code.slice(open.index, m.index).replace(/[^\n]/g, ' '); at = m.index } open = null } else if (m[1] !== 'later') open = m; return t + code.slice(at) }
/// What a look puts on: its text behind every shader with the light of the prelude, in place of the functions of the same name. As `dressed` of host.js.
const WEARS = 'fn bones_light(surface', dressed = (code, gown) => [...gown.matchAll(/^fn (bones_\w+)\(/gm)].reduce((t, m) => t.replace(`fn ${m[1]}(`, `fn ${m[1]}_true(`), code) + '\n' + gown, gowns = new Map()
/// Opens every part of the lab, on a card with compute shaders or without. What was made: `[text, entry]`.
const mod = new WebAssembly.Module(readFileSync(join(DIR, 'game.wasm'))), { mover } = await import(pathToFileURL(join(DIR, 'webgl.js')).href); let sprites = 0
async function open(computes, software = 0) {
  const texts = new Map(), made = new Map(), held = new Map(); let next = 1, X, look = ''
  const str = (p, n) => dec.decode(new Uint8Array(X.memory.buffer, p >>> 0, Number(n))), u32 = (p, n) => new Uint32Array(X.memory.buffer, p >>> 0, Number(n))
  const pipeline = (id, entry) => { const t = texts.get(id); if (t !== undefined) made.set(`${entry}\n${t}`, [t, entry, look]) }, shader = (p, n) => { texts.set(next, str(p, n)); return next++ }
  // `caps` as `able` of host.js gives them: 8192 pixels, storage in a stage, 16 textures, and in place 15 whether there are no compute shaders.
  const said = [1, 0, 8192, computes ? 8 : 0, 134217728, 256, 0, 1, +computes, computes ? 4 : 0, 16, 0, 0, 0, 0, computes ? 0 : 1, 0, 1, 0, software]
  const sizes = new Map(), aside = mover(G)
  // The mover of particles, asked as host.js asks it. The seventh of its orders answers with what is in sight, sixteen words each.
  const gpu = { buffer: size => { sizes.set(next, size + 3 & ~3); return next++ }, aside: (p, n) => { if (computes) throw Error('with compute shaders nobody else may move particles'); const w = u32(p, n), k = aside(w, sizes.get(w[1]) ?? 0).length / 4; if (w[0] === 7) sprites = Math.max(sprites, k / 16); return k }, dress: (p, n) => { if (Number(n)) gowns.set(look, str(p, n)) }, shader, try_shader: shader, shader_state: () => 0, error: () => 0, error_count: () => 0, note: () => 0, submit: () => 0, timings: () => 0, read_poll: () => 1, caps: (p, n) => { u32(p, n).set(said.slice(0, Number(n))); return said.length },
    render_pipeline: (p, n, q, m) => { const d = u32(p, n), [vs, fs] = str(q, m).split(' '); pipeline(d[0], vs); if (fs) pipeline(d[1], fs); return next++ }, compute_pipeline: (s, p, n, q, m) => { pipeline(s, str(q, m)); return next++ } }
  const open = (p, n) => { const f = str(p, n); look = /styles\/([\w-]+)\.style$/.exec(f)?.[1] ?? look; held.set(next, enc.encode(file(f))); return next++ }
  const plat = { file_open: open, file_start: open, file_size: t => held.get(t).length || -2, file_read: (t, p, n) => { const b = held.get(t); new Uint8Array(X.memory.buffer, p >>> 0, Number(n)).set(b.slice(0, Number(n))); return b.length } }
  const env = Object.fromEntries(WebAssembly.Module.imports(mod).map(({ name }) => { const [, of, k] = /^bones_(gpu|plat)_(.*)$/.exec(name) ?? []; return [name, of === 'gpu' ? gpu[k] ?? (() => next++) : plat[k] ?? (() => 0)] }))
  const begin = async () => { X = (await WebAssembly.instantiate(mod, { env })).exports; X.__wasm_call_ctors?.() }; await begin()
  for (let k = 0, more = 1; more && k < 99; k++) { const was = made.size, t = performance.now()
    try { more = X.lab_open(k) } catch (e) { bad.push(`part ${k} of games/webgl2_lab ends ${computes ? 'with' : 'without'} compute shaders: ${e.message}\n${e.stack.split('\n').slice(1, 7).join('\n')}`); await begin() }
    if (loud) console.log(`${computes ? 'WebGPU' : 'WebGL2'}, part ${k}: ${made.size - was} shaders, ${(performance.now() - t).toFixed(0)} ms`) }
  return [...made.values()].map(([t, e, l]) => [t, e, bare(t), l])
}
const few = [...new Map([...await open(false), ...await open(false, 1)].map(m => [`${m[1]}\n${m[0]}`, m])).values()], whole = await open(true)
/// Every way into a shader that stands in the engine's sources: file, name, whether it computes, and how its text goes on, up to where Blood puts something in.
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'engine'], { encoding: 'utf8' }).split('\n').filter(f => /\.(blood|wgsl)$/.test(f) && !/_tests\.blood$|^engine\/(wgsl\/|rhi\/weighs)/.test(f)), ways = []
/// What `rhi.shader` keeps only for who says one of the words (engine/rhi/wanted.blood): not in the text by which a way is found, and then each for itself.
const IF = /\/\/#if ([^\n"$]*)\n([^]*?)\/\/#end if/g, asked = []
for (const f of files) { const all = readFileSync(f, 'utf8'), s = all.replace(IF, ''); if (!/^engine\/rhi\//.test(f)) for (const [, words, t] of all.matchAll(IF)) asked.push({ f, words, text: bare(t.split(/[$"\\]/)[0].replace(/\/[^\n]*$/, '')).trim() }); for (const m of s.matchAll(/@(vertex|fragment|compute)\b[^"\n]*?\bfn (\w+)\(/g)) ways.push({ f, name: m[2], computes: m[1] === 'compute', text: bare(s.slice(m.index, m.index + 400).split(/[$"\\]/)[0].replace(/\/[^\n]*$/, '')).trim() }) }
const holds = (list, w) => list.some(([, e, t]) => e === w.name && t.includes(w.text))

/// Where a shader stands: file and entry point.
const place = (entry, t) => { const w = ways.find(w => w.name === entry && t.includes(w.text)); return [w, `${w?.f ?? ([...new Set(ways.filter(w => w.name === entry && t.includes(w.text.split('{')[0])).map(w => w.f))].join(' or ') || 'a shader')}, ${entry}`] }
const used = new Set(), worse = new Set(), lit = []; for (const [text, entry, t, look] of few) { const why = wrong(plain(text), entry); if (!why) { if (text.includes(WEARS)) lit.push([text, entry, t]); continue }
  const [w, at] = place(entry, t), one = w && `${w.f}:${entry}`, k = REFUSED[one] ? one : w?.computes && REFUSED[w.f] ? w.f : ''; if (k) used.add(k); else worse.add(`${at}${look ? ` of the look ${look}` : ''}: ${why}`) }
// Every look on every shader that wears it. The same mistake in several looks is told once.
const amiss = new Map(), began = performance.now(); for (const [look, gown] of gowns) for (const [text, entry, t] of lit) { const why = wrong(dressed(text, gown), entry); if (why) { const k = `${place(entry, t)[1]}: ${why}`; amiss.set(k, [...amiss.get(k) ?? [], look]) } }
for (const [k, l] of amiss) worse.add(`the look ${[...new Set(l)].join(', ')} on ${k}`)
if (loud) console.log(`${gowns.size} looks on ${lit.length} shaders, ${((performance.now() - began) / 1000).toFixed(1)} s`)
for (const l of LOOKS) if (/^game\b/m.test(readFileSync(join(LIB, `${l}.style`), 'utf8')) && !gowns.has(l)) bad.push(`the look ${l} puts nothing on`)
bad.push(...worse)
if (!sprites) bad.push('without WebGPU no particle of `vfx` comes to be drawn: engine/motes in wgsl.wasm answers with nothing')
const unknown = new Map(); for (const w of ways) if (!/^known(_|$)/.test(w.name) && !holds(few, w) && !holds(whole, w)) { const k = [`${w.f}:${w.name}`, w.f].find(k => APART[k]); if (k) used.add(k); else unknown.set(w.f, [...unknown.get(w.f) ?? [], w.name]) }
for (const { f, words, text } of asked) if (![...few, ...whole].some(([, , t]) => t.includes(text))) bad.push(`${f}: nobody makes a shader with the part \`//#if ${words}\`, ${text.slice(0, 60)} …. Make one in games/webgl2_lab/lab.blood`)
for (const [f, e] of unknown) bad.push(`${f}: nobody makes ${e.join(', ')}. Make it in games/webgl2_lab/lab.blood, or say in tools/test/webgl2.mjs why not`)
for (const k of [...Object.keys(REFUSED), ...Object.keys(APART)]) if (!used.has(k)) bad.push(`tools/test/webgl2.mjs excuses ${k}, and there is no need`)
for (const b of bad) console.error(b)
console.log(`${bad.length ? 'FAIL' : 'ok'}: ${few.length} shaders made without WebGPU, ${whole.length} with it, ${ways.length} ways in, ${gowns.size} looks on ${lit.length} of them, ${sprites} particles at once`); process.exit(bad.length ? 1 : 0)
