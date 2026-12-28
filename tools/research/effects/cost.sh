#!/bin/sh
# Cost of the ten most used effects at 1920x1080, one and twelve at once, three runs, under the measuring lock.
#   cp -r tools/research/effects/fx_stage games/fx_stage && tools/blood build fx_stage.main -o build/fx_stage
#   sh tools/research/effects/cost.sh > rows.tsv
cd "$(dirname "$0")/../../.." || exit 1
R=$PWD; L=$HOME/bones-build/agents/measuring
mkdir "$L" || { echo "lock is held"; exit 1; }; : > "$L/fx-critic.$$"
trap 'rm -f "$L/fx-critic.$$"; rmdir "$L"' EXIT
one() { # label fx from n
  f=$((90 + $3 + 70))
  BONES_HEADLESS=1 BONES_FRAMES=$f BONES_SIZE=1920x1080 BONES_ASSETS=games/fx_stage/assets KIT_MENU=play FX="$2" FX_N=$4 FX_FROM=$3 FX_AT=1.6,0,-1 build/fx_stage 2>&1 | grep "fx cost" | sed "s|^|$1\tn=$4\tfrom=$3\t|"
}
for rep in 1 2 3; do
  one nothing explosion 3 0
  for n in 1 12; do
    one "golden sparks" "small burst of golden sparks" 3 $n
    one fire fire 120 $n
    one "brown dust" "small puff of brown dust" 3 $n
    one landing_dust $R/library/effects/landing_dust.vfx 3 $n
    one chimney_smoke $R/library/effects/chimney_smoke.vfx 240 $n
    one sparks sparks 3 $n
    one rain rain 180 $n
    one fireworks fireworks 70 $n
    one explosion explosion 3 $n
    one dust_puff dust_puff 3 $n
  done
done
