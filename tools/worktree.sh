#!/bin/sh
# tools/worktree.sh NAME: makes ../bones-worktrees/NAME on a new branch NAME, ready to build (native libraries, node tools, packages).
set -eu
cd "$(dirname "$0")/.."; up=$(cd .. && pwd); case $up in */bones-worktrees) ;; *) up=$up/bones-worktrees ;; esac; w="$up/$1"  # also from a worktree
mkdir -p "$(dirname "$w")"
git worktree add -q -b "$1" "$w" "${2:-main}"
c="cp -R"; [ "$(uname)" = Darwin ] && c="cp -Rc"
for p in plat rhi; do $c "engine/$p/third_party" "$w/engine/$p/third_party"; done; $c node_modules "$w/node_modules"
mkdir -p "$w/.blood"; $c .blood/pkgs "$w/.blood/pkgs"; echo "$w"
