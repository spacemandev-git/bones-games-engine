/// Sixteen players in one room by one link, through an HTTPS proxy: browsers and native games, late, hidden and gone. Then two people with real keys and a thumb.
export default { run: ['sh', '-c', 'tools/blood build relay.main -o build/relay && tools/blood build start_party.main -o build/start_party && tools/build-web.sh start_party && node tools/net-share.mjs 16 && exec node tools/net-person.mjs'],
  of: ['lobby', 'net', 'rtc', 'start_party', 'relay', 'engine/rhi/web', 'tools/agent/share.mjs', 'tools/net-share.mjs', 'tools/net-person.mjs'], guess: 140, extra: true, card: true }
