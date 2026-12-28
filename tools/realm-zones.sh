#!/bin/sh
# tools/realm-zones.sh [folder]: four zones of one world on this machine, each a process of its own, until Ctrl-C.
#   ZONES_SERVER   the server's program; default: zones_demo, built here
#   PORT           first of the players' ports, 24700; between themselves the zones use PORT + 100 and up
#   SIDE           metres along each side of a zone, 200
# In the folder (default realm-zones): zones.map, which every machine needs, realm.key, which nobody else may have, and what each zone keeps.
set -eu
cd "$(dirname "$0")/.."
dir=${1:-realm-zones}; port=${PORT:-24700}; side=${SIDE:-200}
[ -n "${ZONES_SERVER:-}" ] || { mkdir -p build; ZONES_SERVER=build/zones_demo; tools/blood build zone_server.main --release -o "$ZONES_SERVER"; }
mkdir -p "$dir"
# Both get their names when they are whole, so that a start that was cut short does not stand in the way of the next.
[ -f "$dir/realm.key" ] || (umask 077; head -c 32 /dev/urandom >"$dir/realm.key.part"; mv "$dir/realm.key.part" "$dir/realm.key"; sync)
[ -f "$dir/zones.map" ] || {
  echo "key realm.key"; echo "desk 1"
  n=0
  for area in "-$side -$side 0 0" "0 -$side $side 0" "-$side 0 0 $side" "0 0 $side $side"; do
    n=$((n + 1)); echo "zone $n zone$n $area play=udp://127.0.0.1:$((port + n - 1)) link=127.0.0.1:$((port + 99 + n))"
  done
} >"$dir/zones.map.part"
[ -f "$dir/zones.map" ] || mv "$dir/zones.map.part" "$dir/zones.map"
pids=
trap 'kill $pids 2>/dev/null || true; wait; exit 0' INT TERM
for n in 1 2 3 4; do "$ZONES_SERVER" --map "$dir/zones.map" --zone zone$n --data "$dir/$n" & pids="$pids $!"; done
wait
