### Fixed
- `rtc`: on a line that is dead for a moment now and then, or loses a few packets, games between browsers and native games stood still for up to 1.7 s now and then, although the line was dead for 150 ms: a single lost message set off the alarm for a silent line, which shrinks what may be under way to one packet and waits twice as long each time. Now only silence does that, and even then a packet a round trip goes out, so that the game goes on as soon as the line is back.

### Added
- `realm`: players in browsers get a direct line to the server beside their WebSocket (a WebRTC data channel), so one lost packet no longer holds up all that come after it. The session moves over by itself, goes home to the WebSocket after a second of silence and tries again later; nobody leaves, no input counts twice, and games change nothing. The server finds its address on its network cards; `--address` says it where a router or a container is in between, `--address none` turns it all off, and `RealmDesc.stun` names a server to ask.
- `tools/relay`, `net.Wire`: players who find no direct line to each other, or look for none, get one to the relay in the same way, beside their WebSocket. The relay learns nothing new. It needs this version of the relay and UDP to reach it (`--address`, as above); old relays and old games go on as before. `Wire.beside_relay` says whether it stands.
- `ws.Lines`: the same for a server of your own.
- `net.Beside`: that line for a client of your own, beside any connection that can carry two cards.
- `rtc.Host`: many peers behind one UDP socket, for a server that browsers call. It calls nobody and gives no address more bytes than came from it before that one has proven itself.
- `ws.Reach`: where browsers find this machine, from its network cards or from a name.
- `tools/swarm`: `direct=2` gives players direct lines beside their WebSockets, some of which die in silence; hostile clients `cards`, `stuns` and `lines`.
- `tools/net_line`: browsers with and without a direct line, and `CUT=` lets UDP die in the middle or from the start.
- `tools/test/line.mjs`: a real browser against a real world server, with the direct line and without.
