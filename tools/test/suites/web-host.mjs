import { web } from '../suite.mjs'
export default { run: ['node', 'tools/test-web-host.mjs'], of: ['engine/plat', 'engine/rhi', 'tools/browser.mjs', 'tools/test-web-host.mjs'], reads: [...web, 'tools/pack.html', 'site/player.html'], guess: 13, card: true }
