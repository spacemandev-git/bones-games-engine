#!/bin/sh
# tools/film-demo.sh [--still] NAME [FOLDER]: films a demo of site/demos.txt for browsers that cannot run it: site/demo/NAME/film.mp4
# (about 10 s, silent, 1280 x 720, H.264, under 1.8 MB) and its first picture film.webp. Needs ffmpeg with libx264, and cwebp.
# The demo is built natively and plays by itself, or by the script site/film/NAME.txt: lines of "frame kind code x y" as for
# BONES_SCRIPT. Such a file may also hold "# from: 90" (first frame of the film, 60 a second), "# seconds: 9" and
# "# set: NAME=VALUE" (a setting of the demo). "# still: 1080" names the frame for the picture in the gallery, still.webp in the
# folder of the demo (1920 x 1080, under 400 KB), which is then taken too, with HUD=0 for
# demos that can leave out their words; --still takes only that.
set -eu
cd "$(dirname "$0")/.."; only=; [ "${1:-}" != --still ] || { only=1; shift; }; g=${1:?usage: tools/film-demo.sh [--still] NAME [FOLDER]}; root=$PWD
d=${2:-$(sed -e '/^#/d' -e 's/ *|.*//' site/demos.txt | grep "/$g\$" | head -1)}; d=${d:-games/$g}
[ -f "$d/package.blood" ] || { echo "$g: there is no $d yet" >&2; exit 1; }
for t in ffmpeg cwebp; do command -v $t >/dev/null || { echo "$t is missing" >&2; exit 1; }; done
s=site/film/$g.txt; say() { [ -f "$s" ] && sed -n "s/^# $1: *//p" "$s" || true; }
from=$(say from); from=${from:-60}; sec=$(say seconds); sec=${sec:-10}
case "$from$sec" in *[!0-9]*) echo "$s: from and seconds are whole numbers" >&2; exit 1;; esac
# Built in a copy of the workspace that holds only this demo: the meadow is no game of the engine's own.
w=build/film/$g
rm -rf "$w"; mkdir -p "$w/ws/games" "$w/ws/build"; tar cf - engine tools workspace.blood package.lock | tar xf - -C "$w/ws"; cp -R games/film "$d" "$w/ws/games/"; [ ! -d .blood/pkgs ] || { mkdir "$w/ws/.blood"; cp -R .blood/pkgs "$w/ws/.blood/"; }
(cd "$w/ws" && tools/blood build "$g.main" --release -o "$root/$w/game" >&2)
rm -rf "$w/png"; mkdir -p "$w/png"
[ -f "$s" ] && export BONES_SCRIPT="$root/$s"
[ -d "$d/assets" ] && export BONES_ASSETS="$root/$d/assets"
for kv in $(say set); do export "$kv"; done
still=$(say still); export BONES_HEADLESS=1
if [ -n "$still" ]; then
  HUD=0 BONES_SIZE=1920x1080 BONES_FRAMES=$still BONES_SHOT="$root/$w/still.png" "$w/game" >&2
  for q in 80 74 68 60 50; do cwebp -quiet -q $q "$w/still.png" -o "$d/still.webp"; [ "$(wc -c < "$d/still.webp")" -gt 400000 ] || break; done
  echo "$d/still.webp ($(($(wc -c < "$d/still.webp") / 1000)) KB)"
elif [ -n "$only" ]; then echo "$s names no frame for a still" >&2; exit 1; fi
[ -z "$only" ] || exit 0
export BONES_SIZE=1280x720 BONES_FRAMES=$((from + sec * 60)) BONES_FILM="$root/$w/png"
"$w/game" >&2
o=site/demo/$g; mkdir -p "$o"; first=$((from / 2 + 1)); n=$((sec * 30))
# The last half second fades into the first, so that the loop has no jump. A picture that needs more than the limit gets a stronger squeeze.
for crf in 26 29 32 35 38; do
  ffmpeg -v error -y -framerate 30 -start_number "$first" -i "$w/png/%d.png" -frames:v "$n" -filter_complex \
    "[0]trim=end_frame=$n,setpts=PTS-STARTPTS,split[a][b];[a]trim=start_frame=15,setpts=PTS-STARTPTS[body];[b]trim=end_frame=15,setpts=PTS-STARTPTS[head];[body][head]xfade=duration=0.5:offset=$((sec - 1)),format=yuv420p" \
    -an -c:v libx264 -profile:v high -level 4.0 -preset slow -crf "$crf" -maxrate 1900k -bufsize 4M -movflags +faststart -map_metadata -1 -r 30 "$w/film.mp4"
  [ "$(wc -c < "$w/film.mp4")" -gt 1800000 ] || break
done
[ "$(wc -c < "$w/film.mp4")" -le 1800000 ] || { echo "$g: the film is over 1.8 MB" >&2; exit 1; }
ffmpeg -v error -y -i "$w/film.mp4" -frames:v 1 "$w/first.png"; cwebp -quiet -q 72 "$w/first.png" -o "$o/film.webp"; mv "$w/film.mp4" "$o/film.mp4"
rm -rf "$w/png"; echo "$o/film.mp4 ($(($(wc -c < "$o/film.mp4") / 1000)) KB)"
