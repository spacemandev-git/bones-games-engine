#!/bin/sh
# tools/puppet.sh VERB …: looks at and checks figures of bones for 2D games. See engine/puppet/README.md.
set -eu
cd "$(dirname "$0")/.."; mkdir -p build
[ -n "${BONES_TOOLS_READY:-}" ] && [ -x build/puppet_tool ] || tools/blood build puppet_tool.main -o build/puppet_tool >&2
exec build/puppet_tool "$@"
