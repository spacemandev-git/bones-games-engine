import { whole } from '../suite.mjs'
/// It makes games and takes them away again, so every part works in a copy of its own, out of sight of the other compilers.
const guides = (part, how) => ['sh', '-c', `d=build/test/copy-${part}; export BLOOD_DB=$(mktemp -d)/store; rm -rf $d; mkdir -p $d; git ls-files -coz --exclude-standard -- . ':!site' ':!*/assets/*' | tar cf - --null -T - | tar xf - -C $d &&
    for t in engine/*/third_party; do [ ! -d $t ] || cp -cR $t $d/\${t%/*}/ 2>/dev/null || cp -Rl $t $d/\${t%/*}/ || exit; done && node $d/tools/test/docs.mjs ${how}; r=$?; rm -rf $d \${BLOOD_DB%/store}; exit $r`]
/// The last part takes whatever the others do not name, so a new step is never left out.
const PARTS = { first: 'new first', more: 'graft organ words', rest: '--but=new,first,graft,organ,words' }
export default { parts: Object.fromEntries(Object.entries(PARTS).map(([p, how]) => [p, { run: guides(p, how), bare: guides(p, how + ' --no-draw') }])), of: ['*', 'docs/', 'skills/'], reads: whole, guess: 60, limit: 30, card: true }
