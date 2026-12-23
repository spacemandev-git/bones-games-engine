#!/bin/sh
# tools/graft.sh VERB …: makes, builds, checks, tests and packs grafts, which are mods for Bones games. See docs/GRAFTS.md.
set -eu
cd "$(dirname "$0")/.."; mkdir -p build
[ -n "${BONES_TOOLS_READY:-}" ] && [ -x build/graft_tool ] || tools/blood build graft_tool.main -o build/graft_tool >&2
exec build/graft_tool "$@"
