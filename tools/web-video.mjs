// node tools/web-video.mjs DIR: gives the browser build in DIR what plays videos, engine/rhi/web/video.js, if its game.wasm asks for it. From any other host.js loses the lines that begin with /*video*/,
// so a game without a video carries nothing of all that. Which games ask: those that name a video file (tools/wasm/held.mjs), and those that use engine/video themselves.
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const dir = process.argv[2], host = join(dir, 'host.js'), src = join(import.meta.dirname, '../engine/rhi/web/video.js'), line = /^[ \t]*\/\*video\*\/ .*\n/gm
const plays = WebAssembly.Module.imports(new WebAssembly.Module(readFileSync(join(dir, 'game.wasm')))).some(i => i.name === 'bones_gpu_video_open'), text = readFileSync(host, 'utf8')
if (!plays) { writeFileSync(host, text.replace(line, '')); rmSync(join(dir, 'video.js'), { force: true }) } else {
  const on = text.replace(/^\/\*video\*\/ const VIDEO = \w+$/m, '/*video*/ const VIDEO = true'); if (!on.includes('VIDEO = true')) { console.error('web-video: host.js has no place for videos any more'); process.exit(1) }
  writeFileSync(host, on); copyFileSync(src, join(dir, 'video.js')) }
