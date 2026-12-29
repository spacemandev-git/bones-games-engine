// One offline vocabulary for a copied skill, the CLI and MCP. Only trusted rows become instructions.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, Refusal } from './core.mjs'
import { clearly } from './idea.mjs'
import { find, section } from './mechanics.mjs'

export const ideaArg = { type: 'string', about: 'game description in everyday words, for example "a forgiving platformer with heavy hits but no camera shake"' }
const words = s => s.toLowerCase().replaceAll('a*', 'a star ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
export function techniques() {
  return readFileSync(join(ROOT, 'skills/bones/references/gameplay.md'), 'utf8').split('\n')
    .filter(line => /^\| [A-Z]/.test(line) && !line.startsWith('| Technique |')).map(line => {
      const [name, phrases, how] = line.slice(2, -2).split(' | ')
      return { name, phrases: [name, ...phrases.split(', ')].map(words), how }
    })
}

// A requested genre suggests a starter. An explicit kind always wins. Never infer a server.
const genres = [
  ['split', 'split screen', 'couch co op'], ['coop', 'online co op', 'online coop'], ['party', 'party game', 'friends by a link', 'game for sixteen'],
  ['first', 'first person'], ['third', 'third person'], ['tiles', 'isometric', 'tile based', 'pixel adventure'],
  ['rogue', 'roguelike', 'roguelite', 'rogue like', 'dungeon crawler'], ['platform', 'pixel platformer', '2d platformer', 'pixel art platformer', 'platformer with random levels'],
  ['side', 'side scroller', 'side scrolling', 'platformer', 'platform game'], ['top', 'top down'], ['flight', 'flight simulator'],
  ['blocks', 'voxel', 'voxels', 'block world', 'blocky world', 'digging game', 'sandbox building'], ['race', 'racing game', 'kart racer'], ['boat', 'sailing game'], ['click', 'point and click']
]
export function plan(idea) {
  if (idea.length > 4096) throw new Refusal('the idea is too long', 'give up to 4096 characters at a time')
  if (!words(idea)) throw new Refusal('the idea is empty', 'describe what the player does or feels')
  const yes = [], no = []
  // Avoiding an unwanted symptom still calls for its remedy.
  const symptoms = idea.replace(/\b(?:avoid|no|without|prevent|stop)\s+(tunnell?ing|z[- ]?fighting|overdraw|stuttering|frame drops|flickering surfaces|camera jitter)\b/gi, '$1')
  for (const clause of symptoms.split(/[.,;!?\n]|\b(?:but|instead|with)\b/i)) {
    const [keep, ...skip] = words(clause).split(/\b(?:no|without|avoid(?! each other)|disable|never|dont want|do not want|not)\b/)
    yes.push(' ' + keep.trim() + ' ')
    no.push(...skip.map(s => ' ' + s.trim() + ' '))
  }
  const has = (parts, phrase) => parts.some(p => p.includes(' ' + phrase + ' '))
  if (has(yes, 'reduced motion') || has(yes, 'reduce motion') || has(yes, 'steady camera')) no.push(' screen shake ')
  const hits = [], omit = []
  for (const row of techniques()) {
    if (row.phrases.some(p => has(no, p))) omit.push(row.name)
    else if (row.phrases.some(p => has(yes, p))) hits.push(row)
  }
  // A moving beam alone needs a direct light. Add the mixed recipe only when the scene also uses a bake.
  const mixed = hits.findIndex(row => row.name === 'Mixed lighting')
  if (mixed >= 0 && (omit.includes('Baked lighting') || (!hits.some(row => row.name === 'Baked lighting') && !['mixed lighting', 'hybrid lighting'].some(p => has(yes, p))))) hits.splice(mixed, 1)
  const kind = genres.find(([, ...terms]) => terms.some(t => has(yes, t) && !has(no, t)))?.[0] ?? clearly(idea)
  return { kind, hits, omit, rules: find(idea).hits }
}

export function advice({ kind, hits, omit, rules = [] }, short = false) {
  const lines = []
  if (kind) lines.push('Suggested starter  --kind ' + kind)
  if (omit.length) lines.push('Leave out  ' + omit.join(', '))
  if (rules.length) lines.push(section(rules, 1300))
  if (hits.length) lines.push(...hits.map(t => short ? t.name : t.name + ' — ' + t.how))
  else if (!omit.length && !rules.length) lines.push('No technique matches. Try a concrete action or browse bones guide gameplay.')
  return lines.join('\n')
}

// Only constants with known types in our own template can change. Never interpolate the prompt into code.
export function settingsFor(kind, { hits, omit }) {
  if (kind !== 'tiles' && kind !== 'side') return []
  const values = []
  const wants = name => hits.some(t => t.name === name)
  if (omit.includes('Screen shake')) values.push(['SHAKE', 'f32', '0.0'])
  if (kind === 'tiles') {
    if (omit.includes('Hit stop')) values.push(['HIT_STOP', 'u32', '0'])
    else if (wants('Hit stop')) values.push(['HIT_STOP', 'u32', '3'])
  } else if (kind === 'side') {
    for (const [name, setting] of [['Coyote time', 'COYOTE'], ['Input buffering', 'JUMP_BUFFER']]) {
      if (omit.includes(name)) values.push([setting, 'f32', '0.0'])
      else if (wants(name)) values.push([setting, 'f32', '0.12'])
    }
  }
  return values
}
export function tuneStarter(source, values) {
  for (const [name, type, value] of values) {
    const line = new RegExp('^const ' + name + ': ' + type + ' = [0-9.]+$', 'm')
    if (!line.test(source)) throw new Error('Missing starter setting ' + name)
    source = source.replace(line, 'const ' + name + ': ' + type + ' = ' + value)
  }
  return source
}

// These kit templates all have a sun in the main scene. A bake waits for the finished level.
export function sceneSettings(kind, { hits, omit }) {
  if (!['first', 'third', 'side', 'top', 'click', 'split', 'coop', 'party', 'world'].includes(kind)) return []
  const wants = name => hits.some(t => t.name === name)
  const values = []
  for (const [name, block, field, value] of [
    ['Soft sun shadows', 'sun', 'width', '3'], ['Contact shadows', 'sun', 'contact', '0.3'],
    ['Ambient occlusion', 'sky', 'ao', '0.9'], ['Screen reflections', 'sky', 'mirror', '0.6'],
    ['Dark interiors', 'sky', 'roofs', '0.9']
  ]) {
    if (omit.includes(name)) values.push([block, field, '0'])
    else if (wants(name) && !(field === 'roofs' && ['Baked lighting', 'Mixed lighting', 'Dynamic global illumination'].some(wants))) values.push([block, field, value])
  }
  return values
}
export function tuneScene(source, values) {
  if (!values.length) return source
  // `sky look=…` brings its own sun; a line without direction or height leaves it where it is.
  if (!/^ +sun(?: |$)/m.test(source)) source = source.replace(/^( +)sky\b.*look=.*$/m, '$&\n$1sun')
  if (!/^ +sun(?: |$)/m.test(source)) return source
  if (values.some(([block]) => block === 'sky') && !/^ +sky(?: |$)/m.test(source)) {
    source = source.replace(/^( +)sun\b.*$/m, '$&\n$1sky')
  }
  return source.replace(/^( +)(sun|sky)\b([^/\r\n]*)/gm, (line, indent, block, fields) => {
    for (const [which, name, value] of values) {
      if (which !== block) continue
      const key = new RegExp(' ' + name + '=[^ ]+')
      const setting = ' ' + name + '=' + value
      fields = key.test(fields) ? fields.replace(key, setting) : fields + setting
    }
    return indent + block + fields
  })
}
