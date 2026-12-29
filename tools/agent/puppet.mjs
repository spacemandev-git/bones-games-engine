// `bones puppet …`: figures of bones for 2D games. The work is done by games/puppet_tool; this is its door for people and agents.
import { exec, lock, Refusal } from './core.mjs'

export const PUPPET = {
  puppet: {
    about: 'Figures of bones for 2D games: show makes a strip of each clip as one picture (cells=12 moments, columns=6 of them in a row, scale=2 pixels for a unit), check says what is in it (clips, skins, bones, points, hit shapes, events) and what to mend, names lists the ready ones. A file is a recipe (skills/bones/references/figures.md), one with the line `picture NAME` for NAME.png beside it that pins bend, or a DragonBones ..._ske.json; figure=NAME picks one of several in it.',
    args: {
      do: { type: 'string', pos: 0, required: true, choices: ['show', 'check', 'names', 'sample'], about: 'what to do; sample DIR writes a small DragonBones figure' },
      what: { type: 'string', pos: 1, rest: true, about: 'a ready figure or a file, then clips and options: "knight run jump skins=armour,sword out=build/run.png"' }
    },
    run: (ctx, a) => lock('puppet', async () => {
      const r = await exec('tools/puppet.sh', [a.do, ...(a.what ?? '').trim().split(/\s+/).filter(Boolean)], { signal: ctx.signal, timeout: 600000 })
      const text = `${r.out ?? ''}${r.err ?? ''}`.split('\n').filter(l => !/^ok: built puppet_tool/.test(l)).join('\n').trim()
      if (r.code !== 0) throw new Refusal(text || `puppet ${a.do} ended with ${r.code}`)
      return { ok: true, text }
    })
  }
}
