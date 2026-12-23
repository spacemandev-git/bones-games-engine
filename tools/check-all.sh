#!/bin/bash
# tools/check-all.sh [native|web] [GAME…]: builds and pictures every demo; one line each, pictures in build/all. Exit 1 if any failed.
# The show_* demos have a loading screen, so their picture is taken late (frame 400); FRAMES= says otherwise.
# In the browser only with what WebGPU promises everywhere, such as 16 sampled textures per stage; QUERY= asks for all the GPU has.
cd "$(dirname "$0")/.." || exit 1; mkdir -p build/all; kind=${1:-native}; shift
games=("$@"); [ $# -eq 0 ] && games=($(grep -l 'bones_start' games/*/package.blood | xargs -n1 dirname | xargs -n1 basename)); bad=0
for g in "${games[@]}"; do case $g in show_*) late=400 ;; *) late= ;; esac
  if [ "$kind" = web ]; then log=$(tools/build-web.sh "$g" 2>&1 && node tools/web-shot.mjs "$g" "build/all/$g-web.png" "${FRAMES:-${late:-30}}" "${QUERY-BONES_GPU=low}" 2>&1); r=$?
  else log=$(tools/shot.sh "$g" "build/all/$g.png" "${FRAMES:-${late:-60}}" "${SIZE:-1280x720}" 2>&1); r=$?; echo "$log" | grep -qiE 'validation error|gpu error' && r=1; fi
  if [ $r -eq 0 ]; then echo "ok   $kind $g"; else echo "FAIL $kind $g"; echo "$log" | tail -8 | cut -c1-400; bad=1; fi
done; exit $bad
