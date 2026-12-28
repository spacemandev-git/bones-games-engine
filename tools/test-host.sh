#!/bin/sh
# tools/test-host.sh [CASE]: drives the C of engine/rhi and engine/plat with bad input, built with the address and undefined-behaviour sanitizers.
set -eu
cd "$(dirname "$0")/.."; n=engine/rhi/native p=engine/plat/native; mkdir -p build
case "$(uname -s)" in Darwin) d=macos-arm64; own="-fobjc-arc $n/film_apple.m"; l="-framework Metal -framework QuartzCore -framework Foundation -framework CoreFoundation -framework CoreGraphics -framework IOKit -framework CoreMedia -framework CoreVideo -framework Cocoa -framework UniformTypeIdentifiers -framework ForceFeedback -framework Carbon -framework CoreAudio -framework AudioToolbox -framework AVFoundation -framework GameController -framework CoreHaptics" ;;
  # Windows: the libraries of engine/rhi/package.blood. The sanitizer and SDL are DLLs, and PATH finds them. Two Windows headers and wgpu's own warn of nothing that is ours.
  MINGW* | MSYS*) d=windows; x=.exe; own=$n/film_windows.c; l="-fuse-ld=lld -Wl,-ignore:4099 -D_CRT_SECURE_NO_WARNINGS -Wno-deprecated-declarations $(for f in ws2_32 iphlpapi bcrypt d3dcompiler opengl32 gdi32 user32 ole32 oleaut32 propsys runtimeobject userenv ntdll advapi32 shell32; do printf ' -l%s' $f; done)"
    PATH="$PWD/engine/plat/third_party/sdl3/windows/lib:$(cygpath "$(${CC:-clang} -print-resource-dir)")/lib/windows:$PATH" ;;
  *) d=linux; l="$n/webm.c $n/gstreamer.c -Iengine/rhi/third_party/player/linux/include -Lengine/rhi/third_party/player/linux/lib -L$n/without -lbones_player -lm -ldl -lpthread" ;; esac
t=engine/rhi/third_party s=engine/plat/third_party
# shellcheck disable=SC2086
${CC:-clang} -g -O1 -std=gnu17 -DBONES_HOST_TEST -fsanitize=address,undefined -fno-sanitize-recover=all -Wall -Wextra -Wno-unused-parameter -Wno-missing-field-initializers -Wno-misleading-indentation -I$n -I$t/wgpu/$d/include -I$p -I$s/sdl3/$d/include \
  $n/gpu.c $n/film.c ${own:-} $p/platform.c $p/pads.c $p/link.c $n/test/host_test.c -L$t/wgpu/$d/lib -L$s/sdl3/$d/lib -lwgpu_native -lSDL3 $l -o build/host_test${x:-}
# Leaks are not looked for: on Linux the system's own libdbus reports some.
ASAN_OPTIONS="detect_leaks=0:${ASAN_OPTIONS:-}" build/host_test "$@"
