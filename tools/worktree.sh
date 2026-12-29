#!/bin/sh
# tools/worktree.sh NAME [FROM]: makes ../bones-worktrees/NAME on a new branch NAME from FROM (main), ready to build: native libraries, node tools, packages. It takes a second once this machine has fetched them.
set -eu
cd "$(dirname "$0")/.."; up=$(cd .. && pwd); case $up in */bones-worktrees) ;; *) up=$up/bones-worktrees ;; esac; w="$up/$1"  # also from a worktree
mkdir -p "$(dirname "$w")"
git worktree add -q -b "$1" "$w" "${2:-main}"
cd "$w"; sh tools/fetch-native.sh >&2; npm ci --ignore-scripts --prefer-offline --no-audit --no-fund --silent >&2; tools/blood pkg fetch >&2
echo "$w"
