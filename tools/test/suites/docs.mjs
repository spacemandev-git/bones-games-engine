import { whole } from '../suite.mjs'
/// It makes games and takes them away again, so it works in a copy, out of sight of the other compilers.
const guides = how => ['sh', '-c', `d=build/test/copy; export BLOOD_DB=$(mktemp -d)/store; rm -rf $d; mkdir -p $d; git ls-files -coz --exclude-standard -- . ':!site' ':!*/assets/*' | tar cf - --null -T - | tar xf - -C $d &&
    for t in engine/*/third_party; do [ ! -d $t ] || cp -cR $t $d/\${t%/*}/ 2>/dev/null || cp -Rl $t $d/\${t%/*}/ || exit; done && node $d/tools/test/docs.mjs ${how}; r=$?; rm -rf $d \${BLOOD_DB%/store}; exit $r`]
export default { run: guides(''), of: ['*', 'docs/', 'skills/'], reads: whole, guess: 70, limit: 30, card: true, bare: guides('--no-draw') }
