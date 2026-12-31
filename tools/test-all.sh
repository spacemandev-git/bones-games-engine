#!/bin/bash
# tools/test-all.sh [--no-gpu] [--jobs N] [--part K/N] [PACKAGE…]: runs every package's own tests, one line per package; full logs in build/test. Exit 1 if any failed.
# --jobs N tests in N copies of this checkout (made in build/test, removed afterwards), because two builds in one checkout cancel each other.
# --part K/N tests every Nth package from the Kth on, so that N machines share the work.
# --no-gpu leaves out the tests in the files listed at `draws`: they open a GPU.
cd "$(dirname "$0")/.." || exit 1
draws="games/vfx_test/* games/vgeo_test/* games/gi_test/* games/gputest/* games/fluid_tests/* games/recipes/gpu_tests.blood games/press_test/decode_tests.blood games/press_test/file_tests.blood games/press_test/press_tests.blood"
long=" cast fuzz record_check press_test " # Much work in one test: optimised builds, or they pass the 30 s a test has.
gpu=1; jobs=1; part=1; parts=1; only=" "
while [ $# -gt 0 ]; do
  case "$1" in
    --no-gpu) gpu=0 ;;
    --jobs) shift; jobs=${1:-}; case "$jobs" in ''|*[!0-9]*|0) echo "--jobs needs a number from 1" >&2; exit 2 ;; esac ;;
    --part) shift; part=${1%%/*}; parts=${1##*/}
      [[ ${1:-} =~ ^[1-9][0-9]?/[1-9][0-9]?$ && $part -le $parts ]] || { echo "--part needs K/N, as in 1/3" >&2; exit 2; } ;;
    -*) echo "unknown option $1; see the top of tools/test-all.sh" >&2; exit 2 ;;
    *) only="$only$(basename "$1") " ;;
  esac; shift
done
out=$PWD/build/test; rm -rf "$out"; mkdir -p "$out/claim"
trap 'rm -rf "$out"/copy* "$out/claim"' EXIT; trap 'kill $(jobs -p) 2>/dev/null; exit 130' INT TERM

# `blood test PACKAGE` also runs tests of packages that depend on it. So list all tests once and ask for each package's own by their full names.
BONES_MEASURING=1 tools/blood test --list > "$out/list.txt" 2> "$out/list.err" || { cat "$out/list.txt" "$out/list.err"; exit 1; }
sed -n 's/ (depth [0-9]*, [A-Za-z]*)[ a-z]*$//p' "$out/list.txt" > "$out/names.txt"
if [ $gpu = 0 ]; then
  for f in $draws; do
    # A name ends at its first quote: a test on one line may hold more of them.
    [ -f "$f" ] && sed -n "s/^ *test \"\([^\"]*\)\".*{.*/$(basename "$(dirname "$f")").\1/p" "$f"
  done > "$out/skip.txt"
  grep -vxFf "$out/skip.txt" "$out/names.txt" > "$out/kept.txt"; mv "$out/kept.txt" "$out/names.txt"
fi
todo=()
for n in $(cut -d. -f1 "$out/names.txt" | sort | uniq -c | sort -rn | awk '{print $2}'); do
  [ "$only" = " " ] || [[ $only == *" $n "* ]] || continue
  todo+=("$n")
done
for n in $only; do [[ " ${todo[*]} " == *" $n "* ]] || { echo "FAIL $n: no tests to run"; touch "$out/failed"; }; done
if [ "$parts" -gt 1 ]; then
  all=("${todo[@]}"); todo=()
  for ((i = part - 1; i < ${#all[@]}; i += parts)); do todo+=("${all[$i]}"); done
fi
[ ${#todo[@]} -gt 0 ] || { echo "nothing to test" >&2; exit 1; }

one() { # one PACKAGE: its own tests, in the current folder
  local args=() t log="$out/$1.log" start=$SECONDS r
  while IFS= read -r t; do args+=(-k "$t"); done < <(grep "^$1\." "$out/names.txt")
  local n=$((${#args[@]} / 2)); [[ $long == *" $1 "* ]] && args+=(--release)
  case "$gpu $draws" in "1 "*"games/$1/"*) node tools/quiet.mjs ;; esac  # while somebody measures
  BONES_MEASURING=1 tools/blood test --exact "${args[@]}" > "$log" 2>&1 < /dev/null; r=$?
  # Fewer tests than asked for is a failure too.
  if [ $r -eq 0 ] && grep -qE "^ok .*picked=$n .* failed=0 skipped=0 refused=0" "$log"; then echo "ok   $1: $n tests, $((SECONDS - start)) s"
  else touch "$out/failed"; printf '%s\n%s\n' "FAIL $1 (exit $r), all of it in build/test/$1.log" "$(tail -15 "$log" | cut -c1-400)"; fi
}
# Whoever makes the file of a package tests it. Not mkdir: that of Ubuntu 26.04 lets several through at once.
work() { local n; for n in "${todo[@]}"; do (set -C; : > "$out/claim/$n") 2>/dev/null && one "$n"; done; }

[ "$jobs" -le ${#todo[@]} ] || jobs=${#todo[@]}
if [ "$jobs" -eq 1 ]; then work
else
  # Blood wants a store outside of every checkout.
  stores=$(mktemp -d); trap 'rm -rf "$stores"' EXIT
  c="cp -R"; [ "$(uname)" = Darwin ] && c="cp -Rc"
  for i in $(seq "$jobs"); do
    d=$out/copy$i; mkdir -p "$d/engine/plat" "$d/engine/rhi"
    git ls-files -co --exclude-standard | while IFS= read -r f; do [ -f "$f" ] && echo "$f"; done | tar -cf - -T - | tar -xf - -C "$d" &&
      $c engine/plat/third_party "$d/engine/plat/third_party" && $c engine/rhi/third_party "$d/engine/rhi/third_party" || { echo "could not copy the checkout to $d" >&2; exit 1; }
    (cd "$d" && BLOOD_DB="$stores/$i" && export BLOOD_DB && work) &
  done; wait
fi
[ ! -e "$out/failed" ]
