#!/bin/sh
# tools/pack.sh GAME ["Title"]: a release of games/GAME in build/release/GAME.
#   macOS:  "Title.app" (binary and assets, signed ad hoc) and a zip of it.
#   Linux:  Title-linux-MACHINE.tar.gz for the kind of machine it runs on, after tools/fetch-native.sh. Inside: the program, its
#           assets, icon and .desktop file, install.sh (puts the game in a user's menu) and README.txt.
#           It needs glibc 2.31 (Ubuntu 20.04, Debian 11, Fedora 32), a Vulkan driver, and nothing else: windows (Wayland, X11) and sound
#           (PipeWire, PulseAudio, ALSA) are looked for when it starts. Blood compiles for x86-64-v3 (AVX2: Intel from 2013, AMD from
#           2015) or ARMv8.2, so a Raspberry Pi 4 is too old.
#   Web:    web/ and Title-web.zip with a loading bar; put it on any static host.
#   size.txt says what every part weighs.
# tools/pack.sh GAME "Title" windows: only Title-windows-x64.zip, on any system that can build for Windows (docs/WINDOWS.md).
#           Its icon is games/GAME/icon.png, or the picture named by ICON; without either it has none.
# Games that load through engine/asset get their games/GAME/assets as one game.pack, following assets/pack.rules;
# others get the loose files; those in assets/fonts are always loose. A font's licence, a file OFL*.txt, LICENSE* or LICENCE* beside it, is copied
# into the folder licences/ of the release. Of a video that lies there as NAME.mp4 and NAME.webm each system gets the one it plays, the page both. The icon is games/GAME/icon.png, or else a picture of the game.
set -eu
cd "$(dirname "$0")/.."
g=${1:?usage: tools/pack.sh GAME [\"Title\"]}; src=games/$g
case $g in "" | *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
[ -f "$src/package.blood" ] || { echo "there is no $src/package.blood" >&2; exit 1; }
title=${2:-$(echo "$g" | tr _ ' ' | awk '{ for (i = 1; i <= NF; i++) $i = toupper(substr($i, 1, 1)) substr($i, 2) } 1')}
case "$title" in *[!A-Za-z0-9\ ._-]*) echo "a title may hold letters, digits, spaces, dots, dashes and underscores" >&2; exit 1 ;; esac
# What is missing is said at once and all together, not one by one after minutes of building.
short=; packages=; miss() { short=1; echo "missing: $1" >&2; }; tool() { command -v "$1" >/dev/null || { miss "$1 (package $2)"; packages=1; }; }
if [ "$(uname -s)" = Darwin ]; then d=macos-arm64; from=brew; node=node; else d=linux; from="apt, dnf or pacman"; node=nodejs; fi
[ "${3:-}" != windows ] || d=windows
for f in "rhi/third_party/wgpu/$d" "plat/third_party/sdl3/$d" $([ "$d" != linux ] || echo rhi/third_party/sysroot); do [ -d "engine/$f" ] || miss "engine/$f (run tools/fetch-native.sh$([ $d != windows ] || echo " windows"))"; done
[ "$d" != windows ] || tool clang "clang, 16 or newer"
[ "$d" != linux ] || { tool clang "clang, 16 or newer"; tool "$(clang -print-prog-name=ld.lld 2>/dev/null || echo ld.lld)" lld; tool readelf binutils; }
tool "${BONES_WASM_LD:-wasm-ld}" "lld, 23 for browser builds"; tool node "$node, 20.14 or newer"; [ "$d" = windows ] || tool zip zip
[ -z "$packages" ] || echo "Packages come from $from; docs/LINUX.md says what to do when those are too old." >&2; [ -z "$short" ] || exit 1
file=$(echo "$title" | tr ' ' -); out=build/release/$g; rm -rf "$out"; mkdir -p "$out/assets"
bytes() { wc -c < "$1" | tr -d ' '; }
# The licences go with every release, because it holds the engine, its fonts and the libraries.
licences() { mkdir -p "$1"; cp LICENSE "$1/bones.txt"; cp THIRD_PARTY.md "$1/third-party.txt"; cp engine/ui/fonts/OFL.txt "$1/fonts-ofl.txt"; cp -R "$out/licences/." "$1/"; }
row() { printf '%-34s %9s KB\n' "$1" "$(( ($2 + 512) / 1024 ))"; }

tools/pack-assets.sh "$g" "$out" # the assets and, in $out/licences, those of the game's own fonts
tools/bake.sh "$src/assets" "$out/assets" # what the recipes of its levels cost most, for the native game and the page
list() { (cd "$out/assets" && find . -type f ! -name '.*' | sed 's|^\./||' | sort); }

if [ "${3:-}" = windows ]; then
  sdl=engine/plat/third_party/sdl3/windows/lib/SDL3.dll; [ -f "$sdl" ] || { echo "a release for Windows needs $sdl: run tools/fetch-native.sh windows" >&2; exit 1; }
  tools/blood build "$g.main" --target x86_64-pc-windows-msvc -o "$out/$g.exe" >&2
  node tools/videos.mjs thin "$out/assets" windows
  node tools/pack-windows.mjs "$out/$g.exe" "$sdl" "$out/assets" "$out" "$title" "${ICON:-$src/icon.png}"
  rm -rf "$out/licences" "$out/assets" "$out/assets.txt" "$out/$g.exe"; echo "$out"; exit
fi
if [ "$(uname -s)" = Linux ]; then
  # Linked against the old C library in third_party/sysroot, or the game would ask players for one as new as this machine's. The packed
  # relocations Blood likes need glibc 2.36, so they are off.
  root=$PWD/engine/rhi/third_party/sysroot
  gcc=$(clang --rtlib=libgcc -print-libgcc-file-name); cc=$PWD/build/cc-release.sh
  # Debian and Ubuntu keep libgcc_s.so.1 beside the new C library, where the sysroot hides it. So the linker gets it alone, in a folder of its own,
  # and does not ask whether the old C library has what that file needs: a player has a libgcc_s of their own. What the game itself needs is still checked.
  own=$PWD/build/cc-release-lib; rm -rf "$own"; mkdir -p "$own"; s=$(clang --rtlib=libgcc -print-file-name=libgcc_s.so.1); [ ! -f "$s" ] || cp -L "$s" "$own/"
  # A game that names no video holds nothing of what plays them: when it is linked, empty functions take their place, and the linker drops the rest.
  bare=; case " $(node tools/wasm/held.mjs "$g") " in *" videos "*) bare=$own/films.o; clang --sysroot="$root" --gcc-install-dir="$(dirname "$gcc")" -std=gnu17 -O2 -c engine/rhi/native/without/films.c -o "$bare"
    for f in open do facts show sound why; do bare="$bare -Wl,--wrap=bones_gpu_video_$f"; done; cc=$PWD/build/cc-release-bare.sh ;; # by another name, or Blood would build everything anew whenever the two kinds take turns
  *) [ -f engine/rhi/third_party/player/linux/lib/libbones_player.a ] || { echo "$g has videos, and the player for them is missing: run tools/build-player.sh" >&2; exit 1; }; node tools/videos.mjs check "$g" linux >&2 ;; esac
  printf '#!/bin/sh\nfor a; do case "$a" in -c|-E|-S|--version|-v) exec clang --sysroot="%s" --gcc-install-dir="%s" "$@" ;; esac; done\nexec clang -fuse-ld=lld --sysroot="%s" --gcc-install-dir="%s" -L"%s" -Wl,--allow-shlib-undefined "$@" %s\n' "$root" "$(dirname "$gcc")" "$root" "$(dirname "$gcc")" "$own" "$bare" > "$cc"; chmod +x "$cc"
  BLOOD_CC=$cc BLOOD_NO_RELR=1 tools/blood build "$g.main" -o "$out/$g" >&2
  for lib in $(readelf -d "$out/$g" | sed -n 's/.*(NEEDED).*\[\(.*\)\]/\1/p'); do
    case "$lib" in libc.so.6|libm.so.6|libdl.so.2|libpthread.so.0|librt.so.1|libgcc_s.so.1|ld-linux*) ;; *) echo "the game needs $lib, which a player may not have" >&2; exit 1 ;; esac
  done
  glibc=$(readelf -V "$out/$g" | grep -oE 'GLIBC_[A-Z0-9._]+' | sort -Vu | tail -1)
  [ "$(printf '%s\n' "$glibc" GLIBC_2.31 | sort -V | tail -1)" = GLIBC_2.31 ] || { echo "the game asks for $glibc, newer than GLIBC_2.31" >&2; exit 1; }
