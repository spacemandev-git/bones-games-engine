#!/bin/bash
# games/cast_break/run.sh OUT: builds, then measures every character of `cast_break list`, odd recipes and costs into OUT/*.tsv
# (about two minutes on four threads), and prints the table. `run.sh OUT BEFORE` and `table.py OUT [BEFORE]` print it beside an earlier one.
# Skin under clothes counts here, though the characters of a game leave it out; true triangle counts: `tools/cast-review.sh OUT all budget`.
cd "$(dirname "$0")/../.." || exit 1
out=${1:?where to}; mkdir -p "$out"; b=build/cast_break
nice tools/blood build cast_break.main -o $b >"$out/build.log" 2>&1 || { cat "$out/build.log"; exit 1; }
export out b
# macOS has no `timeout`.
within() { perl -e 'alarm shift; exec @ARGV' "$@"; }; export -f within
# Costs first and alone, so that the checks do not slow them down.
: > "$out/cost.all"; for k in 1 2 3 4; do for w in ranger explorer knight witch robot fox giant keeper all; do within 60 $b cost $w >> "$out/cost.all"; done; done
# The least of the four rounds: other work on the machine only ever makes a number larger.
awk -F'\t' -v OFS='\t' '{ k = $1 FS $2 FS $3 FS $4; if (!(k in v)) { o[++n] = k; v[k] = $5; l[k] = $0 } else if ($5 + 0 < v[k] + 0) { v[k] = $5; l[k] = $0 } } END { for (i = 1; i <= n; i++) print l[o[i]] }' "$out/cost.all" > "$out/cost.tsv"
$b list | xargs -P 4 -I{} bash -c 'within 170 nice $b check {} > "$out/check-{}.tsv" 2> "$out/check-{}.err" || echo "CRASH check {} ($?)"' | tee "$out/crash.txt"
one() { r=$( (ulimit -v 12000000 2>/dev/null; within 20 nice $b odd $1) 2>"$out/odd-$1.err"); c=$?; if [ $c -ne 0 ]; then echo "$1	?	CRASH or no end, exit $c: $(tr '\n' ' ' < "$out/odd-$1.err" | cut -c1-160)"; else echo "$r"; fi; }; export -f one
seq 0 $(( $($b odds) - 1 )) | xargs -P 4 -I{} bash -c 'one {}' | sort -n > "$out/odd.tsv"
python3 games/cast_break/table.py "$out" $2
