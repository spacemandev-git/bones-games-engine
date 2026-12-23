// node tools/pack-windows.mjs PROGRAM.exe SDL3.dll ASSETS OUT "Title" [ICON.png]: a game for Windows, on any system, without other tools.
// Writes OUT/Title-windows-x64.zip: one folder with the program, SDL3.dll, the assets, licences and README.txt.
// The program gets an icon and a name for the task manager, and opens no console. tools/pack.sh GAME "Title" windows builds and calls this.
import { deflateRawSync, crc32 } from 'node:zlib'
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decode } from './agent/png.mjs'

const up = (n, to) => Math.ceil(n / to) * to

/// Averages a square out of the middle of a picture down to `n` pixels, with its transparency.
function square(im, n) {
  const side = Math.min(im.w, im.h), ox = (im.w - side) >> 1, oy = (im.h - side) >> 1, px = Buffer.alloc(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const x0 = Math.floor(x * side / n), x1 = Math.max(x0 + 1, Math.floor((x + 1) * side / n)), y0 = Math.floor(y * side / n), y1 = Math.max(y0 + 1, Math.floor((y + 1) * side / n)); let r = 0, g = 0, b = 0, a = 0
    for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) { const i = ((v + oy) * im.w + u + ox) * 4, k = im.px[i + 3]; r += im.px[i] * k; g += im.px[i + 1] * k; b += im.px[i + 2] * k; a += k }
    const o = (y * n + x) * 4; if (a) { px[o] = r / a; px[o + 1] = g / a; px[o + 2] = b / a; px[o + 3] = a / ((x1 - x0) * (y1 - y0)) }
  }
  return px
}
/// One size of an icon as Windows keeps it: a bitmap from the bottom row up, blue first, and a mask that nobody reads any more.
function bitmap(px, n) {
  const mask = up(n, 32) / 8 * n, b = Buffer.alloc(40 + n * n * 4 + mask); b.writeUInt32LE(40, 0); b.writeInt32LE(n, 4); b.writeInt32LE(n * 2, 8); b.writeUInt16LE(1, 12); b.writeUInt16LE(32, 14); b.writeUInt32LE(n * n * 4 + mask, 20)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, o = 40 + ((n - 1 - y) * n + x) * 4; b[o] = px[i + 2]; b[o + 1] = px[i + 1]; b[o + 2] = px[i]; b[o + 3] = px[i + 3] }
  return b
}
/// Name and version, which the file's properties and the task manager show.
function version(title, file, v) {
  const [a, b, c] = (v + '.0.0').split('.').map(n => parseInt(n) || 0)
  const node = (key, value, text, kids) => { // length, length of the value, kind, name, then value and children, each from a multiple of 4
    let head = Buffer.alloc(6 + key.length * 2 + 2); head.write(key, 6, 'utf16le'); head = Buffer.concat([head, Buffer.alloc(up(head.length, 4) - head.length)])
    const parts = [head, value]; let n = head.length + value.length; for (const k of kids) { const gap = up(n, 4) - n; parts.push(Buffer.alloc(gap), k); n += gap + k.length }
    const out = Buffer.concat(parts); out.writeUInt16LE(out.length, 0); out.writeUInt16LE(text ? value.length / 2 : value.length, 2); out.writeUInt16LE(text ? 1 : 0, 4); return out
  }
  const fixed = Buffer.alloc(52); [0xfeef04bd, 0x10000, a << 16 | b, c << 16, a << 16 | b, c << 16, 63, 0, 0x40004, 1, 0, 0, 0].forEach((x, i) => fixed.writeUInt32LE(x >>> 0, i * 4))
  const none = Buffer.alloc(0), words = { FileDescription: title, ProductName: title, FileVersion: v, ProductVersion: v, OriginalFilename: file, InternalName: file }
  const table = node('040904b0', none, true, Object.entries(words).map(([k, x]) => node(k, Buffer.from(x + '\0', 'utf16le'), true, []))), lang = Buffer.alloc(4); lang.writeUInt16LE(0x409, 0); lang.writeUInt16LE(1200, 2)
  return node('VS_VERSION_INFO', fixed, false, [node('StringFileInfo', none, true, [table]), node('VarFileInfo', none, true, [node('Translation', lang, false, [])])])
}
/// Resources as a tree of kind, number and language, with `at` the address the section will have.
function resources(list, at) {
  const kinds = [...new Set(list.map(r => r.kind))].sort((a, b) => a - b), rows = kinds.map(k => list.filter(r => r.kind === k).sort((a, b) => a.id - b.id))
  const dir = n => 16 + n * 8, level2 = dir(kinds.length), level3 = level2 + rows.reduce((s, r) => s + dir(r.length), 0), leaves = level3 + list.length * dir(1); let data = up(leaves + list.length * 16, 16)
  const size = list.reduce((s, r) => up(s, 16) + r.data.length, data), b = Buffer.alloc(size); let p2 = level2, p3 = level3, pl = leaves
  const table = (p, n) => b.writeUInt16LE(n, p + 14), entry = (p, i, id, to) => { b.writeUInt32LE(id, p + 16 + i * 8); b.writeUInt32LE(to >>> 0, p + 20 + i * 8) }
  table(0, kinds.length); kinds.forEach((k, i) => { entry(0, i, k, 0x80000000 + p2); table(p2, rows[i].length)
    rows[i].forEach((r, j) => { entry(p2, j, r.id, 0x80000000 + p3); table(p3, 1); entry(p3, 0, r.lang, pl); data = up(data, 16); b.writeUInt32LE(at + data, pl); b.writeUInt32LE(r.data.length, pl + 4); r.data.copy(b, data); data += r.data.length; p3 += dir(1); pl += 16 }); p2 += dir(rows[i].length) })
  return b
}
/// The program with an icon, a name and no console. What it brought along, such as its manifest, stays.
export function dress(exe, { title, file, icon, version: v = '1.0' }) {
  const pe = exe.readUInt32LE(60); if (exe.toString('latin1', 0, 2) !== 'MZ' || exe.toString('latin1', pe, pe + 4) !== 'PE\0\0' || exe.readUInt16LE(pe + 24) !== 0x20b) throw new Error('this is no 64-bit program for Windows')
  const count = exe.readUInt16LE(pe + 6), opt = pe + 24, heads = opt + exe.readUInt16LE(pe + 20), align = exe.readUInt32LE(opt + 32), falign = exe.readUInt32LE(opt + 36)
  const parts = Array.from({ length: count }, (_, i) => { const h = heads + i * 40; return { size: exe.readUInt32LE(h + 8), at: exe.readUInt32LE(h + 12), raw: exe.readUInt32LE(h + 16), from: exe.readUInt32LE(h + 20) } })
  const place = heads + count * 40; if (place + 40 > Math.min(...parts.filter(s => s.raw).map(s => s.from))) throw new Error('there is no room for one more section')
  const list = [], old = exe.readUInt32LE(opt + 112 + 16)
  if (old) {
    const off = a => { const s = parts.find(s => a >= s.at && a < s.at + s.raw); if (!s) throw new Error('its resources lie outside of the file'); return a - s.at + s.from }, base = off(old)
    const each = (p, f) => { const n = exe.readUInt16LE(base + p + 12) + exe.readUInt16LE(base + p + 14); for (let i = 0; i < n; i++) f(exe.readUInt32LE(base + p + 16 + i * 8), exe.readUInt32LE(base + p + 20 + i * 8) & 0x7fffffff) }
    each(0, (kind, p) => each(p, (id, q) => each(q, (lang, l) => { if (kind >>> 31 || id >>> 31) throw new Error('it has resources with names'); if (![3, 14, 16].includes(kind)) { const d = off(exe.readUInt32LE(base + l)); list.push({ kind, id, lang, data: exe.subarray(d, d + exe.readUInt32LE(base + l + 4)) }) } })))
  }
  if (icon) {
    const sizes = [16, 24, 32, 48, 64, 128, 256], group = Buffer.alloc(6 + sizes.length * 14); group.writeUInt16LE(1, 2); group.writeUInt16LE(sizes.length, 4)
    sizes.forEach((n, i) => { const data = bitmap(square(icon, n), n), o = 6 + i * 14; list.push({ kind: 3, id: i + 1, lang: 1033, data }); group[o] = group[o + 1] = n & 255; group.writeUInt16LE(1, o + 4); group.writeUInt16LE(32, o + 6); group.writeUInt32LE(data.length, o + 8); group.writeUInt16LE(i + 1, o + 12) })
    list.push({ kind: 14, id: 1, lang: 1033, data: group })
  }
  list.push({ kind: 16, id: 1, lang: 1033, data: version(title, file, v) })
  const at = up(Math.max(...parts.map(s => s.at + Math.max(s.size, s.raw))), align), from = up(exe.length, falign), res = resources(list, at), out = Buffer.alloc(from + up(res.length, falign)); exe.copy(out); res.copy(out, from)
  out.writeUInt16LE(count + 1, pe + 6); out.writeUInt16LE(2, opt + 68) // a program with windows, not one for a console
  out.writeUInt32LE(at + up(res.length, align), opt + 56); out.writeUInt32LE(0, opt + 64); out.writeUInt32LE(at, opt + 112 + 16); out.writeUInt32LE(res.length, opt + 112 + 20)
  out.write('.rsrc2\0\0', place, 'latin1'); [res.length, at, up(res.length, falign), from, 0, 0, 0, 0x40000040].forEach((x, i) => out.writeUInt32LE(x, place + 8 + i * 4)); return out
}
/// A zip of [name, bytes], names in UTF-8 with `/`.
export function zip(files) {
  const body = [], index = []; let at = 0
  for (const [name, data] of files) {
    const n = Buffer.from(name), small = deflateRawSync(data, { level: 9 }), packed = small.length < data.length, d = packed ? small : data, h = Buffer.alloc(30)
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(packed ? 8 : 0, 8); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc32(data), 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26)
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(at, 42); index.push(c, n); body.push(h, n, d); at += 30 + n.length + d.length
  }
  const size = index.reduce((s, b) => s + b.length, 0), end = Buffer.alloc(22); if (at + size > 0xffffffff || files.length > 65535) throw new Error('too much for a plain zip')
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16); return Buffer.concat([...body, ...index, end])
}
const README = (title, runtime) => `${title} for Windows

Unpack the whole folder and start ${title}.exe.

It needs 64-bit Windows 10 (from version 1903) or 11, a processor with AVX2 (Intel from 2013, AMD from 2015) and
a graphics driver with Vulkan: the newest one from NVIDIA, AMD or Intel brings it.${runtime ? `\nIf Windows says that VCRUNTIME140.dll is missing, install Microsoft's https://aka.ms/vs/17/release/vc_redist.x64.exe once.` : ''}
Windows may say that it protected your PC, because the program is not signed. Choose "More info", then "Run anyway",
only if you got it from the game's own page.

