#!/bin/sh
# tools/build-site.sh [--demos] OUT: puts the web site, ready to publish, into the new or empty folder OUT.
# site/ is the source. The public address stands in site/address.txt and nowhere else. SITE_ADDRESS=https://… tries another one.
# --demos first builds the live demos again (tools/build-web.sh) and stores them in site/demo, to be committed.
# The trailer appears on the page when site/video/trailer.mp4 exists.
# Without --demos the stored ones are used, so that publishing needs no Blood toolchain.
set -eu
cd "$(dirname "$0")/.."; here=$PWD
demos=; [ "${1:-}" = --demos ] && { demos=1; shift; }
out=${1:?usage: tools/build-site.sh [--demos] OUT}
if [ -n "$demos" ]; then
  # The meadow is no game of the engine's own, so both are built in a copy of the workspace that holds only the two demos.
  w=build/site-demos; rm -rf "$w"; mkdir -p "$w/games"
  git ls-files -z engine tools games/starter workspace.blood package.lock | xargs -0 tar cf - | tar xf - -C "$w"
  cp -R site/scene/meadow "$w/games/"
  for g in meadow starter; do (cd "$w" && tools/build-web.sh "$g" "$here/site/demo/$g"); done
  rm -rf "$w"
fi
if [ -e "$out" ] && [ -n "$(ls -A "$out")" ]; then echo "$out is not empty" >&2; exit 1; fi
mkdir -p "$out"; cp -R site/. "$out/"; rm -rf "$out/address.txt" "$out/scene"; find "$out" -name .DS_Store -delete
a=${SITE_ADDRESS:-$(cat site/address.txt)}; a=${a%/}
case $a in http://*|https://*) ;; *) echo "not an address: $a" >&2; exit 1;; esac
for f in index.html sitemap.xml; do sed -e "s|@ADDRESS@|$a|g" "site/$f" > "$out/$f"; done
sed "s|href=\"index.html\"|href=\"$a/\"|" site/404.html > "$out/404.html"
if [ -f site/video/trailer.mp4 ]; then sed '/id="trailer"/s/ hidden>/>/' "$out/index.html" > "$out/index.tmp" && mv "$out/index.tmp" "$out/index.html"; fi
echo "Sitemap: $a/sitemap.xml" > "$out/robots.txt"
big=$(find "$out/img" -size +400k); [ -z "$big" ] || { echo "over 400 KB: $big" >&2; exit 1; }
echo "$out ($(du -sk "$out" | cut -f1) KB) for $a"
