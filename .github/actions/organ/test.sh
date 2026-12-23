#!/usr/bin/env bash
# test.sh FOLDER NAME: adds the organ in FOLDER to the checkout this file lies in, with the organs it needs, then checks and tests it.
set -euo pipefail
cd "$(dirname "$0")/../../.."
from=$1 name=$2
[[ $name =~ ^[a-z][a-z0-9_]*$ ]] || { echo "\"$name\" is no name of an organ"; exit 1; }
# Those that come with the engine are tested as they were sent.
[ ! -e "organs/$name" ] || mv "organs/$name" "$(mktemp -d)"
look=$(tools/bones organ add "$from"); echo "$look"
# What it may touch is for whoever adds it to judge. Here it is only tested, on a machine that is thrown away.
allow=$(printf '%s\n' "$look" | sed -n 's/.* --allow "\([^"]*\)" --yes$/\1/p')
tools/bones organ add "$from" --yes --allow "$allow" | tail -4
[ -d "organs/$name" ] || { echo "the package calls itself something else than \"$name\""; exit 1; }
[ ! -d "organs/$name/demo" ] || tools/bones organ demo "$name" --fresh
tools/blood pkg fetch
tools/blood check
tools/blood test "organs/$name"
