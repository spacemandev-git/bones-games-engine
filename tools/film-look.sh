#!/bin/sh
# tools/film-look.sh FILE [SECOND]: what this system makes of a film, without a game: size, turn, sound, when each picture and each beep is due, how long it took; with SECOND after a jump there. ALL=1 lists every picture.
# --build only builds build/film_look.
# --android FILE [SECOND]: the same on the phone or emulator that is connected (ANDROID_HOME names Google's tools, ANDROID_SERIAL a phone of several); --android --build builds it and puts it there.
# On the films of games/video_demo the end must say "0 wrong": their bar on top counts sixtieths of a second. macOS, Windows and Linux, there with WITH=gstreamer by GStreamer. CC names a compiler.
set -eu
cd "$(dirname "$0")/.."; n=engine/rhi/native; mkdir -p build
if [ "${1:-}" = --android ]; then shift
  adb=$ANDROID_HOME/platform-tools/adb; on=/data/local/tmp/bones-films; s=engine/plat/third_party/sdl3/android-arm64
  if [ "${1:-}" = --build ] || [ ! -x build/film_look_android ]; then
    # shellcheck disable=SC2012 # the newest NDK; its folders have plain names
    cc=$(ls -d "${ANDROID_NDK_HOME:-$ANDROID_HOME/ndk/*}"/toolchains/llvm/prebuilt/*/bin/clang 2>/dev/null || ls -d "$ANDROID_HOME"/ndk/*/toolchains/llvm/prebuilt/*/bin/clang | tail -1)
    "$cc" --target=aarch64-linux-android28 -std=gnu17 -O2 -I$s/include $n/test/film_look.c $n/film_android.c -L$s/lib -lSDL3 -lmediandk -llog -lm -o build/film_look_android
    "$adb" shell mkdir -p $on; "$adb" push -q build/film_look_android $s/lib/libSDL3.so $on/ >/dev/null; "$adb" shell chmod 755 $on/film_look_android; fi
  [ "${1:-}" != --build ] || exit 0
  f=$1; shift; [ ! -f "$f" ] || "$adb" push -q "$f" $on/ >/dev/null; exec "$adb" shell "cd $on && ${ALL:+ALL=1} LD_LIBRARY_PATH=. ./film_look_android $on/$(basename "$f") $*"
fi
case "$(uname -s)" in
  Darwin) ${CC:-clang} -O2 -fobjc-arc $n/test/film_look.c $n/film_apple.m -framework Foundation -framework AVFoundation -framework CoreMedia -framework CoreVideo -framework CoreAudio -o build/film_look ;;
  MINGW* | MSYS*) ${CC:-clang} -std=gnu17 -O2 -D_CRT_SECURE_NO_WARNINGS $n/test/film_look.c $n/film_windows.c -lole32 -lmfuuid -o build/film_look.exe ;;
  Linux) p=engine/rhi/third_party/player/linux; ${CC:-clang} -std=gnu17 -O2 -I$p/include $n/test/film_look.c $n/webm.c $n/gstreamer.c -L$p/lib -lbones_player -lm -lpthread -ldl -o build/film_look ;;
  *) echo "film-look: this system has no way of its own here" >&2; exit 2 ;; esac
[ "${1:-}" = --build ] || exec build/film_look "$@"
