#!/bin/bash
# tools/net_line/line.sh FOLDER RTT JITTER LOSS BURST SECONDS: one server and players of every kind over a bad line in a network of their own. No root is needed, and nothing outside sees it.
#   RTT ms there and back; JITTER ms, each way evenly spread around half of RTT by so much to either side, the order is kept; LOSS percent each way; BURST packets lost in a row on average, 1: each by itself.
#   BURST=t150: instead, each line is dead for 150 ms at a time, both ways at once, LOSS percent of the time, whatever is sent. Of a burst that is counted in packets, whoever sends little while
#   they wait, as TCP does, would only get out after seconds.
#   Every connection has a line of its own: loss of one does not touch the others, and a burst hits one player.
#   WHO="chromium firefox wschromium wsfirefox udp ws walkudp walkws" (at most 4; ws… before a browser: without its direct line) CUT=14: UDP dies for good after so many seconds, 0: from the start; COUNT=6 players of each; SNAP=1 ticks between snapshots; CC=cubic at the server; LINE_BUILD the folder with net_line and line.wasm.
set -eu
here=$(cd "$(dirname "$0")" && pwd); export LINE_BUILD=${LINE_BUILD:-$here/../../build/line}
if [ "${1:-}" != inside ]; then mkdir -p "$1"; exec unshare -Urnpf --mount-proc --kill-child bash "$0" inside "$(cd "$1" && pwd)" "${@:2}"; fi
shift; out=$1 rtt=$2 jitter=$3 loss=$4 burst=$5 seconds=$6; who=${WHO:-chromium firefox udp ws}; who=${who//,/ } count=${COUNT:-6}
ports=128 first=40000 A=10.9.0.1 B=10.9.0.2
# This side is the players', the other the server's.
unshare -n sleep 100000 & far=$!; while [ "$(readlink /proc/$far/ns/net)" = "$(readlink /proc/self/ns/net)" ]; do sleep 0.02; done
S="nsenter -t $far -n"
ip link add va type veth peer name vb; ip link set vb netns $far
ip link set lo up; ip addr add $B/16 dev va; $S ip link set lo up; $S ip addr add $A/16 dev vb; for ((k = 1; k <= 4; k++)); do for ((i = 1; i <= count; i++)); do echo "addr add 10.9.$k.$i/16 dev vb"; done; done | $S ip -batch -
for x in "|va" "$S|vb"; do ${x%|*} ethtool -K ${x#*|} tso off gso off gro off tx off >/dev/null 2>&1 || true; ${x%|*} ip link set ${x#*|} up gso_max_segs 1 txqueuelen 10000; done
sysctl -qw net.ipv4.ip_local_port_range="$first $((first + ports - 1))" net.ipv4.tcp_congestion_control=cubic; $S sysctl -qw net.ipv4.tcp_congestion_control="${CC:-cubic}"
# Firefox looks for ways only where the default route leads.
ip route add default via $A; $S ip route add default via $B
half=$(awk "BEGIN { print $rtt / 2 }"); way="delay ${half}ms"; [ "$jitter" = 0 ] || way="$way ${jitter}ms"
fade=; case $burst in t*) fade=${burst#t} ;; esac
if [ "$loss" != 0 ] && [ -z "$fade" ]; then if [ "$burst" = 1 ]; then way="$way loss $loss%"; else way="$way loss gemodel $(awk "BEGIN { r = 1 / $burst; l = $loss / 100; printf \"%.4f%% %.4f%%\", 100 * r * l / (1 - l), 100 * r }") 100% 0%"; fi; fi
# With a rate, however high, netem keeps the order.
# Native players over UDP are told apart by their port, all others by the address of the server they call, 10.9.KIND.N.
lines() { # device, where the player's port stands: 20 as the sender's, 22 as the receiver's; and where the server's address
  echo "qdisc add dev $1 root handle 1: htb default 999"; echo "class add dev $1 parent 1: classid 1:999 htb rate 10gbit quantum 60000"
  for ((k = 1; k <= 4; k++)); do for ((i = 1; i <= count; i++)); do n=$((k * 256 + i)); printf 'class add dev %s parent 1: classid 1:%x htb rate 10gbit quantum 60000\nqdisc add dev %s parent 1:%x handle %x: netem limit 10000 %s rate 100mbit\nfilter add dev %s parent 1: protocol ip prio 1 u32 match ip protocol 6 0xff match u32 0x%08x 0xffffffff at %d flowid 1:%x\n' $1 $n $1 $n $((n + 4096)) "$way" $1 $((0x0a090000 + n)) $3 $n; done; done
  for ((i = 0; i < ports; i++)); do printf 'class add dev %s parent 1: classid 1:%x htb rate 10gbit quantum 60000\nqdisc add dev %s parent 1:%x handle %x: netem limit 10000 %s rate 100mbit\nfilter add dev %s parent 1: protocol ip prio 2 u32 match u16 %d 0xffff at %d flowid 1:%x\n' $1 $((i + 1)) $1 $((i + 1)) $((i + 256)) "$way" $1 $((first + i)) $2 $((i + 1)); done; }
lines va 20 16 | tc -batch -; lines vb 22 12 | $S tc -batch -
[ -z "$fade" ] || python3 $here/fade.py "$loss" "$fade" "$count" $ports "$way" $far 2> $out/fade.log & fader=$!
# Without UDP: the lines that are told by the player's port take nothing any more, either way, those of TCP go on.
no_udp() { dead va | tc -batch -; dead vb | $S tc -batch -; }
dead() { for ((i = 0; i < ports; i++)); do printf 'qdisc change dev %s parent 1:%x handle %x: netem limit 10000 loss 100%% rate 100mbit\n' $1 $((i + 1)) $((i + 256)); done; }
case "${CUT:-}" in "") ;; 0) no_udp ;; *) ( sleep $CUT; no_udp ) & ;; esac
mkdir -p $out/data; chmod 700 $out/data
$S $LINE_BUILD/net_line server $out/inputs.txt --lan --address $A --port 24700 --data $out/data --snapshot-every ${SNAP:-1} --stats $out/stats.txt 2> $out/server.log & server=$!
until key=$(sed -n 's/^key //p' $out/server.log | cut -d' ' -f1) && [ -n "$key" ]; do kill -0 $server; sleep 0.05; done
kids=
n=0; for w in $who; do n=$((n + 1)); case $w in
  udp|walkudp) $LINE_BUILD/net_line client udp://$A:24700 $key $w $count $seconds $out 2> $out/$w.log & ;;
  ws|walkws) $LINE_BUILD/net_line client ws://10.9.$n.*:24700 $key $w $count $seconds $out 2> $out/$w.log & ;;
  *) node $here/browse.mjs $w ws://10.9.$n.*:24700 $key $w $count $seconds $out 2> $out/$w.log & ;; esac; kids="$kids $!"; done
( for ((i = 0; i < seconds / 5; i++)); do sleep 5; $S ss -tinmH; done > $out/ss.txt ) & sampler=$!
bad=0; for k in $kids; do wait $k || bad=1; done; kill $sampler 2>/dev/null || true
$S ss -tinmH >> $out/ss.txt; $S nstat -az 2>/dev/null | grep -E 'TcpOutSegs|TcpRetransSegs|TcpExtTCPTimeouts|TLP|TCPLoss|DSACK|UdpOut' > $out/nstat.txt || true
{ tc -s qdisc show dev va; echo ==; $S tc -s qdisc show dev vb; } | grep -E 'Sent|==' > $out/tc.txt
[ -z "$fade" ] || kill $fader; kill -TERM $server; wait $server || true
vmstat 1 2 | tail -1 > $out/vmstat.txt; echo "$rtt $jitter $loss $burst ${SNAP:-1} ${CC:-cubic} ${NOTE:-}" > $out/what.txt; rm -rf $out/data; exit $bad
