#!/bin/sh
# tools/research/levels/run2.sh: the second judging by counting. The mended maker (recipes/, built here) beside the maker of round one (recipes/old/, a dumper built at the commit of round one), on the seeds of seeds-2.txt.
#   OLD_DUMP=path/to/levels_dump sh run2.sh
# OLD_DUMP is the dumper built from the state round one judged (`git checkout 0e69ce1e5`, then the build line below with another -o). Without it only the new maker is counted.
set -eu
cd "$(dirname "$0")"; root=../../..
mkdir -p build/rivals data/new data/old data/rivals build/counts2
nice "$root/tools/blood" build levels_dump.main --release -o build/levels_dump
sed -n 2,301p seeds-2.txt > build/seeds2.txt
for k in crypt cave farm isle rogue ridge platform; do nice build/levels_dump recipes/$k.level build/seeds2.txt name=$k > data/new/$k.jsonl
  if [ -n "${OLD_DUMP:-}" ]; then nice "$OLD_DUMP" recipes/old/$k.level build/seeds2.txt name=$k > data/old/$k.jsonl; fi; done
sh rivals/fetch.sh >/dev/null
for w in agent-floor agent-stage agent2-floor agent2-stage rot-digger rot-cellular; do nice node rivals/make.mjs $w build/seeds2.txt | grep '^{' > data/rivals/$w.jsonl; done
rm -f build/counts2/summary.json
for d in new old; do for k in crypt cave farm isle rogue ridge platform; do [ -s data/$d/$k.jsonl ] && nice node count.mjs $d-$k=data/$d/$k.jsonl bones out=build/counts2 >/dev/null; done; [ -s data/$d/crypt.jsonl ] && node faults.mjs data/$d build/counts2/faults-$d.json >/dev/null; done
for w in agent-floor agent2-floor rot-digger rot-cellular agent-stage agent2-stage; do nice node count.mjs $w=data/rivals/$w.jsonl out=build/counts2 >/dev/null; done
node sheet2.mjs "$root/notes/next/worlds/levels-2" >/dev/null
node page/make2.mjs
echo "done: build/counts2/, notes/next/worlds/levels-2/"
