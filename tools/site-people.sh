#!/bin/sh
# tools/site-people.sh [NAME…]: takes every picture and film of the web site again in which people are near, after their looks or moves
# have changed. Without a name all of them, one after the other (about half an hour, one graphics card). The names:
#   scenes  the demos of the gallery with people in them, and the stills of two games that the page shows: site/film/NAME.txt says which
#           moment (tools/film-demo.sh). Or one of them, such as show_isle
#   kinds   the starter games with somebody in them (tools/site-kinds.sh)
#   queen   the film whose actors speak        fall   people who are hit by balls        crowd   a thousand dancers
#   market  the crowd with its lanterns, cut from two shots of the trailer: FILMS=folder says where market_lit.mkv and market_up.mkv lie
#   looks   three faces, flat, painted and real, by the three example recipes of docs/CHARACTERS.md
#   pages   what is cut from the pictures above, and the small copies for phones
# Old and new stand side by side in build/site-people/NAME.webp: look at each, for a changed walk can need another moment.
# Not in it: the layers and the worlds of "Worlds to learn from", and the graft; each is one recording of its own.
set -eu
cd "$(dirname "$0")/.."; for t in ffmpeg cwebp; do command -v $t >/dev/null || { echo "$t is missing" >&2; exit 1; }; done
w=$PWD/build/site-people; mkdir -p "$w"; [ $# != 0 ] || set -- scenes kinds queen fall crowd looks market pages
scenes="show_isle show_worlds show_players"; stills="show_cast starter"
# before FILE… keeps the old pictures; after FILE… puts them beside the new ones.
before() { for p in "$@"; do [ ! -f "$p" ] || cp "$p" "$w/$(echo "$p" | tr / _)"; done; }
after() { for p in "$@"; do o="$w/$(echo "$p" | tr / _)"; [ ! -f "$o" ] || { ffmpeg -nostdin -v error -y -i "$o" -i "$p" -filter_complex '[0]scale=960:540[a];[1]scale=960:540[b];[a][b]hstack' -frames:v 1 "$w/pair.png"; cwebp -quiet -q 80 "$w/pair.png" -o "$o"; echo "look at $o"; }; done; }
picture() { cwebp -quiet -q 76 -resize "$2" 0 "$1" -o "$3"; }  # PNG WIDTH OUT
for n in "$@"; do case $n in
  scenes) "$0" $scenes $stills ;;
  kinds) k="third side top click coop split"; f=$(for i in $k; do echo "site/img/kind-$i.webp"; done); before $f; tools/site-kinds.sh $k; after $f ;;
  queen)
    before site/img/home.webp; tools/blood build seq_demo.main --release -o build/seq_demo >&2
    BONES_HEADLESS=1 BONES_SIZE=1280x720 BONES_FPS=30 BONES_SUB=8 BONES_VIDEO="$w/home.avi" build/seq_demo >&2
    ffmpeg -nostdin -v error -y -i "$w/home.avi" -c:v libx264 -profile:v high -preset slow -crf 25 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart -map_metadata -1 site/reel/home.mp4
    ffmpeg -nostdin -v error -y -ss 15 -i "$w/home.avi" -frames:v 1 "$w/home.png"; picture "$w/home.png" 1280 site/img/home.webp; after site/img/home.webp; rm -f "$w/home.avi" ;;
  fall)
    before site/img/fall.webp; tools/blood build anim_demo.main --release -o build/anim_demo >&2; rm -rf "$w/fall"; mkdir "$w/fall"
    SCENE=ragdoll BONES_HEADLESS=1 BONES_SIZE=1280x720 BONES_FRAMES=720 BONES_FILM="$w/fall" build/anim_demo >&2
    ffmpeg -nostdin -v error -y -framerate 30 -start_number 31 -i "$w/fall/%d.png" -frames:v 330 -c:v libx264 -profile:v high -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -map_metadata -1 site/reel/fall.mp4
    picture "$w/fall/110.png" 1280 site/img/fall.webp; after site/img/fall.webp; rm -rf "$w/fall" ;;
  crowd)
    before site/img/crowd.webp; tools/blood build anim_demo.main --release -o build/anim_demo >&2
    SCENE=crowd BONES_HEADLESS=1 BONES_SIZE=1920x1080 BONES_FRAMES=240 BONES_SHOT="$w/crowd.png" build/anim_demo >&2; picture "$w/crowd.png" 1400 site/img/crowd.webp; after site/img/crowd.webp ;;
  looks)
    before site/img/looks.webp; rm -rf "$w/looks"; mkdir "$w/looks"; i=
    awk -v d="$w/looks" '/^### .*look /{split($0,a,"look "); sub(/`.*/,"",a[2]); f=d "/" a[2] ".txt"} /^```recipe/{on=f!="";next} /^```/{if(on)f="";on=0} on{print >f}' docs/CHARACTERS.md
    for l in facet painted real; do tools/bones character sheet "$w/looks/$l.txt" --view portrait --out "$w/looks/$l.png" >&2; i="$i -i $w/looks/$l.png"; done
    # Sheets are 640 x 760, with a name in the corner.
    ffmpeg -nostdin -v error -y $i -filter_complex '[0]crop=426:720:107:30[a];[1]crop=426:720:107:30[b];[2]crop=428:720:106:30[c];[a][b][c]hstack=3' -frames:v 1 "$w/looks/all.png"
    picture "$w/looks/all.png" 1280 site/img/looks.webp; after site/img/looks.webp ;;
  market)
    f=${FILMS:-build/trailer/shots}; [ -f "$f/market_lit.mkv" ] && [ -f "$f/market_up.mkv" ] || { echo "market: left as it is, no market_lit.mkv and market_up.mkv in $f"; continue; }
    before site/img/market.webp site/img/use-many.webp
    # The second shot goes on where the first one stands at 4.8 s.
    for crf in 27 29 31 33 35; do
      ffmpeg -nostdin -v error -y -t 4.8 -i "$f/market_lit.mkv" -t 6 -i "$f/market_up.mkv" -filter_complex '[0][1]concat=n=2:v=1,fps=30,scale=1280:720:flags=lanczos,format=yuv420p' -an -c:v libx264 -profile:v high -preset slow -crf $crf -movflags +faststart -map_metadata -1 site/reel/market.mp4
      [ "$(wc -c < site/reel/market.mp4)" -gt 3600000 ] || break
    done; echo "site/reel/market.mp4 ($(($(wc -c < site/reel/market.mp4) / 1000)) KB, crf $crf)"
    ffmpeg -nostdin -v error -y -ss 2.6 -i "$f/market_up.mkv" -frames:v 1 "$w/market.png"; picture "$w/market.png" 1600 site/img/market.webp
    tools/site-loop.sh many "$f/market_up.mkv@1.4+3.1:0.4" "$f/market_lit.mkv@1.6+2.4:0.6"; after site/img/market.webp site/img/use-many.webp ;;
  pages)
    # PICTURE WIDTH OUT: a page has its own size of some stills. A game that is not here is left out.
    while read -r from width to; do [ -f "$from" ] || continue; before "$to"; ffmpeg -nostdin -v error -y -i "$from" -frames:v 1 "$w/page.png"; picture "$w/page.png" "$width" "$to"; after "$to"; done <<'PAGES'
games/show_cast/still.webp 1400 site/img/cast.webp
games/starter/still.webp 960 site/img/starter.webp
games/start_world/still.webp 960 site/img/kind-world.webp
games/lakeside/eel.webp 960 site/img/organs.webp
PAGES
    node tools/site-pictures.mjs ;;
  *) case " $scenes " in *" $n "*) only= ;; *) case " $stills " in *" $n "*) only=--still ;; *) echo "no such name: $n" >&2; exit 1 ;; esac ;; esac
    before "games/$n/still.webp"; tools/film-demo.sh $only "$n"; after "games/$n/still.webp" ;;
esac; done
