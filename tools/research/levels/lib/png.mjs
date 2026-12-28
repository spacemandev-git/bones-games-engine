// A picture as bytes, and the few things the bench draws: boxes, discs, lines, small letters. No package needed.
import zlib from 'node:zlib'
export class Pic {
  constructor(w, h, c = 0xffffff) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 3); this.rect(0, 0, w, h, c) }
  set(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 3; this.d[i] = c >> 16; this.d[i + 1] = c >> 8 & 255; this.d[i + 2] = c & 255 }
  rect(x, y, w, h, c) { for (let j = Math.max(0, y | 0); j < Math.min(this.h, (y + h) | 0); j++) for (let i = Math.max(0, x | 0); i < Math.min(this.w, (x + w) | 0); i++) this.set(i, j, c) }
  frame(x, y, w, h, c, t = 1) { this.rect(x, y, w, t, c); this.rect(x, y + h - t, w, t, c); this.rect(x, y, t, h, c); this.rect(x + w - t, y, t, h, c) }
  disc(cx, cy, r, c) { for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) if ((i + .5 - cx) ** 2 + (j + .5 - cy) ** 2 <= r * r) this.set(i, j, c) }
  diamond(cx, cy, r, c) { for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) if (Math.abs(i + .5 - cx) + Math.abs(j + .5 - cy) <= r) this.set(i, j, c) }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; this.rect(Math.round(x - t / 2), Math.round(y - t / 2), t, t, c) } }
  text(x, y, s, c, k = 1) { for (const ch of String(s).toUpperCase()) { const g = FONT[ch]; if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') this.rect(x + i * k, y + j * k, k, k, c); x += 4 * k } return x }
  paste(o, x, y) { for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const s = (j * o.w + i) * 3; this.set(x + i, y + j, o.d[s] << 16 | o.d[s + 1] << 8 | o.d[s + 2]) } }
  png() {
    const raw = Buffer.alloc((this.w * 3 + 1) * this.h)
    for (let y = 0; y < this.h; y++) { raw[y * (this.w * 3 + 1)] = 0; Buffer.from(this.d.buffer, y * this.w * 3, this.w * 3).copy(raw, y * (this.w * 3 + 1) + 1) }
    const chunk = (t, b) => { const n = Buffer.alloc(4); n.writeUInt32BE(b.length); const tb = Buffer.concat([Buffer.from(t), b]); const c = Buffer.alloc(4); c.writeUInt32BE(zlib.crc32(tb)); return Buffer.concat([n, tb, c]) }
    const head = Buffer.alloc(13); head.writeUInt32BE(this.w, 0); head.writeUInt32BE(this.h, 4); head[8] = 8; head[9] = 2
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
  }
}
const F = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111',
  A: '111101111101101', B: '110101110101110', C: '111100100100111', D: '110101101101110', E: '111100111100111', F: '111100111100100', G: '111100101101111', H: '101101111101101', I: '111010010010111', J: '001001001101111', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '111101101101101', O: '111101101101111', P: '111101111100100', Q: '111101101111001', R: '111101110101101', S: '111100111001111', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', '-': '000000111000000', '.': '000000000000010', ' ': '000000000000000', ':': '000010000010000', '/': '001001010100100' }
const FONT = F
