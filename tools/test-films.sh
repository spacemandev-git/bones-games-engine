#!/bin/sh
# tools/test-films.sh [CASE]: tests engine/rhi/native/film.c, the half of films that is the same on every system, with a film made in the test: no screen, no sound, no file. With the address and undefined-behaviour sanitizers.
set -eu
cd "$(dirname "$0")/.."; n=engine/rhi/native; mkdir -p build
case "$(uname -s)" in MINGW* | MSYS*) x=.exe; l="-fuse-ld=lld -Wl,-ignore:4099 -D_CRT_SECURE_NO_WARNINGS"; PATH="$(cygpath "$(${CC:-clang} -print-resource-dir)")/lib/windows:$PATH" ;; *) l="-lm -lpthread" ;; esac
# shellcheck disable=SC2086
${CC:-clang} -g -O1 -std=gnu17 -DBONES_FILM_WAYS -fsanitize=address,undefined -fno-sanitize-recover=all -Wall -Wextra -Wno-unused-parameter -Wno-missing-field-initializers -Wno-misleading-indentation $n/film.c $n/test/film_test.c $l -o build/film_test${x:-}
ASAN_OPTIONS="detect_leaks=0:${ASAN_OPTIONS:-}"; export ASAN_OPTIONS
# Each case is a program of its own, for its clock is: so they run side by side.
if [ $# -gt 0 ]; then exec build/film_test "$@"; fi; all=; for c in begins jumps loops speeds ears waits exact faults forms many; do build/film_test $c & all="$all $!"; done; r=0; for p in $all; do wait "$p" || r=1; done; exit $r
