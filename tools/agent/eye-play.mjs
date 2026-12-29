// Play through the existing link. A kit game skips its menus for tools, so ask for
// them explicitly. Never call the kit's specimen end screen a win or a loss.
import { join } from 'node:path'
import { hasAgent, settings, Refusal } from './core.mjs'
import { gathered } from './told.mjs'
import { quiet } from '../quiet.mjs'
import { compile, EV } from './script.mjs'
import { labels } from './eye-layers.mjs'
import { near } from './eye-scene.mjs'
import { finish } from './eye-replay.mjs'

export function walk(s) {
  const key = s.controls?.forward ?? s.controls?.right
  if (!key) return compile('press Enter, wait 0.3s, hold W 1s, wait 2s, hold D 1.5s')
  const down = { t: 0, kind: EV.down, code: key, x: 0, y: 0 }
  // Leave time for a countdown, then move again.
  const up = { ...down, t: 90, kind: EV.up }
  return { events: [down, up, { ...down, t: 210 }, { ...up, t: 300 }], frames: 330 }
}

export function portrait(s, info) {
  if (info.flat || s.shared || !s.player?.every(Number.isFinite) || /^first\b/.test(info.camera)) return
  const [x, y, z, yaw] = s.player, far = /^chase\b/.test(info.camera) ? 6 : 2.8
  // Stand beside the lane of a side view. Looking straight along it
  // often puts the nearest obstacle between the camera and the player.
  const angle = /^side\b/.test(info.camera) ? yaw + Math.PI / 2 : /^(top|iso)\b/.test(info.camera) ? yaw + Math.PI * 0.65 : yaw
  return [x - Math.sin(angle) * far, y + 1.5, z - Math.cos(angle) * far, x, y + 0.9, z]
}

export function outcome(s) {
  const last = s.notes?.['last round']
  if (!last) return
  if (['won', 'lost'].includes(s.notes.result)) return s.notes.result
  const word = /, (won|lost)$/.exec(last)?.[1]
  if (word) return word
  // Even a losing runner-up can get a star. Prefer the game's own goal.
  if (typeof s.goals?.win === 'boolean') return s.goals.win ? 'won' : 'lost'
  return /, 0 stars$/.test(last) ? 'lost' : /, [1-9]\d* stars$/.test(last) ? 'won' : undefined
}

// A kit keeps its last bad layout in notes, even after a good frame. A
// headless game draws its HUD before we open the title. Keep that warning
// for the first picture of play, unless the title has its own new report.
export function reported(ui, previous) {
  return ui && ui !== previous ? ui.split('; ') : []
}

