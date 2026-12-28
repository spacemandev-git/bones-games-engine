// ZIP files without dependencies, as Android wants them: what is stored without packing begins at a multiple of four bytes, a library at a page.
import { deflateRawSync, inflateRawSync, crc32 } from 'node:zlib'

/// entries: [{ name, data, stored }]. What does not get smaller by a tenth is stored, too. A name that ends in .so begins at a multiple of `page`.
/// The time of every file is the same, so that the same files make the same archive.
export function zip(entries, page = 16384) {
  const out = [], table = []; let at = 0
  for (const { name, data, stored } of entries) {
    const n = Buffer.from(name), small = stored ? data : deflateRawSync(data, { level: 9 }), packed = !stored && small.length < data.length * 0.9, d = packed ? small : data
    const step = packed ? 1 : name.endsWith('.so') ? page : 4, gap = (step - (at + 30 + n.length) % step) % step, h = Buffer.alloc(30)
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(packed ? 8 : 0, 8); h.writeUInt16LE(0x5c21, 12); h.writeUInt32LE(crc32(data), 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26); h.writeUInt16LE(gap, 28)
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 28); c.writeUInt32LE(at, 42)
    out.push(h, n, Buffer.alloc(gap), d); table.push(c, n); at += 30 + n.length + gap + d.length
  }
  const size = table.reduce((s, b) => s + b.length, 0), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16)
  return Buffer.concat([...out, ...table, end])
}
/// The files of an archive, as `zip` takes them, each with `at`, where its bytes begin.
export function unzip(b) {
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('this is not a ZIP file')
  const out = []; for (let i = b.readUInt32LE(e + 16), k = b.readUInt16LE(e + 10); k > 0; k--) {
    const how = b.readUInt16LE(i + 10), size = b.readUInt32LE(i + 20), n = b.readUInt16LE(i + 28), local = b.readUInt32LE(i + 42), name = b.toString('utf8', i + 46, i + 46 + n), at = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), d = b.subarray(at, at + size)
    if (!name.endsWith('/')) out.push({ name, data: how ? inflateRawSync(d) : d, stored: !how, at }); i += 46 + n + b.readUInt16LE(i + 30) + b.readUInt16LE(i + 32)
  }
  return out
}
