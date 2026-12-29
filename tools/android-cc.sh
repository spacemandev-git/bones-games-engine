#!/bin/sh
# tools/android-cc.sh ARGS…: what BLOOD_CC names when a game is built for Android: the NDK's clang, which also makes what Blood 0.0.26 leaves out there.
# - `Ffi` in a package.blood has links for macOS, Linux and Windows and none for Android, which takes only `common`. So the C files of `plat` and `rhi` and their
#   libraries come in here.
# - Android starts a library, not a program, and Blood lets nobody but the system call `main`, which gives a game its threads. So GAME.main is linked as a library, whose
#   one name is `SDL_main` (engine/plat/native/android.c). Blood compiles everything so that it can lie in one.
# - What another package of the game names in its link for Linux comes in as well: BONES_ANDROID_C is a file with a line for each C file, its path and then its flags
#   (tools/agent/android.mjs writes it), and BONES_ANDROID_LIBS are the libraries. What stands in `common` Blood compiles itself.
# When Blood has a link for Android, the first half goes. docs/PHONES_ANDROID.md, "What Blood lacks", has the example for its makers.
# ANDROID_NDK_HOME names the NDK, BONES_ANDROID_OBJECTS a folder that keeps the compiled C files.
set -eu
cc=$(echo "$ANDROID_NDK_HOME"/toolchains/llvm/prebuilt/*/bin/clang)
rsp=; for a; do case $a in @*) rsp=$a ;; esac; done
[ -n "$rsp" ] || exec "$cc" "$@"
e=$(cd "$(dirname "$0")/../engine" && pwd); o=$BONES_ANDROID_OBJECTS; mkdir -p "$o"; sdl=$e/plat/third_party/sdl3/android-arm64; wgpu=$e/rhi/third_party/wgpu/android-arm64
objects=; for f in plat/native/platform plat/native/pads plat/native/link plat/native/net plat/native/ask plat/native/android rhi/native/gpu rhi/native/pipes_android rhi/native/film rhi/native/film_android; do
  n=$o/$(basename "$f").o; [ "$n" -nt "$e/$f.c" ] && [ "$n" -nt "$e/plat/native/bones_plat.h" ] && [ "$n" -nt "$e/rhi/native/film.h" ] && [ "$n" -nt "$e/rhi/native/film_due.h" ] && [ "$n" -nt "$0" ] ||
    "$cc" --target=aarch64-linux-android28 -std=gnu17 -O2 -fPIC -fvisibility=hidden -Wno-unused-parameter -I"$e/plat/native" -I"$sdl/include" -I"$wgpu/include" -c "$e/$f.c" -o "$n"
  objects="$objects $n"; done
while read -r f flags; do
  n=$o/$(echo "$f" | cksum | tr ' ' -).o
  # shellcheck disable=SC2086 # flags are several words
  [ -n "$(find "$n" -newer "$0" 2>/dev/null)" ] && [ -z "$(find "$(dirname "$f")" "$BONES_ANDROID_C" -newer "$n" 2>/dev/null | head -n 1)" ] || "$cc" --target=aarch64-linux-android28 -fPIC -fvisibility=hidden $flags -c "$f" -o "$n"
  objects="$objects $n"
done < "${BONES_ANDROID_C:-/dev/null}"
printf '{ global: SDL_main; Java_bones_*; local: *; };\n' > "$o/names.ver"
# shellcheck disable=SC2086 # the folder of a build has no spaces: tools/agent/android.mjs sees to it
exec "$cc" "$@" $objects -shared -Wl,-soname,libmain.so -Wl,--version-script="$o/names.ver" -Wl,--no-undefined -Wl,--wrap=dlsym ${BONES_ANDROID_LIBS:-} "$wgpu/lib/libwgpu_native.a" "$sdl/lib/libSDL3.so" -landroid -lmediandk -llog -lm -ldl