export async function capture(ctx, a, info, dir, keep, { target, session, film, sized, complaints }) {
  const g = a.game, size = sized(a.size, '960x540'), env = settings(g, a.env)
  // Some games pick a fresh seed only when the link is absent. Keep the replay in the same world.
  if (info.seed && env.SEED === undefined) env.SEED = '1'
  const missing = [], ends = new Set(), errors = new Set()
  // A game can report an unrelated mistake (a missing sound, for instance)
  // and still draw every picture. Keep the pictures and the failing status.
  const record = notes => { for (const n of notes) if (!n.note) errors.add(n) }
  const report = () => ({ missing, errors: gathered([...errors]) })
  const readyToDraw = async () => {
    if (ctx.signal?.aborted) throw new Refusal('cancelled')
    await quiet({ signal: ctx.signal })
  }
  if (!hasAgent(g)) {
    missing.push('no agent link, timed pictures only')
    for (const [tick, name] of [[20, 'opening'], [60, '1 second'], [150, '2.5 seconds']]) {
      await readyToDraw()
      const { files, notes } = await film(ctx, g, { ...a, size, play: a.play ?? 'wait 0.4s, press Enter, hold W 2s' }, [tick])
      keep(name, files[0], { tick })
      record(notes)
    }
    return report()
  }
  // The drawing styles and the object pass currently both declare
  // BONES_THING and BONES_GROUND. Keep the normal picture in this case.
  const objects = !a.web && !info.flat && !info.styled && !env.BONES_STYLE
  if (!a.web && !info.flat && !objects) missing.push('no object labels with a drawing style')
  const build = await target(ctx, g, a.web)
  const run = async (extra, f) => {
    await readyToDraw()
    return session(ctx, g, { ...build, size, idle: 1800, env: { ...env, ...extra } }, async (link, r) => {
      let previous
      const shot = async (name, before) => {
        await readyToDraw()
        const path = join(dir, name + '.png')
        await link.ask('shot ' + path)
        const s = await link.ask('state')
        if (s.gpuErrors) throw new Refusal(`${name}: ${s.gpuErrors} GPU errors`)
        const ui = s.notes?.interface
        const problems = reported(ui, before ?? previous)
        if (name !== 'title' || problems.length) previous = ui
        const reads = !a.web && extra.BONES_EPISODE ? (await link.ask('senses near')).reads : undefined
        const mask = objects ? await labels(link, s) : undefined
        keep(name, path, { tick: s.tick, menu: s.notes?.menu, problems, unseen: s.notes?.unseen, reads, varied: s.varied, nearby: near(info, s), camera: s.camera, gpuErrors: s.gpuErrors }, mask)
        return s
      }
      await f(link, shot)
      record(complaints(r))
    })
  }
  const endings = []
  const episode = extra => ({ BONES_EPISODE: '1 0 senses=1 cut=1000000 ' + extra })
  // Variants can change every building, even at variant zero. Keep the ordinary
  // walkthrough separate from the two labelled lighting studies.
  const labelled = !a.web && !info.varies && !info.flat && !info.pilot
  await run(labelled ? episode('') : {}, async (l, shot) => {
    await l.ask('step 2 last')
    const ready = await l.ask('state')
    const menu = async (which, name = which) => {
      if (!ready.commands?.['menu ' + which]) return
      await l.ask('call menu ' + which)
      await l.ask('step 36 settle')
      if (name) await shot(name, which === 'title' ? ready.notes?.interface : undefined)
    }
    await menu('title')
    await menu('play', null)
    const input = a.play ? compile(a.play, { look: ready.look || undefined }) : walk(ready)
    const first = Math.min(24, input.frames)
    await l.play(input.events, first)
    const steps = await shot('first steps')
    const closeUp = async state => {
      const close = portrait(state, info)
      if (!close) return
      await l.ask('camera ' + close.join(' '))
      await shot('close')
      await l.ask('camera off')
    }
    // An unscripted walk often ends against a wall or another figure. For a
    // chase camera, wait out the countdown. In a script honour the chosen end.
    const later = a.play || /^chase\b/.test(info.camera)
    if (!later) await closeUp(steps)
    if (input.frames > first) await l.play(input.events, input.frames, { from: first })
    const s = await shot('play')
    if (outcome(s)) endings.push({ input, result: outcome(s), env, offset: ready.commands?.['menu play'] ? 38 : 2 })
    if (later) await closeUp(s)
    await menu('pause')
    await menu('settings')
    if (info.ending) await menu('over', 'sample end')
  })

  if (info.sky || info.hour) {
    for (const [name, sun, hour] of [['day', 38, 0.3], ['night', -15, 0.85]]) {
      const key = info.hour ? 'hour' : 'sun'
      await run(episode(key + '=' + (info.hour ? hour : sun)), async (l, shot) => {
        await l.ask('step 24 settle')
        const s = await l.ask('state')
        if (Object.hasOwn(s.varied ?? {}, key)) await shot(name + ' study')
      })
    }
  }

  // Try the built-in player and an idle round. Probe without drawing before
  // spending time on a replay. A script takes precedence over a guess.
  for (const result of ['won', 'lost']) {
    const script = a[result]
    if (!script && (!info.ending || result === 'won' && !info.pilot || endings.some(e => e.result === result))) continue
    const extra = !script && result === 'won' ? { PILOT: '1' } : {}
    await run(extra, async (l, shot) => {
      const input = script ? compile(script, { look: (await l.ask('state')).look || undefined }) : { frames: 3600, events: [] }
      let at = 0
      while (at < input.frames) {
        const end = Math.min(input.frames, at + 300)
        const middle = extra.PILOT && end === 900
        const state = await l.play(input.events, end, { from: at, draw: middle ? 'settle' : 'none' })
        if (middle && !outcome(state)) await shot('pilot')
        at = end
        if (outcome(state)) {
          endings.push({ input: { ...input, frames: at }, result: outcome(state), env: { ...env, ...extra }, offset: 0 })
          return
        }
      }
    })
  }
  for (const e of endings) {
    if (ends.has(e.result)) continue
    const file = join(dir, e.result + '.png')
    await readyToDraw()
    await finish(ctx, g, build, size, e, file)
    keep(e.result, file, { menu: 'over', replay: true })
    ends.add(e.result)
  }
  for (const result of ['won', 'lost']) if ((info.ending || a[result]) && !ends.has(result)) missing.push(result + ' not reached')
  return report()
}
