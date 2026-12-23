#!/bin/sh
# tools/site-loop.sh NAME FILM@FROM+SECONDS…: cuts pieces of films into a silent loop for the strip of uses on the web site:
# site/reel/use-NAME.mp4 (720 x 540, 30 pictures a second, under 700 KB) and its first picture site/img/use-NAME.webp. "FILM@2+1.5:0.7" takes
# the part of the picture whose middle lies at 0.7 of its width. Needs ffmpeg with libx264, and cwebp.
set -eu
cd "$(dirname "$0")/.."; name=${1:?usage: tools/site-loop.sh NAME FILM@FROM+SECONDS…}; shift; w=build/site-loop/$name; mkdir -p "$w"; : > "$w/list.txt"; n=0
for part in "$@"; do
  film=${part%@*}; at=${part##*@}; mid=0.5; case $at in *:*) mid=${at##*:}; at=${at%:*} ;; esac; n=$((n + 1))
  ffmpeg -nostdin -v error -y -ss "${at%+*}" -t "${at#*+}" -i "$film" -vf "scale=-2:540,crop=720:540:(iw-720)*$mid:0,fps=30,setsar=1" -an -c:v libx264 -crf 12 -preset fast -pix_fmt yuv420p "$w/$n.mp4"; echo "file '$n.mp4'" >> "$w/list.txt"
done
for crf in 27 29 31 33 35 37; do
  ffmpeg -nostdin -v error -y -f concat -i "$w/list.txt" -an -c:v libx264 -profile:v high -preset slow -crf "$crf" -pix_fmt yuv420p -movflags +faststart -map_metadata -1 "$w/loop.mp4"; [ "$(wc -c < "$w/loop.mp4")" -gt 700000 ] || break
done
ffmpeg -nostdin -v error -y -i "$w/loop.mp4" -frames:v 1 "$w/first.png"; cwebp -quiet -q 72 "$w/first.png" -o "site/img/use-$name.webp"; mv "$w/loop.mp4" "site/reel/use-$name.mp4"
echo "site/reel/use-$name.mp4 ($(($(wc -c < "site/reel/use-$name.mp4") / 1000)) KB)"
