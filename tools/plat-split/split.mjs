// node tools/plat-split/split.mjs: takes the platform (window, input, files, sound, network) out of `rhi` into a package `plat`, and what needs no graphics card out of `app` and `cast`
// into `input` and `figure`. From any state of the repository that has the two commits before it ("rhi: the C of the platform …" and "cast: what draws …").
// It moves files with git, writes nothing twice, and ends with a list of what it did not find and what is left to do by hand. This folder goes when the split is in.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'

process.chdir(join(import.meta.dirname, '../..'))
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }), read = f => readFileSync(f, 'utf8'), hand = []
const write = (f, s) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s) }
const stop = why => { console.error(why); process.exit(2) }
if (existsSync('engine/plat/package.blood')) stop('engine/plat is there already')
if (!existsSync('engine/rhi/native/bones_plat.h') || !read('engine/geo/geo.blood').includes('pub trait Crowd')) stop('the two commits before this script are missing')
if (git('status', '--porcelain', '-uno').trim()) stop('there are uncommitted changes')
/** Replaces a text (or a pattern) in one file; says so when it is not there. */
const swap = (f, ...pairs) => { let s = read(f); for (const [a, b] of pairs) { const t = typeof a === 'string' ? s.replaceAll(a, () => b) : s.replace(a, b); if (t === s) hand.push(`${f}: nothing matches ${String(a).slice(0, 110)}`); s = t } write(f, s) }
const move = (from, to) => { mkdirSync(dirname(to), { recursive: true }); git('mv', from, to) }

// 1. The C of the platform, and SDL, which is not in Git.
swap('.gitignore', ['engine/rhi/third_party/', 'engine/*/third_party/'])
for (const f of ['platform.c', 'pads.c', 'link.c', 'net.c', 'bones_plat.h']) move(`engine/rhi/native/${f}`, `engine/plat/native/${f}`)
if (existsSync('engine/rhi/third_party/sdl3') && !existsSync('engine/plat/third_party/sdl3')) { mkdirSync('engine/plat/third_party', { recursive: true }); renameSync('engine/rhi/third_party/sdl3', 'engine/plat/third_party/sdl3') }

