#!/bin/sh
# tools/test-webm.sh [N]: tests engine/rhi/native/webm.c, the player of games for Linux, with the films of games/video_demo: every picture and all sound, jumps, and N (400) damaged files. No screen, no sound device. With the address and undefined-behaviour sanitizers.
set -eu
cd "$(dirname "$0")/.."; [ "$(uname -s)" = Linux ] || { echo "the player is for Linux only"; exit 0; }
n=engine/rhi/native p=engine/rhi/third_party/player/linux; [ -f $p/lib/libbones_player.a ] || { echo "run tools/build-player.sh first" >&2; exit 1; }; mkdir -p build
${CC:-clang} -g -O1 -std=gnu17 -fsanitize=address,undefined -fno-sanitize-recover=all -Wall -Wextra -Wno-unused-parameter -Wno-missing-field-initializers -Wno-misleading-indentation -I$p/include $n/webm.c $n/test/webm_test.c -L$p/lib -lbones_player -lm -lpthread -o build/webm_test
# The sums are those of ffmpeg's own decoder: AV1 leaves none of its results open.
films=games/video_demo/assets; all=; r=0; k=$(( ${1:-400} / 4 ))
says() { out=$(build/webm_test "$1" jumps) && echo "$out" | grep -q "$2" && echo "$out" | grep -q "jumps are exact" || { echo "$1 plays otherwise: $out" >&2; return 1; }; }
says $films/intro.webm "120 pictures to 3.967 to the end, sum 1168340cd037382e" & all="$all $!"; says $films/news.webm "120 pictures to 3.967 to the end, sum 829688b665226b91" & all="$all $!"
for i in 0 1; do build/webm_test $films/intro.webm harm "$k" $((i * 100000)) & all="$all $!"; build/webm_test $films/news.webm harm "$k" $((i * 100000 + 50000)) & all="$all $!"; done
for i in $all; do wait "$i" || r=1; done; exit $r
