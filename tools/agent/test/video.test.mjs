// The videos of a game: what a file holds, what is missing for some system, and what a release leaves out. ffmpeg is not needed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT } from '../core.mjs'
import { calls, facts, judge, thin, told } from '../../videos.mjs'

const demo = join(ROOT, 'games/video_demo/assets'), name = f => f.split(/[\\/]/).pop()
/** A folder with these files of the demo, each [its name there, its name here]. */
const folder = (t, ...files) => { const d = mkdtempSync(join(tmpdir(), 'bones-video-')); t.after(() => rmSync(d, { recursive: true })); for (const [from, to = from] of files) copyFileSync(join(demo, from), join(d, to)); return d }

test('files are known by what is in them', t => {
  assert.deepEqual(facts(join(demo, 'intro.mp4')), { form: 'mp4', picture: 'H.264', sound: 'AAC', fine: false })
  assert.deepEqual(facts(join(demo, 'intro.webm')), { form: 'webm', picture: 'AV1', sound: 'Opus', fine: false })
  assert.equal(facts(join(demo, 'intro.srt')), null)
  assert.equal(facts(join(folder(t, ['intro.webm', 'lies.mp4']), 'lies.mp4')).form, 'webm')
})
test('a pair is complete, and of each half it is said what lacks', t => {
  assert.deepEqual(judge(demo), [])
  const half = judge(folder(t, ['intro.mp4']), name); assert.deepEqual(half.map(b => b.on), ['linux']); assert.match(told(half)[0], /^intro\.mp4 has no \.webm beside it.*\nDo: tools\/bones video add intro\.mp4$/)
  assert.deepEqual(judge(folder(t, ['intro.webm']), name).map(b => b.on), ['others'])
  const d = folder(t); writeFileSync(join(d, 'bad.mp4'), Buffer.alloc(5000, 7)); const bad = told(judge(d, name)); assert.equal(bad.length, 1); assert.match(bad[0], /^bad\.mp4 cannot be read/); assert.ok(!bad[0].includes('Do:'))
})
test('a release holds the file its system plays, and never none', t => {
  const all = [['intro.mp4'], ['intro.webm'], ['news.mp4', 'only.mp4'], ['news.webm', 'free.webm'], ['intro.srt']]
  let d = folder(t, ...all); assert.deepEqual(thin(d, 'linux'), ['intro.mp4']); assert.deepEqual(readdirSync(d).sort(), ['free.webm', 'intro.srt', 'intro.webm', 'only.mp4'])
  d = folder(t, ...all); assert.deepEqual(thin(d, 'mac'), ['intro.webm']); assert.deepEqual(readdirSync(d).sort(), ['free.webm', 'intro.mp4', 'intro.srt', 'only.mp4'])
  // A .webm that Linux cannot play takes the place of nothing.
  d = folder(t, ['intro.mp4']); writeFileSync(join(d, 'intro.webm'), Buffer.alloc(5000, 7)); assert.deepEqual(thin(d, 'linux'), [])
})
test('ffmpeg is asked for what it has', () => {
  const full = calls('a.mov', 'out/a', ' V libx264 x\n V libsvtav1 x\n A libopus x'); assert.ok(full.mp4.includes('libx264') && full.webm.includes('libsvtav1') && full.webm.at(-1) === 'out/a.webm')
  assert.ok(full.mp4.join(' ').includes('-map_metadata -1'), 'where a film was taken stays with who took it')
  assert.deepEqual(calls('a', 'b', ' V libx264 x').lack, ['AV1 (libsvtav1)', 'Opus (libopus)'])
})
