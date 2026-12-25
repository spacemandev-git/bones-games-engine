/// Model files in other hands: the Khronos validator and three.js in a browser. By name, for both have to be fetched first: npm ci --prefix tools/test/viewers
export default { run: ['node', '--test', '--test-force-exit', 'tools/test/viewers/viewers.test.mjs'], of: ['engine/gltf', 'engine/model', 'games/studio', 'tools/test/viewers/'], guess: 60, extra: true, card: true }
