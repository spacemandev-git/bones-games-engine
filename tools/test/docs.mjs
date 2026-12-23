// node tools/test/docs.mjs [new|first|graft|frame|packages|base|blood|characters|recipes|words|organ] [--no-draw]: does the code in the guides compile? Makes each game as a reader would, in games/docs_*,
// type checks it and takes it away again. FIRST_GAME.md is followed step by step, checked wherever the page says the game runs.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '../..'), args = process.argv.slice(2), drawn = !args.includes('--no-draw'), want = args.filter(a => a !== '--no-draw'), refs = 'skills/bones/references/'
const read = f => readFileSync(join(root, f), 'utf8'), blocks = t => [...t.matchAll(/^```blood\n([\s\S]*?)^```/gm)].map(m => ({ code: m[1], before: t.slice(0, m.index).trimEnd().split('\n\n').pop() }))
let bad = 0
const check = what => {
  const r = spawnSync('tools/blood', ['check'], { cwd: root, encoding: 'utf8' }), lines = (r.stdout + r.stderr).split('\n').filter(l => /rejected|refused|error/.test(l))
  if (r.status) { bad++; console.log(`FAIL ${what}\n  ${lines.slice(0, 6).join('\n  ')}`) } else console.log(`ok   ${what}`)
}
const game = (name, run) => {
  if (want.length && !want.includes(name)) return
  const dir = join(root, 'games', 'docs_' + name); if (existsSync(dir)) throw new Error(`${dir} is in the way: look at it, then remove it`)
  try { run('docs_' + name, dir) } catch (e) { bad++; console.log(`FAIL ${name}: ${e.message}`) } finally { rmSync(dir, { recursive: true, force: true }) }
}
const make = name => execFileSync('tools/bones', ['new', name], { cwd: root, stdio: 'pipe' })
const SERVER = '[.Net, .Clock, .Env, .Stdio, .Random, .Fs, .Process, .Scheduler]'   // what `realm` needs
const DEPS = `Dep { name: "realm", caps: ${SERVER}, allow_ffi: true }, Dep { name: "agent" }, Dep { name: "app" }, Dep { name: "gfx" }, Dep { name: "geo" }, Dep { name: "stage", caps: [.Scheduler], allow_ffi: true }, Dep { name: "mat" }, Dep { name: "sky" }, Dep { name: "gi" }, Dep { name: "vfx" }, Dep { name: "town" }, Dep { name: "city" }, Dep { name: "water" }, Dep { name: "scene" }, Dep { name: "vehicle" }, Dep { name: "fluid" }, Dep { name: "mixer" }, Dep { name: "ui" }, Dep { name: "sprite" }, Dep { name: "seq" }, Dep { name: "asset" }, Dep { name: "gltf" }, Dep { name: "plans" }, Dep { name: "floorplan" }, Dep { name: "net", allow_ffi: true }, ${'phys nav anim model terrain vgeo par cast kit globe theatre'.split(' ').map(n => `Dep { name: "${n}", caps: [.Scheduler] }`).join(', ')}, ${'foliage cloth logic'.split(' ').map(n => `Dep { name: "${n}", caps: [.Scheduler], allow_ffi: true }`).join(', ')}, Dep { name: "rhi", allow_ffi: true }, Dep { name: "math", source: .Blood }`
const loose = (name, dir, code) => {   // functions without a game around them, behind a main that does nothing
  mkdirSync(dir); writeFileSync(join(dir, 'package.blood'), `Package {\n    name: "${name}"\n    entry: "${name}.main"\n    caps: ${SERVER}\n    deps: [${DEPS}]\n    ffi: Ffi { symbols: [] }\n}\n`)
  writeFileSync(join(dir, name + '.blood'), `namespace ${name}\n\n${code.join('\n')}\npub fn main() -> u8 { 0 }\n`)
}

