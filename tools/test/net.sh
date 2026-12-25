#!/bin/sh
# tools/test/net.sh: drives the sockets of engine/plat/native/net.c on this machine, checked by the address and undefined-behaviour sanitizers.
set -eu
cd "$(dirname "$0")/../.."; mkdir -p build
"${CC:-clang}" -g -O1 -Wall -Wextra -Wno-unused-function -fsanitize=address,undefined -fno-sanitize-recover=all tools/test/net_test.c -o build/net_test
exec build/net_test
