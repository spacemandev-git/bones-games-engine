// `bones team N` and `bones join`: several agents or people add features to one game at the same time, each in a checkout of their own, and one command brings the work together. Git does all of it:
// a branch GAME-team/1 with a worktree beside the game's repository (for a game in games/ of the engine: tools/worktree.sh). Nobody is started here. A game's repository is the usual case; build/ and
// everything else that is written lies in the checkout, so nobody waits for or spoils the builds of another.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { HOME, ROOT, Refusal, exec, game, inside, lock, ours, real, theOne } from './core.mjs'

const run = (cwd, ...a) => exec('git', a, { cwd, limit: 2e7, env: { LC_ALL: 'C' } })
const git = async (cwd, ...a) => { const r = await run(cwd, ...a); if (r.code) throw new Refusal(`git ${a.join(' ')}: ${r.all.trim()}`); return r.out.trim() }
/// Where the game `g` lies: `top` is its repository and `sub` its folder there; `team` begins the names of the branches.
async function home(g) {
  const dir = real(ours(join(ROOT, 'games', g))), r = await run(dir, 'rev-parse', '--show-toplevel'); if (r.code) throw new Refusal(`${g} is in no Git repository, and branches are what a team works on`, `cd ${dir} && git init && git add -A && git commit -m "${g}"`)
  const top = resolve(r.out.trim()), here = { g, top, sub: relative(top, dir).replaceAll('\\', '/'), team: `${g}-team/` }, on = await git(top, 'branch', '--show-current')
  if (on.startsWith(here.team)) throw new Refusal(`this is the checkout of ${on}`, `stand in that of the whole game: git worktree list`)
  const open = await git(top, 'status', '--porcelain', '--', here.sub || '.'); if (open) throw new Refusal(`${g} has changes that are not committed, so nobody else would have them:\n${open}`, 'commit them first'); return here
}
const one = w => w.toLowerCase().replace(/ies$/, 'y').replace(/([^su])s$/, '$1'), row = l => l.join(', ')
/// The wishes of a file: Map of name to text. A wish begins with `name: ` at the start of a line; `shared: ` tells what is in the game for all of them.
export function wishes(text) {
  const out = new Map(); let at; for (const l of text.split(/\r?\n/)) { const m = /^([a-z][a-z0-9_]{1,30}):\s*(.*)$/.exec(l); if (m) out.set(at = m[1], m[2]); else if (at) out.set(at, `${out.get(at)}\n${l}`) }
  return new Map([...out].map(([n, t]) => [n, t.trim()]))
}
const KEY = /\b(?:[B-HJ-Z]|Space|Enter|Tab|Shift|Ctrl|Esc)\b|(?<=\b(?:key|press|presses|with) )[AI]\b/g, PLACE = /\b(upper|top|lower|bottom)[ -](left|right|middle|cent(?:re|er))\b/gi
const NUMBER = /\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|enough|many) ([a-z]{3,})/gi, UNIT = /^(second|sec|minute|min|hour|metre|meter|percent|time|tile|degree|step)$/
/// What a text speaks of that a game has only once: `keys`, `places` of the screen, `counts` of things that stand behind a number, and all its `words`.
function mentions(t) {
  return { keys: new Set(t.match(KEY)), places: new Set([...t.matchAll(PLACE)].map(([, a, b]) => `${/^(upper|top)$/i.test(a) ? 'upper' : 'lower'} ${/^c/i.test(b) ? 'middle' : b.toLowerCase()}`)), counts: new Set([...t.matchAll(NUMBER)].map(m => one(m[1])).filter(w => !UNIT.test(w))), words: new Set((t.match(/[A-Za-z]+/g) ?? []).map(one)) }
}
/// What several wishes speak of and `shared` does not settle: [{ what, by }]. Branches would each make their own of it.
export function shared(all) {
  const own = new Map([...all].filter(([n]) => n !== 'shared').map(([n, t]) => [n, mentions(t)])), done = mentions(all.get('shared') ?? ''), out = [], by = (kind, w) => [...own].filter(([, m]) => m[kind].has(w)).map(([n]) => n), every = kind => new Set([...own.values()].flatMap(m => [...m[kind]]))
  const put = (what, who, there) => { if (who.length > 1 && !there) out.push({ what, by: who }) }
  for (const w of every('counts')) put(`how many: ${w}`, by('words', w), done.words.has(w)); for (const k of every('keys')) put(`the key ${k}`, by('keys', k), done.keys.has(k)); for (const p of every('places')) put(`the place ${p}`, by('places', p), done.places.has(p))
  for (const n of own.keys()) { const w = one(n), who = by('words', w).filter(x => x !== n); if (who.length && !every('counts').has(w)) put(`${n}, which another wish asks about`, [n, ...who], done.words.has(w)) } return out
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
const CALLS = [[new RegExp(`\\.bind\\(\\s*${TEXT}`, 'g'), 'control'], [new RegExp(`\\.prompt_else\\(\\s*${TEXT}`, 'g'), 'key without a place'], [/\.bind\([^)]*?\b(KEY_\w+)/g, 'key'], [/\.bind\([^)]*?\b(PAD_\w+)/g, 'button'], [new RegExp(`\\.(?:add_)?sound\\(\\s*${TEXT}`, 'g'), 'sound'], [new RegExp(`\\.(?:add_)?effect\\(\\s*${TEXT}`, 'g'), 'effect'],
  [new RegExp(`\\bagent\\.goal\\(\\s*${TEXT}`, 'g'), 'goal'], [new RegExp(`\\blogic\\.save\\(\\s*${TEXT}`, 'g'), 'save'], [/\bDep\s*\{\s*name:\s*"([^"]+)"/g, 'package']]
const TAKES = new RegExp(`\\.bind\\(\\s*${TEXT}[^)]*?\\b(KEY_\\w+)`, 'g')
const LINES = '^namespace |^test "|^(entity|prefab) |^(@|pub |priv |linear |extern |struct |enum |trait |fn |const |type |service |layer )|\\.(bind|prompt_else|sound|add_sound|effect|add_effect|goal|save)\\(|Dep *\\{|^screen |^ +(pub )?[a-z_0-9]+: '
const ANY = /^(used|left|time|timer|tick|step|phase|count|number|seed|last|next|state|max|min|total|best|need|now|old|new|had|got|won|lost|n|i|x|y|z|w|h)$/
/// The names of the game as it is in `commit`: Map of `key KEY_B` to where it stands.
export async function names({ top, sub }, commit) {
  const r = await run(top, 'grep', '-nE', LINES, commit, '--', ...['*.blood', '*.scene', '*.ui'].map(f => sub ? `${sub}/${f}` : f)), all = new Map(), space = new Map(); if (r.code > 1) throw new Refusal(r.all.trim())
  for (const l of r.out.split('\n')) {
    const m = /^[^:]+:(.+?):(\d+):(.*)$/.exec(l); if (!m) continue; const [, f, n, text] = m, t = text.replace(/(^|\s)\/\/.*$/, ''), put = k => { if (!all.has(k)) all.set(k, `${f}:${n}`) }
    if (f.endsWith('.scene')) { const e = /^(entity|prefab)\s+([\w-]+)/.exec(t); if (e) put(`${e[1]} ${e[2]}`); continue }
    if (f.endsWith('.ui')) { const s = /^screen\s+(\S+)(?:.*\bkey=(\w+))?/.exec(t); if (s) { put(`screen ${s[1]}`); if (s[2]) { const k = `KEY_${s[2].toUpperCase()}`; put(`key ${k}`); put(`taken ${k} ${s[1]}`) } } continue }
    const field = basename(f) === 'features.blood' && /^ +(?:pub )?(\w+): /.exec(t)?.[1]; if (field) put(`feature ${field}`)
    // A whole number that is remembered. Each file by itself: two may count the same.
    const number = !/_tests\.blood$/.test(f) && /^ +(?:pub )?(\w+): [iu]\d+\b/.exec(t)?.[1]; if (number) for (const w of number.split('_').map(one)) if (!ANY.test(w)) put(`count ${w} ${f}`)
    const ns = /^namespace\s+(\S+)/.exec(t)?.[1]; if (ns) { space.set(f, ns); continue }
    const item = ITEM.exec(t), test = /^test "([^"]*)"/.exec(t); if (item) put(`${item[1]} ${space.get(f)}.${item[2]}`); if (test) put(`test "${test[1]}" of ${space.get(f)}`)
    for (const c of t.matchAll(TAKES)) put(`taken ${c[2]} ${c[1]}`)
    for (const [re, what] of CALLS) for (const c of t.matchAll(re)) put(`${what} ${c[1]}`)
  }
  return all
}
/// What `name` and the game as joined so far have both added since they parted: [{ what, mine, theirs }], the packages that are new, and `hints`: a key that the game had for something else when they parted, and what another file of the game counts too. Who has merged the game into their branch has seen the names and means them.
export async function clashes(h, name) {
  const base = await git(h.top, 'merge-base', 'HEAD', name), [was, now, its] = await Promise.all([base, 'HEAD', name].map(c => names(h, c))), own = [...its].filter(([k]) => !was.has(k))
  const other = (all, k) => { const start = k.slice(0, k.indexOf(' ', 6) + 1); return [...all].find(([q]) => q.startsWith(start) && q !== k) }, hints = own.flatMap(([k, mine]) => {
    const [, kind, w, of] = /^(count|taken) (\S+) (.*)$/.exec(k) ?? [], o = kind && other(kind === 'count' ? now : was, k); if (!o) return []
    return [kind === 'count' ? `counted twice: ${w}, in ${mine} and ${o[1]}. If it is the same thing, keep it once, in struct Game` : `${w} is taken for "${of}" in ${mine}, and the game had it for "${o[0].split(' ')[2]}" in ${o[1]}. If one key is meant for both, take this k.bind out and ask g.k.prompt_at(feet, place, "${o[0].split(' ')[2]}", "…") or, for what has no place, g.k.prompt_else("${o[0].split(' ')[2]}")`] })
  return { hints, same: own.filter(([k]) => now.has(k) && !/^(package|count|taken) /.test(k)).map(([what, mine]) => ({ what, mine, theirs: now.get(what) })), packages: own.filter(([k]) => k.startsWith('package ')).map(([k]) => k.slice(8)) }
}
const ONE_KEY = 'if the wishes want this one key for all, keep it: bind it once in the game here (k.bind("use", …)) and commit; there git merge, take the feature\'s own k.bind out and ask g.k.prompt_at(feet, place, "use", "Buy"), of which the nearest wins, or g.k.prompt_else("use") for what has no place. Else '
/// Merges one branch after the other. One that meets the game stays out whole, with the reason, so nothing is ever half joined.
export async function join_(h) {
  const said = [], out = [], joined = []; const all = await team(h); if (!all.length) throw new Refusal(`${h.g} has no team`, `bones team 3 makes three checkouts of it`)
  for (const { name, at } of all) {
    const stays = (why, todo) => { out.push(name); said.push(`${name} stays out: ${why}\n  Do: ${todo}`) }, main = await git(h.top, 'branch', '--show-current') || await git(h.top, 'rev-parse', 'HEAD'), mend = `cd ${at} && git merge ${main}, then `
    const open = await git(at, 'status', '--porcelain'); if (open) { stays(`it holds what is not committed:\n${open.replace(/^/gm, '    ')}`, `commit it there: cd ${at}`); continue }
    if (await git(h.top, 'rev-list', '--count', `HEAD..${name}`) === '0') { said.push(`${name}: nothing new`); continue }
    const { same, packages, hints } = await clashes(h, name); if (same.length) { stays(`it has names that the game has got meanwhile\n${same.map(s => `    ${s.what}: ${s.mine} and ${s.theirs}`).join('\n')}`, `${same.some(s => /^(key|button|control) /.test(s.what)) ? ONE_KEY : ''}change them there (cd ${at}), commit and join again. When all of them are meant to be the same: git merge ${main} there, which says so`); continue }
    const r = await run(h.top, 'merge', '--no-edit', name); if (!r.code) { joined.push(name); said.push(`${name} is joined${packages.length ? `; new packages: ${packages.join(', ')}` : ''}${hints.map(t => `\n  ${t}`).join('')}`); continue }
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
    about: 'Checkouts of one game for agents who work at the same time: `team 5` makes five beside it, each on its branch, and starts nobody; `team --remove` takes away those that are joined.',
    args: { many: { type: 'string', pos: 0, about: 'how many, or a file with a wish for each, `shop: sells lamps for 5 shells`; with --remove the game' }, game: { type: 'string', pos: 1, about: 'the game, if you stand elsewhere' }, remove: { type: 'boolean', about: 'what is not joined stays' } },
    run: async (ctx, a) => {
      const h = await home(which(a.game ?? (a.remove ? a.many : undefined))); if (a.remove) return { text: (await part(h)).join('\n') || `${h.g} has no team` }
      const file = a.many && !/^\d+$/.test(a.many) && inside(a.many, ROOT, 'file of wishes'); if (file && !existsSync(file)) throw new Refusal(`there is no file ${a.many}`, 'bones team 3, or a file with a line `shop: what it does` for each wish')
      const list = file ? wishes(readFileSync(file, 'utf8')) : new Map(), own = [...list].filter(([n]) => n !== 'shared'), n = file ? own.length : +a.many; if (!Number.isInteger(n) || n < 1 || n > 20) throw new Refusal(file ? `${a.many} holds ${n} wishes` : 'how many checkouts?', file ? 'write a line `shop: what it does` for each, 20 at most' : 'bones team 3')
      const open = shared(list); if (open.length) return { ok: false, text: `No checkouts yet. Several wishes speak of the same thing, and each branch would make its own:\n${open.map(o => `  ${o.what} (${row(o.by)})`).join('\n')}\nDo: 1. Put that into the game ONCE, here, and commit. A thing that is counted or asked about: a field of struct Game, such as \`pub shells: u32 = 0\`, and its words on the screen. A key: one \`k.bind("use", …)\`; each feature asks \`g.k.prompt_at(feet, place, "use", "Buy")\`, and the nearest wins; what has no place asks \`g.k.prompt_else("use")\`. A place on the screen: which feature stands how far down (dy).\n2. Write into ${a.many} how it is called and used, as \`shared: …\`, with all the words above. Every brief carries it, word for word.\n3. The same command again.` }
      const { all, made } = await make(h, n), box = relative(h.top, real(HOME || ROOT)), rest = []
      for (const [i, [name, wish]] of own.entries()) { const w = all.find(w => w.name === h.team + (i + 1)), to = join(w.at, box, 'build/brief.md'); mkdirSync(dirname(to), { recursive: true }); rest.push(`${name}: ${to}`)
        writeFileSync(to, `# ${name}\n\nAdd this one feature to the game: \`bones feature add ${name}\` begins it, and all of it goes into its own files.${own.length > 1 ? ` Others add at this moment, each on a branch of their own: ${row(own.map(x => x[0]).filter(x => x !== name))}.` : ''}\n\n${wish}\n${list.has('shared') ? `\n## Shared by all, and in the game already\nUse it as it is; make no second one.\n\n${list.get('shared')}\n` : ''}\nWhen \`bones check\` and \`bones test\` are clean and you have looked at a picture, commit on the branch you stand on.\n`) }
      const old = await Promise.all(all.map(async w => made.includes(w.name) ? '' : `   (was there${await git(h.top, 'rev-list', '--count', `${w.name}..HEAD`) === '0' ? '' : '; it lacks what the game has got since: git merge there first'})`))
      return { text: `${all.map((w, i) => `${join(w.at, h.sub)}   ${w.name}${old[i]}`).join('\n')}\n${file ? `The brief for each:\n${rest.join('\n')}` : 'A team is for features that share no thing and no key, or for when the shared part is in the game: else each branch counts the same thing for itself and takes the same key. Give the wishes in a file, `bones team wishes.txt`, and it looks for that and writes the briefs.'}\nEach agent works in one of them: bones feature add NAME, all of the feature in its own files, then commit on the branch that is there.\nWhen they have committed, here: bones join` }
    }
  },
  join: {
    about: 'Merges the branches of `team`. One that brings names the game has got meanwhile (functions, keys, sounds, goals, things in scenes), or meets it in a line, stays out and is told. Then the same as go, once.',
    args: { game: { type: 'string', pos: 0, required: true, about: 'the game' }, check: { type: 'boolean', about: 'at the end only the type check' } },
    run: async (ctx, a) => {
      const h = await home(which(a.game)), was = await git(h.top, 'rev-parse', '--short', 'HEAD'), { said, out, joined } = await join_(h), text = said.join('\n'); if (!joined.length) return { ok: !out.length, text }
      const { OPS } = await import('./ops.mjs'), back = `\nAs it was before: git reset --keep ${was}`; let r; try { r = await OPS[a.check ? 'check' : 'go'].run(ctx, { game: h.g }) } catch (e) { if (!e.refusal) throw e; return { ok: false, text: `${text}\n${e.message}${back}` } }
      return { ...r, ok: r.ok !== false && !out.length, text: `${text}\n${r.text}${r.ok === false ? back : out.length ? '' : `\nThe checkouts are no longer needed: bones team --remove`}` }
    }
  }
}
