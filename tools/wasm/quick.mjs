// tools/build-web.sh GAME --quick. This tree is never an input of pack.sh, the site, or a delivery build.
import '../windows.mjs'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { spawn } from 'node:child_process'
import { lock, ROOT } from '../agent/core.mjs'
import { sources } from './held.mjs'
import { paint } from './evening.mjs'
import { named, twin } from '../library-files.mjs'
import { packed, stamp, version } from '../web-version.mjs'

const [g, , option] = process.argv.slice(2)
if (!/^[a-z0-9_]+$/.test(g ?? '')) throw Error('expected a game name')
// A session has previews of its own, or two that try one game write over each other's.
if (!/^[\w-]{0,40}$/.test(process.env.BONES_SESSION ?? '')) throw Error('BONES_SESSION takes letters, digits, - and _')
const dir = (process.env.BONES_SESSION ? `build/agent/${process.env.BONES_SESSION}/try/` : 'build/try/') + g, mark = dir + '.json', assets = 'games/' + g + '/assets'
const files = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]) : []
const hash = (...parts) => {
  const h = createHash('sha256')
  for (const p of parts) h.update(String(p.length) + ':').update(p)
  return h.digest('hex')
}
const digest = f => hash(readFileSync(f))
const tree = paths => hash(...paths.sort().flatMap(f => [f, digest(f)]))
const elapsed = start => Math.round(performance.now() - start) + ' ms'
const start = performance.now()
function run(cmd, args, env = {}) {
  return new Promise((ok, no) => {
    const since = performance.now()
    const p = spawn(cmd, args, { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'] })
    let said = ''
    p.stdout.on('data', d => { said += d })
    if (process.env.BONES_TIMES) p.on('close', () => console.error('+' + Math.round(since - start) + ' ms ' + [cmd, ...args].join(' ') + ' took ' + elapsed(since)))
    p.on('error', no)
    p.on('close', code => code !== 0 ? no(Error(cmd + ' failed\n' + said)) : ok(said.trim()))
  })
}
const warn = 'QUICK PREVIEW ONLY. DO NOT SHIP. For delivery run tools/build-web.sh ' + g
async function quick() {
  let old = {}
  try { old = JSON.parse(readFileSync(mark, 'utf8')) } catch {}
  const own = sources(g)
  if (!own) throw Error('no game ' + g)
  const threads = option === '--threads'
  const config = ['package.lock', 'workspace.blood', 'tools/blood', 'tools/linker.sh', 'tools/wasm/quick-ld.sh', 'tools/wasm/quick.mjs']
  const engine = files('engine').filter(f => f.endsWith('.blood'))
  if (threads) config.push('tools/build-web.sh', 'tools/wasm-ld.sh', 'tools/wasm-ld-threads.sh', ...files('tools/wasm'))
  const code = hash(tree([...config, ...engine, ...own.filter(f => f.endsWith('.blood'))]), process.env.BONES_WASM_LD ?? '', process.env.BLOOD_TOOLCHAIN ?? '')
  const wgsl = tree([...config, ...files('engine/wgsl'), ...files('games/wgsl_lab'), 'tools/wasm-ld-deep.sh', 'tools/wgsl-wasm.sh'])
  const extra = named(assets)
  const page = hash(tree([...own, ...extra, ...files('engine/rhi/web'), ...files('engine/ui/packs'), ...files('library/styles'), 'engine/ui/faces.blood', 'tools/web-fonts.mjs', 'tools/web-styles.mjs', 'tools/web-video.mjs', 'tools/library-files.mjs', 'tools/web-version.mjs']), process.env.BONES_FONTS ?? '')
  const wasm = join(dir, 'game.wasm'), translator = join(dir, 'wgsl.wasm')
  const current = Object.fromEntries(files(dir).map(f => [f, digest(f)]))
  const valid = name => current[name] && current[name] === old.outputs?.[name]
  const build = old.code !== code || !valid(wasm) || old.threads !== threads
  const translate = old.wgsl !== wgsl || !valid(translator)
  const copy = old.page !== page || old.threads !== threads || !old.outputs || Object.keys(current).length !== Object.keys(old.outputs).length || !Object.keys(current).every(valid)
  if (!build && !translate && !copy) return console.log(dir + ' unchanged (' + elapsed(start) + ')')
  rmSync(mark, { force: true })
  mkdirSync(dir, { recursive: true })
  if (copy || threads) {
    // Remove only generated files, never the caller's directory. Old recipes must disappear on rename.
    for (const f of Object.keys(current)) if (threads || f !== wasm && f !== translator) rmSync(f)
  }
  if (threads) {
    // The thread pass needs release bitcode. Ask for it explicitly, never by an inherited setting.
    await run('tools/build-web.sh', [g, dir], { BONES_BAKE: '0', BONES_THREADS: '1', BONES_COMMENTS: '1', BONES_AGENT: '1' })
  } else {
    if (copy) {
      const put = (from, to) => { mkdirSync(dirname(to), { recursive: true }); copyFileSync(from, to) }
      for (const f of files(assets)) {
        const name = relative(assets, f)
        if (['game.wasm', 'game.threads.wasm', 'wgsl.wasm'].includes(name)) throw Error(name + ' is reserved for the browser build')
        put(f, join(dir, name))
      }
      for (const f of extra) put(f, join(dir, f))
      twin(assets, dir)
      for (const f of ['webgl.js', 'perf.js', 'perf-overlay.js']) put('engine/rhi/web/' + f, join(dir, f))
      const host = readFileSync('engine/rhi/web/host.js', 'utf8').replace(/^const THREADS = true/m, 'const THREADS = false')
      writeFileSync(dir + '/host.js', packed(host, existsSync(dir + '/game.pack')))
      writeFileSync(dir + '/index.html', paint(readFileSync('engine/rhi/web/index.html', 'utf8').replace('{const THREADS=true,', '{const THREADS=false,'), join(ROOT, 'games', g)))
    }
    const compile = async () => {
      const imports = join(ROOT, dir + '.imports')
      const names = ['engine/rhi/host.blood', 'engine/plat/plat.blood'].flatMap(f => readFileSync(f, 'utf8').match(/"bones_(gpu|plat)_[a-z0-9_]+"/g).map(n => n.slice(1, -1)))
      writeFileSync(imports, [...new Set(names)].sort().join('\n') + '\n')
      const linker = await run('tools/linker.sh', [join(ROOT, 'tools/wasm/quick-ld.sh')])
      await run('tools/blood', ['build', g, '--dev', '--opt', '1', '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '-o', wasm], { BLOOD_WASM_LD: linker, BONES_IMPORTS: imports })
    }
    const shader = async () => copyFileSync(await run('tools/wgsl-wasm.sh', [], { BONES_STORE: (process.env.BONES_STORE || 'try') + '-wgsl' }), translator)
    const tasks = [build && compile(), copy && run(process.execPath, ['tools/web-fonts.mjs', g, dir], { BONES_WITHOUT: '' }), copy && run(process.execPath, ['tools/web-styles.mjs', g, dir])]
    if (translate && !process.env.BLOOD_DB) tasks.push(shader())
    const bad = (await Promise.allSettled(tasks)).find(r => r.status === 'rejected')
    if (bad) throw bad.reason
    if (translate && process.env.BLOOD_DB) await shader()
    await run(process.execPath, ['tools/web-video.mjs', dir, '--all'])
  }
  const index = join(dir, 'index.html')
  let html = readFileSync(index, 'utf8')
  if (!html.includes('QUICK PREVIEW ONLY')) html = html.replace('<title>Bones</title>', '<title>' + warn + '</title><style id="quick">body:after{content:"QUICK PREVIEW ONLY";position:fixed;top:0;right:0;z-index:99999;color:black;background:orange;padding:3px;font:12px monospace;pointer-events:none}</style>')
  if (!html.includes('QUICK PREVIEW ONLY')) throw Error('cannot label the preview page')
  writeFileSync(index, stamp(html, version(files(dir).filter(f => f !== index))))
  const outputs = Object.fromEntries(files(dir).map(f => [f, digest(f)]))
  writeFileSync(mark, JSON.stringify({ code, page, wgsl, threads, outputs }))
  console.log(dir + ' (' + elapsed(start) + ', ' + (build || threads ? 'built' : 'kept') + ' game.wasm)')
}
console.error(warn)
await lock('quick-' + dir, async () => {
  try { await quick() } catch (e) {
    for (const f of [mark, dir + '/game.wasm', dir + '/game.threads.wasm', dir + '/index.html']) rmSync(f, { force: true })
    console.error(e.message); process.exitCode = 1
  }
})