// 2. The declarations: `Plat` and `Net` move, their old names stay in rhi as other names for them.
const host = read('engine/rhi/host.blood'), parts = host.split(/^(?=(?:\/\/\/.*\n)+pub extern service )/m), service = n => parts.find(p => p.includes(`pub extern service ${n} {`)) ?? stop(`host.blood declares no ${n}`)
const [P, N] = [service('Plat'), service('Net')]
write('engine/plat/plat.blood', `namespace plat\n\n${P.trimEnd()}\n\n${N.trimEnd()}\n`)
write('engine/rhi/host.blood', parts.filter(p => p !== P && p !== N).join('').trimEnd() + '\n')
swap('engine/rhi/host.blood', ['The same as `Plat.log`', 'The same as `plat.Plat.log`'])
const old = (n, s) => { const out = [`pub bundle ${n} = { plat.${n} }`]
  for (const m of s.matchAll(/^ {4}fn (\w+)\((.*)\)( -> [\w<>]+)? = "/gm)) { const args = m[2] ? m[2].split(/, (?=(?:mut )?\w+:)/).map(a => a.split(':')[0]).join(', ') : ''; out.push(`pub fn ${n}.${m[1]}(${m[2]})${m[3] ?? ''} needs { plat.${n} } { plat.${n}.${m[1]}(${args}) }`) }
  if (out.length - 1 !== [...s.matchAll(/^\s*fn /gm)].length) hand.push(`engine/rhi/old.blood: some calls of ${n} were not understood`)
  return out.join('\n') }
write('engine/rhi/old.blood', `namespace rhi\n\n// The platform had its place here until 0.5. It is the package \`plat\` now, and these are its old names, so that older games go on as they are:\n// \`rhi.Plat\` in \`needs\` and \`provide\` means \`plat.Plat\`. New code writes \`plat\`. A new call needs no old name.\n\n${old('Plat', P)}\n\n${old('Net', N)}\n`)

// 3. Who links what.
const MAC = ['Metal', 'QuartzCore', 'Foundation', 'CoreFoundation', 'CoreGraphics'], BOTH = ['m', 'dl', 'pthread', 'ws2_32', 'bcrypt'], PLAT = ['SDL3', 'iphlpapi']
const links = (text, mine) => text.replace(/^( +)(c_sources|include_dirs|lib_dirs|libs|frameworks): \[(.*)\]$/gm, (all, pad, key, list) => { let l = list.split(', ').map(x => x.slice(1, -1))
  if (key === 'c_sources') l = l.filter(x => (x === 'native/gpu.c') !== (mine === 'plat')); else if (key === 'frameworks') l = mine === 'plat' ? l : l.filter(x => MAC.includes(x))
  else if (key === 'libs') l = l.filter(x => BOTH.includes(x) || PLAT.includes(x) === (mine === 'plat')); else l = l.filter(x => !x.startsWith('third_party/') || x.startsWith('third_party/sdl3') === (mine === 'plat'))
  return `${pad}${key}: [${l.map(x => `"${x}"`).join(', ')}]` })
const pack = read('engine/rhi/package.blood'), ffi = pack.slice(pack.indexOf('    ffi: Ffi {')), kept = [...new Set([...read('engine/rhi/host.blood').matchAll(/"(bones_plat_\w+)"/g)].map(m => m[1]))]
write('engine/plat/package.blood', `/// \`plat\`: window, input, clock, sound output, files, saves and network of a machine, over native/*.c (SDL3) or host.js of \`rhi\` (the browser).\nPackage {\n    name: "plat"\n    src: "."\n${links(ffi, 'plat').replace(/symbols: \[.*\]/, 'symbols: ["bones_plat_*"]')}`)
write('engine/rhi/package.blood', `/// \`rhi\`: the graphics card, over native/gpu.c (wgpu-native) or web/host.js (WebGPU), which answers for \`plat\` in browsers too.\nPackage {\n    name: "rhi"\n    src: "."\n    deps: [Dep { name: "plat", allow_ffi: true }]\n${links(ffi, 'rhi').replace(/symbols: \[.*\]/, `symbols: ["bones_gpu_*", ${kept.map(s => `"${s}"`).join(', ')}]`)}`)

// 4. Files taken apart by the names of what stands in them. An item goes with the comments that touch it.
function items(text) { const lines = text.split('\n'), out = []; let i = 1, head = []
  while (i < lines.length) { const l = lines[i]
    if (l === '' || l.startsWith('//')) { if (l === '' && head.length && head.at(-1) !== '') head.push(l); else if (l || !head.length) head.push(l); i++; continue }
    const from = i; if (/[{([]\s*$/.test(l) || l.startsWith('@') && !/\}\s*$/.test(l)) { while (i < lines.length && !/^[})\]]/.test(lines[i])) i++ } i++
    const code = lines.slice(from, i), name = /(?:fn|struct|enum|const|trait|service|bundle) ([\w.]+)|^test "(.*)"/.exec(code.join('\n')); out.push({ head, code, name: name?.[1] ?? name?.[2] ?? '' }); head = [] }
  return { first: lines[0], out, rest: head } }
function part(file, wanted, to, about) { const { first, out, rest } = items(read(file)); if (!/^namespace /.test(first)) stop(`${file} does not begin with its namespace`)
  // A comment with an empty line below it stays with what follows it.
  const text = l => l.map(x => [...x.head, ...x.code].join('\n')).join('\n').replace(/^\n+/, ''), go = out.filter(x => wanted(x.name)); if (!go.length) stop(`${file} has none of what belongs into ${to}`)
  write(to, `${about ? about + '\n' : ''}${first}\n\n${text(go)}\n`); write(file, `${first}\n${[...out.filter(x => !wanted(x.name)).flatMap(x => [...x.head, ...x.code]), ...rest].join('\n').replace(/^\n*/, '\n').replace(/\n*$/, '\n')}`); return go.map(x => x.name) }
const INPUT = /^(KEY_\w+|EV_\w+|Event|Touch|Input(\.\w+)?|env|packs|log|load_now|languages)$/
part('engine/app/app.blood', n => INPUT.test(n), 'engine/input/input.blood')
for (const f of ['pads.blood', 'pads_tests.blood']) move(`engine/app/${f}`, `engine/input/${f}`)
write('engine/input/package.blood', '/// `input`: keys, mouse, fingers and gamepads, settings and the log: the part of `app` that needs no graphics card. All its names begin with `app.`\nPackage {\n    name: "input"\n    src: "."\n    deps: []\n}\n')
const STAGE = ['package.blood', 'throng.blood', 'throng_tests.blood'], recipe = read('engine/cast/package.blood'), before = readdirSync('engine/cast')
for (const f of before) if (f.endsWith('.blood') && !STAGE.includes(f)) move(`engine/cast/${f}`, `engine/figure/${f}`)
// `new` puts a character on the card. It is called by its full name, so it may live in another package than its type.
const loads = ['actor', 'creature'].map(f => { const to = `engine/cast/${f}.tmp`; const s = read(`engine/figure/${f}.blood`), about = /^(\/\/.*\n)*/.exec(s)[0]; write(`engine/figure/${f}.blood`, s.slice(about.length)); part(`engine/figure/${f}.blood`, n => /^(Actor|Being)\.new$/.test(n), to); write(`engine/figure/${f}.blood`, about + read(`engine/figure/${f}.blood`)); const t = read(to).split('\n').slice(2).join('\n').trimEnd(); execFileSync('rm', [to]); return t })
write('engine/cast/stage.blood', `/// Characters of \`figure\` on the graphics card. All else they can do needs none.\nnamespace cast\n\n${loads.join('\n')}\n`)
write('engine/figure/package.blood', recipe.replace(/^\/\/\/.*\n/, '/// `figure`: characters from text recipes, on the skeleton of `anim`: everything of `cast` that needs no graphics card. All its names begin with `cast.`\n').replace('name: "cast"', 'name: "figure"'))
write('engine/cast/package.blood', recipe.replace(/^\/\/\/.*\n/, '/// `cast`: finished characters from text recipes, on the graphics card, one by one or as a crowd. What they are made of is in `figure`.\n').replace('deps: [', 'deps: [Dep { name: "figure", caps: [.Scheduler] }, ').replace(/\n +test_caps: \[.*\]/, /Stdio/.test(read('engine/cast/throng_tests.blood')) ? '$&' : ''))
for (const p of ['plat', 'input', 'figure']) write(`engine/${p}/README.md`, read(join(import.meta.dirname, `${p}.md`)))
git('add', '-A', 'engine')

// 5. The new names everywhere. The change log and the finished demos of the page keep what they say.
const all = git('ls-files', '-co', '--exclude-standard').trim().split('\n').filter(f => existsSync(f) && !/^(CHANGELOG\.md|site\/demo\/|tools\/plat-split\/|engine\/plat\/README|engine\/rhi\/old\.blood|package-lock)/.test(f) && /\.(blood|md|mjs|js|c|h|sh|html|txt|py|yml)$/.test(f))
const moved = new Map([...readdirSync('engine/figure').filter(f => f.endsWith('.blood') && f !== 'package.blood').map(f => [`engine/cast/${f}`, `engine/figure/${f}`]), ['engine/app/pads.blood', 'engine/input/pads.blood']])
for (const f of all) { const s = read(f); let t = s.replace(/\brhi\.(Plat|Net)\b/g, 'plat.$1').replace(/engine\/rhi\/native\/(platform|pads|link|net)\.c/g, 'engine/plat/native/$1.c').replace(/engine\/rhi\/third_party\/sdl3/g, 'engine/plat/third_party/sdl3').replace(/engine\/(cast|app)\/\w+\.blood/g, m => moved.get(m) ?? m)
  // Outside a package a line of dependencies stands in a text: a guide, a template.
  if (!f.endsWith('package.blood') && /\bplat\.(Plat|Net)\b/.test(t) || f === 'tools/test/docs.mjs') t = t.replace(/(?<!`)Dep \{ name: "rhi", allow_ffi: true \}/g, 'Dep { name: "plat", allow_ffi: true }, $&')
  if (/^engine\/(?!rhi\/)/.test(f) && f.endsWith('.blood')) t = t.replace(/\brhi\.i32_bits\(/g, 'std.i32.cast_unsigned(').replace(/`rhi\.i32_bits`/g, '`std.i32.cast_unsigned`')
  if (t !== s) write(f, t) }

// 6. What each package uses is what it depends on.
const code = d => { let s = ''; const walk = at => { for (const e of readdirSync(at, { withFileTypes: true })) { const p = join(at, e.name); if (e.isDirectory()) { if (!/^(third_party|assets|node_modules|build|native|web)$/.test(e.name) && !existsSync(join(p, 'package.blood'))) walk(p) } else if (e.name.endsWith('.blood') && e.name !== 'package.blood') s += read(p).replace(/"""[^]*?"""/g, '""').replace(/"(?:[^"\\\n]|\\.)*"/g, m => m.includes('${') ? m : '""').replace(/(^|\s)\/\/.*$/gm, '') + '\n' } }; walk(d); return s }
const packs = all.concat(git('ls-files', '-o', '--exclude-standard').trim().split('\n')).filter((f, i, l) => basename(f) === 'package.blood' && existsSync(f) && l.indexOf(f) === i).map(dirname), nameOf = d => /name:\s*"([^"]+)"/.exec(read(join(d, 'package.blood')))[1]
const drop = (s, n) => s.replace(new RegExp(`Dep \\{ name: "${n}"[^}]*\\}(, | (?=Dep)|(?=\\n))?`, 'g'), '').replace(/,(\s*\])/g, '$1').replace(/\} +\]/g, '}]').replace(/, *(\n *Dep)/g, '$1').replace(/\n[ ]*(?=\n)/g, '')
const DEP = { plat: 'Dep { name: "plat", allow_ffi: true }', input: 'Dep { name: "input" }', figure: 'Dep { name: "figure", caps: [.Scheduler] }' }
const put = (s, n, at) => new RegExp(`name: "${n}"`).test(s.slice(s.indexOf('deps:'))) ? s : s.includes(`Dep { name: "${at}"`) ? s.replace(`Dep { name: "${at}"`, `${DEP[n]}, Dep { name: "${at}"`) : /deps: \[\s*\]/.test(s) ? s.replace(/deps: \[\s*\]/, `deps: [${DEP[n]}]`) : /deps: \[/.test(s) ? s.replace('deps: [', `deps: [${DEP[n]}, `) : s.replace(/(name: "[^"]+"\n)/, `$1    deps: [${DEP[n]}]\n`)
const top = p => new Set([...code(p).matchAll(/^\s*(?:@[^\n]*?\) ?)*(?:pub |priv )?(?:linear )?(?:fn|struct|enum|const|trait|type|service|bundle)(?:<[^>]*>)? (\w+(?:\.new)?)/gm)].map(m => m[1])), inner = { app: ['input', top('engine/input')], cast: ['figure', top('engine/figure')] }, outer = { app: top('engine/app'), cast: new Set(['Throng', 'Passer', 'Actor.new', 'Being.new']) }
const deps = d => [...read(join(d, 'package.blood')).matchAll(/Dep \{[^}]*?name:\s*"([^"]+)"/g)].map(m => m[1]), home = new Map(packs.map(d => [nameOf(d), d])), reach = (d, n, seen = new Set()) => deps(d).some(x => x === n || home.has(x) && !seen.has(x) && (seen.add(x), reach(home.get(x), n, seen)))
const freed = []
for (const d of packs) { const f = join(d, 'package.blood'), name = nameOf(d); if (['rhi', 'plat'].includes(name)) continue; let s = read(f); const c = code(d), uses = n => new RegExp(`(?<![\\w."])${n}\\.[A-Za-z]`).test(c)
  if (/\bplat\.(Plat|Net)\b/.test(c)) s = put(s, 'plat', 'rhi')
  if (/^engine\//.test(d)) for (const [out, [inn, names]] of Object.entries(inner)) { if (name === out || name === inn || !s.includes(`name: "${out}"`)) continue
    const used = [...c.matchAll(new RegExp(`(?<![\\w."])${out}\\.(\\w+(?:\\.new)?)`, 'g'))].map(m => /^(Actor|Being)\.new$/.test(m[1]) ? m[1] : m[1].split('.')[0]); if (used.length && used.every(u => names.has(u) && !(outer[out].has(u) && !names.has(u)))) { s = drop(put(s, inn, out), out); freed.push(`${name}: ${inn} instead of ${out}`) } }
  write(f, s)
  if (s.includes('name: "rhi"') && !uses('rhi')) { const without = drop(s, 'rhi'); write(f, without); if (/\bplat\.(Plat|Net)\b/.test(c) || !/^engine\//.test(d) && reach(d, 'rhi')) { if (/\bplat\./.test(c)) freed.push(`${name}: no rhi`); else write(f, s) } else { if (!/^engine\//.test(d)) write(f, put(without, 'plat', 'math')); freed.push(`${name}: no rhi`) } }
  if (['cast', 'figure', 'input', 'app'].includes(name)) { let t = read(f); for (const x of deps(d)) if (!uses(x) && !['figure', 'input'].includes(x)) t = drop(t, x); write(f, t) } }
{ const f = 'engine/input/package.blood'; let s = read(f); if (/\bmath\./.test(code('engine/input'))) s = s.replace(/\](\n\})/, ', Dep { name: "math", source: .Blood }]$1'); write(f, s); const a = 'engine/app/package.blood'; write(a, put(read(a), 'input', 'plat')) }

// 7. The tools.
swap('.github/workflows/check.yml', ['          path: engine/rhi/third_party\n', '          path: |\n            engine/plat/third_party\n            engine/rhi/third_party\n'])
swap('tools/build-web.sh', ['engine/rhi/host.blood | tr', 'engine/rhi/host.blood engine/plat/plat.blood | tr'], ["grep -oE '\"bones_", "grep -ohE '\"bones_"], ["tr -d '\"' | sort >", "tr -d '\"' | sort -u >"])
swap('tools/worktree.sh', ['$c engine/rhi/third_party "$w/engine/rhi/third_party";', 'for p in plat rhi; do $c "engine/$p/third_party" "$w/engine/$p/third_party"; done;'])
swap('tools/test-all.sh', ['mkdir -p "$d/.blood" "$d/engine/rhi"', 'mkdir -p "$d/.blood" "$d/engine/plat" "$d/engine/rhi"'], ['$c engine/rhi/third_party "$d/engine/rhi/third_party"', '$c engine/plat/third_party "$d/engine/plat/third_party" && $c engine/rhi/third_party "$d/engine/rhi/third_party"'])
swap('tools/pack.sh', [/lib=engine\/rhi\/third_party; for f in "wgpu\/\$d" "sdl3\/\$d" (\$\(.*?echo )sysroot\); do \[ -d "\$lib\/\$f" \] \|\| miss "\$lib\/\$f /, 'for f in "rhi/third_party/wgpu/$d" "plat/third_party/sdl3/$d" $1rhi/third_party/sysroot); do [ -d "engine/$f" ] || miss "engine/$f '])
swap('tools/test-host.sh', ['drives engine/rhi/native/*.c with', 'drives the C of engine/rhi and engine/plat with'], ['n=engine/rhi/native;', 'n=engine/rhi/native p=engine/plat/native;'], ['t=engine/rhi/third_party', 't=engine/rhi/third_party s=engine/plat/third_party'], ['-I$t/sdl3', '-I$p -I$s/sdl3'], ['$n/platform.c $n/pads.c $n/link.c', '$p/platform.c $p/pads.c $p/link.c'], ['-L$t/sdl3', '-L$s/sdl3'])
swap('tools/soak.sh', ['the C under engine/rhi/native built', 'the C of engine/rhi and engine/plat built'], ['whose `rhi` links nothing', 'whose `rhi` and `plat` link nothing'], ['t=$S/engine/rhi/third_party d=', 'p=$S/engine/plat/native t=$S/engine/rhi/third_party s=$S/engine/plat/third_party d='], ['-I"$t/sdl3', '-I"$p" -I"$s/sdl3'], [/"\$n"\/\{gpu,platform,(pads,)?link,net,test\/soak_main\}\.c/, '"$n"/{gpu,test/soak_main}.c "$p"/{platform,pads,link,net}.c'], ['-L"$t/sdl3', '-L"$s/sdl3'],
  [/ {4}e\(c\+"\/engine\/rhi\/package\.blood",(.*?)\); for/, '    for(const p of ["rhi","plat"]) e(`${c}/engine/${p}/package.blood`,$1); for'])
swap('tools/fetch-native.sh', ['builds pinned SDL3 as static libraries under engine/rhi/third_party.', 'builds pinned SDL3 as static libraries under third_party of engine/rhi and engine/plat.\n#   A checkout from before 0.5 has SDL3 under engine/rhi: then this only moves it, unless something is missing for the system asked for.'], [/\ncd "\$\(dirname "\$0"\)\/\.\.\/engine\/rhi\/third_party" 2>\/dev\/null \|\| .*\n/, '\ncd "$(dirname "$0")/../engine"; mkdir -p rhi/third_party plat/third_party; sdl=$PWD/plat/third_party/sdl3; cd rhi/third_party\nif [ -d sdl3 ] && [ ! -d "$sdl" ]; then mv sdl3 "$sdl"; echo "SDL3 moved to engine/plat/third_party."\n  case "${1:-$(uname -s)}" in windows) d=windows ;; Darwin) d=macos-arm64 ;; *) d=linux ;; esac\n  if [ -d "$sdl/$d" ] && [ -d "wgpu/$d" ]; then echo "Everything is ready; run this again to fetch it all anew."; exit; fi; fi\n'],
  ['rm -rf sdl3/windows; mkdir -p sdl3/windows/lib;', 'rm -rf "$sdl/windows"; mkdir -p "$sdl/windows/lib";'], ['/include" sdl3/windows/;', '/include" "$sdl/windows/";'], ['SDL3.lib" sdl3/windows/lib/', 'SDL3.lib" "$sdl/windows/lib/"'], ['="$PWD/sdl3/$d"', '="$sdl/$d"'], ['ready in third_party/sdl3', 'ready in engine/plat/third_party/sdl3'], ['ready in third_party/wgpu', 'ready in engine/rhi/third_party/wgpu'])
swap('tools/test.mjs', [/\{ \[ ! -d engine\/rhi\/third_party \].*?\$d\/engine\/rhi\/; \}/, 'for p in plat rhi; do [ ! -d engine/$p/third_party ] || cp -cR engine/$p/third_party $d/engine/$p/ 2>/dev/null || cp -Rl engine/$p/third_party $d/engine/$p/; done'], [/(run: \['tools\/test\/net\.sh'\], of: \[)'engine\/rhi'/, "$1'engine/plat'"], ["'engine/app', 'engine/rhi'", "'engine/app', 'engine/input', 'engine/plat', 'engine/rhi'"], ["['tools/test-host.sh'], of: ['engine/rhi'", "['tools/test-host.sh'], of: ['engine/plat', 'engine/rhi'"], ["['node', 'tools/test-web-host.mjs'], of: ['engine/rhi'", "['node', 'tools/test-web-host.mjs'], of: ['engine/plat', 'engine/rhi'"],
  // Names begin with their namespace, which two packages may share.
  ["mine = new Set(some.map(p => p.name)), asked", "home = new Map([...pkgs.values()].flatMap(p => p.tests.map(t => [t, p.name]))), mine = new Set(some.map(p => p.name)), asked"], ["mine.has(n.split('.')[0])", "mine.has(home.get(n) ?? n.split('.')[0])"])
// An organ of somebody else may use either name, so the shop looks for both.
swap('tools/organs/manifest.blood', ['"rhi.Host", "plat.Plat", "plat.Net",', '"rhi.Host", "plat.Plat", "plat.Net", "rhi.Plat", "rhi.Net",'])
swap('tools/organs/open_tests.blood', [/^( +)(let open = foe\(.*)$/m, (all, pad) => `${all}\n${pad}for name in ["rhi.Plat", "rhi.Net"] { assert foe(".Scheduler", [("more.blood", "namespace foe\\npub fn save(t: str) needs { $name } { app.store(t) }\\n")], "")?.0.contains("it HAS functions that ask for") }`])
swap('tools/recipes.mjs', ['|phys|puppet|', '|phys|plat|puppet|'])
swap('tools/agent/script.mjs', ['as in engine/app', 'as in engine/input'])
swap('engine/plat/native/platform.c', ['see file_fence in host.blood', 'see file_fence in plat.blood'])
swap('engine/rhi/web/host.js', ['see file_fence in host.blood', 'see file_fence in plat/plat.blood']); swap('engine/rhi/web/perf.js', ['`mark` in rhi/host.blood', '`mark` in plat/plat.blood'])

// 8. The documents.
const count = readdirSync('engine').filter(d => existsSync(`engine/${d}/package.blood`)).length
swap('README.md', [/^\d+ packages under `engine\/`/m, `${count} packages under \`engine/\``], ['`rhi` graphics card and platform · `app` window, loop, input', '`rhi` graphics card · `plat` window, input, files, sound, network · `app` main loop · `input` keys, fingers, pads'], ['`anim` `cast` |', '`anim` `cast` `figure` |'], ['**[rhi](engine/rhi/README.md)**: graphics card and platform.', '**[rhi](engine/rhi/README.md)**: graphics card. **[plat](engine/plat/README.md)**: window, files, sound and network of the machine. **[input](engine/input/README.md)**: keys, fingers and pads without a window.'], [/(^- \*\*\[cast\]\(engine\/cast\/README\.md\)\*\*.*)$/m, '$1 **[figure](engine/figure/README.md)** is all of it that needs no graphics card.'])
swap('docs/ARCHITECTURE.md', ['engine/app         window, main loop, input, assets, capture\n', 'engine/app         main loop, quality, capture\nengine/input       keys, mouse, fingers, gamepads, settings, log; its names begin with `app.`\n'], ['engine/rhi         typed GPU API over one host ABI\n  native/*.c       ABI over wgpu-native and SDL3\n', 'engine/plat        window, events, sound output, files, saves, clock, network; the host ABI of the platform\n  native/*.c       this ABI over SDL3 and sockets\nengine/rhi         typed GPU API over the host ABI of the graphics card; uses plat, never the other way\n  native/gpu.c     this ABI over wgpu-native\n'], ['the same ABI over WebGPU and the DOM', 'both ABIs over WebGPU and the DOM'])
swap('AGENTS.md', ['use `rhi.i32_bits` for `i32`', '`std.i32.cast_unsigned(x)` for `i32`'], ['`rhi` always as `Dep { name: "rhi", allow_ffi: true }`.', '`rhi` and `plat` always with `allow_ffi: true`.'], ['Touch shared packages (`rhi`, `app`,', 'Touch shared packages (`plat`, `rhi`, `app`, `input`,'], ['Tests of the C and JavaScript hosts under `rhi`', 'Tests of the C and JavaScript hosts under `rhi` and `plat`'],
  ['\n- Tests that use the GPU are refused', '\n- A package that draws nothing names neither `rhi` nor `gfx`, nor what uses them: every change to the graphics would run its tests. `plat` has files, sound and network; `input` and `figure` are `app` and `cast` without a graphics card, under the same names.\n- Tests that use the GPU are refused'])
swap('skills/bones/references/packages.md', [/^(\| )`rhi`( \| )`Dep \{ name: "rhi", allow_ffi: true \}`( \|)$/m, '$1`rhi`, `plat`$2`Dep { name: "rhi", allow_ffi: true }, Dep { name: "plat", allow_ffi: true }`$3'])
swap('engine/realm/INSIDE.md', ['Today `realm` depends on `rhi` for it, so a server links the graphics frameworks on macOS, and a client that uses', 'Today a client that uses'])
swap('docs/GUIDES.md', ['## browser\npackages: rhi\n', '## browser\npackages: rhi, plat\n'])
swap('tools/agent/build.mjs', ['`needs { plat.Plat }` (window, files, audio)', '`needs { plat.Plat }` (window, files, audio; the package `plat`)'])
swap('engine/cast/README.md', ['test --release engine/cast', 'test --release engine/figure'], ['# cast\n', '# cast\n\n*The code is in two packages: [figure](../figure/README.md) has all that needs no graphics card, `cast` puts it there. A game depends on `cast`, and all names begin with `cast.`*\n'])
swap('engine/app/README.md', ['over [`rhi`](../rhi/README.md).', 'over [`plat`](../plat/README.md). Keys, fingers and pads are in [`input`](../input/README.md), which comes with it.'])
{ const f = 'engine/rhi/README.md', s = read(f), g = /^## Gamepads\n[^]*?(?=^## )/m.exec(s)?.[0]; if (!g) hand.push(`${f}: no part about gamepads`); else { write(f, s.replace(g, '')); write('engine/plat/README.md', read('engine/plat/README.md').trimEnd() + '\n\n' + g.trimEnd() + '\n') } }
swap('engine/rhi/README.md', [/^# rhi: the host layer\n\nThe only package that talks to a machine: .*\n/m, '# rhi: the graphics card\n\nThe only package that talks to a graphics card. Games use it through `gfx`. Window, input, sound, files and sockets are in [plat](../plat/README.md), and `rhi.Plat` and `rhi.Net` are older names for what is there.\n'], ['`native/*.c` answers them with wgpu-native and SDL3, `web/host.js` with WebGPU and the browser;', '`native/gpu.c` answers them with wgpu-native, `web/host.js` with WebGPU, and there for `plat` too;'])
swap('tools/character-words.mjs', ['the tables of engine/cast', 'the tables of engine/figure']); swap('tools/agent/character.mjs', ['the tables in \\`engine/cast\\`', 'the tables in \\`engine/figure\\`'])
// The page has a bone for every package.
{ const f = 'site/index.html', bone = (html, after, name, says) => { const li = new RegExp(`^ *<li (?:(?!\\n).)*?<h4><a [^>]*>${after}</a></h4>.*\\n`, 'm').exec(html)?.[0]; if (!li) { hand.push(`${f}: no bone called ${after}`); return html }
    const made = li.replace(/engine\/\w+(\/README\.md)?"/, `engine/${name}/README.md"`).replace(/tree\/main\/engine/, 'blob/main/engine').replace(`>${after}</a>`, `>${name}</a>`).replace(/<p>.*<\/p>/, `<p>${says}</p>`), at = html.indexOf(li), from = html.lastIndexOf('<section', at), to = html.indexOf('</section>', at); let n = 0
    const part = (html.slice(from, at) + li + made + html.slice(at + li.length, to)).replace(/--i:\d+/g, () => `--i:${n++}`).replace(/(<h3[^>]*>[^<]*<span>)\d+/, (_, a) => a + n); return html.slice(0, from) + part + html.slice(to) }
  let h = read(f); h = bone(h, 'rhi', 'plat', 'Window, files, sound and network of a machine.'); h = bone(h, 'app', 'input', 'Keys, fingers and pads, by name.'); h = bone(h, 'cast', 'figure', 'The same characters without a graphics card.')
  write(f, h.replace('The only one that talks to graphics card and browser.', 'The only one that talks to the graphics card.').replace('The window, the clock, keys, mouse and touch.', 'The main loop, the clock and the quality.')) }
// The newest part of the change log.
{ const f = 'CHANGELOG.md'; let s = read(f); const from = s.indexOf('## [Unreleased]'), to = s.indexOf('\n## [', from + 5); let u = s.slice(from, to < 0 ? s.length : to)
  const say = (h, l) => { u = u.includes(`### ${h}\n`) ? u.replace(`### ${h}\n`, () => `### ${h}\n${l}\n`) : u.trimEnd() + `\n\n### ${h}\n${l}\n` }
  say('Added', '- `plat`: window, input, files, saves, sound output, clock and network have a package of their own, `rhi` is the graphics card alone. **Your game stays as it is**: `rhi.Plat` and `rhi.Net` still work. In new code write `plat.Plat` and `plat.Net`, with `Dep { name: "plat", allow_ffi: true }`.\n- `input` and `figure`: what `app` and `cast` have that needs no graphics card, under the same names, for packages that draw nothing. `geo.Crowd` is what draws a character: your own renderer can be one.')
  say('Changed', '- **Your checkout of Bones needs one command**, `sh tools/fetch-native.sh`: SDL3 now lies under `engine/plat/third_party`. If you have it already, this only moves it.\n- `cast.Actor.repaint` no longer asks for `rhi.Host`; the new colours come with the `upload` of the batch in the same frame.\n- Servers and tools that need `net`, `realm` or `mixer` but no picture link neither the graphics library nor, on macOS, its frameworks: `market_server` is 2.2 MB instead of 2.7 on Linux.')
  write(f, s.slice(0, from) + u.trimEnd() + '\n' + (to < 0 ? '' : s.slice(to))) }
try { execFileSync('node', ['tools/recipes.mjs'], { stdio: 'ignore' }) } catch { hand.push('docs/RECIPES.md: run node tools/recipes.mjs') }
git('add', '-A', '--', '.', ':!tools/plat-split')

if (git('ls-files', 'engine/*/third_party').trim()) stop('something of third_party got into Git: see .gitignore')
console.log(`moved. Packages that lost a tie:\n  ${freed.join('\n  ')}`)
console.log(hand.length ? `\nBY HAND:\n  ${hand.join('\n  ')}` : '\nnothing left to do by hand')
console.log('\nnow: tools/blood pkg lock; tools/blood check; node tools/character-words.mjs; git rm -r tools/plat-split; tools/test.sh; commit')
process.exit(hand.length ? 1 : 0)