else tools/blood build "$g.main" -o "$out/$g" >&2; fi
native=$(bytes "$out/$g")
case "$(uname -s)" in
Darwin)
  app="$out/$title.app/Contents"; mkdir -p "$app/MacOS" "$app/Resources"
  mv "$out/$g" "$app/MacOS/$g"; cp -R "$out/assets/." "$app/Resources/"; node tools/videos.mjs thin "$app/Resources" mac; licences "$app/Resources/licences"
  icon=$src/icon.png
  if [ ! -f "$icon" ]; then icon=$out/icon.png; BONES_ASSETS="$out/assets" BONES_HEADLESS=1 BONES_FRAMES=30 BONES_SIZE=1024x1024 BONES_SHOT="$icon" "$app/MacOS/$g" >/dev/null 2>&1 </dev/null || true; fi
  if [ -f "$icon" ]; then
    set=$out/icon.iconset; mkdir -p "$set"
    for n in 16 32 128 256 512; do sips -z $n $n "$icon" --out "$set/icon_${n}x$n.png" >/dev/null; sips -z $((n * 2)) $((n * 2)) "$icon" --out "$set/icon_${n}x$n@2x.png" >/dev/null; done
    iconutil -c icns "$set" -o "$app/Resources/icon.icns"; rm -rf "$set" "$out/icon.png"
  fi
  cat > "$app/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>$title</string>
  <key>CFBundleExecutable</key><string>$g</string>
  <key>CFBundleIdentifier</key><string>bones.$(echo "$g" | tr _ -)</string>
  <key>CFBundleIconFile</key><string>icon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>${VERSION:-1.0}</string>
  <key>CFBundleVersion</key><string>${VERSION:-1.0}</string>
  <key>LSMinimumSystemVersion</key><string>15.0</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
  codesign --force -s - "$out/$title.app"; codesign --verify --strict "$out/$title.app"
  (cd "$out" && ditto -c -k --keepParent "$title.app" "$file-mac.zip"); system="macOS $(uname -m)"; archive=$file-mac.zip ;;
