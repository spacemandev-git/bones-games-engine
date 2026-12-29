#!/bin/sh
# tools/test/box.sh [GAME [IMAGE…]]: whether the server that `bones pack GAME --server` makes starts in plain containers (start_world, in Debian, Alpine and an empty one), answers, saves when it
# is stopped and comes back as the same server. Needs docker or podman, which fetch the images when they are not there, and curl. What it makes there it takes away again.
set -eu
cd "$(dirname "$0")/../.."; g=${1:-start_world}; [ $# -eq 0 ] || shift; [ $# -gt 0 ] || set -- debian:stable-slim alpine scratch
box=${BOX:-$(command -v docker || command -v podman)} || { echo "neither docker nor podman is here" >&2; exit 1; }
tools/pack-server.sh "$g"; from=build/release/$g-server; me=bones-box-$$; bad=0
clear() { $box rm -f $me; $box volume rm $me; $box rmi $me; } >/dev/null 2>&1
trap 'clear || :' EXIT; trap 'exit 130' INT TERM
# Starts it and leaves its key and its port in `key` and `port`.
start() { $box start $me >/dev/null; key=; i=0; while [ $i -lt 100 ] && [ -z "$key" ]; do sleep 0.1; i=$((i + 1)); key=$($box logs $me 2>&1 | sed -n 's/^key //p' | tail -1); done; port=$($box port $me 24700/tcp | head -1 | sed 's/.*://'); }
# Stops it and leaves how it ended in `ended` and its last line in `said`.
stop() { $box stop -t 60 $me >/dev/null; ended=$($box inspect -f '{{.State.ExitCode}}' $me); said=$($box logs $me 2>&1 | tail -1); }
fail() { bad=1; echo "FAIL $1: $2"; $box logs $me 2>&1 | tail -20; }
for base; do
  clear || :; $box build -q --build-arg BASE="$base" -t $me "$from" >/dev/null || { echo "FAIL $base: the image does not build"; bad=1; continue; }
  $box create --name $me -p 127.0.0.1::24700 -v $me:/data $me >/dev/null; start; first=$key
  [ -n "$key" ] || { fail "$base" "it did not start"; continue; }
  page=$(curl -fsS -m 5 "http://127.0.0.1:$port/" || :); case $page in "$g "*) ;; *) fail "$base" "its page says '$page'"; continue ;; esac
  $box exec $me realm-data list /data/world >/dev/null || { fail "$base" "realm-data cannot look into the running world"; continue; }
  stop; [ "$ended $said" = "0 realm: saved, goodbye" ] || { fail "$base" "it ended with $ended: $said"; continue; }
  start; [ "$key" = "$first" ] || { fail "$base" "started again it has another key"; continue; }
  echo "ok   $base: $page"
done
exit $bad
