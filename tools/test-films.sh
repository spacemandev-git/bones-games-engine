#!/bin/sh
# tools/test-films.sh [CASE]: tests what plays films natively. First engine/rhi/native/film.c, the half of films that is the same on every system, with a film made in the test: no screen, no sound, no file. With the address and undefined-behaviour sanitizers.
# Then, on Windows and macOS, what the system makes of the opening film of games/video_demo, turned, without sound, and damaged in ten ways. `ours` leaves that out, `system` does nothing else.
set -eu
cd "$(dirname "$0")/.."; n=engine/rhi/native; mkdir -p build
if [ "${1:-}" != system ]; then
case "$(uname -s)" in MINGW* | MSYS*) x=.exe; l="-fuse-ld=lld -Wl,-ignore:4099 -D_CRT_SECURE_NO_WARNINGS"; PATH="$(cygpath "$(${CC:-clang} -print-resource-dir)")/lib/windows:$PATH" ;; *) l="-lm -lpthread" ;; esac
# shellcheck disable=SC2086
${CC:-clang} -g -O1 -std=gnu17 -DBONES_FILM_WAYS -fsanitize=address,undefined -fno-sanitize-recover=all -Wall -Wextra -Wno-unused-parameter -Wno-missing-field-initializers -Wno-misleading-indentation $n/film.c $n/test/film_test.c $l -o build/film_test${x:-}
ASAN_OPTIONS="detect_leaks=0:${ASAN_OPTIONS:-}"; export ASAN_OPTIONS
# Each case is a program of its own, for its clock is: so they run side by side.
if [ $# -gt 0 ] && [ "$1" != ours ]; then exec build/film_test "$@"; fi; all=; for c in begins jumps loops speeds ears waits exact faults forms many; do build/film_test $c & all="$all $!"; done; r=0; for p in $all; do wait "$p" || r=1; done; [ $r = 0 ] || exit 1; [ $# = 0 ] || exit 0
fi
case "$(uname -s)" in Darwin | MINGW* | MSYS*) ;; *) exit 0 ;; esac
sh tools/film-look.sh --build; d=build/films; mkdir -p $d; cp games/video_demo/assets/intro.mp4 $d; node $n/test/film_bend.mjs $d/intro.mp4 $d; r=0
says() { echo "films: $f: $1"; echo "$o"; r=1; }
# These play, and each picture carries its own time.
good="intro turn90 turn180 turn270 nosound"
case "$(uname -s)" in MINGW* | MSYS*) ${CC:-clang} -O2 -D_CRT_SECURE_NO_WARNINGS $n/test/film_make.c -o build/film_make.exe; if build/film_make $d/odd.mp4 650 366 25 3 1 2; then good="$good odd"; fi ;; esac
for f in $good; do o=$(build/film_look $d/$f.mp4) && case $o in *" 0 wrong; "*) echo "films: $f plays" ;; *) false ;; esac || says "a picture comes at the wrong time, or it does not play"; done
f=intro; o=$(build/film_look $d/intro.mp4); echo "$o" | grep -qE 'begins at (1\.99|2\.00)' || says "the beep of second 2 comes at another time"
o=$(build/film_look $d/intro.mp4 2.5); echo "$o" | grep -qE '^picture 0 at 2\.[0-5].* bar 2\.' || says "a jump to 2.5 s ends elsewhere"
# These end early, and nothing hangs or breaks.
for f in hole half noise; do o=$(build/film_look $d/$f.mp4) || true; case $o in *" in all"* | why:*) echo "films: $f ends" ;; *) says "it breaks" ;; esac; done
# These say why not.
for f in nofilm nomoov empty text cut strange moovnoise gone; do if o=$(build/film_look $d/$f.mp4); then says "it should not play"; else case $o in "why: "*) echo "films: $f: ${o#why: }" ;; *) says "it does not say why" ;; esac; fi; done
exit $r
