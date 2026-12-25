import { bones, played } from '../suite.mjs'
export default { run: ['node', 'tools/test/record.mjs'], of: [...played, 'episode', 'record', 'record_check', 'show_neon', 'tools/test/record.mjs'], reads: [...bones, 'engine/episode/README.md'], guess: 20, card: true }
