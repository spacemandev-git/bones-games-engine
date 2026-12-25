import { node, played } from '../suite.mjs'
/// Every kind of `bones new`, whole and `--empty`, playtested as it is made.
export default { run: node('kinds'), of: [...played, 'engine/kit', 'games/start_'], guess: 300, extra: true }
