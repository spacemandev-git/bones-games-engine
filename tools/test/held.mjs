// node tools/test/held.mjs: what decides, without building anything, what a browser build leaves out: what keeps parts of the engine out of a game (tools/wasm/held.mjs), tried on small games of its own,
// what takes the comments out of shaders and page scripts (tools/wasm/lean.mjs), and which drawn looks come along (tools/web-styles.mjs). tools/test/size.mjs builds.
import { readdirSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, statSync, rmSync } from 'node:fs'; import { execFileSync, spawn, spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'
import { PARTS, named, sources } from '../wasm/held.mjs'; import { shader, lean, seeks, page, SCRIPTS } from '../wasm/lean.mjs'; import * as art from '../web-styles.mjs'; import { packed } from '../web-version.mjs'
/** Thousands of bytes of game.wasm in 0.6.0, as it was released; the three flat games after the 0.8 cut to shaders. */
const bad = [], fail = s => { bad.push(s); console.error(`held: ${s}`) }

const home = mkdtempSync(join(tmpdir(), 'bones-size-'))
try {
  const game = (name, files, deps = '') => { for (const [f, text] of Object.entries({ 'package.blood': `Package { name: "${name}", deps: [${deps}] }`, ...files })) { const p = join(home, 'games', name, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text) } }
  const expect = (name, want) => { const got = Object.keys(PARTS).filter(p => named(name, home)[p]).join(' '); if (got !== want) fail(`held.mjs keeps "${got}" for ${name}, not "${want}"`) }
  game('bare', { 'bare.blood': '// a building, npc, x.glb in a comment\nfn main() {}', 'bare_tests.blood': 'let s = "vehicle name=truck"' })
  expect('bare', '')
  game('driven', { 'main.blood': 'plat.Plat.link_recv(0, mut line)' })
  expect('driven', 'link')
  game('level', { 'assets/a.scene': 'entity a\n  building kind=house\n  npc who=smith-1\n', 'assets/bell.WAV': '' })
  expect('level', 'houses people facets sounds making dressing')
  game('sparks', { 'main.blood': 'k.effect("hit", "sparks")' }); expect('sparks', 'effects'); game('smoke', { 'assets/a.scene': 'entity a\n  effect name=smoke\n' }); expect('smoke', 'making effects'); game('taught', { 'main.blood': 'k.add_effect("hit", e) // k.effect(' }); expect('taught', '')
  for (const [i, [code, parts]] of [['k.effect("hit", "small burst of golden sparks")', 'effects'], ['k.effect("hit", "the boss lands")', 'effects senses'], ['k.effect("hit", "hit_impact")', 'effects senses'], ['k.effect("hit", "electric sparks")', 'effects senses'], ['k.effect("hit", words)', 'effects senses'], ['world.effect(HIT)', 'effects'], ['let s = "effect name=hit file=a.vfx"', 'effects'], ['let s = "effect name=dust say=\\"puff of dust\\" play=no"', 'effects'], ['let s = "effect name=dust say=\\"the boss lands\\""', 'effects senses']].entries()) { game(`told${i}`, { 'main.blood': code }); expect(`told${i}`, parts) }
  game('code', { 'main.blood': 'let s = "entity b\\n  vehicle name=truck"; let m = "tower.glb"; let h = town.House { kind: "castle", ruined: 0.5 }' })
  expect('code', 'castles ruined wheels models reliefs squeezed png jpeg webp making')
  game('parts', { 'main.blood': '' }, 'Dep { name: "code" }'); expect('parts', 'castles ruined wheels models reliefs squeezed png jpeg webp making')
  // Things to wear: by the call or by their list, whose files come as ready things and bring no reader but that of their pictures. `Frame.equip()` is something else.
  game('clad', { 'main.blood': 'let back = g.hero.equip(mut g.k, "hat")', 'assets/gear.txt': 'hat = helmet\naxe slot=main hand = file axe.txt size=2\n' }); expect('clad', 'gear forged'); game('horned', { 'main.blood': 'h.wear(mut k, line)', 'assets/gear.txt': 'hat slot=head = file horned.glb\n', 'assets/horned.glb': '' }); expect('horned', 'gear forged'); game('forged', { 'main.blood': 'k.gear = logic.Gear.read("axe slot=main hand = file axe.txt\\nhat slot=head = file horned.glb")', 'assets/horned.glb': '' }); expect('forged', 'models making gear forged crafted'); game('frame', { 'main.blood': 'f.equip()' }); expect('frame', '')
  game('dressed', { 'main.blood': 'let line = g.hero.worn()' }); expect('dressed', ''); game('folder', { 'package.blood': 'Package { name: "inside" }', 'main.blood': 'let s = "npc"' }); game('named', { 'main.blood': '' }, 'Dep { name: "inside" }'); expect('named', 'people dressing')
  // Windows writes \ between folders. Listed so, on every machine, a game keeps the same parts, among them the art style that a recipe names.
  game('windows', { 'assets/a.scene': 'entity a\n  model file=pine.txt\n', 'assets/pine.txt': 'model pine\nstyle art=low-poly\na: box 1\n', 'assets/bell.wav': '', 'assets/gear.txt': 'hat = file hat.txt\n', 'assets/grafts/list.txt': '', 'windows_tests.blood': 'let s = "vehicle name=truck"' })
  { const keeps = list => Object.keys(PARTS).filter(p => named('windows', home, list)[p]).join(' '), there = keeps(), back = keeps((g, b) => sources(g, b).map(f => f.replaceAll('/', '\\'))); if (back !== there || !/\bstyles\b/.test(back) || !/\bforged\b/.test(back)) fail(`held.mjs keeps "${back}" for a game listed with \\, and "${there}" with /`) }
  game('sport', { 'contest.blood': 'let s = "vehicle name=truck"', 'tests.blood': 'let s = "npc"' }); expect('sport', 'wheels')
  // What draws scenes is compiled at the start unless no file opens one: each way to open one has to count.
  game('tiles', { 'main.blood': 'fn show(n: u32) {}\nif k.app.frame > 2 { k.show_flat(mut c) }' }); expect('tiles', '')
  for (const [i, way] of ['let clouds = k.air[0]', 'k.show()', 'kit.Kit.show(mut k)', 'let c = k.open_view(v)', 'let c = k.open_scene()', 'land.show(mut k)', 'let f = k.frame', 'gfx.Frame.new()'].entries()) { game(`scene${i}`, { 'main.blood': way }); expect(`scene${i}`, 'scenes') }
  for (const [g, has] of [['start_tiles', false], ['show_sprites', false], ['start_side', true], ['start_top', true], ['show_worlds', true]]) if (!!named(g).scenes !== has) fail(`held.mjs ${has ? 'takes' : 'does not take'} ${g} for a 2D game: ${named(g).scenes}`)
  // A screen from a file is no scene, and brings what is written in only when it has such a place.
  game('screen', { 'assets/bag.ui': 'window "Bag"\n  // field name\n  text "field"\n', 'main.blood': 'g.screens.show(mut g.k, "bag", g.bag)' }); expect('screen', '')
  game('ask', { 'assets/ask.ui': 'window "Who?"\n  field name\n' }); expect('ask', 'ui_fields')
  game('play', { 'assets/play.ui': 'abilities skills action={act}\nwheel tools "{name}" action=tools\nmark over=door\n  prompt use "Open"\n' }); expect('play', 'signs ui_abilities ui_wheels')
  game('unplayed', { 'assets/a.ui': 'top\n  text "wheel tools"\n  row wheel\n    text "mark"\n', 'main.blood': 'mark = 2\nwheel.turn()\nmark.add(wheel)' }); expect('unplayed', '')
  game('told', { 'main.blood': 'kit.KitDesc { title: "A", tells: TELLS }' }); expect('told', 'tells'); game('calls', { 'main.blood': 'g.k.tell.count("coins")' }); expect('calls', 'tells')
  game('untold', { 'main.blood': '// tells: what it says\nlet t = k.telling\nstory.tell("who")' }); expect('untold', '')
  expect('elsewhere', Object.keys(PARTS).join(' '))
  game('mods', { 'assets/grafts/list.txt': '' }); expect('mods', Object.keys(PARTS).filter(p => p !== 'serif' && p !== 'heavy' && p !== 'senses' && p !== 'space' && p !== 'link' && p !== 'tuning' && p !== 'takes' && !['hits', 'streams', 'signs', 'ui_abilities', 'ui_wheels', 'tells', 'reliefs', 'squeezed', 'gear', 'forged', 'crafted'].includes(p)).join(' '))
  game('mods2', { 'assets/grafts/list.txt': '', 'main.blood': 'h.learn_file(mut k, "dance", f, kit.Take {})' }); expect('mods2', Object.keys(PARTS).filter(p => p !== 'serif' && p !== 'heavy' && p !== 'senses' && p !== 'space' && p !== 'link' && p !== 'tuning' && !['hits', 'streams', 'signs', 'ui_abilities', 'ui_wheels', 'tells', 'reliefs', 'squeezed', 'gear', 'forged', 'crafted'].includes(p)).join(' '))
  // A mod brings no equipment to a game that has none. Where there is some, it may bring more, from any file.
  const three = g => ['gear', 'forged', 'crafted'].filter(p => named(g, home)[p]).join(' ')
  for (const [g, more, has] of [['bare', {}, ''], ['armed', { 'assets/gear.txt': 'hat = helmet\n' }, 'gear forged crafted'], ['handed', { 'main.blood': 'g.hero.wear(mut g.k, line)' }, 'gear forged crafted'], ['themed', { 'main.blood': 'u.wear("Parchment")' }, '']]) { game(g, { 'assets/grafts/list.txt': '', ...more }); if (three(g) !== has) fail(`held.mjs: a game with mods, ${g}, holds "${three(g)}" and not "${has}"`) }
  game('felt', { 'main.blood': 'let _ = k.hit("light", kit.Hit { pos })' }); expect('felt', 'hits'); game('unfelt', { 'main.blood': 'let h = Hit { pos }\nw.hit(h)' }); expect('unfelt', '')
  // Letters come as files when they are drawn after all; these are the ways to have them in the game from the start.
  for (const [i, [code, parts]] of [['font: ui.BOLD, size: 3.0', ''], ['font: 1', ''], ['font: ui.SERIF', 'serif'], ['let d = draw.pictures(text, "")?', 'serif heavy'], ['draw.paint_in(r, s, c)', 'serif heavy'], ['g.draw.paint(1)', ''], ['theme: "Parchment"', 'serif'], ['theme: "Redline"', 'heavy'], ['letters: "Parchment"', ''], ['font: 2', 'heavy'], ['font: pick(k)', 'serif heavy'], ['ui.themes()', 'serif heavy'],
    ['let s = "a\\n  plants kinds=oak spacing=7"', 'woods'], ['t.push("  plants say=\\"birch forest\\"")', 'woods'], ['t.push("  plants $args")', 'woods'], ['let l = scene.Line { word: "plants" }', 'woods'], ['let r = worlds.Rules { plants: [worlds.Plant {}] }\nlet plants = grow()\nfor p in s.plants { n += plants.len() }\nput(plants, 3)\nlet g = root.of("plants", 1)', ''],
    ['let c = style.Choice {}', 'styles'], ['style.gather(t)', 'styles'], ['model.build(r) // art=x', ''], ['let m = k.model(r, "")', 'making'], ['g.k.models.ask(mut b, mut s, m)', 'making'], ['let t = Track.build(mut k)\nfn Track.build(mut k: kit.Kit) {}\na.entity("rival", at)', ''], ['kit.Kit.model(mut k, R, "")', 'making'], ['k.actor(n, o)', 'dressing'], ['let f = "dance.BVH"', 'takes'], ['h.learn_file(mut k, "dance", f, kit.Take {})', 'takes'],
    ['k.space("planet gas")', 'space'], ['let s = "entity a\n  planet gas storm"', 'making space'], ['t.push("  rings")', 'space'], ['let d = kit.KitDesc { look: "space" }', 'space'], ['let s = "sky look=airless"', 'space'], ['let s = "moon radius=60"', 'space'], ['let p = space.Planet { kind: .Gas }', 'space'], ['u.open("rings", a)\nlet moon = 1\nstars.push(3)\nlet s = "stars are out"', ''],
    ['k.roll("intro.mp4")', 'videos'], ['let f = "$n.webm"', 'videos'], ['// intro.mp4\nlet video = 1', ''],
    ['k.standee("a", "tree", at)', 'pictures'], ['let s = "standee look=tree"', 'pictures'], ['k.doll("guard", sprite.Doll {})', 'facets pictures'],
    ['cast.make("look facet", o)', 'facets'], ['let who = "${pick(["baker", "elder"])}-$n"', 'facets'], ['let s = "npc who=smith-3"', 'people facets dressing'], ['// facet\nlet guard = 1\nchild.step()\n"guard: box"', ''], ['cast.described(t, "", 1)', 'painted facets beings'], ['let s = "look facet\\nanimal_head kind=fox"', 'facets beings'], ['a.crown(1.0, 2.0)', ''], ['l.edit(mut k, "a", "move b by 1,0,0")', 'tuning'], ['kit.Level.open_varied(k, "a", e)', '']].entries()) { game(`word${i}`, { 'main.blood': code }); expect(`word${i}`, parts) }
  // In code a line break is written `\n`, and its letter stands right before the first word of the next line: that word asks for its part all the same.
  for (const [i, [part, line]] of Object.entries({ houses: 'building kind=inn', videos: 'video file=news.mp4', castles: 'castle at=0,0', ruined: 'ruined 0.5', wrecks: 'breaks yes', wheels: 'vehicle kind=van', people: 'npc who=ann', painted: 'painted', facets: 'facet', beings: 'golem of=stone', stuffs: 'material wall', greens: 'cover dry', woods: 'plants kinds=oak', pictures: 'standee look=tree', making: 'entity box', dressing: 'npc who=ann', styles: 'art=ink', drawn: 'style art=ink', serif: 'font 3', heavy: 'font 2' }).entries())
    for (const [k, gap] of ['\\n', '\\t', '\\r\\n', '\\n\\n'].entries()) { const g = `line${i}_${k}`; game(g, { 'main.blood': `let s = "name x${gap}${line}"` }, 'Dep { name: "stage" }'); if (!named(g, home)[part]) fail(`held.mjs leaves ${part} out of a game that says "${gap}${line}"`) }
  game('path', { 'main.blood': 'let s = "a\\\\npc"' }); expect('path', 'people dressing')
  // What a picture is, its first bytes say; what a model holds, its contents. Written as latin1, for these are bytes.
  { const raw = (g, f, s) => { const p = join(home, 'games', g, 'assets', f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s, 'latin1') }
    for (const [i, [files, code, parts]] of [[{ 'a.jpg': '\xff\xd8\xff\xe0' }, '', 'images jpeg'], [{ 'a.png': '\x89PNG\r\n' }, 'let a = "a.png"', 'images png'], [{ 'a.png': '\xff\xd8\xff\xe0' }, '', 'images png jpeg'], [{ 'photo.dat': 'RIFF\n\n\n\nWEBPVP8 ' }, '', 'webp'],
      [{ 'a.glb': 'glTF{"meshes":[]}' }, 'let a = "a.glb"', 'models'], [{ 'a.glb': 'glTF{"mimeType":"image/webp"}' }, '', 'models webp'], [{ 'a.glb': 'glTF{"images":[{"bufferView":0}]}BIN\0\x89PNG\r\n' }, 'let a = "$n.glb"', 'models png'], [{ 'a.fbx': '' }, '', 'models reliefs squeezed png jpeg webp fbx'], [{ 'a.obj': 'mtllib a.mtl' }, '', 'models reliefs obj'], [{ 'a.glb': 'glTF{"materials":[{"normalTexture":{"index":0}}]}' }, '', 'models reliefs'], [{ 'a.glb': 'glTF{"mimeType":"image/ktx2"}' }, '', 'models squeezed'], [{ 'rock.gltf': '{"materials":[{"normalTexture":{"index":0}}]}', 'rock.ktx2': '\xabKTX 20\xbb\r\n' }, '', 'models reliefs squeezed'], [{ 'scan.PLY': 'ply' }, '', 'models ply'],
      [{}, 'let a = "a.obj"', 'models reliefs squeezed png jpeg webp obj'], [{ 'game.pack': '' }, '', 'reliefs squeezed png jpeg webp packs'], [{}, 'let s = asset.Store.new(asset.StoreDesc { pack: name })', 'packs'], [{}, 'let s = asset.Store.new(asset.StoreDesc {})', ''], [{ 'pack.rules': 'jpeg 85 *\n' }, '', 'jpeg'], [{}, 'let q = art.read(n, b, o)?', 'reliefs squeezed png jpeg webp fbx obj ply'], [{}, 'let m = image.decode(b, c)?', 'reliefs squeezed png jpeg webp fbx obj ply'], [{}, 'g.image.put()\nlet n = art.reader', '']].entries()) {
      game(`pictures${i}`, { 'main.blood': code }); for (const [f, s] of Object.entries(files)) raw(`pictures${i}`, f, s); expect(`pictures${i}`, parts) } }
  // What a release adds to a game no file of it tells.
  { const parts = env => execFileSync(process.execPath, ['tools/wasm/held.mjs', 'start_tiles'], { env: { ...process.env, ...env }, encoding: 'utf8' }).trim().split(' '), page = parts({ BONES_PACKED: '' }), pack = parts({ BONES_PACKED: '1' }); if (!page.includes('packs') || pack.join() !== page.filter(p => p !== 'packs').join()) fail(`held.mjs without a pack: ${page}, with one: ${pack}`) }
  game('staged', { 'main.blood': 'let m = s.build(R, "")' }, 'Dep { name: "stage" }'); expect('staged', 'making')
  game('theme', { 'main.blood': '', 'assets/own.txt': 'theme Mine\nstrong 3\ndisplay 1\n' }); expect('theme', 'serif')
  game('recipe', { 'main.blood': 'k.model(t, "")', 'assets/folk/smith.txt': 'body height=1.8\nlook painted\n' }); expect('recipe', 'painted making')
} finally { rmSync(home, { recursive: true }) }

// host.js has a line that says whether there is a pack.
{ const host = readFileSync('engine/rhi/web/host.js', 'utf8'); if (!packed(host, false).includes('\nconst PACKED = false\n') || !packed(host, true).includes('\nconst PACKED = true\n')) fail('web-version.mjs does not say in host.js whether there is a pack') }

// Comments: what goes, what stays, and nothing moves.
{ const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(`lean.mjs: ${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`) }, b = n => ' '.repeat(n)
  same('a comment', lean('a; // b\n// c\nd'), `a; ${b(4)}\n${b(4)}\nd`)
  same('a block, one inside the other, over two lines', lean('a /* b /* // c */\n d */ e // f\n}'), `a ${b(15)}\n${b(5)} e ${b(4)}\n}`)
  same('marks that host.js reads', lean('//#later fs\n  //#more\nx // y\n  //#end\n'), `//#later fs\n  //#more\nx ${b(4)}\n  //#end\n`)
  same('a comment that ends the text, which may be another text too', lean('a; // b\n} // see below'), `a; ${b(4)}\n} // see below`)
  same('a block that never ends', lean('a; // b\n/* c'), `a; ${b(4)}\n/* c`)
  same('what a parameter of a shader may be', lean('param a: f32 = 3.0; // @range 2 6 steps\nparam b: vec3f; //@color\nx // y@range.org\n'), `param a: f32 = 3.0; // @range 2 6 steps\nparam b: vec3f; //@color\nx ${b(14)}\n`)
  same('a comment that code looks for', lean('x // glow here\ny // other\n', ['// glow here']), `x // glow here\ny ${b(8)}\n`)
  same('what is looked for', seeks('let a = wgsl.replace("// my\\n", "x")\nlet b = "${t.split("  // cut").len()}"\nconst AT: str = "PUT_HERE"\nt.replace(AT, "y")\nt.find("hand")\n// t.replace("// no")\nlet u = "https://x.org"\n"""\n// nor this\n"""').sort(), ['  // cut', '// my', 'PUT_HERE'])
  for (const [t, is] of [['@fragment fn f() {}', true], ['fn half(x: f32) -> f32 { return x * 0.5; } // half', true], ['fn half(x: f32) -> f32 { x * 0.5 } // Blood, on a page about Blood', false], ['see https://bones.example // or not', false], ['entity a // a scene\n  at 1 2 3;', false]]) same(`a shader? ${t}`, shader(t), is) }
