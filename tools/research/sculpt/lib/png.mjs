// Pictures as RGBA bytes: reading and writing PNG files with nothing but Node, and the few operations the bench needs.
import zlib from 'node:zlib'
import fs from 'node:fs'

const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
const crc = b => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }

export class Img {
  constructor(w, h, fill = [0, 0, 0, 0]) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); if (fill.some(x => x)) for (let i = 0; i < w * h; i++) this.d.set(fill, i * 4) }
  static read(path) {
    const b = fs.readFileSync(path)
    let p = 8, w = 0, h = 0, depth = 8, kind = 6
    const parts = []
    while (p < b.length) {
      const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8)
      if (t === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); depth = b[p + 16]; kind = b[p + 17] }
      if (t === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + n))
      p += 12 + n
    }
    const ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[kind]
    if (depth !== 8 || !ch) throw new Error(`${path}: only 8-bit grey or colour, with or without alpha`)
    const raw = zlib.inflateSync(Buffer.concat(parts)), line = w * ch, o = new Img(w, h), prev = new Uint8Array(line), cur = new Uint8Array(line)
    for (let y = 0; y < h; y++) {
      const f = raw[y * (line + 1)], s = y * (line + 1) + 1
      for (let x = 0; x < line; x++) {
        const a = x >= ch ? cur[x - ch] : 0, up = prev[x], c = x >= ch ? prev[x - ch] : 0
        let v = raw[s + x]
        if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1
        else if (f === 4) { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c }
        cur[x] = v & 255
      }
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, j = x * ch
        if (ch >= 3) { o.d[i] = cur[j]; o.d[i + 1] = cur[j + 1]; o.d[i + 2] = cur[j + 2]; o.d[i + 3] = ch === 4 ? cur[j + 3] : 255 } else { o.d[i] = o.d[i + 1] = o.d[i + 2] = cur[j]; o.d[i + 3] = ch === 2 ? cur[j + 1] : 255 }
      }
      prev.set(cur)
    }
    return o
  }
  write(path) {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h)
    for (let y = 0; y < this.h; y++) raw.set(this.d.subarray(y * this.w * 4, (y + 1) * this.w * 4), y * (this.w * 4 + 1) + 1)
    const chunk = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(t, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o }
    const head = Buffer.alloc(13); head.writeUInt32BE(this.w, 0); head.writeUInt32BE(this.h, 4); head[8] = 8; head[9] = 6
    fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]))
  }
  /// `o` laid over this picture by its alpha, its corner at (x, y).
  paste(o, x0, y0) {
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
      const X = x + x0, Y = y + y0
      if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue
      const s = (y * o.w + x) * 4, t = (Y * this.w + X) * 4, a = o.d[s + 3] / 255
      for (let k = 0; k < 3; k++) this.d[t + k] = Math.round(o.d[s + k] * a + this.d[t + k] * (1 - a))
      this.d[t + 3] = Math.max(this.d[t + 3], o.d[s + 3])
    }
    return this
  }
  /// Shrunk or grown to w x h, each new pixel the mean of what it covers (alpha weighs the colour).
  scaled(w, h) {
    const o = new Img(w, h), fx = this.w / w, fy = this.h / h
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = x * fx, x1 = (x + 1) * fx, y0 = y * fy, y1 = (y + 1) * fy
      let r = 0, g = 0, b = 0, a = 0, n = 0
      for (let j = Math.floor(y0); j < Math.min(this.h, Math.ceil(y1)); j++) for (let i = Math.floor(x0); i < Math.min(this.w, Math.ceil(x1)); i++) {
        const wgt = (Math.min(x1, i + 1) - Math.max(x0, i)) * (Math.min(y1, j + 1) - Math.max(y0, j)), s = (j * this.w + i) * 4, al = this.d[s + 3] / 255
        r += this.d[s] * al * wgt; g += this.d[s + 1] * al * wgt; b += this.d[s + 2] * al * wgt; a += al * wgt; n += wgt
      }
      const t = (y * w + x) * 4
      if (a > 0) { o.d[t] = Math.round(r / a); o.d[t + 1] = Math.round(g / a); o.d[t + 2] = Math.round(b / a) }
      o.d[t + 3] = Math.round(a / n * 255)
    }
    return o
  }
  flipped() { const o = new Img(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) o.d.set(this.d.subarray((y * this.w + x) * 4, (y * this.w + x) * 4 + 4), (y * this.w + this.w - 1 - x) * 4); return o }
  crop(x0, y0, w, h) { const o = new Img(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0; if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) o.d.set(this.d.subarray((Y * this.w + X) * 4, (Y * this.w + X) * 4 + 4), (y * w + x) * 4) } return o }
  /// The box round everything with alpha above `least`: [x0, y0, x1, y1], ends not included; null for an empty picture.
  box(least = 127) { let x0 = this.w, y0 = this.h, x1 = 0, y1 = 0; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.d[(y * this.w + x) * 4 + 3] > least) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1) } return x1 > x0 ? [x0, y0, x1, y1] : null }
  rect(x0, y0, w, h, c) { for (let y = Math.max(0, y0); y < Math.min(this.h, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(this.w, x0 + w); x++) this.d.set(c, (y * this.w + x) * 4); return this }
  text(x, y, s, c = [255, 255, 255, 255], k = 2) { for (const ch of String(s).toUpperCase()) { const g = FONT[ch]; if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') this.rect(x + i * k, y + j * k, k, k, c); x += 4 * k } return x }
}
const FONT = Object.fromEntries(Object.entries({ A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100110101010', 7: '111001010010010', 8: '010101010101010', 9: '010101011001110', '.': '000000000000010', '-': '000000111000000', '/': '001001010100100', ':': '000010000010000', '%': '101001010100101', '+': '000010111010000' }))
