#!/bin/bash
taskset -acp 8-23 $$ >/dev/null; renice -n 10 -p $$ >/dev/null
cd $FXJ/fx-judge || exit 1; mkdir -p build/films
for n in "$@"; do [ -e build/films/$n.png ] && continue; echo "== $n"; tools/bones vfx review $n --film build/films/$n.png 2>&1 | cut -c1-500 | tail -12; done
