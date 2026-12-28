#!/bin/bash
taskset -acp 8-23 $$ >/dev/null; renice -n 10 -p $$ >/dev/null
cd $FXJ/fx-judge || exit 1; mkdir -p build/games
g() { local name=$1 game=$2 times=$3 play=$4; shift 4; [ -e build/games/$name.png ] && return
  tools/bones sheet $game --times "$times" --size 960x540 --play "$play" "$@" --out build/games/$name.png 2>&1 | tail -3 | cut -c1-300; }
T=1.5,1.6,1.7,1.8,1.9,2.0,2.1,2.2,2.4
case $1 in 1) g third-land start_third $T "wait 1s, Space"
;; 2) g side-land start_side $T "wait 1s, Space"
;; 3) g top-strike start_top 2.7,3.0,3.3,3.6,3.9,4.2,4.5,4.8,5.1 "wait 2.5s, 9x(press Space, wait 0.3s)"
;; 4) g click-court start_click 1,2,3,3.1,3.2,3.4,3.7,4,5 "wait 3s, Space, wait 0.5s, Space"
;; 5) g first-walk start_first 1,2,3,4,5,6,7,8,9 "hold W 3s, E, hold W 3s, E"
;; 6) g party-dash start_party 1,1.5,2,2.2,2.4,2.6,3,3.5,4 "hold W 2s, Space, hold D 1s, Space"
;; 7) g lake-touch lakeside 1,2,3,3.2,3.4,3.6,4,5,6 "hold W 3s, E, hold W 1s, E"
;; 8) g coop-dash start_coop 1,1.5,2,2.2,2.4,2.6,3,3.5,4 "hold W 2s, Space, hold D 1s, Space"
;; esac
