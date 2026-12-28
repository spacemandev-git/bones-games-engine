#!/bin/bash
taskset -acp 8-23 $$ >/dev/null; renice -n 10 -p $$ >/dev/null
cd $FXJ/fx-judge || exit 1
n=1
while IFS= read -r w; do n=$((n+1)); f=$(printf 'build/wish-%02d.png' $n)
  echo "== $n: $w"; tools/bones vfx describe --say "$w" --out $f 2>&1 | cut -c1-600
done <<'W'
a healing spell
a truck throws up dust on a dirt road
a ghost fades away
blood splatter when the zombie is shot
a frog jumps into a pond
the fireball hits a castle wall
a treasure chest opens
a grenade goes off in mud
a torch on a dungeon wall
the boss lands
a cartoon explosion
the hero picks up a coin
W
