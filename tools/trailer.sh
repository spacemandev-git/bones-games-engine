#!/bin/bash
# tools/trailer.sh [film] [score] [cut]: makes the trailer from source; without a word, all three.
#   film   every picture of games/trailer/cut.txt that is not in build/trailer/shots yet (delete one to film it again)
#   score  music and sound, from games/trailer_score
#   cut    build/trailer/bones-trailer.mp4, a contact sheet, and for the site a smaller film and a poster in site/video; a missing picture is taken from drafts
set -eu
cd "$(dirname "$0")/.."; o=build/trailer web=site/video; list=games/trailer/cut.txt; mkdir -p $o/shots $web; does="${*:-film score cut}"
BEAT=18 FPS=30
if [[ " $does " == *" film "* ]]; then
  want=$(awk '$1 == "shot" && $3 != "black" { print $3 } $1 == "card" { print $3 }' $list | sed 's/^twins$/twin0 twin1/' | tr '\n' ' ')
  for s in $want; do [ -f "$o/shots/$s.mkv" ] || tools/film.sh "$s"; done
  if [ ! -f $o/shots/split.web.mkv ]; then tools/build-web.sh "$(sed -n 's/^game //p' games/trailer/shots/split.shot)"; node tools/film-web.mjs split; fi
fi
if [[ " $does " == *" score "* ]]; then tools/blood build score.main -o build/score; ./build/score; fi
if [[ " $does " == *" cut "* ]]; then
  file() { if [ -f "$o/shots/$1.mkv" ]; then echo "$o/shots/$1.mkv"; elif [ -f "$o/drafts/$1.mkv" ]; then echo "draft: $1" >&2; echo "$o/drafts/$1.mkv"; else echo "missing: $1" >&2; exit 1; fi; }
  in=() g="" names="" at=0 n=0 k=0
  add() { in+=(-i "$(file "$1")"); k=$((${#in[@]} / 2 - 1)); }
  even="fps=$FPS,scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p"
  while read -r word a b c; do case "$word" in
    shot)
      len=$((a * BEAT)) skip=${c:-0}; take="trim=start_frame=$skip:end_frame=$((skip + len)),setpts=PTS-STARTPTS"
      case "$b" in
        black) g+="color=black:s=1920x1080:r=$FPS,format=yuv420p,trim=end_frame=$len[v$n];" ;;
        twins) add twin0; l=$k; add twin1; g+="[$l]$even,$take,crop=959:1080:480:0[l$n];[$k]$even,$take,crop=959:1080:481:0[r$n];[l$n][r$n]hstack,pad=1920:1080:0:0:black,setsar=1[v$n];" ;;
        split) add split; l=$k; add split.web; g+="[$l]$even,$take,crop=960:1080:0:0[l$n];[$k]$even,$take,crop=960:1080:960:0[r$n];[l$n][r$n]hstack,setsar=1[v$n];" ;;
        *) add "$b"; g+="[$k]$even,$take,tpad=stop_mode=clone:stop=$len,trim=end_frame=$len[v$n];" ;;
      esac
      names+="[v$n]"; n=$((n + 1)); at=$((at + len)) ;;
  esac; done < $list
  # Words are filmed white on black: that brightness is their alpha, over a soft shadow of itself. One track holds them all.
  words="" n_words=0 now=0
  gap() { [ "$1" -gt 0 ] || return 0; g+="color=black:s=1920x1080:r=$FPS,format=gray,trim=end_frame=$1[c$n_words];"; words+="[c$n_words]"; n_words=$((n_words + 1)); }
  while read -r word a b; do
    [ "$word" = card ] || continue
    add "$b"; gap $((a * BEAT - now)); len=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$(file "$b")")
    g+="[$k]$even,format=gray,trim=end_frame=$len,setpts=PTS-STARTPTS[c$n_words];"; words+="[c$n_words]"; n_words=$((n_words + 1)); now=$((a * BEAT + len))
  done < $list
  gap $((at - now))
  g+="${names}concat=n=$n:v=1[film];${words}concat=n=$n_words:v=1,split[m][s];[s]gblur=12,lut=y='min(val*1.6,205)'[shade];color=black:s=1920x1080:r=$FPS[k];color=white:s=1920x1080:r=$FPS[w];"
  g+="[k][shade]alphamerge[under];[w][m]alphamerge[over];[film][under]overlay=format=yuv420:shortest=1[dim];[dim][over]overlay=format=yuv420:shortest=1"
  while read -r word a b c; do [ "$word" != fade ] || g+=",fade=$a:s=$((b * BEAT)):n=$((c * BEAT))"; done < $list
  tag="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -pix_fmt yuv420p"
  long=$(awk "BEGIN { print $at / $FPS }"); echo "$at frames, $long s"
  sound="$o/score.wav"
  ffmpeg -v error -y "${in[@]}" -i $sound -filter_complex "$g[out]" -map "[out]" -map $((${#in[@]} / 2)):a -t "$long" \
    -c:v libx264 -preset "${PRESET:-slow}" -crf 15 -profile:v high $tag -c:a aac -b:a 320k -movflags +faststart $o/bones-trailer.mp4
  for pass in 1 2; do
    ffmpeg -v error -y -i $o/bones-trailer.mp4 -c:v libx264 -preset "${PRESET:-veryslow}" -b:v 1230k -maxrate 3000k -bufsize 6000k -pass $pass -passlogfile $o/pass -profile:v high $tag \
      $([ $pass = 1 ] && echo "-an -f null /dev/null" || echo "-af volume=-0.6dB -c:a aac -b:a 128k -movflags +faststart $web/trailer.mp4")
  done
  rm -f $o/pass-*
  ffmpeg -v error -y -ss "$(awk "BEGIN { print ${POSTER:-216} * $BEAT / $FPS }")" -i $o/bones-trailer.mp4 -frames:v 1 -q:v 3 $web/trailer.jpg
  ffmpeg -v error -y -i $o/bones-trailer.mp4 -vf "fps=1,scale=320:-2,tile=12x12:padding=3" -frames:v 1 $o/bones-trailer-sheet.png
  ls -l $o/bones-trailer* $web/*
fi
