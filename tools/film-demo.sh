#!/bin/sh
# tools/film-demo.sh [--still] NAME [FOLDER]: films a demo of site/demos.txt for browsers that cannot run it: site/demo/NAME/film.mp4
# (about 10 s, silent, 1280 x 720, H.264, under 2.4 MB) and its first picture film.webp. Needs ffmpeg with libx264, and cwebp.
# The demo is built natively and plays by itself, or by the script site/film/NAME.txt: lines of "frame kind code x y" as for
# BONES_SCRIPT. Such a file may also hold "# from: 90" (first frame of the film, 60 a second), "# seconds: 9" and
# "# set: NAME=VALUE" (a setting of the demo). "# still: 1080" names the frame for the picture in the gallery, still.webp in the
# folder of the demo (1920 x 1080, under 400 KB), which is then taken too, with HUD=0 for
# demos that can leave out their words; --still takes only that. BUILT=FILE films a game that is built already, and so tries a script in seconds.
set -eu
cd "$(dirname "$0")/.."; only=; [ "${1:-}" != --still ] || { only=1; shift; }; g=${1:?usage: tools/film-demo.sh [--still] NAME [FOLDER]}; root=$PWD
d=${2:-$(sed -e '/^#/d' -e 's/ *|.*//' site/demos.txt | grep "/$g\$" | head -1)}; d=${d:-games/$g}
[ -f "$d/package.blood" ] || { echo "$g: there is no $d yet" >&2; exit 1; }
for t in ffmpeg cwebp; do command -v $t >/dev/null || { echo "$t is missing" >&2; exit 1; }; done
s=site/film/$g.txt; say() { [ -f "$s" ] && sed -n "s/^# $1: *//p" "$s" || true; }
from=$(say from); from=${from:-60}; sec=$(say seconds); sec=${sec:-10}
case "$from$sec" in *[!0-9]*) echo "$s: from and seconds are whole numbers" >&2; exit 1;; esac
w=build/film/$g; rm -rf "$w"
if [ -n "${BUILT:-}" ]; then mkdir -p "$w"; cp "$BUILT" "$w/game"; else tools/small-ws.sh "$w/ws" "$d"; (cd "$w/ws" && tools/blood build "$g.main" --release -o "$root/$w/game" >&2); fi
rm -rf "$w/png"; mkdir -p "$w/png"
[ -f "$s" ] && export BONES_SCRIPT="$root/$s"
[ -d "$d/assets" ] && export BONES_ASSETS="$root/$d/assets"
for kv in $(say set); do export "$kv"; done
still=$(say still); export BONES_HEADLESS=1
if [ -n "$still" ]; then
  HUD=0 BONES_SIZE=1920x1080 BONES_FRAMES=$still BONES_SHOT="$root/$w/still.png" "$w/game" >&2
  for q in 80 74 68 60 50; do cwebp -quiet -q $q "$w/still.png" -o "$d/still.webp"; [ "$(wc -c < "$d/still.webp")" -gt 400000 ] || break; done
  mkdir -p "site/demo/$g"; cwebp -quiet -q 74 -resize 960 0 "$d/still.webp" -o "site/demo/$g/small.webp"  # for phones
  echo "$d/still.webp ($(($(wc -c < "$d/still.webp") / 1000)) KB)"
elif [ -n "$only" ]; then echo "$s names no frame for a still" >&2; exit 1; fi
[ -z "$only" ] || exit 0
export BONES_SIZE=1280x720 BONES_FRAMES=$((from + sec * 60)) BONES_FILM="$root/$w/png"
"$w/game" >&2
o=site/demo/$g; mkdir -p "$o"; first=$((from / 2 + 1)); n=$((sec * 30))
# The last half second fades into the first, so that the loop has no jump. A film over the limit is made again in two passes, just as large as it may be.
most=2400000
encode() {
  ffmpeg -v error -y -framerate 30 -start_number "$first" -i "$w/png/%d.png" -frames:v "$n" -filter_complex \
    "[0]trim=end_frame=$n,setpts=PTS-STARTPTS,split[a][b];[a]trim=start_frame=15,setpts=PTS-STARTPTS[body];[b]trim=end_frame=15,setpts=PTS-STARTPTS[head];[body][head]xfade=duration=0.5:offset=$((sec - 1)),format=yuv420p" \
    -an -c:v libx264 -profile:v high -level 4.0 -preset slower -movflags +faststart -map_metadata -1 -r 30 "$@"
}
encode -crf 22 -maxrate 4M -bufsize 8M "$w/film.mp4"
if [ "$(wc -c < "$w/film.mp4")" -gt "$most" ]; then
  rate=$((most * 8 * 96 / 100 / (sec * 2 - 1) * 2))
  encode -b:v "$rate" -maxrate $((rate * 2)) -bufsize $((rate * 3)) -pass 1 -passlogfile "$w/pass" -f null /dev/null
  encode -b:v "$rate" -maxrate $((rate * 2)) -bufsize $((rate * 3)) -pass 2 -passlogfile "$w/pass" "$w/film.mp4"
fi
[ "$(wc -c < "$w/film.mp4")" -le "$most" ] || { echo "$g: the film is over 2.4 MB" >&2; exit 1; }
ffmpeg -v error -y -i "$w/film.mp4" -frames:v 1 "$w/first.png"; cwebp -quiet -q 72 "$w/first.png" -o "$o/film.webp"; mv "$w/film.mp4" "$o/film.mp4"
rm -rf "$w/png"; echo "$o/film.mp4 ($(($(wc -c < "$o/film.mp4") / 1000)) KB)"
