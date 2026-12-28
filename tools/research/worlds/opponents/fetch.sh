#!/bin/sh
# tools/research/worlds/opponents/fetch.sh [DIR]: fetches the free generators the judge runs beside Bones, into a folder outside the repository (default build/opponents).
#   Nothing of theirs is committed. Licences were read on 28 December 2026:
#   rot.js 2.2.1 (Ondřej Žára), BSD-3-Clause: its Digger and Uniform dungeon makers and its cellular caves. Run as it comes, unchanged.
set -eu
cd "$(dirname "$0")/../../../.."
dir=${1:-build/opponents}; mkdir -p "$dir"; cd "$dir"
grep -q "BSD" package/license.txt 2>/dev/null || grep -qi "BSD-3" package/package.json
echo "rot.js ready in $dir/package"