Linux)
  dir=$out/$file; machine=$(uname -m); archive=$file-linux-$machine.tar.gz
  mkdir "$dir"; mv "$out/$g" "$dir/$g"; cp -R "$out/assets/." "$dir/"; node tools/videos.mjs thin "$dir" linux; licences "$dir/licences"
  if [ -f "$src/icon.png" ]; then cp "$src/icon.png" "$dir/$g.png"
  else BONES_ASSETS="$out/assets" BONES_HEADLESS=1 BONES_FRAMES=30 BONES_SIZE=512x512 BONES_SHOT="$dir/$g.png" timeout 120 "$dir/$g" >/dev/null 2>&1 </dev/null || true; fi
  [ -f "$dir/$g.png" ] || echo "no icon: there is no $src/icon.png, and no Vulkan here to take a picture of the game with" >&2
  # As a distribution's package wants it. The name is the one SDL gives the window, so that a desktop puts the two together.
  printf '[Desktop Entry]\nType=Application\nName=%s\nExec=%s\nIcon=%s\nStartupWMClass=%s\nCategories=Game;\nTerminal=false\n' "$title" "$g" "$g" "$g" > "$dir/$g.desktop"
  sed "s/@GAME@/$g/g" > "$dir/install.sh" <<'INSTALL'
#!/bin/sh
# Puts the game in your menu; leave this folder where it is afterwards. ./install.sh remove takes it out again.
set -eu
here=$(cd "$(dirname "$0")" && pwd); to=${XDG_DATA_HOME:-$HOME/.local/share}/applications/@GAME@.desktop
if [ "${1:-}" = remove ]; then rm -f "$to"; echo "removed $to"; exit; fi
case "$here" in *[\\\"\`\$%\&\|]*) echo "move the game to a folder without any of \\ \" \` \$ % & | in its name" >&2; exit 1 ;; esac
mkdir -p "$(dirname "$to")"
sed -e "s|^Exec=.*|Exec=\"$here/@GAME@\"|" -e "s|^Icon=.*|Icon=$here/@GAME@.png|" "$here/@GAME@.desktop" > "$to"; echo "wrote $to"
INSTALL
  chmod +x "$dir/install.sh"
  case "$machine" in x86_64) cpu="an x86-64 processor with AVX2 (Intel from 2013, AMD from 2015)" ;; *) cpu="a 64-bit ARM processor of version 8.2 or newer" ;; esac
  cat > "$dir/README.txt" <<TEXT
