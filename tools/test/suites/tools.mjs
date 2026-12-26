import { node } from '../suite.mjs'
export default { run: node('tools', 'tools/agent/test/idea.test.mjs', 'tools/agent/test/start.test.mjs', 'tools/agent/test/empty.test.mjs', 'tools/agent/test/share.test.mjs', 'tools/agent/test/release.test.mjs', 'tools/agent/test/runner.test.mjs', 'tools/agent/test/windows.test.mjs'), of: ['*', 'README.md', '.github/'], guess: 15 }
