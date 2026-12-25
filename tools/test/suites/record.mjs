import { bones, played } from '../suite.mjs'
export default { run: ['node', 'tools/test/record.mjs'], of: [...played, 'episode', 'record', 'record_check', 'show_neon', 'show_worlds', 'tools/test/record.mjs'], reads: [...bones, 'engine/episode/README.md'], guess: 35, card: true }
