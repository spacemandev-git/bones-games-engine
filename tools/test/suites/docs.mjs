/// It makes games and takes them away again, so it works in a copy, out of sight of the other compilers.
const guides = how => ['sh', '-c', `d=build/test/copy; rm -rf $d; mkdir -p $d; { git ls-files -coz --exclude-standard -- . ':!site' ':!*/assets/*'; printf '.blood/pkgs\\0'; } | tar cf - --null -T - | tar xf - -C $d &&
    { [ ! -d engine/rhi/third_party ] || cp -cR engine/rhi/third_party $d/engine/rhi/ 2>/dev/null || cp -Rl engine/rhi/third_party $d/engine/rhi/; } && node $d/tools/test/docs.mjs ${how}; r=$?; rm -rf $d; exit $r`]
export default { run: guides(''), of: ['*', 'docs/', 'skills/'], reads: ['*', '!site/', '!CHANGELOG.md', '!README.md', '!.github/'], guess: 70, limit: 30, card: true, bare: guides('--no-draw') }
