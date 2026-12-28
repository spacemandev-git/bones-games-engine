#!/bin/bash
# tools/net_line/grid.sh FOLDER SECONDS JOBS < LIST: runs line.sh for each line `NAME RTT JITTER LOSS BURST [VAR=VALUE…]` of LIST, JOBS at a time, waiting while the machine is over 85 % busy.
set -u; here=$(dirname "$0"); to=$1 seconds=$2 jobs=$3; mkdir -p "$to"
while read -r name rtt jitter loss burst more; do
  [ -n "$name" ] || continue; while [ "$(jobs -rp | wc -l)" -ge "$jobs" ]; do wait -n; done
  for _ in 1 2 3 4 5 6 7 8 9 10; do [ "$(vmstat 1 2 | tail -1 | awk '{ print $15 }')" -lt 15 ] || break; sleep 5; done
  ( env $more timeout $((seconds + 60)) "$here/line.sh" "$to/$name" $rtt $jitter $loss $burst $seconds > "$to/$name.log" 2>&1 < /dev/null || echo "$name: FAILED $?" ) &
done; wait; echo done
