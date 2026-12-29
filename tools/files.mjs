// The files of a game or a package, for all tools that look through them.
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'; import { dirname, join } from 'node:path'
/** All files under a folder, with their paths; none when it is not there. What is made in it (build/), what others wrote (node_modules, .git) and a package of its own inside it do not belong to it. */
export const files = d => { let all; try { all = readdirSync(d, { withFileTypes: true }) } catch { return [] }
  return all.flatMap(e => { const f = join(d, e.name); return !e.isDirectory() ? [f] : /^(build|node_modules|\.git|\.blood)$/.test(e.name) || existsSync(join(f, 'package.blood')) ? [] : files(f) }) }
/** Copies a file, with the folders on its way. The copy can be written, also when the engine it comes from can only be read. */
export const copy = (from, to) => { mkdirSync(dirname(to), { recursive: true }); copyFileSync(from, to); chmodSync(to, statSync(to).mode | 0o200) }
