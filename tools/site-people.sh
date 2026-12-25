#!/bin/sh
# tools/site-people.sh [NAME…]: takes every picture and film of the web site again in which people are near, after their looks or moves
# have changed. Without a name all of them, one after the other (a quarter of an hour, one graphics card). The names:
#   scenes  the demos of the gallery with people in them, and the still of the starter, which the page shows: site/film/NAME.txt says which
#           moment (tools/film-demo.sh). Or one of them, such as show_isle
#   kinds   the starter games with somebody in them (tools/site-kinds.sh)
#   looks   three faces, flat, painted and real, by the three example recipes of docs/CHARACTERS.md
#   pages   what is cut from the pictures above, and the small copies for phones
# Old and new stand side by side in build/site-people/NAME.webp: look at each, for a changed walk can need another moment.
# Films of games that are only in v0.4.0 (the cast, the queen, the fall, the crowds) stay as they are: that version's copy of this file makes them.
# Not in it: the layers and the worlds of "Worlds to learn from", and the graft; each is one recording of its own.
set -eu
cd "$(dirname "$0")/.."; for t in ffmpeg cwebp; do command -v $t >/dev/null || { echo "$t is missing" >&2; exit 1; }; done
w=$PWD/build/site-people; mkdir -p "$w"; [ $# != 0 ] || set -- scenes kinds looks pages
scenes="show_isle show_worlds show_players"; stills="starter"
# before FILE… keeps the old pictures; after FILE… puts them beside the new ones.
before() { for p in "$@"; do [ ! -f "$p" ] || cp "$p" "$w/$(echo "$p" | tr / _)"; done; }
after() { for p in "$@"; do o="$w/$(echo "$p" | tr / _)"; [ ! -f "$o" ] || { ffmpeg -nostdin -v error -y -i "$o" -i "$p" -filter_complex '[0]scale=960:540[a];[1]scale=960:540[b];[a][b]hstack' -frames:v 1 "$w/pair.png"; cwebp -quiet -q 80 "$w/pair.png" -o "$o"; echo "look at $o"; }; done; }
picture() { cwebp -quiet -q 76 -resize "$2" 0 "$1" -o "$3"; }  # PNG WIDTH OUT
for n in "$@"; do case $n in
  scenes) "$0" $scenes $stills ;;
  kinds) k="third side top click coop split"; f=$(for i in $k; do echo "site/img/kind-$i.webp"; done); before $f; tools/site-kinds.sh $k; after $f ;;
  looks)
    before site/img/looks.webp; rm -rf "$w/looks"; mkdir "$w/looks"; i=
    awk -v d="$w/looks" '/^### .*look /{split($0,a,"look "); sub(/`.*/,"",a[2]); f=d "/" a[2] ".txt"} /^```recipe/{on=f!="";next} /^```/{if(on)f="";on=0} on{print >f}' docs/CHARACTERS.md
    for l in facet painted real; do tools/bones character sheet "$w/looks/$l.txt" --view portrait --out "$w/looks/$l.png" >&2; i="$i -i $w/looks/$l.png"; done
    # Sheets are 640 x 760, with a name in the corner.
    ffmpeg -nostdin -v error -y $i -filter_complex '[0]crop=426:720:107:30[a];[1]crop=426:720:107:30[b];[2]crop=428:720:106:30[c];[a][b][c]hstack=3' -frames:v 1 "$w/looks/all.png"
    picture "$w/looks/all.png" 1280 site/img/looks.webp; after site/img/looks.webp ;;
  pages)
    # PICTURE WIDTH OUT: a page has its own size of some stills.
    while read -r from width to; do before "$to"; ffmpeg -nostdin -v error -y -i "$from" -frames:v 1 "$w/page.png"; picture "$w/page.png" "$width" "$to"; after "$to"; done <<'PAGES'
games/starter/still.webp 960 site/img/starter.webp
games/start_world/still.webp 960 site/img/kind-world.webp
games/lakeside/eel.webp 960 site/img/organs.webp
PAGES
    node tools/site-pictures.mjs ;;
  *) case " $scenes " in *" $n "*) only= ;; *) case " $stills " in *" $n "*) only=--still ;; *) echo "no such name: $n" >&2; exit 1 ;; esac ;; esac
    before "games/$n/still.webp"; tools/film-demo.sh $only "$n"; after "games/$n/still.webp" ;;
esac; done
