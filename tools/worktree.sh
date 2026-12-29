#!/bin/sh
# tools/worktree.sh NAME [FROM]: makes ../bones-worktrees/NAME on a new branch NAME from FROM (main), ready to build: native libraries, node tools, packages. It takes a second once this machine has fetched them.
# tools/worktree.sh --remove NAME: takes it away again with its branch, its builds and the stores of the compiler, but only when nothing would be lost: what is not committed, and commits that are neither in main nor on a remote, are told and stay.
# On Windows the same, in the Git Bash that comes with Git for Windows: sh tools/worktree.sh NAME.
# For a game of your own you need none: it may lie in any folder, beside one engine (tools/bones new).
set -eu
case "${1:-}" in "" | -h | --help) sed -n '2,5s/^# //p' "$0"; exit 2 ;; esac
cd "$(dirname "$0")/.."; up=$(cd .. && pwd); case $up in */bones-worktrees | */bones-worktrees/*) up=${up%%/bones-worktrees*}/bones-worktrees ;; *) up=$up/bones-worktrees ;; esac  # also from a worktree
if [ "$1" = --remove ]; then
  n=${2:?usage: tools/worktree.sh --remove NAME}; w=$up/$n
  [ -f "$w/.git" ] || { echo "there is no worktree $w. There are:" >&2; git worktree list >&2; exit 1; }
  case "$(pwd)/" in "$w"/*) echo "stand in another checkout to remove this one" >&2; exit 1 ;; esac
  lost=$(git -C "$w" status --porcelain --ignored | grep -vE '^!! (.*/)?(build|node_modules|third_party|target|\.blood|\.work|__pycache__)/$' || :); [ -z "$lost" ] || { echo "not removed: $w holds what is not committed:" >&2; echo "$lost" >&2; exit 1; }
  lost=$(git -C "$w" log --format='%h %s' HEAD --not --remotes main --); [ -z "$lost" ] || { echo "not removed: these commits of $n are neither in main nor on a remote:" >&2; echo "$lost" >&2; echo "push them, or merge them into main" >&2; exit 1; }
  real=$(cd "$w" && pwd -P); b=$(git -C "$w" branch --show-current); git worktree remove --force "$w"; [ -z "$b" ] || [ "$b" = main ] || git branch -q -D "$b"
  d=$(dirname "$w"); while [ "$d" != "$up" ] && rmdir "$d" 2>/dev/null; do d=$(dirname "$d"); done
  # The compiler keeps a store for each folder it worked in, 1 to 5 GB.
  for o in "${BLOOD_CACHE_DIR:-$HOME/.cache/blood}"/v1/ws/*/origin; do ! grep -qsF -e "\"physical_path\":\"$real\"" -e "\"physical_path\":\"$real/" "$o" || rm -rf "${o%/origin}"; done
  echo "removed $w"; exit
fi
w="$up/$1"; mkdir -p "$(dirname "$w")"
git worktree add -q -b "$1" "$w" "${2:-main}"
cd "$w"; sh tools/fetch-native.sh >&2; npm ci --ignore-scripts --prefer-offline --no-audit --no-fund --silent >&2; tools/blood pkg fetch >&2
echo "$w"
