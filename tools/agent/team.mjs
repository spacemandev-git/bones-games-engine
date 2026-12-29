// `bones team N` and `bones join`: several agents or people add features to one game at the same time, each in a checkout of their own, and one command brings the work together. Git does all of it:
// a branch GAME-team/1 with a worktree beside the game's repository (for a game in games/ of the engine: tools/worktree.sh). Nobody is started here. A game's repository is the usual case; build/ and
// everything else that is written lies in the checkout, so nobody waits for or spoils the builds of another.
import { existsSync, readFileSync, readdirSync, rmSync, rmdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { HOME, ROOT, Refusal, exec, game, lock, ours, real, theOne } from './core.mjs'

const run = (cwd, ...a) => exec('git', a, { cwd, limit: 2e7, env: { LC_ALL: 'C' } })
const git = async (cwd, ...a) => { const r = await run(cwd, ...a); if (r.code) throw new Refusal(`git ${a.join(' ')}: ${r.all.trim()}`); return r.out.trim() }
/// Where the game `g` lies: `top` is its repository and `sub` its folder there; `team` begins the names of the branches.
async function home(g) {
  const dir = real(ours(join(ROOT, 'games', g))), r = await run(dir, 'rev-parse', '--show-toplevel'); if (r.code) throw new Refusal(`${g} is in no Git repository, and branches are what a team works on`, `cd ${dir} && git init && git add -A && git commit -m "${g}"`)
  const top = resolve(r.out.trim()), here = { g, top, sub: relative(top, dir).replaceAll('\\', '/'), team: `${g}-team/` }, on = await git(top, 'branch', '--show-current')
  if (on.startsWith(here.team)) throw new Refusal(`this is the checkout of ${on}`, `stand in that of the whole game: git worktree list`)
  const open = await git(top, 'status', '--porcelain', '--', here.sub || '.'); if (open) throw new Refusal(`${g} has changes that are not committed, so nobody else would have them:\n${open}`, 'commit them first'); return here
}
/// The checkouts of the team: [{ name, at }].
export async function team({ top, team }) {
  return (await git(top, 'worktree', 'list', '--porcelain')).split(/\n\n+/).map(b => ({ name: /^branch refs\/heads\/(.*)$/m.exec(b)?.[1], at: resolve(/^worktree (.*)$/m.exec(b)?.[1] ?? '.') })).filter(w => w.name?.startsWith(team)).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
}
export async function make(h, n) {
  const has = await team(h), made = []
  for (let i = 1; i <= n; i++) { const name = h.team + i; if (has.some(w => w.name === name)) continue
    if (HOME) await git(h.top, 'worktree', 'add', '-q', '-b', name, join(dirname(h.top), name)); else { const r = await exec('sh', ['tools/worktree.sh', name, 'HEAD'], { cwd: h.top }); if (r.code) throw new Refusal(r.all.trim()) } made.push(name) }
  return { all: await team(h), made }
}

// What a game calls by name. Two branches that bring the same one do not always meet in a line, so Git says nothing.
const ITEM = /^(?:@\w+(?:\([^)]*\))?\s+)*(?:(?:pub|priv|linear|extern)\s+)*(struct|enum|trait|fn|const|type|service|layer)\s+(\w[\w.]*)/, TEXT = '"((?:[^"\\\\$]|\\\\.)*)"'
const CALLS = [[new RegExp(`\\.bind\\(\\s*${TEXT}`, 'g'), 'control'], [/\.bind\([^)]*?\b(KEY_\w+)/g, 'key'], [/\.bind\([^)]*?\b(PAD_\w+)/g, 'button'], [new RegExp(`\\.(?:add_)?sound\\(\\s*${TEXT}`, 'g'), 'sound'], [new RegExp(`\\.(?:add_)?effect\\(\\s*${TEXT}`, 'g'), 'effect'],
  [new RegExp(`\\bagent\\.goal\\(\\s*${TEXT}`, 'g'), 'goal'], [new RegExp(`\\blogic\\.save\\(\\s*${TEXT}`, 'g'), 'save'], [/\bDep\s*\{\s*name:\s*"([^"]+)"/g, 'package']]
const LINES = '^namespace |^test "|^(entity|prefab) |^(@|pub |priv |linear |extern |struct |enum |trait |fn |const |type |service |layer )|\\.(bind|sound|add_sound|effect|add_effect|goal|save)\\(|Dep *\\{|^screen |^ +(pub )?[a-z_0-9]+: '
/// The names of the game as it is in `commit`: Map of `key KEY_B` to where it stands.
export async function names({ top, sub }, commit) {
  const r = await run(top, 'grep', '-nE', LINES, commit, '--', ...['*.blood', '*.scene', '*.ui'].map(f => sub ? `${sub}/${f}` : f)), all = new Map(), space = new Map(); if (r.code > 1) throw new Refusal(r.all.trim())
  for (const l of r.out.split('\n')) {
    const m = /^[^:]+:(.+?):(\d+):(.*)$/.exec(l); if (!m) continue; const [, f, n, text] = m, t = text.replace(/(^|\s)\/\/.*$/, ''), put = k => { if (!all.has(k)) all.set(k, `${f}:${n}`) }
    if (f.endsWith('.scene')) { const e = /^(entity|prefab)\s+([\w-]+)/.exec(t); if (e) put(`${e[1]} ${e[2]}`); continue }
    if (f.endsWith('.ui')) { const s = /^screen\s+(\S+)(?:.*\bkey=(\w+))?/.exec(t); if (s) { put(`screen ${s[1]}`); if (s[2]) put(`key KEY_${s[2].toUpperCase()}`) } continue }
    const field = basename(f) === 'features.blood' && /^ +(?:pub )?(\w+): /.exec(t)?.[1]; if (field) put(`feature ${field}`)
    const ns = /^namespace\s+(\S+)/.exec(t)?.[1]; if (ns) { space.set(f, ns); continue }
    const item = ITEM.exec(t), test = /^test "([^"]*)"/.exec(t); if (item) put(`${item[1]} ${space.get(f)}.${item[2]}`); if (test) put(`test "${test[1]}" of ${space.get(f)}`)
    for (const [re, what] of CALLS) for (const c of t.matchAll(re)) put(`${what} ${c[1]}`)
  }
  return all
}
/// What `name` and the game as joined so far have both added since they parted: [{ what, mine, theirs }], and the packages that are new. Who has merged the game into their branch has seen the names and means them.
export async function clashes(h, name) {
  const base = await git(h.top, 'merge-base', 'HEAD', name), [was, now, its] = await Promise.all([base, 'HEAD', name].map(c => names(h, c))), own = [...its].filter(([k]) => !was.has(k))
  return { same: own.filter(([k]) => now.has(k) && !k.startsWith('package ')).map(([what, mine]) => ({ what, mine, theirs: now.get(what) })), packages: own.filter(([k]) => k.startsWith('package ')).map(([k]) => k.slice(8)) }
}
/// Merges one branch after the other. One that meets the game stays out whole, with the reason, so nothing is ever half joined.
export async function join_(h) {
  const said = [], out = [], joined = []; const all = await team(h); if (!all.length) throw new Refusal(`${h.g} has no team`, `bones team 3 makes three checkouts of it`)
  for (const { name, at } of all) {
    const stays = (why, todo) => { out.push(name); said.push(`${name} stays out: ${why}\n  Do: ${todo}`) }, main = await git(h.top, 'branch', '--show-current') || await git(h.top, 'rev-parse', 'HEAD'), mend = `cd ${at} && git merge ${main}, then `
    const open = await git(at, 'status', '--porcelain'); if (open) { stays(`it holds what is not committed:\n${open.replace(/^/gm, '    ')}`, `commit it there: cd ${at}`); continue }
    if (await git(h.top, 'rev-list', '--count', `HEAD..${name}`) === '0') { said.push(`${name}: nothing new`); continue }
    const { same, packages } = await clashes(h, name); if (same.length) { stays(`it has names that the game has got meanwhile\n${same.map(s => `    ${s.what}: ${s.mine} and ${s.theirs}`).join('\n')}`, `change them there (cd ${at}), commit and join again. When all of them are meant to be the same: git merge ${main} there, which says so`); continue }
    const r = await run(h.top, 'merge', '--no-edit', name); if (!r.code) { joined.push(name); said.push(`${name} is joined${packages.length ? `; new packages: ${packages.join(', ')}` : ''}`); continue }
    const met = (await git(h.top, 'diff', '--name-only', '--diff-filter=U')).split('\n').filter(Boolean); if (!met.length) throw new Refusal(`git merge ${name}: ${r.all.trim()}`); await git(h.top, 'merge', '--abort')
    stays(`both changed the same lines of ${met.join(', ')}`, `${mend}settle these files${met.some(f => f.endsWith('.scene')) ? ' (things of a feature stand best in a scene of its own: g.level.also("NAME"))' : ''}; commit and join again`)
  }
  return { said, out, joined }
}
/// Takes away the checkouts whose work is joined. What would be lost stays, and is told.
export async function part(h) {
  const said = []
  for (const { name, at } of await team(h)) {
    if ((await run(h.top, 'merge-base', '--is-ancestor', name, 'HEAD')).code) { said.push(`${name} stays: its work is not joined`); continue }
    const lost = (await git(at, 'status', '--porcelain', '--ignored')).split('\n').filter(l => l && !/^!! (.*\/)?(build|node_modules|third_party|\.blood)\/$/.test(l)); if (lost.length) { said.push(`${name} stays: ${at} holds what is not committed:\n${lost.join('\n')}`); continue }
    if (!HOME) { const r = await exec('sh', ['tools/worktree.sh', '--remove', name], { cwd: h.top }); said.push(r.code ? `${name} stays: ${r.all.trim()}` : `${name} is gone`); continue }
    await git(h.top, 'worktree', 'remove', '--force', at); await git(h.top, 'branch', '-q', '-D', name); try { rmdirSync(dirname(at)) } catch {} said.push(`${name} is gone`)
  }
  if (HOME) await sweep(); return said
}
/// Games of one name that lie side by side have a copy of the engine each to be built in (alone.mjs), and the compiler a store of some GB for it. Those of folders that are gone go.
async function sweep() {
  const all = dirname(ROOT), ws = join(process.env.BLOOD_CACHE_DIR || join(homedir(), '.cache/blood'), 'v1/ws'), read = f => { try { return readFileSync(f, 'utf8') } catch { return '' } }
  for (const n of readdirSync(all)) { const m = /^(engine-[0-9a-f]+)-\d+$/.exec(n), at = join(all, n); if (!m) continue
    await lock(join(all, `${m[1]}.lock`), () => { if (Object.values(JSON.parse(read(join(at, 'owners')) || '{}')).some(d => existsSync(join(d, 'package.blood')))) return
      for (const s of existsSync(ws) ? readdirSync(ws) : []) if (['"', '/'].some(e => read(join(ws, s, 'origin')).includes(`"physical_path":${JSON.stringify(real(at)).slice(0, -1)}${e}`))) rmSync(join(ws, s), { recursive: true, force: true }); rmSync(at, { recursive: true, force: true }) }) }
}

