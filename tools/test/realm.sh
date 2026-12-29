#!/bin/sh
# tools/test/realm.sh [short|foes|long|siege]: real players against a real world server, both from tools/swarm, on this machine only.
#   short   300 players who come, go, are cut off and move to other sockets, while a stranger sends junk in their names; under 20 s once built
#   foes    every kind of hostile client in turn, each beside 100 honest players: three minutes (KINDS="replay named" for some of them).
#           Few connections a second, because Linux remembers each for two minutes and the table is shared with every other program
#   long    500 players for 30 minutes (MINUTES=n, 10 or more to judge memory), of whom CHURN=3 % leave each second; fails when the
#           server's memory keeps growing
#   siege   the same among nine kinds of hostile clients. `foes` and `siege` wait for each other; run them when no other network test runs
# On macOS only `short` and `long` run, without a look at the server's memory: it has one address for this machine, so hostile clients and honest
# players would be the same stranger to the server.
# SERVER_CPUS and BOT_CPUS (as taskset takes them, Linux) keep the players from taking the server's time.
set -eu
cd "$(dirname "$0")/../.."; mkdir -p build
[ -n "${SWARM:-}" ] || { SWARM=build/swarm; tools/blood build swarm.main -o "$SWARM"; }
ulimit -n "$(ulimit -Hn)" 2>/dev/null || ulimit -n 10240 2>/dev/null || true
each=40
[ "$(uname)" = Linux ] || { each=2000; case "${1:-short}" in foes|siege) echo "realm.sh $1: only on Linux, left out. Here everybody has the same address, and the limits for each address are what it tests"; exit 0 ;; esac; }
dir=$(mktemp -d); world=; crowd=
cleanup() { for p in $crowd $world; do kill "$p" 2>/dev/null || true; done; rm -rf "$dir"; }
trap cleanup EXIT; trap 'exit 130' INT TERM
on() { cpus=$1; shift; if [ -n "$cpus" ]; then exec taskset -c "$cpus" "$@"; else exec "$@"; fi; }
# A world of its own on a port below those that Linux gives to outgoing connections.
open() {
  tries=0
  while :; do
    port=$((20000 + ($$ + tries * 97 + ${turn:-0}) % 12000)); key=; : >"$dir/world"; rm -rf "$dir/data"
    (on "${SERVER_CPUS:-}" "$SWARM" --port $port --players 2000 --per-address $each --data "$dir/data" --stats "$dir/stats") 2>"$dir/world" & world=$!
    # A busy disk takes seconds until a new world is open; whoever finds its port taken ends at once.
    i=0; while [ $i -lt 1200 ] && [ -z "$key" ] && kill -0 $world 2>/dev/null; do sleep 0.1; key=$(sed -n 's/^key //p' "$dir/world"); i=$((i + 1)); done
    [ -n "$key" ] && return
    tries=$((tries + 1)); [ $tries -lt 5 ] || { cat "$dir/world" >&2; exit 1; }
  done
}
# The server must still be there, and stop when it is told to.
shut() { kill -TERM $world 2>/dev/null || true; r=0; wait $world || r=$?; world=; [ $r -eq 0 ] || { echo "the server ended with $r"; cat "$dir/world"; exit 1; }; }
foe() { (on "${BOT_CPUS:-}" "$SWARM" hostile key="$key" port=$port "$@") & crowd="$crowd $!"; }
# One run with floods at a time on this machine.
alone() { command -v flock >/dev/null || return 0; exec 9>"${TMPDIR:-/tmp}/bones-swarm-foes"; flock -n 9 || { echo "waiting for another run with hostile clients"; flock 9; }; }
# Those attackers that can tell whether they did harm say so when they end.
calm() { for p in $crowd; do wait "$p" || { echo "an attack did harm"; exit 1; }; done; crowd=; }
players() { (on "${BOT_CPUS:-}" "$SWARM" bots key="$key" port=$port pid=$world stats="$dir/stats" "$@"); }
# Honest players must not notice anything: `players` fails when one of them was shown something wrong.
case "${1:-short}" in
  short)
    open; foe kind=named seconds=9 count=4 rate=1000
    players players=300 direct=2 threads=4 settle=3 seconds=6 churn=6 silences=16 most_mb=250; calm; shut ;;
  foes)
    alone; turn=0
    for k in "connects rate=500" "halfopen count=1200 rate=1200" "slow count=1200 rate=600" "breaker rate=300" "claims count=300 rate=300" "noise rate=50000" "hellos rate=20000" "begun rate=5000 count=500" "replay count=20" "spam count=20 rate=20000" "deaf count=40" "named count=4 rate=5000" "pointed count=20" "cards count=20 rate=2000" "stuns rate=20000" "lines count=20 rate=5000"; do
      case " ${KINDS:-${k%% *}} " in *" ${k%% *} "*) ;; *) continue ;; esac
      turn=$((turn + 1)); crowd=; open; echo "== $k"
      # shellcheck disable=SC2086
      foe seconds=9 kind=$k; players players=100 direct=2 threads=2 settle=3 seconds=6 churn=5 most_mb=400; calm; shut
    done ;;
  long|siege)
    s=$((${MINUTES:-30} * 60)); [ "$1" = long ] || alone; open
    if [ "$1" = siege ]; then
      foe kind=replay seconds=$s count=6; foe kind=spam seconds=$s count=4 rate=2000; foe kind=begun seconds=$s rate=300; foe kind=breaker seconds=$s count=20 rate=40; foe kind=claims seconds=$s count=20 rate=40; foe kind=slow seconds=$s count=200; foe kind=deaf seconds=$s count=20; foe kind=cards seconds=$s count=10 rate=100; foe kind=lines seconds=$s count=10 rate=1000
    fi
    players players=500 direct=2 threads=4 seconds=$s churn=${CHURN:-3} most_mb=600 watch=60; calm; shut ;;
  *) sed -n '2,9p' "$0"; exit 2 ;;
esac
