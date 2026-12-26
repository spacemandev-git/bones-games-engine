// node notes/papers-fill.mjs LINES.jsonl [NOTE]: turns the lines of `compare` (results/*.jsonl of the series on the MacBook) into the rows of docs/PERFORMANCE.md, ready to paste.
// Three tables: old beside new (section "On other machines"), then the start and the frames beside three.js. The middle of the runs that count; a game with fewer than 3 is named below.
// **Bold** as the page has it: in the first table what is worse, in the others the better side. No verdict (no bold) where the runs lie in each other, or the middles are closer than 3 % (8 % for three.js).
import { readFileSync } from 'node:fs'
const [file, note] = process.argv.slice(2), all = readFileSync(file, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(l => !note || l.note === note)
const NAME = { starter: 'starter', side: 'start_side', blocks: 'start_blocks', world: 'start_world', race: 'start_race', isle: 'show_isle', sprites: 'show_sprites', dogfight: 'dogfight', worlds: 'show_worlds', players: 'show_players' }
const mid = a => { const s = [...a].sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 }, few = new Set()
const s = r => x => (r(x) ?? NaN) / 1000, READY1 = s(r => r.first?.ready), READY2 = s(r => r.second?.ready), GAP1 = r => r.first?.worst, GAP2 = r => r.second?.worst
const FREE = r => r.free?.ms, CARD = r => r.still?.card, DRAW = r => r.screen?.page, ALL = r => r.screen?.pageAll, PAGE = r => r.memory?.page, VRAM = r => r.memory?.card, SENT = r => (r.first?.bytes3s ?? NaN) / 1e6
const num = x => x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2)
const cell = (g, a, b, f, least, join, worse) => { const of = k => all.filter(l => l.demo === g && l.side === k && !l.failed && !l.disturbed).map(f).filter(Number.isFinite), x = of(a), y = of(b); if (!x.length || !y.length) return '–'; if (Math.min(x.length, y.length) < 3) few.add(NAME[g])
  const [p, q] = [mid(x), mid(y)], apart = (Math.max(...x) < Math.min(...y) || Math.max(...y) < Math.min(...x)) && Math.max(p / q, q / p) >= least
  return join === '→' ? (apart && q > p && worse ? `**${num(p)} → ${num(q)}**` : `${num(p)} → ${num(q)}`) : apart ? (q < p ? `**${num(q)}** / ${num(p)}` : `${num(q)} / **${num(p)}**`) : `${num(q)} / ${num(p)}` }
const table = (title, games, a, b, cols, least, join) => { console.log(`\n${title}\n`); for (const g of games) if (all.some(l => l.demo === g)) console.log(`| ${NAME[g]} | ${cols.map(f => cell(g, a, b, f, least, join, true)).join(' | ')} |`) }
const demos = ['isle', 'sprites', 'dogfight', 'worlds', 'players']
table('0.5.0 → 0.6.0: ready at the first visit, at the second, s; frame to frame, the card, the thread that draws, ms; memory of the page, of the card, MB', Object.keys(NAME), 'old', 'bones', [READY1, READY2, FREE, CARD, DRAW, PAGE, VRAM], 1.03, '→')
table('Bones / three.js, the start: ready at the first visit, at the second, s; longest gap in the first 3 s, both visits, ms', demos, 'three', 'bones', [READY1, READY2, GAP1, GAP2], 1.08, '/')
table('Bones / three.js, in play: frame to frame, the card, the thread that draws, all threads, ms', demos, 'three', 'bones', [FREE, CARD, DRAW, ALL], 1.08, '/')
table('Bones / three.js: sent, memory of the page, of the card, MB', demos, 'three', 'bones', [SENT, PAGE, VRAM], 1.08, '/')
const m = all[0]; console.log(`\n${m?.machine?.chip}, ${m?.machine?.os}, Chrome ${[...new Set(all.map(l => l.browser))].join(', ')}, ${[...new Set(all.map(l => l.size))].join(', ')}; Bones ${[...new Set(all.filter(l => l.side === 'bones').map(l => l.by))].join(', ')}`)
if (few.size) console.log(`Fewer than 3 runs on a side, so not finished: ${[...few].join(', ')}`)
