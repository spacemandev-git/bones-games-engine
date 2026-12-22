#!/bin/sh
# tools/worktree.sh NAME: makes ../bones-worktrees/NAME on a new branch NAME, ready to build (native libraries, node tools, packages).
set -eu
cd "$(dirname "$0")/.."; w="$(cd .. && pwd)/bones-worktrees/$1"; mkdir -p "$(dirname "$w")"
git worktree add -q -b "$1" "$w" "${2:-main}"
c="cp -R"; [ "$(uname)" = Darwin ] && c="cp -Rc"
$c engine/rhi/third_party "$w/engine/rhi/third_party"; $c node_modules "$w/node_modules"
mkdir -p "$w/.blood"; $c .blood/pkgs "$w/.blood/pkgs"; echo "$w"