const which = g => { const n = g ?? theOne(); if (!n) throw new Refusal('of which game?', 'name it, or stand in its folder'); game(n); return n }
export const TEAM = {
  team: {
    about: 'Checkouts of one game for several agents or people who work at the same time: `team 5` makes five, each on a branch of its own with builds of its own, and says where; it starts nobody. `join` brings their work together, `team --remove` takes away those whose work is joined.',
    args: { many: { type: 'string', pos: 0, about: 'how many there shall be; with --remove the game' }, game: { type: 'string', pos: 1, about: 'the game; the one in whose folder you stand' }, remove: { type: 'boolean', about: 'take the checkouts away again; what is not joined stays' } },
    run: async (ctx, a) => {
      const h = await home(which(a.game ?? (a.remove ? a.many : undefined))); if (a.remove) return { text: (await part(h)).join('\n') || `${h.g} has no team` }
      const n = +a.many; if (!Number.isInteger(n) || n < 1 || n > 20) throw new Refusal('how many checkouts?', 'bones team 3')
      const { all, made } = await make(h, n)
      return { text: `${all.map(w => `${join(w.at, h.sub)}   ${w.name}${made.includes(w.name) ? '' : '   (was there)'}`).join('\n')}\nEach agent works in one of them: bones feature add NAME, all of the feature in its own files, then commit on the branch that is there.\nWhen they have committed, here: bones join` }
    }
  },
  join: {
    about: 'Brings the work of a team together (bones team), one branch after the other. Before each it looks for names that both sides have added: functions and types, keys, controls, sounds, effects, goals, saves, things in scenes; such a branch stays out and is told, and so is one that changed the same lines. New packages are named. At the end the whole is checked, tested, played and shown once, as by bones go.',
    args: { game: { type: 'string', pos: 0, required: true, about: 'the game; the one in whose folder you stand' }, check: { type: 'boolean', about: 'at the end only the type check: no tests, no playtest, no picture' } },
    run: async (ctx, a) => {
      const h = await home(which(a.game)), was = await git(h.top, 'rev-parse', '--short', 'HEAD'), { said, out, joined } = await join_(h), text = said.join('\n'); if (!joined.length) return { ok: !out.length, text }
      const { OPS } = await import('./ops.mjs'), back = `\nAs it was before: git reset --keep ${was}`; let r; try { r = await OPS[a.check ? 'check' : 'go'].run(ctx, { game: h.g }) } catch (e) { if (!e.refusal) throw e; return { ok: false, text: `${text}\n${e.message}${back}` } }
      return { ...r, ok: r.ok !== false && !out.length, text: `${text}\n${r.text}${r.ok === false ? back : out.length ? '' : `\nThe checkouts are no longer needed: bones team --remove`}` }
    }
  }
}
