#!/bin/sh
# All pictures of the critic, one after the other.
cd "$(dirname "$0")/../.."
P=build/uic/pics
shot() { # name game size extra...
  name=$1; game=$2; size=$3; shift 3
  tools/bones screenshot $game --size $size --out $P/$name.png "$@" 2>&1 | grep -E "notes|PROBLEM|rror" | sed "s|^|$name: |" >> build/uic/notes.txt
}
: > build/uic/notes.txt
for size in 1920x1080 1280x720 430x932 932x430; do
  shot hud_$size t_hud $size
  shot bag_$size t_bag $size
  shot shop_$size t_shop $size
  shot tree_$size t_tree $size
  shot bar_$size t_bar $size --play "press 2, wait 1s, down Q, wait 500ms"
  shot world_$size t_world $size --play "hold A 1.3s, hold W 1.6s, wait 300ms"
  shot talk_$size t_talk $size --env DONE=1
  shot talkready_$size t_talk $size --env DONE=1 --env READY=1
  shot lobby_$size t_lobby $size
  shot scores_$size t_lobby $size --env SCORES=1
  shot theme_$size t_theme $size
done
for g in bag shop tree talk lobby theme; do
  shot ${g}_pad t_$g 1280x720 --play "pad Down, wait 200ms, pad Down, wait 200ms, pad Right, wait 400ms" $( [ $g = talk ] && echo "--env DONE=1" )
done
shot talkready_pad t_talk 1280x720 --env DONE=1 --env READY=1 --play "pad Down, wait 200ms, pad Down, wait 400ms"
for g in hud bag shop tree bar world talk lobby theme; do
  extra=""; [ $g = talk ] && extra="--env DONE=1"
  shot ${g}_text150 t_$g 1280x720 --env TEXT=1 $extra
done
shot scores_text150 t_lobby 1280x720 --env TEXT=1 --env SCORES=1
shot talkready_text150 t_talk 1280x720 --env TEXT=1 --env DONE=1 --env READY=1
shot bag_tip t_bag 1280x720 --play "move 610 300, wait 1500ms"
shot bar_wheel t_bar 1280x720 --play "press 2, wait 1s, move 760 300, down Q, wait 500ms"
shot world_edge t_world 1280x720 --play "look left 120, wait 300ms"
T=build/uic/themes
for th in Midnight Parchment Redline Meadow Relay Lagoon Timber Brass Neon Chalk Blocks Comic Arcade Plain; do
  tools/bones run t_shop --size 1920x1080 --env THEME=$th >/dev/null 2>&1
  tools/bones time step 60 >/dev/null 2>&1
  tools/bones look --out $T/${th}_shop.png >/dev/null 2>&1
  for m in title pause settings over; do
    tools/bones call "menu $m" >/dev/null 2>&1
    tools/bones time step 50 >/dev/null 2>&1
    tools/bones look --out $T/${th}_$m.png >/dev/null 2>&1
  done
  tools/bones stop >/dev/null 2>&1
  tools/bones screenshot t_lobby --size 1920x1080 --env THEME=$th --out $T/${th}_lobby.png >/dev/null 2>&1
  tools/bones screenshot t_talk --size 1920x1080 --env THEME=$th --env DONE=1 --env READY=1 --out $T/${th}_dialogue.png >/dev/null 2>&1
  tools/bones screenshot t_hud --size 1920x1080 --env THEME=$th --out $T/${th}_hud.png >/dev/null 2>&1
done
echo done > build/uic/batch.done
