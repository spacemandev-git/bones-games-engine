#!/bin/sh
# tools/test/net.sh: drives the sockets of engine/plat/native/net.c and the questions of ask.c on this machine, checked by the address and undefined-behaviour sanitizers.
set -eu
cd "$(dirname "$0")/../.."; mkdir -p build
build() { "${CC:-clang}" -g -O1 -Wall -Wextra -Wno-unused-function -fsanitize=address,undefined -fno-sanitize-recover=all "$@"; }
build tools/test/net_test.c -o build/net_test; build/net_test
# ask.c needs SDL and libcurl, which only Linux has here.
sdl=engine/plat/third_party/sdl3/linux; if [ "$(uname)" = Linux ] && [ -f $sdl/lib/libSDL3.a ]; then build -I$sdl/include tools/test/ask_test.c $sdl/lib/libSDL3.a -lm -ldl -lpthread -o build/ask_test; build/ask_test; fi
