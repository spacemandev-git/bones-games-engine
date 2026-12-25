/// A guest in Chromium without the host's graft: turned away, gets it through the relay, and plays the same bits.
export default { run: ['sh', '-c', `tools/blood build relay.main -o build/relay && tools/blood build start_coop.main -o build/start_coop && BONES_THREADS=0 tools/build-web.sh start_coop && tools/graft.sh build gusty_night &&
    BONES_GRAFTS=$PWD/build/grafts/gusty_night.graft BONES_ASSETS=$PWD/games/start_coop/assets exec node tools/net-web.mjs start_coop 600 "80 10 2 1"`], of: ['start_coop', 'graft', 'net'], guess: 90, extra: true, card: true }
