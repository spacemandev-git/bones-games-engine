#!/bin/bash
# games/cast_break/shot.sh OUT.png [NAME=VALUE…]: one picture of `cast_break`, e.g. WHO=ranger POSE=elbows JOINT=fore_l WIDE=0.6 TURN=30.
cd "$(dirname "$0")/../.." || exit 1; o=$1; shift
env BONES_HEADLESS=1 BONES_FRAMES=${FRAMES:-12} BONES_SIZE=${SIZE:-640x640} BONES_SHOT="$o" "$@" nice build/cast_break 2>&1 | grep -v "TU: error" | head -5