game('new', name => { make(name); check('tools/bones new') })
game('first', (name, dir) => {
  make(name)
  const own = s => s.replaceAll('my_stars', name), file = f => join(dir, own(f)), [head, ...parts] = own(read('docs/FIRST_GAME.md')).split(/^## (?=\d\.)/m)
  for (const part of parts) {
    for (const m of part.matchAll(/\*\*Delete ((?:`[a-z_]+\.blood`(?:,| and)? ?)+)\*\*/g)) for (const [, f] of m[1].matchAll(/`([^`]+)`/g)) rmSync(file(f))
    for (const { code, before } of blocks(part)) {
      const f = before.match(/`([a-z_]+\.blood)`/g)?.pop().slice(1, -1) ?? own('my_stars.blood')
      const old = existsSync(file(f)) ? readFileSync(file(f), 'utf8') : '', piece = before.match(/\*\*Replace `(pub struct|pub fn|fn) ([\w.]+)`/)
      if (piece) {
        const at = old.indexOf(`${piece[1]} ${piece[2]}`), end = old.indexOf('\n}\n', at) + 3, doc = code.startsWith('///') ? old.lastIndexOf('\n\n', at) + 2 : at
        if (at < 0) throw new Error(`no "${piece[1]} ${piece[2]}" to replace`); writeFileSync(file(f), old.slice(0, doc) + code + old.slice(end))
      } else if (/\*\*Add above `pub fn main`/.test(before)) writeFileSync(file(f), old.replace('pub fn main', () => code + '\npub fn main'))
      else if (/\*\*Add to/.test(before)) writeFileSync(file(f), old + '\n' + code)
      else writeFileSync(file(f), code)
    }
    if (/^[1345]/.test(part)) check(`FIRST_GAME.md, step ${part.split('\n')[0]}`)
  }
})
// The first graft of docs/GRAFTS.md: made, its struct and function replaced as the page says, built and packed.
game('graft', name => {
  const dir = join(root, 'grafts', name), f = join(dir, name + '.blood'), bones = (...a) => execFileSync('tools/bones', ['graft', ...a], { cwd: root, stdio: 'pipe', encoding: 'utf8' })
  if (existsSync(dir)) throw new Error(`${dir} is in the way: look at it, then remove it`)
  try {
    bones('new', name, 'start_top'); const old = readFileSync(f, 'utf8'), at = old.indexOf('/// What the graft remembers'), end = old.indexOf('\n}\n', at) + 3
    writeFileSync(f, old.slice(0, at) + blocks(read('docs/GRAFTS.md'))[0].code + old.slice(end)); check('GRAFTS.md, the first graft'); if (!/may: heal, player, put, remove, say, sound/.test(bones('check', name))) throw new Error('it does not build')
  } finally { rmSync(dir, { recursive: true, force: true }); for (const e of ['graft', 'wasm']) rmSync(join(root, `build/grafts/${name}.${e}`), { force: true }) }
})
game('frame', (name, dir) => {
  const [pack, code] = blocks(read(refs + 'frame.md').replaceAll('beacons', name)).map(b => b.code)
  mkdirSync(dir); writeFileSync(join(dir, 'package.blood'), pack); writeFileSync(join(dir, name + '.blood'), code); check('frame.md, the whole small game')
})
game('packages', (name, dir) => { loose(name, dir, blocks(read(refs + 'packages.md')).map(b => b.code)); check('packages.md, every function') })
game('base', (name, dir) => { loose(name, dir, ['app', 'geo', 'par'].flatMap(p => blocks(read(`engine/${p}/README.md`)).map(b => b.code))); check('the READMEs of app, geo and par') })
game('blood', (name, dir) => { loose(name, dir, blocks(read(refs + 'blood.md')).map(b => b.code)); check('blood.md, the shapes') })
game('characters', (name, dir) => { loose(name, dir, blocks(read('docs/CHARACTERS.md')).map(b => b.code)); check('CHARACTERS.md, the functions') })
game('recipes', name => {   // every recipe of the guide is built and drawn once, in one picture; without a graphics card (--no-draw) it is only checked
  const all = [...read('docs/CHARACTERS.md').matchAll(/^```recipe\n([\s\S]*?)^```/gm)].map(m => m[1]), f = 'build/docs_recipes.txt'; mkdirSync(join(root, 'build'), { recursive: true })
  writeFileSync(join(root, f), all.map((r, i) => `=== r${i + 1}\n${r}`).join(''))
  const r = spawnSync('tools/bones', ['character', ...(drawn ? ['sheet', f, '--view', 'three,portrait', '--out', 'build/docs_recipes.png'] : ['check', f])], { cwd: root, encoding: 'utf8' })
  // `check` finds fault with the looks of a recipe, too; here it counts that it was built.
  if (drawn ? r.status : all.some((_, i) => !r.stdout.includes(` r${i + 1}: `))) { bad++; console.log(`FAIL CHARACTERS.md, the recipes\n  ${(r.stdout + r.stderr).trim().split('\n').slice(0, 4).join('\n  ')}`) } else console.log(`ok   CHARACTERS.md, ${all.length} recipes${drawn ? ': build/docs_recipes.png' : ', not drawn'}`)
})
game('words', () => {
  const r = spawnSync('node', ['tools/character-words.mjs', 'check'], { cwd: root, encoding: 'utf8' })
  if (r.status) { bad++; console.log(`FAIL ${(r.stdout + r.stderr).trim()}`) } else console.log('ok   CHARACTER_WORDS.md says what the engine knows')
})
// ORGANS.md: the first organ, made and changed as the page says. Each block goes below the line that the text before it names.
if (!want.length || want.includes('organ')) {
  const name = 'docs_organ', dir = join(root, 'organs', name); if (existsSync(dir)) throw new Error(`${dir} is in the way: look at it, then remove it`)
  try {
    execFileSync('tools/bones', ['organ', 'new', name], { cwd: root, stdio: 'pipe' }); let file
    for (const { code, before } of blocks(read('docs/ORGANS.md').replaceAll('rain_bell', name).replaceAll('RainBell', 'DocsOrgan'))) {
      file = before.match(/in `([\w/.]+\.blood)`/)?.[1] ?? file; const line = before.match(/below `([^`]+)`/)[1], old = read(file), at = old.indexOf(line); if (at < 0) throw new Error(`${file} has no line with "${line}"`)
      const end = old.indexOf('\n', at) + 1; writeFileSync(join(root, file), old.slice(0, end) + code + old.slice(end))
    }
    check('ORGANS.md, the first organ'); const r = spawnSync('tools/blood', ['test', 'organs/' + name], { cwd: root, encoding: 'utf8' }); if (r.status) { bad++; console.log(`FAIL ORGANS.md, its tests\n${(r.stdout + r.stderr).slice(0, 2000)}`) } else console.log('ok   ORGANS.md, its tests')
  } catch (e) { bad++; console.log(`FAIL organ: ${e.message}`) } finally { rmSync(dir, { recursive: true, force: true }) }
}
process.exit(bad ? 1 : 0)
