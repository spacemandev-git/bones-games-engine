#!/bin/bash
# tools/check-all.sh [native|web] [GAME…]: builds and pictures every demo; one line each, pictures in build/all. Exit 1 if any failed.
# The show_* demos have a loading screen, so their picture is taken late (frame 400); FRAMES= says otherwise.
# In the browser only with what WebGPU promises everywhere, such as 16 sampled textures per stage; QUERY= asks for all the GPU has.
# Each demo begins without saves, in a folder of its own.
# JOBS=n demos side by side (one for every six cores, at most four), each with its own store, so that builds do not cancel each other.
cd "$(dirname "$0")/.." || exit 1; mkdir -p build/all; kind=${1:-native}; shift
# A demo is a package with a window that is called like its folder. Two need more than a window:
# graft_lab a file to run, realm_visitor a server and its key.
games=("$@"); [ $# -eq 0 ] && games=($(grep -l 'bones_start' games/*/package.blood | xargs -n1 dirname | xargs -n1 basename | grep -vxE 'graft_lab|realm_visitor' | while read -r g; do grep -q "entry: \"$g.main\"" "games/$g/package.blood" && echo "$g"; done))
jobs=${JOBS:-$(($(getconf _NPROCESSORS_ONLN) / 6))}; [ "$jobs" -gt 4 ] && [ -z "$JOBS" ] && jobs=4; [ "$jobs" -lt 1 ] && jobs=1
claim=$(mktemp -d); trap 'rm -rf "$claim"' EXIT; trap 'kill $(jobs -p) 2>/dev/null; exit 130' INT TERM
one() {
  local g=$1 log r late; case $g in show_*) late=400 ;; *) late= ;; esac
  local -x BONES_SAVE="$claim/saves/$g"  # empty and gone at the end: never the saves of whoever plays here
  if [ "$kind" = web ]; then log=$(tools/build-web.sh "$g" 2>&1 && node tools/web-shot.mjs "$g" "build/all/$g-web.png" "${FRAMES:-${late:-30}}" "${QUERY-BONES_GPU=low}" 2>&1); r=$?
  else log=$(tools/shot.sh "$g" "build/all/$g.png" "${FRAMES:-${late:-60}}" "${SIZE:-1280x720}" 2>&1); r=$?; echo "$log" | grep -qiE 'validation error|gpu error' && r=1; fi
  if [ $r -eq 0 ]; then echo "ok   $kind $g"; else touch "$claim/failed"; printf '%s\n' "FAIL $kind $g" "$(echo "$log" | tail -8 | cut -c1-400)"; fi
}
# Whoever makes the file of a demo builds it. Not mkdir: that of Ubuntu 26.04 lets several through at once.
for i in $(seq "$jobs"); do
  (export BONES_STORE="all-$i"; for g in "${games[@]}"; do (set -C; : > "$claim/$g") 2>/dev/null && one "$g"; done) &
done; wait; [ ! -e "$claim/failed" ]
