#!/bin/sh
# tools/film-look.sh FILE [SECOND]: what this system makes of a film, without a game: size, turn, sound, when each picture and each beep is due, how long it took; with SECOND after a jump there. ALL=1 lists every picture.
# --build only builds build/film_look.
# On the films of games/video_demo the end must say "0 wrong": their bar on top counts sixtieths of a second. macOS, Windows and Linux, there with WITH=gstreamer by GStreamer; on Android a game says it in its log. CC names a compiler.
set -eu
cd "$(dirname "$0")/.."; n=engine/rhi/native; mkdir -p build
case "$(uname -s)" in
  Darwin) ${CC:-clang} -O2 -fobjc-arc $n/test/film_look.c $n/film_apple.m -framework Foundation -framework AVFoundation -framework CoreMedia -framework CoreVideo -framework CoreAudio -o build/film_look ;;
  MINGW* | MSYS*) ${CC:-clang} -std=gnu17 -O2 -D_CRT_SECURE_NO_WARNINGS $n/test/film_look.c $n/film_windows.c -lole32 -lmfuuid -o build/film_look.exe ;;
  Linux) p=engine/rhi/third_party/player/linux; ${CC:-clang} -std=gnu17 -O2 -I$p/include $n/test/film_look.c $n/webm.c $n/gstreamer.c -L$p/lib -lbones_player -lm -lpthread -ldl -o build/film_look ;;
  *) echo "film-look: this system has no way of its own here" >&2; exit 2 ;; esac
[ "${1:-}" = --build ] || exec build/film_look "$@"
