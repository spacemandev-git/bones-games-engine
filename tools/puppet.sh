#!/bin/sh
# tools/puppet.sh VERB …: looks at and checks figures of bones for 2D games. See engine/puppet/README.md.
set -eu
cd "$(dirname "$0")/.."; mkdir -p build
if [ -z "${BONES_TOOLS_READY:-}" ] || [ ! -x build/puppet_tool ]; then
  log=build/puppet_tool.$$.log
  if tools/blood build puppet_tool.main -o build/puppet_tool >"$log" 2>&1; then cat "$log" >&2; rm -f "$log"
  else
    # One game that cannot be read stops every build. The tool from before does its work all the same.
    if [ -x build/puppet_tool ]; then echo "note: the workspace does not build now, so this is the tool from its last build. $(grep -m1 -E 'error|rejected' "$log" || true)" >&2; rm -f "$log"
    else cat "$log" >&2; rm -f "$log"; echo "the tool for figures cannot be built until the error above is mended; it need not be in your figure" >&2; exit 1; fi
  fi
fi
exec build/puppet_tool "$@"
