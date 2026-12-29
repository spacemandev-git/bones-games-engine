// What a page does to reach `engine/rtc`; tools/test/rtc.mjs runs it in browsers.

/** The SDP that a browser has to be given for the card of the other end. `offers`: that end offers, and this browser answers.
 *  The offering end is called (`actpass`), the answering one calls (`active`). Port 5000 and one application line: nothing else is agreed on. */
export function sdpOf(card, offers) {
  const [head, ...places] = card.trim().split('\n'), [version, ufrag, pwd, print] = head.split(' ')
  if (version !== '1') throw Error('not a card of version 1')
  return ['v=0', 'o=- 1 1 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    `a=ice-ufrag:${ufrag}`, `a=ice-pwd:${pwd}`, `a=fingerprint:sha-256 ${print.match(/../g).join(':').toUpperCase()}`,
    `a=setup:${offers ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144',
    ...places.map((p, i) => { const [kind, ip, port] = p.split(' '); return `a=candidate:${i + 1} 1 udp ${kind === 'h' ? 2113937151 - i : 1677729535 - i} ${ip} ${port} typ ${kind === 'h' ? 'host' : 'srflx raddr 0.0.0.0 rport 0'}` }), ''].join('\r\n')
}
/** The card of this browser, from its own SDP once that has the places in it. */
export function cardOf(sdp) {
  const one = r => sdp.match(r)[1], print = one(/^a=fingerprint:sha-256 (\S+)/mi).replaceAll(':', '').toLowerCase()
  const places = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/gmi)].map(m => `${m[3] === 'host' ? 'h' : 's'} ${m[1]} ${m[2]}`)
  return [`1 ${one(/^a=ice-ufrag:(\S+)/m)} ${one(/^a=ice-pwd:(\S+)/m)} ${print}`, ...places.slice(0, 12)].join('\n')
}

const until = async (done, ms, what) => { for (const t = performance.now(); !done();) { if (performance.now() - t > ms) throw Error(`${what}: not within ${ms} ms`); await new Promise(r => setTimeout(r, 2)) } }
const letters = (size, k) => { const b = new Uint8Array(size); for (let i = 0; i < size; i++) b[i] = i * 7 + k * 13 + (i >> 8); return b }
/** Connects to `rtc_echo`. `offers`: this page makes the offer. Gives back everything that belongs to the connection. */
export async function connect(url, offers) {
  const c = { said: [], began: performance.now() }, ws = c.ws = new WebSocket(url)
  ws.onmessage = m => c.said.push(m.data)
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(Error('no WebSocket')) })
  const pc = c.pc = new RTCPeerConnection()
  const open = (id, how) => { const d = pc.createDataChannel('', { negotiated: true, id, ...how }); d.binaryType = 'arraybuffer'; return d }
  c.loose = open(0, { ordered: false, maxRetransmits: 0 }); c.firm = open(1, { ordered: true })
  const gathered = new Promise(ok => { pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && ok() })
  if (offers) {
    await pc.setLocalDescription(); await gathered; ws.send(cardOf(pc.localDescription.sdp))
    await until(() => c.said.length, 60000, 'their card'); await pc.setRemoteDescription({ type: 'answer', sdp: sdpOf(c.said[0], false) })
  } else {
    ws.send('offer'); await until(() => c.said.length, 60000, 'their card'); await pc.setRemoteDescription({ type: 'offer', sdp: sdpOf(c.said[0], true) })
    await pc.setLocalDescription(); await gathered; ws.send(cardOf(pc.localDescription.sdp))
  }
  c.card = cardOf(pc.localDescription.sdp)
  await until(() => c.loose.readyState === 'open' && c.firm.readyState === 'open', 60000, `open channels (${pc.iceConnectionState}, ${pc.connectionState}, ${c.said.at(-1)})`)
  c.took = performance.now() - c.began
  return c
}
/** Sends `count` messages of 1 byte to 16 KB, at most `ahead` of them unanswered, and compares what comes back. */
export async function echo(channel, count, ahead) {
  const sizes = [1, 20, 200, 1132, 1133, 4000, 16384], open = new Map(), given = new Set(), firm = channel.ordered; let back = 0, bad = 0, next = 0
  // Loose ones may be lost: when nothing has come for a while, those under way count as that. Where only the machine stood still they come after all, whole: late is not wrong.
  channel.onmessage = m => {
    const b = new Uint8Array(m.data), same = k => { const w = letters(sizes[k % 7], k); return w.length === b.length && w.every((x, i) => x === b[i]) }
    const k = firm ? next++ : [...open.keys()].find(same); if (k !== undefined && same(k)) { open.delete(k); back++ } else { const late = [...given].find(same); if (late === undefined) bad++; else given.delete(late) }
  }
  const t = performance.now(); let moved = t, was = 0
  for (let k = 0; k < count || open.size;) {
    while (k < count && open.size < ahead) { open.set(k, 1); channel.send(letters(sizes[k % 7], k)); k++ }
    await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0) })
    if (back !== was) { was = back; moved = performance.now() } else if (performance.now() - moved > (firm ? 60000 : 300)) { if (firm) break; for (const k of open.keys()) given.add(k); open.clear(); moved = performance.now() }
  }
  return { sent: count, back, bad, ms: Math.round(performance.now() - t) }
}
/** What the browser itself says of the connection. */
export async function facts(pc) {
  const t = [...(await pc.getStats()).values()].find(x => x.type === 'transport')
  return { dtls: t?.tlsVersion, cipher: t?.dtlsCipher, state: t?.dtlsState, role: t?.dtlsRole }
}
