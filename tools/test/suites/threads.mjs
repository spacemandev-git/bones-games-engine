/// Games on several threads in browsers: the same bits, and every way back to one thread.
export default { run: ['sh', '-c', 'for g in same starter start_tiles; do tools/build-web.sh $g || exit 1; done; node tools/test-threads.mjs && exec node tools/test-web-threads.mjs'], of: ['par', 'engine/rhi/web', 'tools/wasm'], guess: 60, extra: true, card: true, alone: true }
