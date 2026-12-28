#!/bin/sh
# tools/test/zones.sh [walk|stay|kill] [walkers] [seconds]: five real zones on this machine, players who cross their borders all the time,
#   and go through doors to the one that lies apart; then an audit of the books.
#   walk   nobody may jump, vanish or lose their zone (default: 96 walkers, 40 s); one's own figure may be put back by a step at 1 of 20 borders.
#          Others may, by as much as they walked while the machine gave a zone no time: each zone writes down when that was
#   stay   the same away from the borders, to see what a busy machine does by itself
#   kill   meanwhile one zone after the other is killed with -9, two seconds later it starts again; at the end everybody is there, once
# WAY=ws: players come by WebSocket instead of UDP.
set -eu
cd "$(dirname "$0")/../.."; mkdir -p build
# When a zone was killed is told by the clock its log uses.
[ "${1:-walk}" != kill ] || [ -r /proc/uptime ] || { echo "zones: killing them is only audited on Linux, left out"; exit 0; }
how=${1:-walk}; walkers=${2:-96}; seconds=${3:-40}; crews=$((walkers / 12))
[ -n "${ZONES_SERVER:-}" ] || { ZONES_SERVER=build/zones_demo; tools/blood build zone_server.main --release -o "$ZONES_SERVER"; }
[ -n "${WALKERS:-}" ] || { WALKERS=build/zones_walkers; tools/blood build zones_walkers.main --release -o "$WALKERS"; }
dir=${DIR:-$(mktemp -d)}; mkdir -p "$dir"
port=$((20000 + $$ % 480 * 20)); export REALM_MOVES=1 REALM_PER_ADDRESS=4000
cleanup() { for n in 1 2 3 4 5; do eval "kill \${z$n:-} 2>/dev/null" || true; done; for p in ${crowd:-}; do kill "$p" 2>/dev/null || true; done; [ -n "${DIR:-}" ] || rm -rf "$dir"; }
trap cleanup EXIT; trap 'exit 130' INT TERM
head -c 32 /dev/urandom >"$dir/realm.key"; chmod 600 "$dir/realm.key"
{ echo "key realm.key"; echo "desk 1"; n=0
  for area in "-200 -200 0 0" "0 -200 200 0" "-200 0 0 200" "0 0 200 200"; do
    n=$((n + 1)); echo "zone $n zone$n $area play=${WAY:-udp}://127.0.0.1:$((port + n)) link=127.0.0.1:$((port + 10 + n))"
  done; echo "zone 5 zone5 apart play=${WAY:-udp}://127.0.0.1:$((port + 5)) link=127.0.0.1:$((port + 15))"; } >"$dir/zones.map"
open() { "$ZONES_SERVER" --map "$dir/zones.map" --zone "zone$1" --data "$dir/$1" 2>>"$dir/$1.log" & eval "z$1=$!"; }
for n in 1 2 3 4 5; do open $n; done
# A new world waits for the disk several times before it opens, and a disk with much to do takes seconds for each: half a minute, as long as the zone lives.
for n in 1 2 3 4 5; do
  i=0; while [ $i -lt 300 ] && ! grep -q '^key ' "$dir/$n.log" && eval "kill -0 \$z$n" 2>/dev/null; do sleep 0.1; i=$((i + 1)); done
  grep -q '^key ' "$dir/$n.log" || { cat "$dir"/*.log; echo "zones: zone $n did not open, $((i / 10)) s after the one before it"; exit 1; }
done; key=$(sed -n 's/^key //p' "$dir/1.log" | head -1)
sleep 0.3; for n in 1 2 3 4 5; do eval "kill -0 \$z$n" || { cat "$dir/$n.log"; exit 1; }; done
# One end for all: on a busy machine they do not start together.
crowd=; bad=0; late=0; k=0; stop=$(($(date +%s) + seconds + 1))
while [ $k -lt $crews ]; do
  "$WALKERS" $how "${WAY:-udp}://127.0.0.1:$((port + 1))" "$key" $((walkers / crews)) "$seconds" $((1 + k * (walkers / crews))) $stop >"$dir/crew$k" 2>&1 & crowd="$crowd $!"; k=$((k + 1))
done
kills=0
if [ "$how" = kill ]; then
  end=$(($(date +%s) + seconds - 12)); sleep 5; n=0
  while [ "$(date +%s)" -lt $end ]; do
    n=$((n % 5 + 1)); eval "p=\$z$n"; kill -9 "$p"; at=$(awk '{ printf "%.0f", ($1 + 0.01) * 1e9 }' /proc/uptime); wait "$p" 2>/dev/null || true
    mkdir -p "$dir/$n"; echo "$at killed" >>"$dir/$n/moves.txt"; kills=$((kills + 1)); sleep 2; open $n; sleep "${REST:-2}"
  done
fi
# What the walkers saw and how far somebody jumped is measured against the clock; the books are not.
for p in $crowd; do wait "$p" || late=1; done; crowd=
cat "$dir"/crew* | awk '/walkers,/ { n += $1; i += $5; c += $10; d += $13; next } /own figure/ { if ($7 + 0 > own + 0) own = $7; oj += $9; fj += $15; next } /others:/ { if ($4 + 0 > oth + 0) oth = $4; h += $9; j += $15; b += $20; next }
  /^leap / { next }
  /without a zone/ { l += $1; if ($6 + 0 > away + 0) away = $6; st += $10; if ($17 + 0 > mute + 0) mute = $17; next } { print }
  END { printf "%d walkers, %d in at the end, %d borders crossed, %d times through a door\nown figure off by %s m at most, %d times more than 5 cm, %d more than 3 m\nothers: %s m in a tick at most, %d times more than 2 steps, %d more than 4, %d vanished nearby\n%d times without a zone, %d ms at most; %d times no answer for a second, %d ms beyond that second at most\n", n, i, c, d, own, oj, fj, oth, h, j, b, l, away, st, mute }'
for n in 1 2 3 4 5; do eval "kill -TERM \$z$n"; done
for n in 1 2 3 4 5; do eval "wait \$z$n" || { echo "zone $n ended badly"; tail -3 "$dir/$n.log"; bad=1; }; eval "z$n="; done
grep -h -v -e "^key" -e "players, " -e "goodbye" "$dir"/[1-5].log | sort | uniq -c | sort -rn | head -${NEWS:-8}
"$WALKERS" audit "$walkers" "$dir/1" "$dir/2" "$dir/3" "$dir/4" "$dir/5" || bad=1
[ "$how" = kill ] || "$WALKERS" leaps "$dir"/[1-5]/moves.txt "$dir"/crew* || late=1
[ "$how" != kill ] || echo "$kills times a zone was killed"
[ $bad -eq 0 ] || { echo "zones: FAILED"; exit 1; }
[ $late -eq 0 ] || { echo "zones: FAILED, but only in what is measured against the clock"; exit 75; }
echo "zones: ok"
