#!/bin/sh
# tools/research/levels/run.sh: the whole bench from nothing, on at most 16 cores and `nice`. About four minutes; the judges and the page are started by hand (README.md).
#   build the dumper · dump 300 seeds of each of Bones' seven texts · fetch and run the rivals · count · Bones' own faults · contact sheets
set -eu
cd "$(dirname "$0")"; root=../../..
mkdir -p build data/rivals
nice "$root/tools/blood" build levels_dump.main --release -o build/levels_dump
sed -n 2,301p seeds.txt > build/seeds300.txt
for k in crypt cave farm isle rogue ridge platform; do nice build/levels_dump recipes/old/$k.level build/seeds300.txt name=$k > data/$k.jsonl; done
sh rivals/fetch.sh >/dev/null
for w in agent-floor agent-stage rot-digger rot-uniform rot-rogue rot-cellular; do nice node rivals/make.mjs $w build/seeds300.txt | grep '^{' > data/rivals/$w.jsonl; done
node rivals/make.mjs nethack > data/rivals/nethack.jsonl; node rivals/make.mjs supertux > data/rivals/supertux.jsonl
rm -f build/counts/summary.json
for k in crypt cave farm isle rogue ridge platform; do nice node count.mjs $k=data/$k.jsonl bones out=build/counts >/dev/null; done
for w in agent-floor rot-digger rot-uniform rot-rogue rot-cellular nethack agent-stage supertux; do nice node count.mjs $w=data/rivals/$w.jsonl out=build/counts >/dev/null; done
node faults.mjs >/dev/null
node sheet.mjs "$root/notes/next/worlds/levels" >/dev/null
node page/make.mjs
echo "done: build/counts/summary.json, build/counts/faults.json, notes/next/worlds/levels/"
