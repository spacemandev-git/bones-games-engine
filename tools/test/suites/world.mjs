import { node, whole } from '../suite.mjs'
export default { run: node('world'), of: ['tools/agent', 'start_world'], reads: whole, guess: 40 }
