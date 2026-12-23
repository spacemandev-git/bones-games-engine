#!/bin/sh
# tools/pack.sh GAME ["Title"]: a release of games/GAME in build/release/GAME.
#   macOS:  "Title.app" (binary and assets, signed ad hoc) and a zip of it.
#   Linux:  Title-linux.tar.gz, when run on Linux after tools/fetch-native.sh.
#   Web:    web/ and Title-web.zip with a loading bar; put it on any static host.
#   size.txt says what every part weighs.
# Games that load through engine/asset get their games/GAME/assets as one game.pack, following assets/pack.rules;
# others get the loose files. The icon is games/GAME/icon.png, or else a picture of the game.
set -eu
cd "$(dirname "$0")/.."
g=${1:?usage: tools/pack.sh GAME [\"Title\"]}; src=games/$g
case $g in "" | *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
[ -f "$src/package.blood" ] || { echo "there is no $src/package.blood" >&2; exit 1; }
title=${2:-$(echo "$g" | tr _ ' ' | awk '{ for (i = 1; i <= NF; i++) $i = toupper(substr($i, 1, 1)) substr($i, 2) } 1')}
case "$title" in *[!A-Za-z0-9\ ._-]*) echo "a title may hold letters, digits, spaces, dots, dashes and underscores" >&2; exit 1 ;; esac
file=$(echo "$title" | tr ' ' -); out=build/release/$g; rm -rf "$out"; mkdir -p "$out/assets"
bytes() { wc -c < "$1" | tr -d ' '; }
# The licences go with every release, because it holds the engine, its fonts and the libraries.
licences() { mkdir -p "$1"; cp LICENSE "$1/bones.txt"; cp THIRD_PARTY.md "$1/third-party.txt"; cp engine/ui/fonts/OFL.txt "$1/fonts-ofl.txt"; }
row() { printf '%-34s %9s KB\n' "$1" "$(( ($2 + 512) / 1024 ))"; }

if [ -d "$src/assets" ]; then
  if grep -q 'name: "asset"' "$src/package.blood"; then tools/assets.sh pack "$src/assets" "$out/assets/game.pack" "$out/manifest.json" > "$out/assets.txt"
  else cp -R "$src/assets/." "$out/assets/"; fi
fi
list() { (cd "$out/assets" && find . -type f ! -name '.*' | sed 's|^\./||' | sort); }

tools/blood build "$g.main" -o "$out/$g" >&2
native=$(bytes "$out/$g")
case "$(uname -s)" in
Darwin)
  app="$out/$title.app/Contents"; mkdir -p "$app/MacOS" "$app/Resources"
  mv "$out/$g" "$app/MacOS/$g"; cp -R "$out/assets/." "$app/Resources/"; licences "$app/Resources/licences"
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
  mkdir "$out/$file"; mv "$out/$g" "$out/$file/$g"; cp -R "$out/assets/." "$out/$file/"; licences "$out/$file/licences"
  tar -czf "$out/$file-linux.tar.gz" -C "$out" "$file"; system="Linux $(uname -m)"; archive=$file-linux.tar.gz ;;
*) echo "no release is made for $(uname -s)" >&2; exit 1 ;;
esac

tools/build-web.sh "$g" >&2
mkdir "$out/web"; for f in game.wasm game.threads.wasm host.js isolate.js; do [ ! -f "build/web/$g/$f" ] || cp "build/web/$g/$f" "$out/web/"; done; cp -R "$out/assets/." "$out/web/"; licences "$out/web/licences"
# What the page fetches before it starts: name and size, so the bar is right even when the host compresses.
parts="[\"game.wasm\",$(bytes "$out/web/game.wasm")]"
[ ! -f "$out/web/game.threads.wasm" ] || parts="$parts,[\"game.threads.wasm\",$(bytes "$out/web/game.threads.wasm")]"
[ ! -f "$out/web/game.pack" ] || parts="$parts,[\"game.pack\",$(bytes "$out/web/game.pack")]"
sed -e "s|@TITLE@|$title|g" -e "s|@PARTS@|$parts|" tools/pack.html > "$out/web/index.html"
(cd "$out/web" && zip -qr9 "../$file-web.zip" .)

{
  echo "$title"; echo; echo "$system"; row "  program" "$native"
  for f in $(list | tr ' ' '?'); do row "  $f" "$(bytes "$out/assets/"$f)"; done
  row "  $archive" "$(bytes "$out/$archive")"
  echo; echo "Web"; row "  game.wasm" "$(bytes "$out/web/game.wasm")"; [ ! -f "$out/web/game.threads.wasm" ] || row "  game.threads.wasm, instead" "$(bytes "$out/web/game.threads.wasm")"; row "  game.wasm, gzip" "$(gzip -9c "$out/web/game.wasm" | wc -c)"; row "  host.js and index.html" "$(( $(bytes "$out/web/host.js") + $(bytes "$out/web/index.html") ))"
  for f in $(list | tr ' ' '?'); do row "  $f" "$(bytes "$out/assets/"$f)"; done
  row "  $file-web.zip" "$(bytes "$out/$file-web.zip")"
  [ ! -f "$out/assets.txt" ] || { echo; echo "Assets, before and after packing"; cat "$out/assets.txt"; }
} > "$out/size.txt"
rm -rf "$out/assets" "$out/assets.txt"; cat "$out/size.txt"; echo; echo "$out"
