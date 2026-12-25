import { web } from '../suite.mjs'
/// Letters that a browser build leaves out come as files when they are first drawn.
export default { run: ['sh', '-c', "BONES_THREADS=0 BONES_WITHOUT='serif heavy' tools/build-web.sh ui_demo build/test/letters && exec node tools/test/letters.mjs"],
  of: ['engine/ui/', 'engine/held', 'tools/wasm/held', 'tools/web-fonts.mjs', 'tools/test/letters.mjs'], reads: [...web, 'ui_demo', '*package.blood'], guess: 30, card: true }
