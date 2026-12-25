/// The game for the web site, by real keys, mouse and thumb: alone, by a link carried by hand and without any server, by one link for all, and with native games.
export default { run: ['sh', '-c', 'tools/blood build relay.main -o build/relay && tools/blood build dogfight.main -o build/dogfight && tools/build-web.sh dogfight && exec node tools/net-dogfight.mjs'],
  of: ['dogfight', 'lobby', 'net', 'rtc', 'relay', 'engine/rhi/web', 'tools/agent/share.mjs', 'tools/net-dogfight.mjs'], guess: 200, extra: true, card: true }
