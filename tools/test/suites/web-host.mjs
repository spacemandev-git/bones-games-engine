import { web } from '../suite.mjs'
/// Every case with the game on the page, every case with it in a worker, and what has a page or a browser of its own.
export default { parts: Object.fromEntries(['page', 'worker', 'rest'].map(p => [p, { run: ['node', 'tools/test-web-host.mjs', '', p] }])),
  of: ['engine/plat', 'engine/rhi', 'tools/browser.mjs', 'tools/test-web-host.mjs'], reads: [...web, 'tools/pack.html', 'site/player.html'], guess: 200, card: true }
