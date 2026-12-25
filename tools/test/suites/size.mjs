import { web } from '../suite.mjs'
/// The kits as browsers fetch them, against the sizes they had.
export default { run: ['node', 'tools/test/size.mjs'], of: ['engine/', 'games/start', 'games/show_players', 'games/show_cast', 'tools/wasm', 'tools/build-web.sh', 'tools/test/size.mjs'], reads: [...web, 'film', '*package.blood'], guess: 45 }
