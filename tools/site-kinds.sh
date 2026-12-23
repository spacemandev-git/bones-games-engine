#!/bin/sh
# tools/site-kinds.sh [KIND…]: takes the pictures of the starter games for the web site, site/img/kind-KIND.webp (960 x 540).
# Each line below is a game: its kind | the frame of the picture, 60 a second | keys as "frame+key" (press) and "frame-key" (let go),
# by the numbers of engine/app (26 W, 4 A, 22 S, 7 D, 44 Space, 40 Enter). Look at the pictures afterwards: a changed game may need another moment.
set -eu
cd "$(dirname "$0")/.."; command -v cwebp >/dev/null || { echo "cwebp is missing" >&2; exit 1; }
w=build/site-kinds; mkdir -p "$w"
while IFS='|' read -r kind frame keys; do
  kind=$(echo $kind); frame=$(echo $frame); [ $# = 0 ] || case " $* " in *" $kind "*) ;; *) continue ;; esac
  for k in $keys; do case $k in *+*) echo "${k%+*} 1 ${k#*+} 0 0" ;; *) echo "${k%-*} 2 ${k#*-} 0 0" ;; esac; done > "$w/$kind.txt"
  tools/blood build "start_$kind.main" -o "build/start_$kind" >&2
  # PILOT flies, sails and drives by itself in the games that have one. Three pictures at a time.
  (
    [ ! -d "games/start_$kind/assets" ] || export BONES_ASSETS="games/start_$kind/assets"
    PILOT=1 KIT_MENU=play BONES_SCRIPT="$w/$kind.txt" BONES_HEADLESS=1 BONES_SIZE=1920x1080 BONES_FRAMES="$frame" BONES_SHOT="$w/$kind.png" "build/start_$kind" > "$w/$kind.log" 2>&1 || { cat "$w/$kind.log" >&2; exit 1; }
    cwebp -quiet -q 76 -resize 960 0 "$w/$kind.png" -o "site/img/kind-$kind.webp"; echo "site/img/kind-$kind.webp"
  ) &
  n=$((${n:-0} + 1)); [ $((n % 3)) != 0 ] || wait
done <<'KINDS'
first  | 210 | 40+26
third  | 450 | 40+26
side   | 168 | 40+7 142+44 160-44
top    | 150 | 40+26
boat   | 620 | 40+26
flight | 930 | 40+26
race   | 670 | 40+26
tiles  | 110 | 40+7
click  | 160 | 40+26
coop   | 440 | 40+26
world  | 1500 | 40+26 130-26
split  | 420 | 130+40 134-40 200+26 240+81 270-26 268+229 272-229 300-81 340+4 352+22 366+225 370-225 380-4
KINDS
wait; echo "Now: node tools/site-pictures.mjs"
