// The videos of a game: what is in the files, on which systems they play, and the two files that play on all of them. `tools/bones video` is its door; tools/pack.sh asks it too.
//   node tools/videos.mjs check GAME          one line for each file that does not play somewhere, with the command that mends it
//   node tools/videos.mjs check GAME linux    only what matters to a release for Linux
//   node tools/videos.mjs thin DIR linux      takes the files out of a release that this system does not need, because the other of the pair is there: linux, mac or windows
// A video is a pair: NAME.mp4 (H.264, AAC) for browsers, Macs, phones and Windows, and NAME.webm (AV1, Opus) for Linux and for browsers without H.264. The game names either; engine/rhi finds the other.
import { closeSync, existsSync, openSync, readSync, readdirSync, rmSync, statSync } from 'node:fs'
import { basename, dirname, extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), FILM = /\.(mp4|m4v|mov|webm)$/i
const walk = d => existsSync(d) ? readdirSync(d, { recursive: true }).map(f => join(d, String(f))).filter(f => FILM.test(f) && statSync(f).isFile()).sort() : []
/** Reads `n` bytes from `at` on, fewer at the end of the file. */
const piece = (fd, at, n) => { const b = Buffer.alloc(n); return b.subarray(0, readSync(fd, b, 0, n, at)) }

// ---- .webm: elements with a name, a length and what is in them
function vint(b, at, mark) { const c = b[at]; if (!c) return null; const n = Math.clz32(c) - 23; if (at + n > b.length) return null; let v = mark ? c : c & (0xff >> n); for (let i = 1; i < n; i++) v = v * 256 + b[at + i]; return { v, n, open: !mark && v === 2 ** (7 * n) - 1 } }
function* elements(b, at = 0, end = b.length) { while (at < end) { const id = vint(b, at, true); if (!id) return; const size = vint(b, at + id.n, false); if (!size) return; const from = at + id.n + size.n, to = size.open ? end : Math.min(end, from + size.v); yield { id: id.v, from, to }; at = to } }
function webm(fd) {
  // The tracks stand before the pictures; a head of more than a megabyte has none.
  const b = piece(fd, 0, 1 << 20), out = {}; if (b.readUInt32BE(0) !== 0x1a45dfa3) return null
  for (const s of elements(b)) if (s.id === 0x18538067) for (const t of elements(b, s.from, s.to)) { if (t.id === 0x1f43b675) break; if (t.id === 0x1654ae6b) for (const e of elements(b, t.from, t.to)) if (e.id === 0xae) {
    let kind = 0, codec = '', head; for (const x of elements(b, e.from, e.to)) if (x.id === 0x83) kind = b[x.from]; else if (x.id === 0x86) codec = b.toString('latin1', x.from, x.to).replace(/\0+$/, ''); else if (x.id === 0x63a2) head = b.subarray(x.from, x.to)
    if (kind === 1 && !out.picture) { out.picture = codec; out.fine = codec === 'V_AV1' && head?.length > 3 && !!(head[2] & 0x40); out.full = codec === 'V_AV1' && head?.length > 3 && !(head[2] & 0x10) && (head[2] & 0x0c) !== 0x0c } else if (kind === 2) out.sound ??= codec } }
  return out }
// ---- .mp4, .mov: boxes with a length and a name
function mp4(fd, size) {
  const out = {}; let at = 0, moov
  for (let n = 0; at + 8 <= size && n < 1000; n++) { const h = piece(fd, at, 16); let len = h.readUInt32BE(0); const name = h.toString('latin1', 4, 8); if (len === 1 && h.length === 16) len = Number(h.readBigUInt64BE(8)); else if (len === 0) len = size - at; if (len < 8) break; if (name === 'moov') { moov = piece(fd, at, Math.min(len, 1 << 26)); break } at += len }
  if (!moov) return null
  const boxes = function* (from, to) { while (from + 8 <= to) { const len = moov.readUInt32BE(from); if (len < 8 || from + len > to) return; yield { name: moov.toString('latin1', from + 4, from + 8), from: from + 8, to: from + len }; from += len } }
  const each = (from, to) => { for (const b of boxes(from, to)) { if (['trak', 'mdia', 'minf', 'stbl'].includes(b.name)) each(b.from, b.to); else if (b.name === 'stsd') for (const e of boxes(b.from + 8, b.to)) {
    const kind = e.name.trim(); if (/^(avc[13]|hvc1|hev1|av01|vp09|mp4v|ap(ch|cn|cs|co|4h|4x)|s263|jpeg|mjp[ab]|dvh[1e]|encv)$/.test(kind)) { if (!out.picture) { out.picture = kind; if (/^avc/.test(kind)) for (const x of boxes(e.from + 78, e.to)) if (x.name === 'avcC') out.fine = ![66, 77, 88, 100].includes(moov[x.from + 1]) } } else if (/^(mp4a|alac|ac-3|ec-3|Opus|fLaC|sowt|twos|lpcm|in24|\.mp3|samr)$/.test(kind)) out.sound ??= kind } } }
  each(8, moov.length); return out }

const SAID = { V_AV1: 'AV1', V_VP9: 'VP9', V_VP8: 'VP8', A_OPUS: 'Opus', A_VORBIS: 'Vorbis', avc1: 'H.264', avc3: 'H.264', hvc1: 'H.265', hev1: 'H.265', dvh1: 'Dolby Vision', dvhe: 'Dolby Vision', av01: 'AV1', vp09: 'VP9', mp4v: 'MPEG-4 Visual', mp4a: 'AAC' }
/** What a file holds: { form: 'webm' or 'mp4', picture, sound } as the names of the kinds, and `fine`: with colours or details that few players take. null: it is neither. */
export function facts(file) {
  const fd = openSync(file, 'r'); try { const size = statSync(file).size; if (size < 16) return null; let f = webm(fd), form = 'webm'; if (!f) { f = mp4(fd, size); form = 'mp4' } if (!f?.picture) return null
    return { form, picture: SAID[f.picture] ?? f.picture, sound: f.sound && (SAID[f.sound] ?? f.sound), fine: !!(f.fine || f.full) } } catch { return null } finally { closeSync(fd) } }
