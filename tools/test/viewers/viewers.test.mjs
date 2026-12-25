// node --test tools/test/viewers/viewers.test.mjs: what `bones model export` writes, as other programs find it. The Khronos validator reads the
// files, then three.js opens them in a browser, and names, places and hinges must be where the recipe has them.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { launch } from '../../browser.mjs'

const HERE = import.meta.dirname, ROOT = resolve(HERE, '../../..'), dir = 'build/viewers-test', run = promisify(execFile), near = (a, b, e = 1e-4) => a.every((x, i) => Math.abs(x - b[i]) < e)
if (!existsSync(join(HERE, 'node_modules/three'))) { console.error('three.js and the glTF validator are not installed. Do: npm ci --prefix tools/test/viewers'); process.exit(1) }
const CABINET = `model cabinet
material trim brass
case: box (1, 1.2, 0.5) at=(0, 0.6, 0) mat=oak
group door at=(-0.5, 0.6, -0.27)
  leaf: box (0.98, 1.1, 0.04) at=(0.5, 0, 0) mat=oak panel=(front, 0.1, -0.01, iron)
  pull: ball 0.03 at=(0.9, 0, -0.04) mat=trim
flap: box (0.6, 0.02, 0.4) at=(0, 1.3, 0) mat=paint color=red pivot=back
mirror x
  foot: cylinder 0.04 0.1 at=(0.4, -0.05, 0) mat=trim
wheel: torus r=0.2 tube=0.03 at=(0.7, 0.4, 0) rot=(0, 0, 90) mat=rubber
`
// What is exported, and how. Besides the cabinet one with a skeleton and clips, one of many parts, one with see-through materials.
const FILES = { cabinet: [join(dir, 'cabinet.txt')], levels: [join(dir, 'cabinet.txt'), '--lods', '1,0.4,0.1'], atlas: [join(dir, 'cabinet.txt'), '--atlas'], light: [join(dir, 'cabinet.txt'), '--light'], joined: [join(dir, 'cabinet.txt'), '--joined'], dragon: ['dragon'], train: ['train'], potion: ['potion'] }
const bytes = n => readFileSync(join(ROOT, dir, `${n}.glb`)); let browser, page

before(async () => {
  mkdirSync(join(ROOT, dir), { recursive: true }); writeFileSync(join(ROOT, dir, 'cabinet.txt'), CABINET)
  const make = async n => { const [what, ...flags] = FILES[n]; try { await run(join(ROOT, 'tools/bones'), ['model', 'export', what, '--save', join(dir, `${n}.glb`), ...flags], { cwd: ROOT }) } catch (e) { throw new Error(`${n}: ${e.stdout}${e.stderr}`) } }
  const [first, ...rest] = Object.keys(FILES); await make(first); await Promise.all(rest.map(make))  // the first builds the tool
  browser = await launch(true); page = await browser.newPage({ viewport: { width: 400, height: 300 } })
  page.on('pageerror', e => { throw e })
  const type = f => f.endsWith('.js') ? 'text/javascript' : 'model/gltf-binary'
  await page.route('http://viewers.test/**', r => { const p = new URL(r.request().url()).pathname
    if (p === '/') return r.fulfill({ contentType: 'text/html', body: `<body style="margin:0"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; window.THREE = THREE; window.open3 = async n => (await new GLTFLoader().loadAsync('/files/' + n + '.glb')); window.ready = true</script>` })
    const f = p.startsWith('/three/') ? join(HERE, 'node_modules', p) : join(ROOT, dir, p.slice('/files/'.length)); return existsSync(f) ? r.fulfill({ contentType: type(f), body: readFileSync(f) }) : r.fulfill({ status: 404 }) })
  await page.goto('http://viewers.test/'); await page.waitForFunction(() => window.ready)
})
after(async () => { await browser?.close(); rmSync(join(ROOT, dir), { recursive: true, force: true }) })

