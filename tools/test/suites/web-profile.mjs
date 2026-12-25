import { bones } from '../suite.mjs'
/// The profiler for browsers against loads that are known. It measures time, so nothing runs beside it.
export default { run: ['sh', '-c', 'BONES_THREADS=0 tools/build-web.sh render_demo && exec node tools/test/profile-web.mjs'],
  of: ['engine/rhi/web', 'engine/agent', 'tools/browser.mjs', 'tools/profile-web.mjs', 'tools/agent/profile', 'tools/test/profile-web.mjs'], reads: [...bones, 'render_demo'], guess: 45, card: true, alone: true }