const stem = f => f.slice(0, -extname(f).length)
/** What is wrong with the videos below `dir`: [{ file, on, text, mend }]. `on` says where it does not play, `mend` whether making the pair helps. */
export function judge(dir, name = f => relative(ROOT, f).replaceAll('\\', '/')) {
  const all = walk(dir), out = [], pairs = new Map(); for (const f of all) pairs.set(stem(f), [...pairs.get(stem(f)) ?? [], f])
  for (const [, files] of pairs) {
    const known = files.map(f => ({ f, ...facts(f) })), good = known.find(k => k.form === 'mp4' && k.picture === 'H.264' && !k.fine && [undefined, 'AAC', '.mp3'].includes(k.sound)), free = known.find(k => k.form === 'webm' && k.picture === 'AV1' && !k.fine && [undefined, 'Opus'].includes(k.sound))
    const from = known.find(k => k.form === 'mp4') ?? known[0], say = (on, text) => out.push({ file: name(from.f), on, text, mend: true })
    const holds = k => k.form ? `holds ${k.picture}${k.fine ? ' of a kind that few players take' : ''}${k.sound ? ' with ' + k.sound : ''}` : 'cannot be read: it is damaged, or no film'
    if (known.length === 1 && !from.form) { out.push({ file: name(from.f), on: 'all', text: 'cannot be read: it is damaged, or no film' }); continue }
    if (!free) { const w = known.find(k => k.f !== from.f && /\.webm$/i.test(k.f)); say('linux', w ? `plays on Linux only where GStreamer is installed, for the .webm beside it ${holds(w)} and not AV1 with Opus` : from.form === 'webm' ? `${holds(from)}: Linux games play AV1 with Opus` : 'has no .webm beside it: on Linux it plays only where GStreamer is installed') }
    if (!good) say('others', from.form === 'webm' ? 'has no .mp4 beside it: Macs, iPhones and Windows may not play it' : `${holds(from)}: not every browser and system plays that, H.264 with AAC they do`) }
  return out }
/** The same in words, one text for each file. */
export const told = list => [...new Set(list.map(b => b.file))].map(f => { const of = list.filter(b => b.file === f); return `${f} ${of.map(b => b.text).join('. It also ')}${of.some(b => b.mend) ? `\nDo: tools/bones video add ${f}` : ''}` })
/** Takes out what a release for `system` does not need. Answers the names. */
export function thin(dir, system) {
  const gone = [], away = system === 'linux' ? /\.(mp4|m4v|mov)$/i : /\.webm$/i, stays = system === 'linux' ? f => { const k = facts(f); return k?.form === 'webm' && k.picture === 'AV1' && !k.fine } : f => facts(f)?.picture === 'H.264'
  const all = walk(dir); for (const f of all) if (away.test(f) && all.some(o => o !== f && stem(o) === stem(f) && !away.test(o) && stays(o))) { rmSync(f); gone.push(basename(f)) } return gone }

// ---- Making the pair
/** The two calls of ffmpeg, given what it can encode. Nothing of who filmed it, where and when goes along. */
export function calls(from, to, encoders, { whole = false } = {}) {
  const has = n => new RegExp(` ${n}\\b`).test(encoders), h264 = ['libx264', 'libopenh264', 'h264_videotoolbox'].find(has), av1 = ['libsvtav1', 'libaom-av1'].find(has), lack = [!h264 && 'H.264 (libx264)', !av1 && 'AV1 (libsvtav1)', !has('libopus') && 'Opus (libopus)'].filter(Boolean); if (lack.length) return { lack }
  // Sizes must be even; more than 1920 pixels take several times the work and show nothing more on a television in a game.
  const size = whole ? 'scale=trunc(iw/2)*2:trunc(ih/2)*2' : "scale=w='trunc(iw*min(1,1920/max(iw,ih))/2)*2':h='trunc(ih*min(1,1920/max(iw,ih))/2)*2'", head = ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-i', from, '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1', '-map_chapters', '-1', '-vf', size + ',format=yuv420p', '-ac', '2', '-ar', '48000']
  return { mp4: [...head, '-c:v', h264, ...h264 === 'libx264' ? ['-preset', 'slow', '-crf', '22', '-maxrate', '10M', '-bufsize', '20M'] : ['-b:v', '6M'], '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', to + '.mp4'],
    // At most 5 Mbit a second, and in a form that decodes easily: one thread of the player's machine does it. A picture that needs no other every two seconds: so far a jump has to decode at most.
    webm: [...head, '-c:v', av1, ...av1 === 'libsvtav1' ? ['-preset', '6', '-crf', '32', '-maxrate', '5M', '-bufsize', '10M', '-svtav1-params', 'fast-decode=1'] : ['-cpu-used', '6', '-row-mt', '1', '-crf', '32', '-b:v', '5M'], '-force_key_frames', 'expr:gte(t,n_forced*2)', '-c:a', 'libopus', '-b:a', '96k', to + '.webm'] } }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [what, where, system] = process.argv.slice(2)
  if (what === 'check' && where) for (const t of told(judge(join(ROOT, 'games', where, 'assets')).filter(w => !system || w.on === 'all' || w.on === system))) console.log(t)
  else if (what === 'thin' && where && system) thin(where, system)
  else { console.error('usage: node tools/videos.mjs check GAME [linux] | thin DIR linux|mac|windows'); process.exit(2) }
}