// The page's scripts lose whole lines only, none of them inside a text in backticks, and what is left is still a script.
for (const f of SCRIPTS) { const was = readFileSync(`engine/rhi/web/${f}`, 'utf8').split('\n'), now = page(was.join('\n')).split('\n'); let text = false
  if (now.length !== was.length) fail(`lean.mjs moves the lines of ${f}`)
  was.forEach((l, i) => { if (now[i] === l) { if ((l.match(/`/g) ?? []).length % 2) text = !text } else if (text || now[i] || !/^\s*\/\/\/? /.test(l)) fail(`lean.mjs changes more than a comment in ${f}, line ${i + 1}`) })
  if (text) fail(`${f}: a text in backticks seems to have no end, so its comments cannot be judged`)
  const r = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: now.join('\n'), encoding: 'utf8' }); if (r.status) fail(`${f} without its comments: ${r.stderr}`) }
// The drawn looks that come with a game (tools/web-styles.mjs), and the marks in their files, which the kit reads: those stay where such a text lies in the code itself.
{ const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(`web-styles.mjs: ${what}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`) }, all = ['cel', 'oil', 'clay']
  same('what a game names', [art.named(['scene x\n  style art=cel line=2\n'], all), art.named(['let d = KitDesc { style: "oil steps=3" }'], all), art.named(['k.draw_as(if on { "clay" } else { "" })', 'let s = "cel"'], all), art.named(['let s = "cel oil"'], all), art.named(['style: "cel line=2 + clay"', 'k.draw_as("+ oil")'], all)], [['cel'], ['oil'], ['cel', 'clay'], [], ['cel', 'clay', 'oil']])
  const files = { 'oil.style': 'style oil\ncamera bend=1 shader=paint\n', 'paint.wgsl': '//@with marks.wgsl\n//@light\n', 'marks.wgsl': '//@with noise.wgsl\n// not //@with this.wgsl\n', 'noise.wgsl': '//@with marks.wgsl\n' }
  same('what a look takes in', art.wanted(['oil.style'], f => files[f] ?? ''), ['oil.style', 'paint.wgsl', 'marks.wgsl', 'noise.wgsl'])
  same('conditions without brackets', art.unbracketed('if (a && b || c) {}\nif ((a && b) || c) {}\nlet x = a || b; let y = c && d; // a && b || c\nf(a || b, c && d);\nif (a && (b || c) && d == e) {}\nif (a || f(b) && c) {}'), [1, 6])
  for (const f of readdirSync('library/styles').filter(f => f.endsWith('.wgsl'))) same(`library/styles/${f}, conditions without brackets in line`, art.unbracketed(readFileSync(`library/styles/${f}`, 'utf8')), [])
  const code = readFileSync('engine/kit/ink.blood', 'utf8') + readFileSync('engine/gfx/ink.blood', 'utf8') + readFileSync('engine/gfx/filter.blood', 'utf8'), look = 'const A = 1.0; // plain\n//@with marks.wgsl\n//@light\nfn a() -> f32 { return A; }\n//@page\n//@shot\n'
  same('its marks in a text of the code', lean(look, seeks(code, false)), look.replace('// plain', '        ')) }
console.log(bad.length ? `held: ${bad.length} wrong` : 'held: ok'); process.exit(bad.length ? 1 : 0)
