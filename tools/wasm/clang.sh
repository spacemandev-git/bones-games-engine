#!/bin/sh
# tools/wasm/clang.sh: ends with an error where Clang or the linker is one of 23.1.0 to 23.1.7, which can make wrong code of a loop at -O2 and -O3. Blood makes the code of a wasm file with clang,
# and the linker works it over once more. Called before each build that one of them makes so: games, the shader translator, the
# modelling tools in Node, and grafts, which only the linker takes at -O2. A quick build of a game (-O1) and a trial of a graft (-O0) do without.
# Apple counts otherwise, and Blood does not take its clang for wasm.
for c in "${BLOOD_CC:-clang}" "${BONES_WASM_LD:-wasm-ld}"; do
  v=$("$c" --version 2>/dev/null | grep -v '^Apple' | grep -oE '(clang version|LLD) 23\.1\.[0-7]([^0-9]|$)' | grep -oE '23\.1\.[0-7]') || continue
  case "$(uname -s)" in MINGW* | MSYS*) from="MSYS2 has them, see docs/WINDOWS.md" ;; Darwin) from="brew upgrade llvm lld" ;; *) from="https://github.com/llvm/llvm-project/releases has them" ;; esac
  echo "$c is version $v, which can make wrong code of loops. Take Clang and LLD 23.1.8 or newer: $from." >&2; exit 1
done
