#!/bin/bash
# Alternates old and new chunks, so that a batch of both states is ready to be marked while the next is drawn.
taskset -acp 8-23 $$ >/dev/null; renice -n 10 -p $$ >/dev/null
S=$FXJ/fx-judge-scratch; A=$FXJ
while pgrep -f "turn.sh node tools/research" >/dev/null; do sleep 3; done
for n in 1 2 3 4; do for c in fx-judge-old fx-judge; do
  cd $A/$c || exit 1; [ -e build/fx-sheet-$n/key.txt ] && continue
  names=$( (BONES_HEADLESS=1 VFX_DO=list build/vfx_demo 2>&1 | awk 'p{print; exit} /^ *presets *$/{p=1}' | tr -s ' ' '\n' | grep .; ls library/effects/*.vfx | sort) )
  chunk=$(echo "$names" | xargs -n 19 | sed -n ${n}p)
  bash $S/turn.sh node tools/research/effects/sheet.mjs $chunk --out build/fx-sheet-$n --raw --jobs 4 2>&1 | tail -4; echo "$c $n $(date +%T)"
done; done
