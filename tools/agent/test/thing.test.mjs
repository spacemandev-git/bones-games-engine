// `click thing 12`: how the steps are cut, and how a thing is found, by a game that is only made up here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { parts, clickThing } from '../thing.mjs'
import { compile, EV } from '../script.mjs'

/// Things stand round a camera that keys turn: each at an angle, 100 pixels to 10 degrees. `on` says what the pointer meets.
function game({ things, comes = 0, on = (id) => `thing ${id}`, keys = true, menu = 'play' }) {
  const g = { tick: 0, turned: 0, x: -1, clicks: [] }, pixel = a => { const d = ((a - g.turned + 540) % 360) - 180; return Math.abs(d) < 90 ? [9, 640 + d * 10, 360] : [9] }
  g.ask = async () => ({ size: [1280, 720], notes: { menu }, controls: keys ? { turn_left: 80, turn_right: 79 } : {}, look: 0, things: g.tick < comes ? {} : Object.fromEntries(Object.entries(things).map(([id, a]) => [id, pixel(a)])),
    pointer: { caught: false, on: (k => k ? on(k, g) : '')(Object.keys(things).find(id => Math.abs((pixel(things[id])[1] ?? -999) - g.x) < 5)) } })
  g.go = async (n, events) => { g.tick += n; for (const e of events) { if (e.kind === EV.move) g.x = e.x; if (e.kind === EV.down) g.turned += e.code === 79 ? 40 : -40; if (e.kind === EV.press) g.clicks.push([e.code, Math.round(e.x)]) } }
  return g
}
test('steps are cut at the things to click', () => {
  assert.deepEqual(parts('press Enter, wait 1s, click thing 12, click right thing 3\nwait 2s, click 4 5'), ['press Enter\nwait 1s', { id: '12', button: 1 }, { id: '3', button: 3 }, 'wait 2s\nclick 4 5'])
  assert.throws(() => compile('click thing 12'), /needs a game that says where the thing is/); assert.throws(() => compile('3x(click thing 12)'), /needs a game/)
})
test('a thing is waited for, found behind the camera and clicked where it is', async () => {
  let g = game({ things: { 12: 10 }, comes: 90 }); assert.match(await clickThing(g.ask, g.go, { id: '12' }), /^thing 12: clicked at 740 360, 9\.0 m away$/); assert.deepEqual(g.clicks, [[1, 740]]); assert.ok(g.tick >= 90)
  g = game({ things: { 7: 170 } }); assert.match(await clickThing(g.ask, g.go, { id: '7', button: 3 }), /after 3 turns of the camera/); assert.equal(g.clicks[0][0], 3)
  g = game({ things: { 7: -100 } }); await clickThing(g.ask, g.go, { id: '7' }); assert.equal(g.clicks.length, 1)
})
test('what stands before a thing is named, and nothing is clicked', async () => {
  // Until the camera has turned enough, thing 5 stands before it.
  let g = game({ things: { 7: 0 }, on: (id, g) => g.turned ? 'thing 7' : 'thing 5' }); assert.match(await clickThing(g.ask, g.go, { id: '7' }), /after 1 turn of/)
  g = game({ things: { 7: 0 }, on: () => 'the interface' }); await assert.rejects(clickThing(g.ask, g.go, { id: '7' }), /the pointer met the interface where thing 7 is, 9\.0 m away, however/); assert.deepEqual(g.clicks, [])
  g = game({ things: { 7: 120 }, keys: false }); await assert.rejects(clickThing(g.ask, g.go, { id: '7' }), /thing 7 is not in the picture/)
  g = game({ things: { 7: 0 }, menu: 'title' }); await assert.rejects(clickThing(g.ask, g.go, { id: '8' }), /no thing 8 for 10 s: the game shows its menu "title"/)
})
