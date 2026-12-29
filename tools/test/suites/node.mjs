import { node } from '../suite.mjs'
/// Our command-line programs as WebAssembly in Node: on Windows `tools/bones model` and others run so, and the bytes must be those of the native program.
export default { run: node('node'), of: ['tools/node/', 'tools/wasm/threads', 'tools/wasm-ld-threads.sh', 'model_demo', 'engine/model/'], guess: 60 }
