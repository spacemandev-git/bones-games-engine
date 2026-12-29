#!/bin/sh
# tools/build-site.sh [--demos[=NAME,NAME]] OUT: puts the web site, ready to publish, into the new or empty folder OUT.
# site/ is the source. The public address stands in site/address.txt and nowhere else. SITE_ADDRESS=https://… tries another one.
# The page holds its sentences; what is a list has a file of its own, and tools/site-cards.mjs writes it into the page:
#   site/demos.txt     the demos, in their order          site/features.tsv  what Bones can do, a line each, with its proof
#   site/versions.txt  what came when, a line a version   site/packages.txt  the packages of engine/
# --demos first builds them all again, or only those named, and stores them compressed in
# site/demo/NAME, to be committed. Without it the stored ones are used, so that publishing needs no Blood toolchain.
# On phones the page shows the copies of its pictures in site/img/small (tools/site-pictures.mjs), and where a demo cannot run
# its film (tools/film-demo.sh NAME). The trailer appears on the page when its address stands in site/trailer.txt; the version comes from package.json. To see the page: python3 -m http.server -d OUT
set -eu
cd "$(dirname "$0")/.."; here=$PWD
want=; case "${1:-}" in --demos) want=all; shift ;; --demos=*) want=${1#--demos=}; shift ;; esac
out=${1:?usage: tools/build-site.sh [--demos[=NAME,NAME]] OUT}
if [ -n "$want" ]; then
  w=build/site-demos; rm -rf "$w"; set --
  for d in $(sed -e '/^#/d' -e 's/|.*//' site/demos.txt); do [ ! -f "$d/package.blood" ] || set -- "$@" "$d"; done; tools/small-ws.sh "$w" "$@"
  for d in $(sed -e '/^#/d' -e 's/|.*//' site/demos.txt); do
    g=${d##*/}; [ "$want" = all ] || case ",$want," in *",$g,"*) ;; *) continue ;; esac
    if [ ! -f "$d/package.blood" ]; then echo "$g: there is no $d yet"; continue; fi
    (cd "$w" && tools/build-web.sh "$g" "$here/build/site-demos/out/$g"); o=site/demo/$g; mkdir -p "$o"; find "$o" -type f ! -name 'film.*' -delete  # the film is made by tools/film-demo.sh
    cp -R "$w/out/$g/." "$o/"; gzip -9nc "$o/game.wasm" > "$o/game.wasm.gzip"; [ ! -f "$o/game.threads.wasm" ] || gzip -9nc "$o/game.threads.wasm" > "$o/game.threads.wasm.gzip"
    gzip -9nc "$o/wgsl.wasm" > site/demo/wgsl.wasm.gzip; cp "$o/webgl.js" site/demo/; chmod 644 site/demo/w*  # one copy for all demos
    rm -f "$o/game.wasm" "$o/game.threads.wasm" "$o/index.html" "$o/isolate.js" "$o"/perf*.js "$o/webgl.js" "$o/wgsl.wasm"; chmod 644 "$o"/*.wasm.gzip
    if [ ! -f "$d/still.webp" ]; then echo "$g: no $d/still.webp"
    elif command -v cwebp >/dev/null; then cwebp -quiet -q 74 -resize 960 0 "$d/still.webp" -o "$o/small.webp"
    else ffmpeg -v error -y -i "$d/still.webp" -vf scale=960:-2 -quality 74 "$o/small.webp"; fi
  done
  rm -rf "$w"
fi
if [ -e "$out" ] && [ -n "$(ls -A "$out")" ]; then echo "$out is not empty" >&2; exit 1; fi
mkdir -p "$out"; cp -R site/. engine/rhi/web/isolate.js "$out/"; rm -rf "$out/address.txt" "$out/trailer.txt" "$out/scene" "$out/part" "$out/demos.txt" "$out/features.tsv" "$out/versions.txt" "$out/packages.txt" "$out/player.html"; find "$out" -name .DS_Store -delete
a=${SITE_ADDRESS:-$(cat site/address.txt)}; a=${a%/}
case $a in http://*|https://*) ;; *) echo "not an address: $a" >&2; exit 1;; esac
for f in index.html sitemap.xml; do sed -e "s|@ADDRESS@|$a|g" "site/$f" > "$out/$f"; done
node tools/site-features.mjs --check; node tools/site-pictures.mjs --check; node tools/site-shelf.mjs --check; cp tools/agent/search.mjs "$out/shelf/search.js"
rm -rf "$out/film" "$out/img/small/from.json"
node tools/site-cards.mjs "$out"; cp engine/rhi/web/perf.js engine/rhi/web/perf-overlay.js "$out/demo/"  # one copy for all demos, fetched by whoever measures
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
