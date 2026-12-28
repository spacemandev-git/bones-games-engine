#!/bin/sh
# tools/test-films.sh [CASE]: tests what plays films natively. First engine/rhi/native/film.c, the half of films that is the same on every system, with a film made in the test: no screen, no sound, no file. With the address and undefined-behaviour sanitizers.
# Then, on Windows and macOS, what the system makes of the opening film of games/video_demo, turned, without sound, and damaged in ten ways. `ours` leaves that out, `system` does nothing else.
# `android` does that on the phone or emulator that is connected (see tools/film-look.sh). Films of other kinds, sizes and colours are made there and on macOS if ffmpeg is at hand.
set -eu
cd "$(dirname "$0")/.."; n=engine/rhi/native; mkdir -p build
a=; [ "${1:-}" != android ] || a=--android
if [ "${1:-}" != system ] && [ -z "$a" ]; then
case "$(uname -s)" in MINGW* | MSYS*) x=.exe; l="-fuse-ld=lld -Wl,-ignore:4099 -D_CRT_SECURE_NO_WARNINGS"; PATH="$(cygpath "$(${CC:-clang} -print-resource-dir)")/lib/windows:$PATH" ;; *) l="-lm -lpthread" ;; esac
# shellcheck disable=SC2086
${CC:-clang} -g -O1 -std=gnu17 -DBONES_FILM_WAYS -fsanitize=address,undefined -fno-sanitize-recover=all -Wall -Wextra -Wno-unused-parameter -Wno-missing-field-initializers -Wno-misleading-indentation $n/film.c $n/test/film_test.c $l -o build/film_test${x:-}
ASAN_OPTIONS="detect_leaks=0:${ASAN_OPTIONS:-}"; export ASAN_OPTIONS
# Each case is a program of its own, for its clock is: so they run side by side.
if [ $# -gt 0 ] && [ "$1" != ours ]; then exec build/film_test "$@"; fi; all=; for c in begins jumps loops speeds ears waits exact faults forms many; do build/film_test $c & all="$all $!"; done; r=0; for p in $all; do wait "$p" || r=1; done; [ $r = 0 ] || exit 1; [ $# = 0 ] || exit 0
fi
case "$a$(uname -s)" in -* | Darwin | MINGW* | MSYS*) ;; *) exit 0 ;; esac
look() { if [ -n "$a" ]; then sh tools/film-look.sh $a "$@"; else build/film_look "$@"; fi; }
sh tools/film-look.sh $a --build; d=build/films; mkdir -p $d; cp games/video_demo/assets/intro.mp4 $d; node $n/test/film_bend.mjs $d/intro.mp4 $d; r=0
says() { echo "films: $f: $1"; echo "$o"; r=1; }
# These play, and each picture carries its own time.
good="intro turn90 turn180 turn270 nosound"
case "$(uname -s)" in MINGW* | MSYS*) ${CC:-clang} -O2 -D_CRT_SECURE_NO_WARNINGS $n/test/film_make.c -o build/film_make.exe; if build/film_make $d/odd.mp4 650 366 25 3 1 2; then good="$good odd"; fi ;; esac
# Kinds that a system got wrong once: the table of contents at the end of the file, an odd size, 5.1, one channel at another rate, 60 and 23.976 pictures a second, colours that nobody names, and named ones.
says_colours=
if [ "$a$(uname -s)" = Darwin ] || [ -n "$a" ]; then if ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libx264; then
  make() { t=$d/$1.mp4; shift; ffmpeg -nostdin -hide_banner -loglevel error -y "$@" -c:v libx264 -preset veryfast -pix_fmt yuv420p -c:a aac -shortest "$t"; }
  make odd -t 1 -f lavfi -i smptebars=s=650x366:r=60 -t 1 -f lavfi -i sine=r=22050 -vf setparams=colorspace=unknown:color_primaries=unknown:color_trc=unknown; make six -t 1 -f lavfi -i testsrc=s=720x576:r=24000/1001 -t 1 -f lavfi -i "aevalsrc=.2*sin(2764*t)|0|0|0|0|0:c=5.1:s=48000"
  make named -t 1 -f lavfi -i smptebars=s=640x360:r=30 -t 1 -f lavfi -i sine=r=44100 -vf setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709 -colorspace bt709 -color_primaries bt709 -color_trc bt709
  good="$good odd six named"; says_colours="odd:0 six:0 named:2"
else echo "films: no ffmpeg with libx264 here, so only the films of video_demo are tried"; fi; fi
for f in $good; do o=$(look $d/$f.mp4) && case $o in *" 0 wrong; "*) echo "films: $f plays" ;; *) false ;; esac || says "a picture comes at the wrong time, or it does not play"; done
f=intro; o=$(look $d/intro.mp4); echo "$o" | grep -qE "begins at (1\.99|2\.0[0${a:+1}])" || # Android's own decoder of AAC is half a block late, 11 ms
  says "the beep of second 2 comes at another time"
o=$(look $d/intro.mp4 2.5); echo "$o" | grep -qE '^picture 0 at 2\.[0-5].* bar 2\.' || says "a jump to 2.5 s ends elsewhere"
for x in $says_colours; do f=${x%:*}; o=$(look $d/$f.mp4); echo "$o" | grep -q "^picture 0 .* colours ${x#*:} " || says "it says other colours than the file (0: none, 2: Rec. 709)"; done
# These end early, and nothing hangs or breaks.
for f in hole half noise; do o=$(look $d/$f.mp4) || true; case $o in *" in all"* | why:*) echo "films: $f ends" ;; *) says "it breaks" ;; esac; done
# These say why not.
for f in nofilm nomoov empty text cut strange moovnoise ${a:-gone}; do [ "$f" != --android ] || continue # a program without an app cannot look for it in the package
  if o=$(look $d/$f.mp4); then says "it should not play"; else case $o in "why: "*) echo "films: $f: ${o#why: }" ;; *) says "it does not say why" ;; esac; fi; done
exit $r
