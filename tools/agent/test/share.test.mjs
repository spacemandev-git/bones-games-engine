// node --test tools/agent/test/share.test.mjs: what `bones share` understands, and that a second one keeps its hands off the first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parse } from '../share.mjs'

const no = (words, why) => assert.throws(() => parse(words), e => e.refusal && why.test(e.message), words.join(' '))
test('a game and how it is reached', () => {
  assert.deepEqual(parse(['start_party']), { game: 'start_party' })
  assert.deepEqual(parse(['--port', '5000', 'start_party', '--lan', '--fresh']), { game: 'start_party', port: 5000, lan: true, fresh: true })
  assert.equal(parse(['g', '--at', 'play.example.org']).at, 'https://play.example.org')
  assert.equal(parse(['g', '--at=http://10.0.0.7:8080/games/one/']).at, 'http://10.0.0.7:8080/games/one')
})
test('what makes no sense is refused with a reason', () => {
  no([], /which game/); no(['a', 'b'], /too many/); no(['a', '--port', '80'], /not a port/); no(['a', '--port'], /does not understand/); no(['a', '--what'], /does not understand/)
  no(['a', '--at', 'https://x.example/?q=1'], /more than where/); no(['a', '--at', 'https://me:secret@x.example'], /more than where/); no(['a', '--at', 'http://'], /not an address/)
})
