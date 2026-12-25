export default { run: ['sh', '-c', 'tools/blood build relay.main -o build/relay && exec node tools/test/relay.mjs'], of: ['relay', 'tools/test/relay.mjs'], reads: [], guess: 11 }
