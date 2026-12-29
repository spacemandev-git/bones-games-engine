#!/bin/sh
# tools/linker.sh SCRIPT: prints what BLOOD_WASM_LD must name so that Blood links with SCRIPT, a full path that ends in .sh: the script itself, or on Windows, which
# starts programs only, a small program that starts it (tools/wasm/script.c). It lies in build/linker beside a script of the same name, which calls SCRIPT.
set -eu
case "$(uname -s)" in MINGW* | MSYS*) ;; *) echo "$1"; exit ;; esac
here=$(cd "$(dirname "$0")/.." && pwd); d=$here/build/linker; n=$(basename "$1" .sh); mkdir -p "$d"
# Several builds at once may all find a program missing: each makes it under a name of its own. Whoever comes second may find the first one's running, which Windows does not replace, and leaves it.
put() { mv -f "$1" "$2" 2>/dev/null || { rm -f "$1"; [ -f "$2" ]; }; }
[ -f "$d/script.exe" ] && [ ! "$here/tools/wasm/script.c" -nt "$d/script.exe" ] || (
  t=$(cygpath -m "$d/script.$$")
  printf 'LIBRARY kernel32.dll\nEXPORTS\n%s\n' "$(grep -oE '\b(Get|Write|Create|Wait|Exit)[A-Za-z]+\(' "$here/tools/wasm/script.c" | tr -d '(' | sort -u)" > "$t.def"
  export MSYS2_ARG_CONV_EXCL='*' LINK= # tools/windows.mjs asks there for a library of Microsoft's
  lld-link /lib /machine:x64 "/def:$t.def" "/out:$t.lib" >&2
  "${CC:-clang}" --target=x86_64-pc-windows-msvc -O1 -ffreestanding -fno-builtin -mno-stack-arg-probe -nostdlib -fuse-ld=lld -Wl,/entry:start,/subsystem:console "$(cygpath -m "$here/tools/wasm/script.c")" "$t.lib" -o "$t.exe" >&2
  rm -f "$t.def" "$t.lib"; put "$d/script.$$.exe" "$d/script.exe")
printf '#!/bin/sh\nexec sh "%s" "$@"\n' "$1" > "$d/$n.sh.$$"; put "$d/$n.sh.$$" "$d/$n.sh"
# cat, for cp gives up when another build replaces the file while it reads.
[ -f "$d/$n.exe" ] && [ ! "$d/script.exe" -nt "$d/$n.exe" ] || { cat "$d/script.exe" > "$d/$n.$$.exe"; put "$d/$n.$$.exe" "$d/$n.exe"; }
cygpath -m "$d/$n.exe"