$title for Linux

Start it with ./$g, or run ./install.sh once to have it in your menu.

It needs $cpu, a system from 2020 or newer (glibc 2.31: Ubuntu 20.04,
Debian 11, Fedora 32), and a graphics driver with Vulkan:
  Ubuntu, Debian  sudo apt install mesa-vulkan-drivers
  Fedora          sudo dnf install mesa-vulkan-drivers
  Arch            sudo pacman -S vulkan-radeon (AMD) or vulkan-intel (Intel)
  NVIDIA          the driver from NVIDIA, or your distribution's package of it

Saves are in ~/.local/share/bones. The licences are in licences/.
TEXT
  tar -czf "$out/$archive" --owner=0 --group=0 -C "$out" "$file"; system="Linux $machine, glibc ${glibc#GLIBC_} or newer" ;;
*) echo "no release is made for $(uname -s)" >&2; exit 1 ;;
esac

BONES_PACKED=1 tools/build-web.sh "$g" >&2
mkdir "$out/web"; for f in game.wasm host.js perf.js perf-overlay.js isolate.js webgl.js wgsl.wasm video.js; do [ ! -f "build/web/$g/$f" ] || cp "build/web/$g/$f" "$out/web/"; done; cp -R "$out/assets/." "$out/web/"; licences "$out/web/licences"; node tools/web-kept.mjs "$out/web" >&2; node tools/web-first.mjs "$out/web" >&2
find "$out/web" \( -name '*.worn' -o -name '*.scene.baked' \) -exec sh -c 'for f; do gzip -9nc "$f" > "$f.gz" && mv "$f.gz" "$f"; done' _ {} + # as in tools/build-web.sh
# What the page fetches before it starts: name and size, so the bar is right even when the host compresses.
parts="[\"game.wasm\",$(bytes "$out/web/game.wasm")]"
[ ! -f "$out/web/game.pack" ] || parts="$parts,[\"game.pack\",$(bytes "$out/web/game.pack")]"
sed -e "s|@TITLE@|$title|g" -e "s|@PARTS@|$parts|" tools/pack.html > "$out/web/index.html"; node tools/web-app.mjs "$g" "$out/web" "$title"; node tools/web-version.mjs "$out/web"
(cd "$out/web" && zip -qr9 "../$file-web.zip" .)

{
  echo "$title"; echo; echo "$system"; row "  program" "$native"
  for f in $(list | tr ' ' '?'); do [ -z "${dir:-}" ] || [ -e "$dir/"$f ] || continue; row "  $f" "$(bytes "$out/assets/"$f)"; done
  row "  $archive" "$(bytes "$out/$archive")"
  echo; echo "Web"; row "  game.wasm" "$(bytes "$out/web/game.wasm")"; row "  game.wasm, gzip" "$(gzip -9c "$out/web/game.wasm" | wc -c)"; row "  for browsers without WebGPU alone, gzip" "$(cat "$out/web/webgl.js" "$out/web/wgsl.wasm" | gzip -9c | wc -c)"; [ ! -f "$out/web/game.kept" ] || row "  game.kept, made beforehand" "$(bytes "$out/web/game.kept")"; row "  host.js and index.html" "$(( $(bytes "$out/web/host.js") + $(bytes "$out/web/index.html") ))"
  for f in $(list | tr ' ' '?'); do row "  $f" "$(bytes "$out/assets/"$f)"; done
  row "  $file-web.zip" "$(bytes "$out/$file-web.zip")"
  [ ! -f "$out/assets.txt" ] || { echo; echo "Assets, before and after packing"; cat "$out/assets.txt"; }
} > "$out/size.txt"
rm -rf "$out/licences" "$out/assets" "$out/assets.txt"; cat "$out/size.txt"; echo; echo "$out"
