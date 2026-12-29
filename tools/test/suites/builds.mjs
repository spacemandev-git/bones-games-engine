import { node } from '../suite.mjs'
export default { run: node('builds', 'tools/agent/test/lock.test.mjs', 'tools/agent/test/go.test.mjs'), of: ['tools/blood', 'tools/seed-store.sh', 'tools/fetch-native.sh', 'tools/worktree.sh', 'tools/build-web.sh', 'tools/agent/', 'tools/wasm/'], guess: 20 }
