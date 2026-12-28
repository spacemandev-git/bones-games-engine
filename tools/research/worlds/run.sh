#!/bin/sh
# tools/research/worlds/run.sh MAKER [COUNT] [OUT]: makes the worlds of a maker for its seeds drawn beforehand (seeds.json), ten a process, on cores 8-15 and nice,
#   into build/worlds/MAKER. Then `node tools/research/worlds/draw.mjs` and `count.mjs` read them. Build first: tools/blood build trial_worlds.main --release -o build/trial_worlds.
set -eu
cd "$(dirname "$0")/../../.."
maker=$1; count=${2:-1000}; out=${3:-build/worlds/$maker}
mkdir -p "$out"
: > "$out/log.txt"
seeds=$(node -e "const s=require('./tools/research/worlds/seeds-2.json')['$maker'].slice(0,$count);for(let i=0;i<s.length;i+=10)console.log(s.slice(i,i+10).join(' '))")
echo "$seeds" | while read -r ten; do
  MAKER=$maker SEEDS="$ten" OUT="$out" nice -n 10 taskset -c 8-15 ${BENCH:-build/trial_worlds} 2>&1 | grep "^$maker " >> "$out/log.txt" || echo "$maker FAILED on: $ten" >> "$out/log.txt"
done
echo "$maker: $(grep -c "ok=true" "$out/log.txt") made of $(grep -c "^$maker [0-9]" "$out/log.txt")"
