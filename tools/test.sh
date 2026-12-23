#!/bin/sh
# tools/test.sh [NAME…] [--changed]: every test to run before a commit, side by side. Failures with their message, then one line. See tools/test.mjs.
exec node "$(dirname "$0")/test.mjs" "$@"
