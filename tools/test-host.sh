#!/bin/sh
# tools/test-host.sh [CASE]: drives engine/rhi/native/*.c with bad input, built with the address and undefined-behaviour sanitizers.
set -eu
cd "$(dirname "$0")/.."; n=engine/rhi/native; mkdir -p build
case "$(uname -s)" in Darwin) d=macos-arm64; l="-framework Metal -framework QuartzCore -framework Foundation -framework CoreFoundation -framework CoreGraphics -framework IOKit -framework CoreMedia -framework CoreVideo -framework Cocoa -framework UniformTypeIdentifiers -framework ForceFeedback -framework Carbon -framework CoreAudio -framework AudioToolbox -framework AVFoundation -framework GameController -framework CoreHaptics" ;; *) d=linux; l="-lm -ldl -lpthread" ;; esac
t=engine/rhi/third_party
# shellcheck disable=SC2086
${CC:-clang} -g -O1 -std=gnu17 -DBONES_HOST_TEST -fsanitize=address,undefined -fno-sanitize-recover=all -Wall -Wextra -Wno-unused-parameter -Wno-missing-field-initializers -Wno-misleading-indentation -I$n -I$t/wgpu/$d/include -I$t/sdl3/$d/include \
  $n/gpu.c $n/platform.c $n/pads.c $n/link.c $n/test/host_test.c -L$t/wgpu/$d/lib -L$t/sdl3/$d/lib -lwgpu_native -lSDL3 $l -o build/host_test
# Leaks are not looked for: on Linux the system's own libdbus reports some.
ASAN_OPTIONS="detect_leaks=0:${ASAN_OPTIONS:-}" build/host_test "$@"
