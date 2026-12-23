#!/bin/bash
# tools/trailer.sh [film] [score] [cut] [small]: makes the trailer from source; without a word, all four.
#   KIND=2k makes it in 2560x1440 with 10 bits (tools/film.sh 2k), KIND=4k in 3840x2160: the master in H.265, and a copy in H.264 to upload.
#   CUT=next takes games/trailer/cut_next.txt instead of cut.txt; `node tools/trailer-list.mjs next` tells what makes each of its pictures, and what is missing.
#   film   every picture of the cut that is not in build/trailer/shots (build/trailer/2k, 4k) yet (delete one to film it again)
#   score  music and sound, from games/trailer_score
#   cut    build/trailer/bones-trailer.mp4; a missing picture is taken from another size
#          SLATES=1 puts its name on a grey card where a picture is missing altogether (needs ffmpeg with drawtext)
#   small  from that film: one in 1920x1080 to pass on, a poster and a contact sheet, all in build/trailer
set -eu
cd "$(dirname "$0")/.."; o=build/trailer; list=games/trailer/cut${CUT:+_$CUT}.txt; KIND=${KIND:-shots}; mkdir -p $o/$KIND; does="${*:-film score cut small}"
BEAT=36 FPS=60 W=1920 H=1080 deep=yuv420p mode=
big=; case "$KIND" in 2k) W=2560 H=1440 big=1 ;; 4k) W=3840 H=2160 big=1 ;; esac
[ -z "$big" ] || deep=yuv420p10le mode=$KIND
DIM='190*pow(clip((Y/H-0.58)/0.34,0,1),1.2)*clip(1.35-1.25*X/W,0,1)' # how dark the ground under words is
tag="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv"
name=$o/bones-trailer; [ -z "$big" ] || name=$o/bones-trailer-$KIND
if [[ " $does " == *" film "* ]]; then
  want=$(awk '$1 == "shot" && $3 != "black" { print $3 } $1 == "card" { print $3 } $1 == "mark" { print $4 } END { print "names'${CUT:+_$CUT}'" }' $list | sed 's/^twins$/coop0 coop1/; s/^same_world$/same_native/' | tr '\n' ' ')
  for s in $want; do
    if [ -f "$o/$KIND/$s.mkv" ] || { [ -n "$big" ] && [ -f "$o/4k/$s.mkv" ]; }; then continue; fi
    # Recorded worlds are made in 1080p or 2k.
    case $s in
      layers) tools/film-layers.sh $mode; continue ;;
      bench) echo "bench: tools/film-bench.sh $mode TABLE RUNS CHECKOUT" >&2; continue ;;
      variants|seeds|branches|wall) [ $KIND = shots ] && node tools/film-worlds.mjs draft $s || node tools/film-worlds.mjs $s; continue ;;
      same_native) [ -f $o/$KIND/same_web.web.mkv ] || { tools/build-web.sh trailer_games; mkdir -p build/web/trailer_games/games/trailer/records; cp -R games/start_world/assets/. build/web/trailer_games/; cp games/trailer/records/same_web build/web/trailer_games/games/trailer/records/; node tools/film-web.mjs $mode same_web; } ;;
    esac
    if [ -f "games/trailer/shots/$s.shot" ]; then tools/film.sh $mode "$s"; else echo "$s has no shot file: put it at $o/$KIND/$s.mkv yourself" >&2; fi
  done
  if [ ! -f $o/$KIND/split.web.mkv ]; then tools/build-web.sh "$(sed -n 's/^game //p' games/trailer/shots/split.shot)"; node tools/film-web.mjs $mode split; fi
