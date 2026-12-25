// `bones preflight GAME`: everything that should be true before somebody else plays a game, in one report.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal, game, hasAgent, rel, busy } from './core.mjs'
import * as blood from './build.mjs'
import { program, scenesOf } from './make.mjs'
import { blocksOf } from './organ.mjs'
import { readLog } from './link.mjs'
import { load, save, sheet, suspicious, shrink } from './png.mjs'

const SIZES = [['1280x720', 'window'], ['3440x1440', 'ultrawide'], ['1024x768', '4:3'], ['844x390', 'phone'], ['390x844', 'phone, upright']]
const PARTS = ['code', 'scenes', 'assets', 'sounds', 'native', 'browser', 'interface', 'weight']
const walk = d => existsSync(d) ? readdirSync(d, { recursive: true }).map(f => join(d, f)).filter(f => statSync(f).isFile()) : []
/// Runs `f` over a list, at most `n` at once: the machine is shared.
async function some(list, n, f) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (i < list.length) { const k = i++; out[k] = await f(list[k]) } })); return out }
/// The files and sounds a game names, read from its scenes and its source.
export function named(g) {
  const src = walk(join(ROOT, 'games', g)).filter(f => f.endsWith('.blood')).map(f => readFileSync(f, 'utf8')).join('\n'), scenes = scenesOf(g).map(f => readFileSync(f, 'utf8')).join('\n').replace(/^\s*(#|\/\/).*$/gm, '')
  const files = [...new Set([...scenes.matchAll(/\bfile="?([\w./-]+)/g)].map(m => m[1]))]
  const words = [...[...src.matchAll(/\.sound\("([^"$]+)",\s*"([^"$]+)"\)/g)].map(m => [m[1], m[2]]), ...[...scenes.matchAll(/\bsound\b[^\n]*?\bsay=(?:"([^"]+)"|(\S+))/g)].map(m => [m[1] ?? m[2], m[1] ?? m[2]])]
  return { files, sounds: [...new Map(words).entries()] }
}

/// What a run with BONES_MODELS=1 says of its models: those with two colours in one plane, each once.
export const flickering = log => { const l = [...new Set(log.split('\n').filter(x => /^\[model\] .* flickers: /.test(x)).map(x => x.slice(8)))]; return l.length > 12 ? [...l.slice(0, 12), `and ${l.length - 12} more models`] : l }

/// The recipes with faults in what `model_demo check` says of one or several, without sizes, notes and what is sound.
export const faulty = text => text.split('\n').filter(l => !/^(size |- |sound: |\d+ of \d+ sound)/.test(l)).join('\n').split(/^(?=== )/m).filter(t => t.includes('\n!')).join('').trim()

export const preflight = ({ session, target, complaints, shotFile }) => ({
  preflight: {
    about: 'Checks a whole game before others play it: code, scene layout, missing and broken assets, silent sounds, shaders natively and in the browser, every screen of the interface at five sizes, and download weight. One report with PASS, WARN and FAIL, and pictures.',
    args: { game: { type: 'string', pos: 0, required: true, about: 'game name, a folder in games/' }, only: { type: 'string', about: `parts, separated by commas: ${PARTS.join(', ')}` } },
    run: async (ctx, a) => {
      const g = game(a.game), only = a.only?.split(',').map(s => s.trim()) ?? PARTS, bad = only.find(p => !PARTS.includes(p)); if (bad !== undefined) throw new Refusal(`there is no part "${bad}"`, `pick from: ${PARTS.join(', ')}`)
      const lines = [], images = [], say = (level, part, text) => lines.push({ level, part, text }), dir = join(ROOT, 'games', g, 'assets'), want = named(g)
      /// A part that cannot run is a failure of the game, not of the report.
      const part = async (name, f) => { if (!only.includes(name)) return; ctx.progress?.(`preflight: ${name}`); try { await f() } catch (e) { if (!e.refusal) throw e; say('FAIL', name, e.message) } }
      await part('code', async () => {
        say('PASS', 'code', await blood.check(ctx)); const l = await blood.lint(ctx, 'games/' + g); say(l.startsWith('ok') ? 'PASS' : 'WARN', 'code', l)
      })
      await part('scenes', async () => {
        const all = scenesOf(g); if (!all.length) return say('PASS', 'scenes', 'the game has no scene files')
        for (const f of all) { const out = shotFile(ctx, g + '-map'), r = await program(ctx, 'studio', ['scene', 'check', f, '', out], await blocksOf(ctx, f)); say(r.sig || r.code ? 'FAIL' : /nothing to criticise/.test(r.text) ? 'PASS' : 'WARN', 'scenes', `${rel(f)}: ${r.text}`); if (existsSync(out)) images.push(out) }
      })
      await part('assets', async () => {
        const lost = want.files.filter(f => !existsSync(join(dir, f))); for (const f of lost) say('FAIL', 'assets', `${f} is named in a scene but is not in ${rel(dir)}`)
        // Scenes load a recipe alone, without the files that it uses.
        for (const f of want.files) if (f.endsWith('.txt') && !lost.includes(f) && /^use\s/m.test(readFileSync(join(dir, f), 'utf8'))) say('FAIL', 'assets', `${f} uses other files, which games do not load with it\nDo: bones model export games/${g}/assets/${f} --save games/${g}/assets/${f.replace(/\.txt$/, '.glb')}, and name that`)
        const recipes = want.files.filter(f => f.endsWith('.txt') && !lost.includes(f)).map(f => join(dir, f)), models = walk(dir).filter(f => /\.(glb|gltf|fbx)$/i.test(f))
        if (recipes.length) { const r = await program(ctx, 'model_demo', ['check', ...recipes, '--in=' + dir]), found = faulty(r.text); const gone = /nor library\/models\/([\w-]+)\.txt/.exec(found)?.[1]; say(r.sig || r.code && !found || /^! cannot be built/m.test(found) ? 'FAIL' : found ? 'WARN' : 'PASS', 'assets', found && gone ? `${found}\nDo: a game takes its files from its assets alone: bones assets use "${gone} ${g}"` : found || (r.sig || r.code ? r.text : `${recipes.length} model recipes are sound`)) }
        if (models.length) { const r = await program(ctx, 'assets_tool', ['check', ...models]); say(r.code ? 'FAIL' : 'PASS', 'assets', r.code ? r.text : `${models.length} model files are correct`) }
        if (!lost.length && !recipes.length && !models.length) say('PASS', 'assets', 'nothing to check')
      })
      await part('sounds', async () => {
        if (want.sounds.length) await blood.build(ctx, 'studio', false)
        const r = await some(want.sounds, 3, async ([name, words]) => { const x = await program(ctx, 'studio', ['sound', 'render', words, join(ctx.session.dir, 'shots', 'preflight-sound.png'), '', '', 'thumb']), p = /problems\s+(.*)/.exec(x.text)?.[1]; return x.code || !p ? `${name}: ${x.text.slice(-300)}` : p === 'none' ? '' : `${name} ("${words}"): ${p}` })
        const wrong = r.filter(Boolean); say(wrong.length ? 'WARN' : 'PASS', 'sounds', wrong.length ? wrong.join('\n') : `${r.length} sounds are loud enough and clean`)
      })
      const film = async (web, part) => {
        const t = await target(ctx, g, web), f = shotFile(ctx, `${g}-${part}`)
        // Every pipeline is compiled, used or not: that is the test of the shaders.
        const notes = await session(ctx, g, { ...t, size: '1280x720', env: web ? {} : { BONES_MODELS: '1' }, lazy: false }, async (l, r) => { await l.play([], 90); await l.ask('shot ' + f); const s = await l.ask('state'); return { log: complaints(r), flicker: flickering(readLog(r, 4000)), silent: Object.entries(s.cues).filter(([, c]) => c[2] < 0.001).map(([k]) => k), errors: s.gpuErrors } })
        const flat = suspicious(load(f)), wrong = [...notes.log, notes.errors && `${notes.errors} GPU errors`, flat].filter(Boolean); images.push(f); say(wrong.length ? 'FAIL' : 'PASS', part, wrong.length ? wrong.join('\n') : `runs, all shaders compile: ${rel(f)}`); if (notes.silent.length) say('WARN', part, `silent when played: ${notes.silent.join(', ')}`); if (notes.flicker.length) say('WARN', part, `two colours in one plane flicker when the camera moves, shift one by 1 mm or cut it out:\n${notes.flicker.join('\n')}`)
      }
      if (hasAgent(g)) {
        await part('native', () => film(false, 'native')); await part('browser', () => film(true, 'browser'))
        await part('interface', async () => {
          const t = await target(ctx, g, false), pics = [], labels = [], found = new Map(), out = shotFile(ctx, g + '-interface')
          for (const [size, label] of SIZES) await session(ctx, g, { ...t, size, env: {} }, async l => {
            await l.play([], 40); const menus = Object.keys((await l.ask('state')).commands ?? {}).filter(c => c.startsWith('menu ') && c !== 'menu play')
            for (const m of ['', ...menus]) {
              if (m) { await l.ask('call ' + m); await l.ask('step 40 settle') } const f = shotFile(ctx, g + '-screen'); await l.ask('shot ' + f); const im = load(f); pics.push(shrink(im, Math.min(480, Math.round(300 * im.w / im.h)))); labels.push(`${m.slice(5) || 'play'} ${size}`)
              for (const p of ((await l.ask('state')).notes.interface ?? '').split('; ').filter(Boolean)) { const at = `${m.slice(5) || 'play'} on ${label}`; found.set(p, [...(found.get(p) ?? []), at]) }
            }
          })
          save(out, sheet(pics, labels)); images.push(out); say(found.size ? 'WARN' : 'PASS', 'interface', found.size ? [...found].slice(0, 20).map(([p, at]) => `${p} (${at.slice(0, 3).join(', ')}${at.length > 3 ? ` and ${at.length - 3} more` : ''})`).join('\n') : `${pics.length} screens fit: ${rel(out)}`)
        })
      } else for (const p of ['native', 'browser', 'interface']) if (only.includes(p)) say('WARN', p, 'not checked: the game has no engine/agent (docs/AGENTS_GUIDE.md, "Make it observable")')
      await part('weight', async () => { const d = await blood.build(ctx, g, true), all = walk(d).map(f => [statSync(f).size, rel(f).split('/').pop()]).sort((x, y) => y[0] - x[0]), mb = all.reduce((s, x) => s + x[0], 0) / 1e6; say(mb > 60 ? 'WARN' : 'PASS', 'weight', `${mb.toFixed(1)} MB for the browser; largest: ${all.slice(0, 3).map(([n, f]) => `${f} ${(n / 1e6).toFixed(1)}`).join(', ')}`) })
      const count = l => lines.filter(x => x.level === l).length, fails = count('FAIL')
      return { ok: !fails, text: [`preflight of ${g}: ${fails ? `${fails} FAIL` : 'ready'}, ${count('WARN')} WARN, ${count('PASS')} PASS`, ...lines.map(x => `${x.level} ${x.part}: ${x.text.split('\n').join('\n    ')}`), ...[busy()].filter(Boolean).map(n => 'note: ' + n)].join('\n'), images: images.slice(-4) }
    }
  }
})
