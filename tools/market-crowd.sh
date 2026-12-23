#!/bin/bash
# tools/market-crowd.sh PLAYERS FILE: fills the market with so many real visitors, each with its own connection to one real server, and
# records in FILE what one more visitor is shown while they light their lanterns: `RECORD=FILE` of `market` films it.
# BELL: seconds until the bell rings (150); FROM, SECONDS: what is recorded, from the start of the recorder (BELL and 40); PACE: milliseconds
# between two arrivals in each of the processes, which hold 60 visitors (1000);
# LIGHT=1: the lantern hour begins with one flame, the recorder's; the others light theirs only beside a lit one.
# PAIR="FILE2 FROM SECONDS X,Z TURN": two more visitors trade at that place, recorded in FILE2 (see `market_visitors pair`). They earn the
#   coins for it themselves, so they come HEAD seconds before everybody else (0): later the quay is empty. FROM and BELL count from them.
# AT=X,Z: where the recorder stands; EVERY: ticks from one snapshot to the next (1). Needs the three programs built:
#   for p in market_server market_visitors; do tools/blood build $p.main -o build/$p; done
cd "$(dirname "$0")/.." || exit 1
n=$1 file=$2 bell=${BELL:-150} from=${FROM:-${BELL:-150}} long=${SECONDS_:-40} at=${AT:-0,-20} port=${PORT:-24741}
[ -n "$file" ] || { sed -n '2,10p' "$0"; exit 2; }
: >"$file.server.log"; : >"$file.crowd.log"
work=$(mktemp -d); trap 'kill $server 2>/dev/null; rm -rf "$work"' EXIT
MARKET_FOLK=0 MARKET_BELL=$bell build/market_server --port $port --data "$work/data" --players $((n + 8)) --per-address $((n + 8)) --snapshot-every ${EVERY:-1} --stats "$file.stats" >"$file.server.log" 2>&1 & server=$!
for _ in $(seq 100); do key=$(awk '/^key /{print $2; exit}' "$file.server.log"); [ -n "$key" ] && break; sleep 0.1; done
[ -n "$key" ] || { cat "$file.server.log"; exit 1; }
all=$((from + long + 3)); jobs_=()
read -r pfile pfrom plong pat pturn <<<"${PAIR:-}"
if [ -n "$pfile" ]; then build/market_visitors pair "$key" "$pfile" port=$port from=$pfrom seconds=$plong at=$pat turn=$pturn first=${LOOKS:-9100} >"$pfile.txt" 2>&1 & jobs_+=($!); fi
sleep ${HEAD:-0}; from=$((from - ${HEAD:-0})) all=$((all - ${HEAD:-0}))
for ((k = 0; k < n; k += 60)); do
  c=$((n - k < 60 ? n - k : 60))
  build/market_visitors crowd "$key" port=$port first=$k count=$c seconds=$all pace=${PACE:-1000} spread=${LIGHT:-0} >>"$file.crowd.log" 2>&1 & jobs_+=($!)
done
build/market_visitors watch "$key" "$file" port=$port from=$from seconds=$long at=$at light=${LIGHT:-0} 2>&1 | tee "$file.txt"; bad=${PIPESTATUS[0]}
for j in "${jobs_[@]}"; do wait "$j" || bad=1; done
kill -TERM $server; wait $server
[ -z "$pfile" ] || cat "$pfile.txt"
grep players "$file.server.log" | tail -4 | tee -a "$file.txt"
exit $bad
