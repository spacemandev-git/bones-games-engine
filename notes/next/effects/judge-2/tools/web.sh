#!/bin/bash
taskset -acp 8-23 $$ >/dev/null; renice -n 10 -p $$ >/dev/null
cd $FXJ/fx-judge || exit 1
[ -e build/web/vfx_demo/index.html ] || tools/build-web.sh vfx_demo 2>&1 | tail -3
for p in fire:90 explosion:14 explosion:40 water_splash:14 smoke_column:180 magic_burst:10 rain:120 hit_flash:5 sparks:20 waterfall:120; do
  n=${p%:*}; f=${p#*:}; echo "== $n at frame $f"
  node tools/test/webgl.mjs vfx_demo $f VFX=$n --out=build/webcmp --name=_${n}_$f --played 2>&1 | tail -4 | cut -c1-300
done
