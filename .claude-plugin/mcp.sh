#!/bin/sh
# Starts the MCP server of the Bones checkout you are working in. The plugin's own copy is not used: it has no native
# libraries, and games made there would be lost with the next update.
# Only a checkout that belongs to you is started by itself, so that nobody can leave one in a shared folder above yours.
# Looks in the project folder and its parents, in a folder "bones" beside your files, then in BONES_HOME.
start=${CLAUDE_PROJECT_DIR:-$PWD}; d=$start
while :; do
  [ -x "$d/tools/bones" ] && [ -d "$d/engine/gfx" ] && [ -O "$d/tools/bones" ] && exec "$d/tools/bones" mcp
  [ "$d" = / ] && break; d=$(dirname "$d")
done
d=$start/bones; [ -x "$d/tools/bones" ] && [ -O "$d/tools/bones" ] && exec "$d/tools/bones" mcp
d=${BONES_HOME:-}; [ -n "$d" ] && [ -x "$d/tools/bones" ] && exec "$d/tools/bones" mcp
echo "bones: no engine checkout of yours in or above $start. Open the checkout, or set BONES_HOME to it, and reconnect." >&2; exit 1
