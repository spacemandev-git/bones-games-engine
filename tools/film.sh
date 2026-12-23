#!/bin/bash
# tools/film.sh [draft|1440p|4k] SHOT…: films games/trailer/shots/SHOT.shot into build/trailer/shots/SHOT.mkv, and a strip of its frames beside it.
# A draft is 960x540 without subframes, into build/trailer/drafts. BUILT=1 skips the build.
# 1440p is 2560x1440, made like the finished 1920x1080, into build/trailer/1440p.
# 4k is 3840x2160 with 16 subframes and a shorter shutter, drawn larger still, with finer shadows and textures, into build/trailer/4k: for a GPU with 24 GB or more.
# FILM_STILL=2 films only the picture at 2 s, and leaves it as a PNG in build/trailer/look: FILM_STILL=2 tools/film.sh 4k SHOT.
# One film is made at a time on a machine: others wait their turn at build/film.lock (FILM_LOCK=build/other.lock: a second at the same time).
# Two lines of a shot file are for this script: `game NAME`, and any number of `env NAME=VALUE`.
cd "$(dirname "$0")/.." || exit 1
kind=shots; size=1920x1080; export FILM_SUB; if [ "$1" = draft ]; then kind=drafts; size=960x540; FILM_SUB=1; shift
elif [ "$1" = 1440p ]; then kind=1440p; size=2560x1440; unset FILM_SUB; shift
elif [ "$1" = 4k ]; then kind=4k; size=3840x2160; FILM_SUB=${FILM_SUB:-16}; export FILM_SHUTTER=${FILM_SHUTTER:-0.3} FILM_SCALE=${FILM_SCALE:-1.5} FILM_SHADOW=${FILM_SHADOW:-8192} BONES_ANISO=16; shift; else unset FILM_SUB; fi
enc_as="-c:v libx264 -preset veryfast -crf 7"; [ $kind = 4k ] && ffmpeg -v error -f lavfi -i color=s=256x256:d=0.1 -c:v hevc_nvenc -f null - 2>/dev/null && enc_as="-c:v hevc_nvenc -preset p5 -profile:v main10 -rc constqp -qp 9"
lock=${FILM_LOCK:-build/film.lock}; root=$PWD; out="$root/build/trailer/$kind"; [ -z "${FILM_STILL:-}" ] || out="$root/build/trailer/look/raw" # never where the finished takes lie
mkdir -p "$out"; bad=0
for s in "$@"; do
  f="$PWD/games/trailer/shots/$s.shot"; [ -f "$f" ] || { echo "no such shot: $s"; bad=1; continue; }
  g=$(sed -n 's/^game //p' "$f"); fps=$(sed -n 's/^fps //p' "$f"); fps=${fps:-30}; start=$SECONDS
  # The demos of the site are built in a copy of the workspace that holds only them, as tools/build-site.sh does.
  ws=.; if [ ! -d "games/$g" ] && [ -d "site/scene/$g" ]; then ws=build/ws/$g; mkdir -p "$ws/games"; rsync -a --delete engine tools workspace.blood package.lock "$ws/"; rsync -a --delete games/film "site/scene/$g" "$ws/games/"; [ ! -d .blood/pkgs ] || { mkdir -p "$ws/.blood"; rsync -a .blood/pkgs "$ws/.blood/"; }; fi
  [ -n "${BUILT:-}" ] && [ -x "build/$g" ] || (cd "$ws" && tools/blood build "$g.main" -o "$root/build/$g") >"$out/$s.log" 2>&1 || { tail -20 "$out/$s.log"; bad=1; continue; }
  set=(); while IFS= read -r l; do set+=("$l"); done < <(sed -n 's/^env //p' "$f")
  run="build/$g"
  if [ "$(uname)" = Darwin ]; then
    # macOS keeps compiled shaders between runs only for programs with a bundle identity.
    app="build/dev/$g.app/Contents"; mkdir -p "$app/MacOS"; ln -f "build/$g" "$app/MacOS/$g"; run="$app/MacOS/$g"
    printf '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleIdentifier</key><string>bones.dev.%s</string><key>CFBundleExecutable</key><string>%s</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>\n' "$(echo "$g" | tr _ -)" "$g" > "$app/Info.plist"
  fi
  until ln -s $$ $lock 2>/dev/null; do kill -0 "$(readlink $lock)" 2>/dev/null || rm -f $lock; sleep 1; done
  trap '[ "$(readlink $lock)" != $$ ] || rm -f "$lock"' EXIT
  pipe="$out/$s.$$.pipe"; rm -f "$pipe"; mkfifo "$pipe"
  ffmpeg -v error -y -f rawvideo -pixel_format rgba64le -video_size "$size" -framerate "$fps" -i "$pipe" -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le \
    $enc_as -color_primaries bt709 -color_trc bt709 -colorspace bt709 "$out/$s.part.mkv" 9>&- & enc=$!
  exec 9<>"$pipe"
  env "${set[@]}" BONES_HEADLESS=1 BONES_SIZE="$size" FILM="$f" FILM_OUT="$pipe" "./$run" >"$out/$s.log" 2>&1; r=$?
  # The NVIDIA driver on Linux sometimes crashes while the program ends, after the last picture: that costs nothing here.
  if [ $r -ge 128 ] && grep -q "blood crash" "$out/$s.log" && ! grep -qiE "gpu error|panic|trap" "$out/$s.log"; then echo "note $s: crash while quitting"; r=0; fi
  exec 9>&-; wait $enc; mv "$out/$s.part.mkv" "$out/$s.mkv"; rm -f "$pipe" $lock
  n=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$out/$s.mkv" 2>/dev/null)
  [ -z "${FILM_STILL:-}" ] || { mkdir -p build/trailer/look; ffmpeg -v error -y -i "$out/$s.mkv" -frames:v 1 "build/trailer/look/$s.png"; rm -f "$out/$s.mkv"; [ $r = 0 ] && [ -n "$n" ] && ! grep -qiE "gpu error|panic|trap" "$out/$s.log" && echo "ok   $s: still in $((SECONDS - start)) s" || { echo "FAIL $s still"; tail -5 "$out/$s.log" | cut -c1-300; bad=1; }; continue; }
  want=$(awk -v f="$fps" '$1=="seconds"{s=$2} END{n=s*f-0.001; print int(n)+(n>int(n))}' "$f")
  if [ $r -ne 0 ] || [ "$n" != "$want" ] || grep -qiE 'gpu error|panic|trap' "$out/$s.log" || [ -z "$n" ]; then echo "FAIL $s ($r, ${n:-no} frames of $want)"; tail -5 "$out/$s.log" | cut -c1-400; bad=1; continue; fi
  step=$(( n > 12 ? n / 12 : 1 ))
  ffmpeg -v error -y -i "$out/$s.mkv" -vf "select='not(mod(n,$step))',scale=640:-2,tile=4x3:padding=4" -frames:v 1 "$out/$s.jpg"
  echo "ok   $s: $n frames in $((SECONDS - start)) s"
done; exit $bad
