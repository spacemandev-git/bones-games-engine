import { web } from '../suite.mjs'
/// The kits as browsers fetch them, against the sizes they had, and whether what a game does without is gone from it.
const run = what => ({ run: ['node', 'tools/test/size.mjs', what], games: l => ['node', 'tools/test/size.mjs', what, `--of=${l}`] })
export default { parts: { kits: run('kits'), parts: run('parts') },
  of: ['engine/', 'games/start', 'games/show_players', 'tools/wasm', 'tools/build-web.sh', 'tools/test/size.mjs'], reads: [...web, '*package.blood'], guess: 60 }
