#!/bin/bash
# tools/cast-review.sh OUT [WHO] [PART…]: pictures of every ready character and of the simple people, always from the same cameras.
#   WHO    names with commas between them, or `all`: ranger,witch,person0
#   PART   sheets, plain (three views on dark grey), films, moves, budget; without any: sheets, plain and films
#          moves: 16 pictures of each move of MOVES=wave,hit (default: all), or from tick FROM every EVERY ticks, seen from AROUND degrees
# Sheets are NAME-LETTER-what.jpg, and every tile has a number: "ranger B3" is the same view in every review. Films show all
# ways of moving from the side and from the front, 60 pictures a second. BUILT=1 skips the build. Needs ffmpeg.
set -u
[ $# -ge 1 ] || { sed -n '2,7s/^# //p' "$0" >&2; exit 2; }
mkdir -p "$1"; out=$(cd "$1" && pwd); who=${2:-all}; shift; [ $# -eq 0 ] || shift; [ $# -gt 0 ] || set -- sheets plain films
cd "$(dirname "$0")/.." || exit 1; g=cast_review; run=build/$g; begun=$SECONDS
[ -n "${BUILT:-}" ] && [ -x build/$g ] || tools/blood build $g.main -o build/$g >"$out/build.log" 2>&1 || { tail -20 "$out/build.log"; exit 1; }
if [ "$(uname)" = Darwin ]; then
  # macOS keeps compiled shaders between runs only for programs with a bundle identity.
  app="build/dev/$g.app/Contents"; mkdir -p "$app/MacOS"; ln -f build/$g "$app/MacOS/$g"; run="$app/MacOS/$g"
  printf '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>bones.dev.cast-review</string><key>CFBundleExecutable</key><string>%s</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>\n' $g > "$app/Info.plist"
fi
[ "$who" = all ] || export WHO=$who
export BONES_HEADLESS=1 OUT="$out"; bad=0
# Turns every sheet into a picture as soon as it is written.
sheets() { while read -r word name size; do
  case "$word" in sheet) ffmpeg -nostdin -v error -y -f rawvideo -pixel_format bgra -video_size "$size" -i "$out/$name.raw" -frames:v 1 -update 1 -pix_fmt yuvj444p -q:v 2 "$out/$name.jpg" && rm -f "$out/$name.raw" ;; film) echo "$name" >>"$out/films.txt" ;; *) echo "$word $name $size" ;; esac; done; }
for part in "$@"; do
  export PART=$part; start=$SECONDS; size=640x720; [ $part = plain ] && size=640x1080
  if [ $part = films ]; then
    rm -f "$out/films.txt" "$out/films.pipe"; mkfifo "$out/films.pipe"
    ffmpeg -nostdin -v error -y -f rawvideo -pixel_format bgra -video_size 1280x720 -framerate 60 -i "$out/films.pipe" -pix_fmt yuv420p -c:v libx264 -preset veryfast -crf 20 -threads 4 \
      -force_key_frames 'expr:gte(t,n_forced*12)' -f segment -segment_time 12 -reset_timestamps 1 "$out/film-%02d.mp4" 9>&- & enc=$!
    exec 9<>"$out/films.pipe"
  fi
  FILM="$out/films.pipe" BONES_SIZE=$size "./$run" 2>&1 9>&- | tee "$out/$part.log" | sheets; r=${PIPESTATUS[0]}
  if [ $part = films ]; then
    exec 9>&-; wait $enc; rm -f "$out/films.pipe"; i=0
    while read -r n; do mv "$out/film-$(printf %02d $i).mp4" "$out/$n-Z-film.mp4"; i=$((i + 1)); done < "$out/films.txt"; rm -f "$out/films.txt"
  fi
  if [ "$r" -ne 0 ] || grep -qE '^FAIL|gpu error|panic|trap' "$out/$part.log"; then echo "FAIL $part ($r), see $out/$part.log"; bad=1; else echo "ok   $part in $((SECONDS - start)) s"; fi
done
echo "$out: $(find "$out" -name '*.jpg' | wc -l | tr -d ' ') sheets and $(find "$out" -name '*.mp4' | wc -l | tr -d ' ') films in $((SECONDS - begun)) s"; exit $bad
