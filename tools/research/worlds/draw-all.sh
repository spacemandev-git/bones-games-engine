#!/bin/sh
# tools/research/worlds/draw-all.sh MAKER...: the pictures of every seed of these makers, six at a time on cores 8-15, nice. Plain maps (no way drawn) go to pics/, for judges.
set -eu
cd "$(dirname "$0")/../../.."
for maker in "$@"; do
  node -e "for (const s of require('./tools/research/worlds/seeds.json')['$maker']) console.log(s)" | nice -n 10 taskset -c 8-15 xargs -P 6 -n 2 node tools/research/worlds/draw.mjs "build/worlds/$maker" --plain > "build/worlds/$maker/draw.txt" 2>&1 || echo "$maker: some pictures failed"
  echo "$maker: $(ls build/worlds/$maker/pics | grep -c top) maps"
done
