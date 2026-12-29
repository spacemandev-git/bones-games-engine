// The finished demos of the web site. They are a file of a release, site-demos.tar, and not in the repository; site/demo/release.txt names the release and the sum of the file.
//   node tools/site-demos.mjs make VERSION [NAME…]   builds all demos of site/demos.txt, one after the other, or only those named, packs them into build/site-demos.tar and writes release.txt.
//                                                    Commit that one, and once the release VERSION is there: gh release upload vVERSION build/site-demos.tar
//   node tools/site-demos.mjs get                    puts them into build/site-demos: what `make` left there, or from the release. tools/build-site.sh calls it.
// A browser may not read files of a release from another site, so the page never asks for them there: whoever publishes it fetches them, and visitors load them from the page's own address.
// Can the release not be reached, `get` ends with an error, nothing is published, and the page that is online stays as it is. SITE_DEMOS=ADDRESS takes the file from somewhere else.
import { createHash } from 'node:crypto'; import { execFileSync, spawnSync } from 'node:child_process'; import { gzipSync } from 'node:zlib'
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { basename, join } from 'node:path'
const DIR = 'build/site-demos', TAR = DIR + '.tar', SUM = DIR + '.sum', LOG = DIR + '.log', LOCK = 'site/demo/release.txt', REPO = 'https://github.com/spacemandev-git/bones-games-engine'
const sum = b => createHash('sha256').update(b).digest('hex'), stop = t => { console.error(t); process.exit(1) }, kb = f => Math.ceil(statSync(f).size / 1000) + ' KB'
const said = (c, ...a) => (spawnSync(c, a, { encoding: 'utf8' }).stdout ?? '').split('\n')[0].trim()
const [what, version, ...names] = process.argv.slice(2), folders = readFileSync('site/demos.txt', 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.split('|')[0].trim()), ids = folders.map(f => basename(f))

if (what === 'make') {
  if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) stop('usage: node tools/site-demos.mjs make VERSION [NAME…], VERSION being the release that will carry them, such as 0.10.0')
  for (const n of names) if (!ids.includes(n)) stop(`site/demos.txt has no ${n}, but ${ids.join(', ')}`)
  const some = names.length ? names : ids; for (const n of ids) if (!some.includes(n) && !existsSync(`${DIR}/${n}`)) stop(`${n} was never built here: node tools/site-demos.mjs get brings what the last release had, or build all`)
  // tools/bake.sh works levels out beforehand with a program that needs these libraries, and without them it only says so after the build.
  if (!existsSync('engine/plat/third_party') || !existsSync('engine/rhi/third_party')) stop('The levels cannot be baked yet: sh tools/fetch-native.sh')
  // A workspace of their own, so that nothing else of the repository has to compile.
  const ws = DIR + '-ws', out = join(process.cwd(), ws, 'out'); rmSync(ws, { recursive: true, force: true }); rmSync(LOG, { force: true }); execFileSync('sh', ['tools/small-ws.sh', ws, ...folders], { stdio: 'inherit' })
  for (const n of some) {
    const from = join(out, n), to = `${DIR}/${n}`, t = Date.now(), r = spawnSync('sh', ['tools/build-web.sh', n, from], { cwd: ws, encoding: 'utf8', maxBuffer: 1 << 28 }), text = r.stdout + r.stderr; appendFileSync(LOG, `== ${n}\n${text}`)
    if (r.status !== 0 || /^tools\/bake\.sh:/m.test(text)) stop(`${n} was not built (${LOG}):\n${text.split('\n').slice(-20).join('\n')}`)
    // The page has a player of its own (site/player.html). What browsers without WebGPU need is there once for all demos, and .wasm travels packed.
    for (const f of ['game.wasm', 'wgsl.wasm']) writeFileSync(join(from, f + '.gzip'), gzipSync(readFileSync(join(from, f)), { level: 9 }))
    mkdirSync(DIR, { recursive: true }); for (const f of ['wgsl.wasm.gzip', 'webgl.js']) renameSync(join(from, f), join(DIR, f))
    for (const f of ['game.wasm', 'wgsl.wasm', 'index.html', 'isolate.js', 'perf.js', 'perf-overlay.js']) rmSync(join(from, f), { force: true })
    rmSync(to, { recursive: true, force: true }); renameSync(from, to); console.log(`${n.padEnd(16)} ${kb(`${to}/game.wasm.gzip`)} of game, ${Math.round((Date.now() - t) / 1000)} s`)
  }
  rmSync(ws, { recursive: true, force: true }); for (const n of readdirSync(DIR)) if (statSync(`${DIR}/${n}`).isDirectory() && !ids.includes(n)) rmSync(`${DIR}/${n}`, { recursive: true })
  // With what each was made: a Clang or LLD before 23.1.8 can make wrong code.
  const made = `${DIR}/made.json`, old = existsSync(made) ? JSON.parse(readFileSync(made, 'utf8')) : {}, by = { commit: said('git', 'describe', '--always', '--dirty', '--abbrev=12', '--exclude=*'), blood: said('tools/blood', '--version'), clang: said(process.env.BLOOD_CC || 'clang', '--version'), linker: said(process.env.BONES_WASM_LD || 'wasm-ld', '--version') }
  writeFileSync(made, JSON.stringify(Object.fromEntries(ids.map(n => [n, some.includes(n) ? by : old[n]])), null, 1) + '\n')
  execFileSync('tar', ['cf', TAR, '-C', DIR, ...readdirSync(DIR).sort()], { env: { ...process.env, COPYFILE_DISABLE: '1' } })
  const s = sum(readFileSync(TAR)); writeFileSync(SUM, s); writeFileSync(LOCK, `v${version} ${s}\n`); console.log(`${TAR} (${kb(TAR)}), by ${by.clang}, ${by.linker}\nCommit ${LOCK}. When the release is there: gh release upload v${version} ${TAR}`)
} else if (what === 'get') {
  if (!existsSync(LOCK)) stop(`There is no ${LOCK}, so no release has the demos of this page yet: node tools/site-demos.mjs make VERSION. Without them: tools/build-site.sh --without-demos OUT`)
  const [tag, s] = readFileSync(LOCK, 'utf8').trim().split(' '), from = process.env.SITE_DEMOS || `${REPO}/releases/download/${tag}/site-demos.tar`
  if (existsSync(DIR) && existsSync(SUM) && readFileSync(SUM, 'utf8') === s) process.exit(0)
  if (!existsSync(TAR) || sum(readFileSync(TAR)) !== s) {
    let b, why; for (let i = 0; i < 4 && !b; i++) { if (i) await new Promise(r => setTimeout(r, 2000 * i)); try { const r = await fetch(from, { signal: AbortSignal.timeout(120000) }); if (r.ok) b = Buffer.from(await r.arrayBuffer()); else why = `${r.status} ${r.statusText}` } catch (e) { why = e.cause?.message ?? e.message } }
    if (!b) stop(`The demos did not come from ${from}: ${why}. Nothing is published, and the page that is online stays. Is the file at the release? gh release upload ${tag} ${TAR}`)
    if (sum(b) !== s) stop(`${from} is not the file that ${LOCK} means`)
    mkdirSync('build', { recursive: true }); writeFileSync(TAR, b)
  }
  rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true }); execFileSync('tar', ['xf', TAR, '-C', DIR]); writeFileSync(SUM, s); console.log(`${ids.length} demos of ${tag}`)
} else stop('usage: node tools/site-demos.mjs make VERSION [NAME…] | get')
