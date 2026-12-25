import { web } from '../suite.mjs'
/// The kits as browsers fetch them, against the sizes they had.
export default { run: ['node', 'tools/test/size.mjs'], of: ['engine/', 'games/start', 'games/show_players', 'tools/wasm', 'tools/build-web.sh', 'tools/test/size.mjs'], reads: [...web, '*package.blood'], guess: 45 }
