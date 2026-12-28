#!/usr/bin/env node
// kit.mjs OUT LIST.txt [seed=1] [far]: a kit for blind judges. LIST has one item a line:
//   alone DIR            one model that `shoot` has drawn, alone
//   pair DIR DIR         two of them, as 1 and 2
//   lineup DIR RIGHT DIR …   the first one above, and below it all the others under numbers in a drawn order; RIGHT is the one meant. `lineup-clay` shows all as clay
// OUT/NN.png are the items under numbers, in an order drawn from the seed; OUT/TASK.md is what a judge is asked;
// OUT.key/key.txt says what each number is and never goes to a judge. `far` shows everything as large as in play, else near.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { Img } from './lib/png.mjs'
import { pic } from './lib/shots.mjs'
import { alone } from './lib/pair.mjs'

const args = process.argv.slice(2), far = args.includes('far'), seed = (args.find(a => a.startsWith('seed=')) || 'seed=1').slice(5)
const [out, list] = args.filter(a => a !== 'far' && !a.startsWith('seed='))
if (!out || !list) { console.log('kit.mjs OUT LIST.txt [seed=1] [far]'); process.exit(1) }
const h = s => crypto.createHash('sha256').update(`${seed}|${s}`).digest('hex')
const items = fs.readFileSync(list, 'utf8').split('\n').map(l => l.trim().split(/\s+/)).filter(w => ['alone', 'pair', 'lineup', 'lineup-clay'].includes(w[0])).sort((a, b) => h(a.join(' ')) < h(b.join(' ')) ? -1 : 1)
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(`${out}.key`, { recursive: true })
const key = [], BACK = [70, 72, 80, 255]
items.forEach((w, i) => {
  const no = String(i + 1).padStart(2, '0'), one = d => alone(d)[far ? 'far' : 'near']
  if (w[0] === 'alone') { one(w[1]).write(`${out}/${no}.png`); key.push(`${no} alone ${w[1]}`); return }
  if (w[0].startsWith('lineup')) {
    const mode = w[0] === 'lineup-clay' ? 'clay' : 'full', c = 240, rest = w.slice(2).sort((a, b) => h(`line ${w[1]} ${a}`) < h(`line ${w[1]} ${b}`) ? -1 : 1), cols = 6
    const sheet = new Img(cols * c, 400 + 24 + Math.ceil(rest.length / cols) * c, BACK)
    sheet.text(6, 6, 'which of the numbered ones below is the same design as this one?', [255, 255, 0, 255], 2)
    sheet.paste(pic(w[1], mode).scaled(400, 400), 120, 24); sheet.paste(pic(w[1], `${mode}-back`).scaled(400, 400), 640, 24)
    rest.forEach((d, k) => { const x = (k % cols) * c, y = 424 + Math.floor(k / cols) * c; sheet.paste(pic(d, mode).scaled(c, c), x, y); sheet.text(x + 6, y + 6, String(k + 1), [255, 255, 0, 255], 3) })
    sheet.write(`${out}/${no}.png`); key.push(`${no} ${w[0]} ${w[1]} right=${rest.indexOf(w[2]) + 1} among ${rest.map((d, k) => `${k + 1}=${d}`).join(' ')}`); return
  }
  const swap = parseInt(h(`order ${w.join(' ')}`).slice(0, 2), 16) & 1, d = swap ? [w[2], w[1]] : [w[1], w[2]], a = one(d[0]), b = one(d[1])
  const sheet = new Img(a.w + b.w + 16, a.h + 24, BACK)
  sheet.paste(a, 0, 24); sheet.paste(b, a.w + 16, 24); sheet.text(6, 6, '1', [255, 255, 0, 255], 2); sheet.text(a.w + 22, 6, '2', [255, 255, 0, 255], 2)
  sheet.write(`${out}/${no}.png`); key.push(`${no} pair 1=${d[0]} 2=${d[1]}`)
})
fs.writeFileSync(`${out}.key/key.txt`, key.join('\n') + '\n')
const size = far ? 'Each model is shown as large as it is on screen while one plays: twice 120 pixels high (front and back), twice 60.' : 'Each model is shown whole and close, each twice: lit from the left, and lit from the right.'
const alones = items.some(w => w[0] === 'alone'), pairs = items.some(w => w[0] === 'pair'), lines = items.some(w => w[0].startsWith('lineup'))
fs.writeFileSync(`${out}/TASK.md`, `# Pictures to judge

${items.length} pictures, \`01.png\` to \`${String(items.length).padStart(2, '0')}.png\`, in this folder. They show 3D models for games, all drawn by the same renderer in the same light on the same grey ground. ${size}
The models come from different places: some are from released commercial games, some were made by other means. Nothing else is known to you, and nothing in this folder tells it. Look at every picture itself; do not guess from the file's number, its size or its order.
${alones ? `
For a picture with ONE model answer:
- \`released\`: yes or no. Would you believe that this model, as it looks here, is from a released commercial 3D game (of any year since about 2005)?
- \`sure\`: 1 (a guess) to 5 (certain).
- \`why\`: at most twelve words on what decided it.
` : ''}${pairs ? `
For a picture with TWO models, marked 1 and 2, answer:
- \`better\`: 1, 2 or same. Which is the better made model, as a game would want it? Say same when you see no difference that matters.
- \`same_design\`: yes or no. Are the two the same design (the same character or thing), whatever their quality?
- \`sure\`: 1 to 5.
- \`why\`: at most twelve words.
` : ''}
${lines ? `
For a picture with ONE model above and NUMBERED models below, answer:
- \`which\`: the number of the model below that is the same design (the same character or thing) as the one above, whatever the quality of either; or none.
- \`sure\`: 1 to 5.
- \`why\`: at most twelve words.
` : ''}
Write your answers as one line of JSON for each picture into \`answers.jsonl\` in the folder you are told, such as
\`{"item":"01","released":"yes","sure":4,"why":"worn paint on edges, shade under the plates"}\` or \`{"item":"02","better":"2","same_design":"yes","sure":3,"why":"1 is blurred"}\` or \`{"item":"03","which":"7","sure":4,"why":"same helmet and shoulder plates"}\`.
Open nothing but the pictures of this folder and this page.
`)
console.log(`${items.length} items in ${out}, key in ${out}.key`)
