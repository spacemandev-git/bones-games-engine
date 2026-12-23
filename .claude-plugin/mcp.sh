#!/bin/sh
# Starts the MCP server of the Bones checkout you are working in. The plugin's own copy is not used: it has no native
# libraries, and games made there would be lost with the next update.
# Looks in the project folder and its parents, in a folder "bones" beside your files, then in BONES_HOME.
start=${CLAUDE_PROJECT_DIR:-$PWD}; d=$start
while :; do
  [ -x "$d/tools/bones" ] && [ -d "$d/engine/gfx" ] && exec "$d/tools/bones" mcp
  [ "$d" = / ] && break; d=$(dirname "$d")
done
for d in "$start/bones" "${BONES_HOME:-}"; do [ -n "$d" ] && [ -x "$d/tools/bones" ] && exec "$d/tools/bones" mcp; done
echo "bones: no engine checkout in or above $start. Open the checkout, or set BONES_HOME to it, and reconnect." >&2; exit 1
