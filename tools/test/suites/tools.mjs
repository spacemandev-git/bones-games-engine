import { node } from '../suite.mjs'
export default { run: node('tools', 'tools/agent/test/start.test.mjs', 'tools/agent/test/share.test.mjs', 'tools/agent/test/runner.test.mjs'), of: ['*'], guess: 15 }
