#!/bin/sh
# tools/wasm/clang.sh: ends with an error where Clang or the linker is one of 23.1.0 to 23.1.7, which can make wrong code of a loop at -O2 and -O3. Blood makes the code of a wasm file with clang,
# and the linker works it over once more. Called before each build that one of them makes so: games, the shader translator, the
# modelling tools in Node, and grafts, which only the linker takes at -O2. A quick build of a game (-O1) and a trial of a graft (-O0) do without.
# A linker before 20 does not know --allow-multiple-definition, which every game asks of it: Ubuntu 24.04 has 18. That is said here in words, for a quick build it is the linker that says it.
# Apple counts otherwise, and Blood does not take its clang for wasm.
case "$(uname -s)" in MINGW* | MSYS*) from="MSYS2 has them, see docs/WINDOWS.md" ;; Darwin) from="brew upgrade llvm lld" ;; *) from="https://github.com/llvm/llvm-project/releases has them" ;; esac
v=$("${BONES_WASM_LD:-wasm-ld}" --version 2>/dev/null | sed -n 's/.*LLD \([0-9][0-9.]*\).*/\1/p')
case $v in [0-9] | [0-9].* | 1[0-9] | 1[0-9].*) echo "${BONES_WASM_LD:-wasm-ld} is version $v, too old for browser builds. Take Clang and LLD 23.1.8 or newer: $from." >&2; exit 1 ;; esac
for c in "${BLOOD_CC:-clang}" "${BONES_WASM_LD:-wasm-ld}"; do
  v=$("$c" --version 2>/dev/null | grep -v '^Apple' | grep -oE '(clang version|LLD) 23\.1\.[0-7]([^0-9]|$)' | grep -oE '23\.1\.[0-7]') || continue
  echo "$c is version $v, which can make wrong code of loops. Take Clang and LLD 23.1.8 or newer: $from." >&2; exit 1
done
