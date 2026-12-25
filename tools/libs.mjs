// Where Blood keeps the libraries that package.lock names: in the user's cache, for all checkouts, since 0.0.23.
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const home = () => process.env.BLOOD_PKG_CACHE || join(process.env.BLOOD_CACHE_DIR || (process.platform === 'win32' ? join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData/Local'), 'blood/cache') : join(homedir(), '.cache/blood')), 'v1/pkgs')
/// The libraries of the checkout at `root`, each with its version and folder. `here` is false before `blood pkg fetch`.
export const libs = root => readFileSync(join(root, 'package.lock'), 'utf8').split('LockedDep {').slice(1).map(d => {
  const one = re => re.exec(d)?.[1] ?? '', dir = join(home(), one(/blake3:(\w+)/))
  return { name: one(/name: "([^"]+)"/), version: one(/ref: "refs\/tags\/([^"]+)"/), dir, here: existsSync(dir) }
})
