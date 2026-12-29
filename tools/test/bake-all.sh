#!/bin/sh
# sh tools/test/bake-all.sh OUT: bakes every model file once and writes the SHA-256 of each to OUT: the same command on every machine, to see whether they agree.
# 1. every level with models or houses, as tools/build-web.sh does it (NAME.scene.baked); 2. every recipe of library/models, as `bones model export --light` writes it (.glb).
set -eu
cd "$(dirname "$0")/../.."; out=$1; case $out in /*) ;; *) out=$PWD/$out;; esac; w=build/bake-all; rm -rf "$w"; mkdir -p "$w/scenes" "$w/models"
for a in $(find games -name '*.scene' -not -path '*/build/*' -exec grep -lE '^[[:space:]]*(model|building)([[:space:]]|$)' {} + | sed 's|/[^/]*$||' | LC_ALL=C sort -u); do d=$w/scenes/$(echo "$a" | cut -d/ -f2); mkdir -p "$d"; BONES_BAKE=new tools/bake.sh "$a" "$d"; done
bad=0; for f in $(find library/models -name '*.txt' | LC_ALL=C sort); do tools/bones model export "$f" --light --save "$w/models/$(basename "$f" .txt).glb" > "$w/said.txt" 2>&1 || { bad=$((bad + 1)); echo "not exported: $f: $(tail -1 "$w/said.txt")"; }; done
sum=sha256sum; command -v sha256sum >/dev/null || sum="shasum -a 256"
(cd "$w" && find scenes models -type f | LC_ALL=C sort | xargs $sum) > "$out"; echo "$(wc -l < "$out" | tr -d ' ') files, $bad recipes not exported"