fi
if [[ " $does " == *" score "* ]]; then tools/blood build score.main -o build/score; CUT=$list ./build/score; fi
if [[ " $does " == *" cut "* ]]; then
  file() { for d in $KIND 4k 2k shots drafts; do if [ -f "$o/$d/$1.mkv" ]; then [ $d = $KIND ] || echo "$d: $1" >&2; echo "$o/$d/$1.mkv"; return; fi; done
    [ -n "${SLATES:-}" ] || { echo "missing: $1" >&2; exit 1; }
    echo "slate: $1" >&2; mkdir -p $o/slates; local text=$1 long=12; case "$1" in card_*) text= long=1 ;; esac
    [ -f $o/slates/$1.mkv ] || ffmpeg -nostdin -v error -y -f lavfi -i "color=$([ $long = 1 ] && echo black || echo 0x1b1f26):s=${W}x$H:r=$FPS:d=$long" -vf "drawtext=text='$text':fontsize=h/14:fontcolor=0x8a94a6:x=(w-tw)/2:y=(h-th)/2" -c:v ffv1 $o/slates/$1.mkv
    echo $o/slates/$1.mkv; }
  over=yuv420; [ -z "$big" ] || over=yuv420p10
  in=() g="" names="" at=0 n=0 k=0
  add() { in+=(-i "$(file "$1")"); k=$((${#in[@]} / 2 - 1)); }
  even="fps=$FPS,scale=$W:$H:flags=lanczos,setsar=1,format=$deep"
  while read -r word a b c; do case "$word" in
    shot)
      len=$((a * BEAT)) skip=${c:-0}; take="trim=start_frame=$skip:end_frame=$((skip + len)),setpts=PTS-STARTPTS"
      case "$b" in
        black) g+="color=black:s=${W}x$H:r=$FPS,format=$deep,trim=end_frame=$len[v$n];" ;;
        twins) add coop0; l=$k; add coop1; g+="[$l]$even,$take,crop=$((W / 2)):$H:$((W / 4)):0[l$n];[$k]$even,$take,crop=$((W / 2)):$H:$((W / 4)):0[r$n];[l$n][r$n]hstack,setsar=1[v$n];" ;;
        split) add split; l=$k; add split.web; g+="[$l]$even,$take,crop=$((W / 2)):$H:0:0[l$n];[$k]$even,$take,crop=$((W / 2)):$H:$((W / 2)):0[r$n];[l$n][r$n]hstack,setsar=1[v$n];" ;;
        same_world) add same_native; l=$k; add same_web.web; g+="[$l]$even,$take,crop=$((W / 2)):$H:$((W / 4)):0[l$n];[$k]$even,$take,crop=$((W / 2)):$H:$((W / 4)):0[r$n];[l$n][r$n]hstack,setsar=1[v$n];" ;;
        *) add "$b"; g+="[$k]$even,$take,tpad=stop_mode=clone:stop=$len,trim=end_frame=$len[v$n];" ;;
      esac
      names+="[v$n]"; n=$((n + 1)); at=$((at + len)) ;;
  esac; done < $list
  # Words are filmed white on black (a `name` is one frame of `names`, or `names_next` for CUT=next, held): that brightness is their alpha, over a soft shadow of itself. One track holds them all.
  words="" n_words=0 now=0
  gap() { [ "$1" -gt 0 ] || return 0; g+="color=black:s=${W}x$H:r=$FPS,format=gray,trim=end_frame=$1[c$n_words];"; words+="[c$n_words]"; n_words=$((n_words + 1)); }
  add names${CUT:+_$CUT}; stills=$k i=0; g+="[$stills]$even,format=gray,split=$(grep -c '^name ' $list)$(grep '^name ' $list | awk '{ printf "[s%d]", NR - 1 }');"
  while read -r word a b c; do
    case "$word" in
      card) add "$b"; len=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$(file "$b")"); from="[$k]$even,format=gray,trim=end_frame=$len,setpts=PTS-STARTPTS" ;;
      name) len=$((b * BEAT)); from="[s$i]trim=start_frame=$i:end_frame=$((i + 1)),loop=-1:1:0,trim=end_frame=$len,setpts=N/$FPS/TB,fade=in:0:8,fade=out:$((len - 8)):8"; i=$((i + 1)) ;;
      *) continue ;;
    esac
    gap $((a * BEAT - now)); [ $((a * BEAT)) -ge $now ] || echo "words overlap at beat $a" >&2
    g+="$from[c$n_words];"; words+="[c$n_words]"; n_words=$((n_words + 1)); now=$((a * BEAT + len))
  done < $list
  gap $((at - now))
  g+="${names}concat=n=$n:v=1[film];${words}concat=n=$n_words:v=1,split[m][s];[s]gblur=$((H / 90)),lut=y='min(val*2.4,215)'[shade];color=black:s=${W}x$H:r=$FPS[k];color=white:s=${W}x$H:r=$FPS[w];"
  # `dim BEAT BEATS`: a soft dark ground in the lower left under the words.
  film=film
  while read -r word a b; do
    [ "$word" = dim ] || continue
    g+="color=black:s=${W}x$H:r=$FPS,format=yuva420p,trim=end_frame=1,geq=lum=16:cb=128:cr=128:a='$DIM',loop=-1:1:0,trim=end_frame=$((b * BEAT)),setpts=N/$FPS/TB,fade=in:0:24:alpha=1,fade=out:$((b * BEAT - 24)):24:alpha=1,setpts=PTS+$((a * BEAT))/$FPS/TB[dim$a];[$film][dim$a]overlay=format=$over:eof_action=pass[film$a];"; film=film$a
  done < $list
  # The mark of a section: its first frame, held, in the section's colour over a shadow of itself.
  while read -r word a b c d; do
    [ "$word" = mark ] || continue
    add "$c"; f=$((b * BEAT))
    g+="[$k]$even,format=gray,trim=end_frame=1,split[mm$a][ms$a];[ms$a]gblur=$((H / 120)),lut=y='min(val*3.4,225)'[mt$a];color=black:s=${W}x$H:r=$FPS,trim=end_frame=1[mk$a];color=$d:s=${W}x$H:r=$FPS,trim=end_frame=1[mw$a];[mk$a][mt$a]alphamerge[mu$a];[mw$a][mm$a]alphamerge[mo$a];"
    for q in u o; do g+="[m$q$a]format=yuva420p,loop=-1:1:0,trim=end_frame=$f,setpts=N/$FPS/TB,fade=in:0:20:alpha=1,fade=out:$((f - 12)):12:alpha=1,setpts=PTS+$((a * BEAT))/$FPS/TB[m$q${a}x];[$film][m$q${a}x]overlay=format=$over:eof_action=pass[m$a$q];"; film=m$a$q; done
  done < $list
  g+="[k][shade]alphamerge[under];[w][m]alphamerge[over];[$film][under]overlay=format=$over:shortest=1[dim];[dim][over]overlay=format=$over:shortest=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
  while read -r word a b c; do [ "$word" != fade ] || g+=",fade=$a:s=$((b * BEAT)):n=$((c * BEAT))"; done < $list
  long=$(awk "BEGIN { print $at / $FPS }"); echo "$at frames, $long s"
  as="-c:v libx264 -preset ${PRESET:-slow} -crf 15 -profile:v high -pix_fmt yuv420p"
  rate=120; [ $KIND = 4k ] || rate=70
  [ -z "$big" ] || as="-c:v libx265 -preset ${PRESET:-medium} -x265-params log-level=error -b:v ${rate}M -maxrate $((rate * 4 / 3))M -bufsize $((rate * 2))M -pix_fmt yuv420p10le -tag:v hvc1"
  ffmpeg -v error -y "${in[@]}" -i $o/score.wav -filter_complex "$g[out]" -map "[out]" -map $((${#in[@]} / 2)):a -t "$long" $as $tag -c:a aac -b:a 320k -movflags +faststart $name.mp4
  if [ -n "$big" ]; then ffmpeg -v error -y -i $name.mp4 -c:v libx264 -preset "${PRESET:-medium}" -crf 16 -maxrate $((rate - 10))M -bufsize $((rate * 2 - 20))M -profile:v high -pix_fmt yuv420p $tag -c:a copy -movflags +faststart $name-upload.mp4; fi
fi
if [[ " $does " == *" small "* ]]; then
  ffmpeg -v error -y -i $name.mp4 -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset "${PRESET:-slow}" -crf 18 -maxrate 24M -bufsize 48M -profile:v high -pix_fmt yuv420p $tag -c:a aac -b:a 192k -movflags +faststart $o/bones-trailer-small.mp4
  ffmpeg -v error -y -ss "$(awk "BEGIN { print ${POSTER:-216} * $BEAT / $FPS }")" -i $name.mp4 -vf scale=1920:1080:flags=lanczos,format=yuvj420p -frames:v 1 -q:v 3 $o/bones-trailer.jpg
  ffmpeg -v error -y -i $name.mp4 -vf "fps=1,scale=320:-2,tile=12x12:padding=3" -frames:v 1 $name-sheet.png
  ls -l $o/bones-trailer*
fi
