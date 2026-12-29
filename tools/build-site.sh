#!/bin/sh
# tools/build-site.sh [--without-demos] OUT: puts the web site, ready to publish, into the new or empty folder OUT.
# site/ is the source. The public address stands in site/address.txt and nowhere else. SITE_ADDRESS=https://… tries another one.
# The page holds its sentences; what is a list has a file of its own, and tools/site-cards.mjs writes it into the page:
#   site/demos.txt     the demos, in their order          site/features.tsv  what Bones can do, a line each, with its proof
#   site/versions.txt  what came when, a line a version   site/packages.txt  the packages of engine/
# The finished demos are a file of a release: node tools/site-demos.mjs builds and fetches them. --without-demos shows their films only, to look at the page or to test it; do not publish that.
# On phones the page shows the copies of its pictures in site/img/small (tools/site-pictures.mjs), and where a demo cannot run
# its film (tools/film-demo.sh NAME). The trailer appears on the page when its address stands in site/trailer.txt; the version comes from package.json. To see the page: python3 -m http.server -d OUT
set -eu
cd "$(dirname "$0")/.."
without=; [ "${1:-}" != --without-demos ] || { without=$1; shift; }
out=${1:?usage: tools/build-site.sh [--without-demos] OUT}
if [ -e "$out" ] && [ -n "$(ls -A "$out")" ]; then echo "$out is not empty" >&2; exit 1; fi
mkdir -p "$out"; cp -R site/. engine/rhi/web/isolate.js "$out/"; rm -rf "$out/address.txt" "$out/trailer.txt" "$out/scene" "$out/part" "$out/demos.txt" "$out/features.tsv" "$out/versions.txt" "$out/packages.txt" "$out/player.html"; find "$out" -name .DS_Store -delete
a=${SITE_ADDRESS:-$(cat site/address.txt)}; a=${a%/}
case $a in http://*|https://*) ;; *) echo "not an address: $a" >&2; exit 1;; esac
for f in index.html sitemap.xml; do sed -e "s|@ADDRESS@|$a|g" "site/$f" > "$out/$f"; done
[ -n "$without" ] || { node tools/site-demos.mjs get; cp -R build/site-demos/. "$out/demo/"; rm "$out/demo/made.json"; }
node tools/site-features.mjs --check; node tools/site-pictures.mjs --check; node tools/site-shelf.mjs --check; cp tools/agent/search.mjs "$out/shelf/search.js"
rm -rf "$out/film" "$out/img/small/from.json" "$out/demo/release.txt"
node tools/site-cards.mjs "$out" $without; cp engine/rhi/web/perf.js engine/rhi/web/perf-overlay.js "$out/demo/"  # one copy for all demos, fetched by whoever measures
sed "s|href=\"index.html\"|href=\"$a/\"|" site/404.html > "$out/404.html"
[ ! -f docs/llms.txt ] || cp docs/llms.txt "$out/"  # what an agent should read, at the address where agents look for it
echo "Sitemap: $a/sitemap.xml" > "$out/robots.txt"
big=$(find "$out/img" -size +400k); [ -z "$big" ] || { echo "over 400 KB: $big" >&2; exit 1; }
# A generous limit: the page itself is light, and visitors load only the scenes and films they press.
# Our own limit, a tenth above what all demos need: whoever only reads the page loads none of them.
kb=$(du -sk "$out" | cut -f1); [ "$kb" -lt 58368 ] || { echo "the site is over 57 MB: $kb KB" >&2; exit 1; }
# Hosts such as GitHub's pages pack .wasm on the way, and Chrome keeps the compiled game for the next visit only of a file that comes as it is. The packed ones stay beside them,
# for a host that does not (site/player.html). They count for nobody: a visitor gets one of the two.
find "$out/demo" -name '*.wasm.gzip' | while read -r f; do gzip -dc "$f" > "${f%.gzip}"; done
echo "$out ($kb KB, and the unpacked games) for $a"
