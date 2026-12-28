#!/bin/bash
# stage.sh: effects in the stage game, by day and by moonlight, near (8 m from the camera) and far (22 m), and in drawn styles.
taskset -acp 8-23 $$ >/dev/null; renice -n 10 -p $$ >/dev/null
cd $FXJ/fx-judge || exit 1
mkdir -p build/stage
one() { # name fx at times extra-env…
  local name=$1 fx=$2 at=$3 times=$4; shift 4
  [ -e build/stage/$name.png ] && return
  tools/bones sheet fx_stage --times "$times" --size 960x540 --env "FX=$fx" --env FX_AT=$at --env FX_HUD=0 "$@" --out build/stage/$name.png 2>&1 | tail -2 | cut -c1-300
}
case $1 in
light) for look in fair moonlit; do
    sed -i "s/sky look=[a-z_]*/sky look=$look/" games/fx_stage/assets/world.scene
    for fx in explosion fire water_splash landing_dust hit_impact sparks magic_burst rain; do
      t=1.52,1.6,1.8,2.5; h=0; [ $fx = fire ] || [ $fx = rain ] && t=2,3,4,5; [ $fx = hit_impact ] || [ $fx = sparks ] && h=1.1
      one $fx-$look-near $fx 1.6,$h,3 $t; one $fx-$look-far $fx 3,$h,-9 $t
    done; done; sed -i "s/sky look=[a-z_]*/sky look=fair/" games/fx_stage/assets/world.scene ;;
styles) for st in $2; do
    for fx in explosion fire water_splash hit_impact smoke_column magic_burst; do
      t=1.52,1.6,1.8,2.5; [ $fx = fire ] || [ $fx = smoke_column ] && t=2,3,4,5
      one $fx-style-$st $fx 1.6,0,3 $t --env BONES_STYLE=$st
    done; done ;;
esac
