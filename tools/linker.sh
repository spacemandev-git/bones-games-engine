#!/bin/sh
# tools/linker.sh SCRIPT: prints what BLOOD_WASM_LD must name so that Blood links with SCRIPT, a full path that ends in .sh: the script itself, or on Windows, which
# starts programs only, a small program that starts it (tools/wasm/script.c). It lies in build/linker beside a script of the same name, which calls SCRIPT.
set -eu
case "$(uname -s)" in MINGW* | MSYS*) ;; *) echo "$1"; exit ;; esac
here=$(cd "$(dirname "$0")/.." && pwd); d=$here/build/linker; n=$(basename "$1" .sh); mkdir -p "$d"
[ -f "$d/script.exe" ] && [ ! "$here/tools/wasm/script.c" -nt "$d/script.exe" ] || {
  "${CC:-clang}" -O1 -D_CRT_SECURE_NO_WARNINGS -fuse-ld=lld "$(cygpath -m "$here/tools/wasm/script.c")" -o "$(cygpath -m "$d/script.$$.exe")" >&2; mv "$d/script.$$.exe" "$d/script.exe"; }
printf '#!/bin/sh\nexec sh "%s" "$@"\n' "$1" > "$d/$n.sh.$$"; mv "$d/$n.sh.$$" "$d/$n.sh"
[ -f "$d/$n.exe" ] && [ ! "$d/script.exe" -nt "$d/$n.exe" ] || cp "$d/script.exe" "$d/$n.exe"
cygpath -m "$d/$n.exe"
