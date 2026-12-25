import { bones, node } from '../suite.mjs'
export default { run: node('font'), of: ['letters', 'font_tool', 'assets_tool', 'tools/web-fonts.mjs', 'tools/pack.sh', 'tools/pack-assets.sh', 'tools/font-licences.mjs', 'tools/agent/font.mjs', 'tools/agent/cli.mjs'], reads: [...bones, 'engine/ui/', 'gputest', 'games/gputest/', 'tools/assets.sh'], guess: 5 }
