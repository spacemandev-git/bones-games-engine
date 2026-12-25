import { bones } from '../suite.mjs'
export default { run: ['node', 'tools/test/graft.mjs'], of: ['graft', 'nerve', 'wasm', 'logic', 'graft_lab', 'graft_bad', 'grafts/', 'tools/graft.sh', 'tools/wasm-ld-graft.sh', 'tools/test/graft.mjs'], reads: [...bones, 'graft_tool'],
  guess: 45, card: true, bare: ['node', 'tools/test/graft.mjs', '--no-web'] }