Saves are in %APPDATA%\\bones. The licences are in licences.
`
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [path, sdl, assets, out, title, icon] = process.argv.slice(2), root = join(dirname(fileURLToPath(import.meta.url)), '..')
  if (!title || !/^[A-Za-z0-9 ._-]+$/.test(title)) { console.error('usage: node tools/pack-windows.mjs PROGRAM.exe SDL3.dll ASSETS OUT "Title" [ICON.png]'); process.exit(2) }
  const name = title.replaceAll(' ', '-'), exe = readFileSync(path), program = dress(exe, { title, file: `${title}.exe`, icon: icon && existsSync(icon) ? decode(readFileSync(icon)) : null, version: process.env.VERSION || '1.0' })
  const files = [[`${title}.exe`, program], ['SDL3.dll', readFileSync(sdl)], ['README.txt', Buffer.from(README(title, exe.includes('VCRUNTIME140.dll')).replaceAll('\n', '\r\n'))]]
  const walk = (d, to) => { if (existsSync(d)) for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) if (!e.name.startsWith('.')) e.isDirectory() ? walk(join(d, e.name), `${to}${e.name}/`) : files.push([to + e.name, readFileSync(join(d, e.name))]) }
  if (assets !== '-') walk(assets, '')
  if (assets !== '-') walk(join(out, 'licences'), 'licences/') // of the game's own fonts, from tools/pack-assets.sh
  for (const [from, to] of [['LICENSE', 'bones.txt'], ['THIRD_PARTY.md', 'third-party.txt'], ['engine/ui/fonts/OFL.txt', 'fonts-ofl.txt']]) files.push([`licences/${to}`, readFileSync(join(root, from))])
  mkdirSync(out, { recursive: true }); const to = join(out, `${name}-windows-x64.zip`), z = zip(files.map(([n, d]) => [`${title}/${n}`, d])); writeFileSync(to, z)
  console.log(`${basename(to)} ${(z.length / 1048576).toFixed(1)} MB, ${files.length} files${icon && existsSync(icon) ? '' : ', without an icon'}${exe.includes('VCRUNTIME140.dll') ? ', needs the Visual C++ runtime' : ''}`)
}
