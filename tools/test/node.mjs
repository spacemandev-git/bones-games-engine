// node tools/test/node.mjs FILE…: `node --test --test-force-exit FILE…`, but it can say that only time was at fault.
// Exit 0: passed. 75: something failed, and all that did begins with "too slow: ", so tools/test.mjs makes one more run of it, alone. 1: anything else.
// A test says so only where time is what it measures and others had the machine; one that hears nothing has to be wrong.
import { run } from 'node:test'; import { spec } from 'node:test/reporters'; import { resolve } from 'node:path'
const files = process.argv.slice(2); if (!files.length) { console.error('node tools/test/node.mjs FILE…'); process.exit(2) }
let wrong = 0, slow = 0; const t = run({ files: files.map(f => resolve(f)), forceExit: true })
t.on('test:fail', e => {
  // What only holds a failed test, a `describe` or the file itself, is counted with that test.
  if (e.todo !== undefined || e.details.error?.failureType === 'subtestsFailed') return
  const why = e.details.error?.cause?.message ?? e.details.error?.message ?? ''; if (/^too slow: /.test(why)) slow++; else if (e.file && resolve(e.name) === e.file && slow + wrong) return; else wrong++
})
t.compose(new spec()).pipe(process.stdout).on('error', () => {})
t.on('end', () => setImmediate(() => { process.exitCode = wrong ? 1 : slow ? 75 : 0 }))