test('the Khronos validator finds no error', async () => {
  const { validateBytes } = createRequire(import.meta.url)('gltf-validator')
  for (const n of Object.keys(FILES)) { const r = await validateBytes(new Uint8Array(bytes(n)), { maxIssues: 1000 }); assert.deepEqual(r.issues.messages.filter(m => m.severity === 0), [], n) }
})
test('three.js finds every part by its name, below its group, where it turns', async () => {
  for (const file of ['cabinet', 'levels']) {
    const at = await page.evaluate(async f => { const { scene } = await open3(f), o = {}; scene.updateMatrixWorld(true); scene.traverse(n => { if (n.name) o[n.name] = { at: n.getWorldPosition(new THREE.Vector3()).toArray(), up: n.parent?.name } }); return o }, file)
    for (const n of ['case', 'door', 'leaf', 'pull', 'flap', 'foot_a', 'foot_b', 'wheel']) assert.ok(at[n], `${file}: no ${n} in ${Object.keys(at)}`)
    assert.equal(at.leaf.up, 'door'); assert.equal(at.pull.up, 'door')
    // Recipes face -Z and glTF +Z: the model is turned half round, so x and z change their sign.
    for (const [n, p] of [['door', [.5, .6, .27]], ['wheel', [-.7, .4, 0]], ['flap', [0, 1.3, -.2]]]) assert.ok(near(at[n].at, p), `${file}: ${n} stands at ${at[n].at}`)
  }
})
test('three.js finds the materials by their names', async () => {
  const names = await page.evaluate(async () => { const { scene } = await open3('cabinet'), o = {}; scene.traverse(n => { if (n.isMesh) (o[n.material.name] ??= []).push(n.name) }); return o })
  assert.deepEqual(Object.keys(names).sort(), ['iron', 'oak', 'paint_red', 'rubber', 'trim']); assert.deepEqual(names.trim.sort(), ['foot_a', 'foot_b', 'pull'])
})
test('a door swings about its hinge and a wheel about its axle', async () => {
  const r = await page.evaluate(async () => {
    const { scene } = await open3('cabinet'), box = n => { scene.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(scene.getObjectByName(n), true); return [...b.min.toArray(), ...b.max.toArray()] }, o = { shut: box('door'), round: box('wheel') }
    scene.getObjectByName('door').rotateY(Math.PI / 2); scene.getObjectByName('wheel').rotateY(1); o.open = box('door'); o.turned = box('wheel'); return o })
  // Shut it is a metre wide and flat; open it is flat and a metre deep, and the hinge has not moved.
  assert.ok(r.shut[3] - r.shut[0] > .9 && r.open[3] - r.open[0] < .12 && r.open[5] - r.open[2] > .9, JSON.stringify(r)); assert.ok(near([r.open[1], r.open[4]], [r.shut[1], r.shut[4]]))
  assert.ok(Math.max(r.open[3], r.open[0]) > .4 && near(r.round, r.turned, .01), JSON.stringify(r))
})
test('every way to export has the same shape in three.js, and is seen', async () => {
  const seen = {}
  for (const n of Object.keys(FILES)) seen[n] = await page.evaluate(async f => {
    const g = await open3(f), s = new THREE.Scene(), b = new THREE.Box3().setFromObject(g.scene, true), c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()).length(), cam = new THREE.PerspectiveCamera(40, 4 / 3, d / 100, d * 10)
    s.add(g.scene, new THREE.HemisphereLight(0xffffff, 0x888888, 3)); cam.position.copy(c).add(new THREE.Vector3(d * .8, d * .5, d)); cam.lookAt(c)
    const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true }); r.setSize(400, 300); r.render(s, cam); const px = new Uint8Array(400 * 300 * 4), gl = r.getContext(); gl.readPixels(0, 0, 400, 300, gl.RGBA, gl.UNSIGNED_BYTE, px); const error = gl.getError(); r.dispose()
    let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 30) lit++
    return { box: [...b.min.toArray(), ...b.max.toArray()], lit, error, draws: r.info.render.calls, clips: g.animations.map(a => a.name) } }, n)
  for (const [n, s] of Object.entries(seen)) { assert.equal(s.error, 0, n); assert.ok(s.lit > 6000, `${n}: only ${s.lit} lit pixels`) }
  for (const n of ['levels', 'atlas', 'light', 'joined']) assert.ok(near(seen[n].box, seen.cabinet.box, 1e-3), `${n}: ${seen[n].box} instead of ${seen.cabinet.box}`)
  assert.ok(seen.joined.draws < seen.cabinet.draws); assert.ok(seen.dragon.clips.length > 0)
})
