/// Sixteen players in one room by one link, through an HTTPS proxy: browsers and native games, late, hidden and gone. Then two people with real keys and a thumb.
/// BONES_AGENT=1, for the players' settings stand in an address that is not this machine's: a build for players would not listen to them.
export default { run: ['sh', '-c', 'tools/blood build relay.main -o build/relay && tools/blood build start_party.main -o build/start_party && BONES_AGENT=1 tools/build-web.sh start_party && node tools/net-share.mjs 16 && exec node tools/net-person.mjs'],
  of: ['lobby', 'net', 'rtc', 'start_party', 'relay', 'engine/rhi/web', 'tools/agent/share.mjs', 'tools/net-share.mjs', 'tools/net-person.mjs'], guess: 140, extra: true, card: true }
