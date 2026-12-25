/// Every starter in a browser without WebGPU: a merge without a clash can still give one a thing that WebGL2 does not have.
export default { run: ['node', 'tools/test/webgl-starters.mjs'], of: ['engine/rhi', 'engine/wgsl', 'engine/gfx', 'engine/sky', 'engine/kit', 'games/start_', 'tools/browser.mjs', 'tools/test/webgl-starters.mjs'], guess: 400, extra: true, card: true }
