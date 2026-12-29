// The process of a game on a real iPhone (iphone.mjs): it starts the game through Xcode's `devicectl`, holds its console, and carries the link of link.mjs through the cable. It ends with the game.
//   node cable.mjs UDID ID     with BONES_LINK, the socket of the run on this Mac, and the game's settings in the environment as SIMCTL_CHILD_BONES_…, as for a simulator
// The game listens on the phone's own 127.0.0.1, which no network reaches, and only when it was built with BONES_CABLE. macOS's `usbmuxd` opens such a port through the cable for programs of this Mac;
// other apps on the phone could knock too, so the token of the run goes first, as everywhere.
import net from 'node:net'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const MUX = '/var/run/usbmuxd'
/// One question to usbmuxd as it goes over its socket: 16 bytes, then a property list.
export function question(o) {
  const b = Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict>${Object.entries({ ClientVersionString: 'bones', ProgName: 'bones', ...o }).map(([k, v]) => `<key>${k}</key>${typeof v === 'number' ? `<integer>${v}</integer>` : `<string>${v}</string>`}`).join('')}</dict></plist>`), h = Buffer.alloc(16)
  h.writeUInt32LE(b.length + 16, 0); h.writeUInt32LE(1, 4); h.writeUInt32LE(8, 8); h.writeUInt32LE(1, 12); return Buffer.concat([h, b])
}
/// usbmuxd wants a port with its two bytes the other way round.
export const swapped = p => (p & 255) << 8 | p >> 8
/// The number usbmuxd gives a phone on the cable, from its list: undefined when it is not plugged in.
export function numberOf(list, udid) { for (const [d] of list.matchAll(/<key>Properties<\/key>\s*<dict>[\s\S]*?<\/dict>/g)) if (d.includes(`<string>${udid}</string>`) && /<string>USB<\/string>/.test(d)) return +/<key>DeviceID<\/key>\s*<integer>(\d+)/.exec(d)[1] }
const ask = (s, o) => new Promise((ok, no) => {
  let b = Buffer.alloc(0); const end = () => no(new Error('usbmuxd hung up')), on = d => { b = Buffer.concat([b, d]); const n = b.length >= 16 ? b.readUInt32LE(0) : Infinity; if (b.length < n) return; s.off('data', on); s.off('close', end); s.pause(); if (b.length > n) s.unshift(b.subarray(n)); ok(b.subarray(16, n).toString()) }
  s.on('data', on); s.once('close', end); s.write(question(o)); s.resume()
})
/// The numbers of the phones on the cable, at once: `devicectl` takes seconds to tell as much.
export const plugged = list => [...list.matchAll(/<key>Properties<\/key>\s*<dict>([\s\S]*?)<\/dict>/g)].filter(([, d]) => /<string>USB<\/string>/.test(d)).map(([, d]) => /<key>SerialNumber<\/key>\s*<string>([^<]+)/.exec(d)?.[1]).filter(Boolean)
export async function usb() { const s = net.connect(MUX); s.on('error', () => {}); try { return plugged(await ask(s, { MessageType: 'ListDevices' })) } catch { return [] } finally { s.destroy() } }
/// A connection to `port` of the phone, or null while nobody listens there.
export async function dial(udid, port) {
  const s = net.connect(MUX); s.on('error', () => {})
  try { const id = numberOf(await ask(s, { MessageType: 'ListDevices' }), udid); if (id !== undefined && /<key>Number<\/key>\s*<integer>0<\/integer>/.test(await ask(s, { MessageType: 'Connect', DeviceID: id, PortNumber: swapped(port) }))) return s } catch { /* asked again */ }
  s.destroy(); return null
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [udid, id] = process.argv.slice(2), sock = process.env.BONES_LINK, port = 20000 + Math.floor(Math.random() * 40000), env = { ...process.env }
  // devicectl hands on what begins with DEVICECTL_CHILD_: unlike its arguments, nobody else on this Mac can read that.
  for (const [k, v] of Object.entries(process.env)) if (/^SIMCTL_CHILD_BONES_/.test(k)) env[k.replace('SIMCTL', 'DEVICECTL')] = v
  if (sock) env.DEVICECTL_CHILD_BONES_LINK = `cable:${port}`
  const p = spawn('/usr/bin/xcrun', ['devicectl', 'device', 'process', 'launch', '--console', '--terminate-existing', '--device', udid, id], { env, stdio: ['ignore', 'pipe', 'pipe'] })
  // How far it has come, for link.mjs, which reads that from a file beside the socket.
  const far = drawn => { if (sock) writeFileSync(sock + '.start', `0 ${drawn}\n`) }; far(0)
  for (const s of [p.stdout, p.stderr]) createInterface({ input: s }).on('line', l => { process.stdout.write(l.replaceAll(udid, 'the phone') + '\n'); if (/^\[bones\] first picture after /.test(l)) far(1) })
  if (sock) net.createServer({ pauseOnConnect: true }, async c => { let gone = false; c.on('error', () => {}); c.on('close', () => { gone = true }); let s; while (!gone && !(s = await dial(udid, port))) await new Promise(r => setTimeout(r, 200)); if (gone) return s?.destroy(); c.on('close', () => s.destroy()); s.on('close', () => c.destroy()); s.pipe(c); c.pipe(s) }).listen(sock)
  p.on('error', e => { console.log(e.message); process.exit(127) }); p.on('close', c => process.exit(c ?? 1))
}
