#!/bin/bash
# tools/trailer.sh [film] [score] [cut] [web]: makes the trailer from source; without a word, all four.
#   KIND=4k makes it in 3840x2160 with 10 bits (tools/film.sh 4k): the master in H.265, and a copy in H.264 to upload.
#   film   every picture of games/trailer/cut.txt that is not in build/trailer/shots (build/trailer/4k) yet (delete one to film it again)
#   score  music and sound, from games/trailer_score
#   cut    build/trailer/bones-trailer.mp4; a missing picture is taken from drafts
#   web    from that film: a smaller one and a poster for the site, in site/video, and a contact sheet
set -eu
cd "$(dirname "$0")/.."; o=build/trailer web=site/video; list=games/trailer/cut.txt; KIND=${KIND:-shots}; mkdir -p $o/$KIND; does="${*:-film score cut web}"
BEAT=18 FPS=30 W=1920 H=1080 deep=yuv420p mode=
[ "$KIND" = 4k ] && W=3840 H=2160 deep=yuv420p10le mode=4k
tag="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv"
name=$o/bones-trailer; [ $KIND = 4k ] && name=$o/bones-trailer-4k
if [[ " $does " == *" film "* ]]; then
  want=$(awk '$1 == "shot" && $3 != "black" { print $3 } $1 == "card" { print $3 }' $list | sed 's/^twins$/twin0 twin1/' | tr '\n' ' ')
  for s in $want; do [ -f "$o/$KIND/$s.mkv" ] || tools/film.sh $mode "$s"; done
  if [ ! -f $o/$KIND/split.web.mkv ]; then tools/build-web.sh "$(sed -n 's/^game //p' games/trailer/shots/split.shot)"; node tools/film-web.mjs $mode split; fi
fi
if [[ " $does " == *" score "* ]]; then tools/blood build score.main -o build/score; ./build/score; fi
if [[ " $does " == *" cut "* ]]; then
  file() { for d in $KIND shots drafts; do if [ -f "$o/$d/$1.mkv" ]; then [ $d = $KIND ] || echo "$d: $1" >&2; echo "$o/$d/$1.mkv"; return; fi; done; echo "missing: $1" >&2; exit 1; }
  over=yuv420; [ $KIND = 4k ] && over=yuv420p10
  in=() g="" names="" at=0 n=0 k=0
  add() { in+=(-i "$(file "$1")"); k=$((${#in[@]} / 2 - 1)); }
  even="fps=$FPS,scale=$W:$H:flags=lanczos,setsar=1,format=$deep"
  while read -r word a b c; do case "$word" in
    shot)
      len=$((a * BEAT)) skip=${c:-0}; take="trim=start_frame=$skip:end_frame=$((skip + len)),setpts=PTS-STARTPTS"
      case "$b" in
        black) g+="color=black:s=${W}x$H:r=$FPS,format=$deep,trim=end_frame=$len[v$n];" ;;
        twins) add twin0; l=$k; add twin1; g+="[$l]$even,$take,crop=$((W / 2 - 1)):$H:$((W / 4)):0[l$n];[$k]$even,$take,crop=$((W / 2 - 1)):$H:$((W / 4 + 1)):0[r$n];[l$n][r$n]hstack,pad=$W:$H:0:0:black,setsar=1[v$n];" ;;
        split) add split; l=$k; add split.web; g+="[$l]$even,$take,crop=$((W / 2)):$H:0:0[l$n];[$k]$even,$take,crop=$((W / 2)):$H:$((W / 2)):0[r$n];[l$n][r$n]hstack,setsar=1[v$n];" ;;
        *) add "$b"; g+="[$k]$even,$take,tpad=stop_mode=clone:stop=$len,trim=end_frame=$len[v$n];" ;;
      esac
      names+="[v$n]"; n=$((n + 1)); at=$((at + len)) ;;
  esac; done < $list
  # Words are filmed white on black: that brightness is their alpha, over a soft shadow of itself. One track holds them all.
  words="" n_words=0 now=0
  gap() { [ "$1" -gt 0 ] || return 0; g+="color=black:s=${W}x$H:r=$FPS,format=gray,trim=end_frame=$1[c$n_words];"; words+="[c$n_words]"; n_words=$((n_words + 1)); }
  while read -r word a b; do
    [ "$word" = card ] || continue
    add "$b"; gap $((a * BEAT - now)); len=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$(file "$b")")
    g+="[$k]$even,format=gray,trim=end_frame=$len,setpts=PTS-STARTPTS[c$n_words];"; words+="[c$n_words]"; n_words=$((n_words + 1)); now=$((a * BEAT + len))
  done < $list
  gap $((at - now))
  g+="${names}concat=n=$n:v=1[film];${words}concat=n=$n_words:v=1,split[m][s];[s]gblur=$((H / 90)),lut=y='min(val*1.6,205)'[shade];color=black:s=${W}x$H:r=$FPS[k];color=white:s=${W}x$H:r=$FPS[w];"
  g+="[k][shade]alphamerge[under];[w][m]alphamerge[over];[film][under]overlay=format=$over:shortest=1[dim];[dim][over]overlay=format=$over:shortest=1,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
  while read -r word a b c; do [ "$word" != fade ] || g+=",fade=$a:s=$((b * BEAT)):n=$((c * BEAT))"; done < $list
  long=$(awk "BEGIN { print $at / $FPS }"); echo "$at frames, $long s"
  as="-c:v libx264 -preset ${PRESET:-slow} -crf 15 -profile:v high -pix_fmt yuv420p"
  [ $KIND = 4k ] && as="-c:v libx265 -preset ${PRESET:-medium} -x265-params log-level=error -b:v 85M -maxrate 110M -bufsize 170M -pix_fmt yuv420p10le -tag:v hvc1"
  ffmpeg -v error -y "${in[@]}" -i $o/score.wav -filter_complex "$g[out]" -map "[out]" -map $((${#in[@]} / 2)):a -t "$long" $as $tag -c:a aac -b:a 320k -movflags +faststart $name.mp4
  if [ $KIND = 4k ]; then ffmpeg -v error -y -i $name.mp4 -c:v libx264 -preset "${PRESET:-medium}" -crf 17 -maxrate 90M -bufsize 180M -profile:v high -pix_fmt yuv420p $tag -c:a copy -movflags +faststart $name-upload.mp4; fi
fi
if [[ " $does " == *" web "* ]]; then
  # Made aside and then moved: a copy of this folder to another machine may clear site/video meanwhile.
  for pass in 1 2; do
    ffmpeg -v error -y -i $name.mp4 -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset "${PRESET:-veryslow}" -b:v 1230k -maxrate 3000k -bufsize 6000k -pass $pass -passlogfile $o/pass -profile:v high -pix_fmt yuv420p $tag \
      $([ $pass = 1 ] && echo "-an -f null /dev/null" || echo "-af volume=-0.6dB -c:a aac -b:a 128k -movflags +faststart $o/web.mp4")
  done
  rm -f $o/pass-*
  ffmpeg -v error -y -ss "$(awk "BEGIN { print ${POSTER:-216} * $BEAT / $FPS }")" -i $name.mp4 -vf scale=1920:1080:flags=lanczos,format=yuvj420p -frames:v 1 -q:v 3 $o/web.jpg
  ffmpeg -v error -y -i $name.mp4 -vf "fps=1,scale=320:-2,tile=12x12:padding=3" -frames:v 1 $name-sheet.png
  mkdir -p $web; mv $o/web.mp4 $web/trailer.mp4; mv $o/web.jpg $web/trailer.jpg
  ls -l $name* $web/*
fi
