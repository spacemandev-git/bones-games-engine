// node games/blocks_test/against.mjs: decodes the test pictures of two ASTC projects, fetched into build/against, and compares.
// They are under Apache-2.0 by Google LLC and Arm Limited, and stay out of this repository. Before it: tools/blood build blocks_test.main -o build/blocks_test
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { crc32, deflateSync } from 'node:zlib'

const GOOGLE = 'https://raw.githubusercontent.com/google/astc-codec/9757befb64db6662aad45de09ca87cd6f599ac02/src/decoder/testdata/'
const ARM = 'https://raw.githubusercontent.com/ARM-software/astc-encoder/506714d329c53eeb0904fa1cfb41910e184f4a99/Test/Data/Tiles/'
const dir = 'build/against/'
mkdirSync(dir, { recursive: true })
async function get(base, name) {
  if (!existsSync(dir + name)) {
    const r = await fetch(base + name)
    if (!r.ok) throw new Error(`${base}${name}: ${r.status}`)
    writeFileSync(dir + name, Buffer.from(await r.arrayBuffer()))
  }
  return readFileSync(dir + name)
}
// The blocks of an .astc file as KTX2.
function ktx(a, srgb) {
  const side = a[4], data = a.subarray(16), b = Buffer.alloc(160 + data.length)
  Buffer.from([0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 13, 10, 26, 10]).copy(b)
  const words = [{ 4: 157, 6: 165, 8: 171 }[side] + srgb, 1, a.readUIntLE(7, 3), a.readUIntLE(10, 3), 0, 0, 1, 1, 0, 104, 44, 0, 0, 0, 0, 0, 0, 160, 0, data.length, 0, data.length, 0,
    44, 0, 2 | 40 << 16, 162 | 1 << 8 | 1 + srgb << 16, (side - 1) * 257, 16, 0, 0x7f0000, 0, 0, 0xffffffff]
  words.forEach((w, i) => b.writeUInt32LE(w >>> 0, 12 + i * 4))
  data.copy(b, 160)
  return b
}
// Google's .bmp files as PNG. Their pictures stand on their heads: the first row of the file is the top one.
function png(b) {
  const from = b.readUInt32LE(10), w = b.readInt32LE(18), h = b.readInt32LE(22), n = b.readUInt16LE(28) / 8, row = Math.ceil(w * n / 4) * 4, raw = Buffer.alloc(h * (w * 4 + 1))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = from + y * row + x * n
    raw.set([b[p + 2], b[p + 1], b[p], n === 4 ? b[p + 3] : 255], y * (w * 4 + 1) + 1 + x * 4)
  }
  const part = (type, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(type, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc32(o.subarray(4, 8 + d.length)), 8 + d.length); return o }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 6], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))])
}
let bad = 0
function compare(name, astc, source, srgb, most) {
  const file = `${dir}${name}${srgb ? '_srgb' : ''}`
  writeFileSync(`${file}.ktx2`, ktx(astc, srgb))
  const r = spawnSync('build/blocks_test', ['read', `${file}.ktx2`, `${file}_out.png`, source], { encoding: 'utf8' })
  const off = +(r.stdout.match(/largest difference (\d+)/)?.[1] ?? NaN), ok = off <= most
  bad += ok ? 0 : 1
  console.log(`${ok ? 'ok     ' : 'DIFFERS'} ${name}${srgb ? ', sRGB' : ''}: ${r.stdout.trim().split('\n').pop().trim()}`)
}
const tile = await get(ARM, 'ldr.astc')
await get(ARM, 'ldr.png')
compare('ldr', tile, `${dir}ldr.png`, 1, 0)
for (const what of ['footprint', 'rgb', 'atlas_small']) for (const side of ['4x4', '6x6', '8x8']) {
  const name = `${what}_${side}`, astc = await get(GOOGLE, `${name}.astc`)
  writeFileSync(`${dir}${name}.png`, png(await get(GOOGLE, `${name}.bmp`)))
  // Rounded in another way, so they may be 1 off.
  for (const srgb of [0, 1]) compare(name, astc, `${dir}${name}.png`, srgb, 1)
}
process.exit(bad ? 1 : 0)
