#!/bin/sh
# tools/seed-store.sh [SLOT]: tools/blood asks this before each command, one after the other. A checkout, or a copy of one, that has no store of the compiler yet (or none of the name SLOT)
# gets one, filled from the store on this machine whose checkout is most like this one: what is equal need not be compiled again. Blood names what lies in a store after its content, not its folder.
# Only a store that nobody uses at this moment is copied: Blood holds `.prune.lock` in it as long as it works there. Where nothing fits, the new store stays empty, as Blood makes it.
set -eu
# The stores for checks and for tests (tools/agent/build.mjs) begin empty. A copied one never learns to look only at what an edit touched, also when it comes from one of its kind: 15 s of the processor for
# each check, where its own takes 12 once and then 0.2 (Blood 0.0.26); and copied tests are built no sooner.
case ${1:-} in *check*|*tests*) exit 0 ;; esac
slot=${1:-}; name=null; [ -z "$slot" ] || name="\"$slot\""; ws=${BLOOD_CACHE_DIR:-$HOME/.cache/blood}/v1/ws; here=$(pwd -P)
[ -f workspace.blood ] && [ -d "$ws" ] || exit 0
# Blood empties the store of a folder that was made again at the same place, so the folder's own number has to be the same.
id=$(ls -di . | awk '{ print $1 }'); own() { grep -lsE "\"slot\":$name,\"physical_path\":\"$here\",.*\"low\":$id[,}]" "$ws"/*/origin; }
! own >/dev/null || exit 0
if command -v lockf >/dev/null; then lock="lockf -k -s -t 0"; elif command -v flock >/dev/null; then lock="flock -n"; else exit 0; fi
# The copy for games outside the engine (tools/agent/alone.mjs) is no checkout: it is as near as the engine it was made from.
of() { if [ -L "$1/library" ]; then dirname "$(readlink -f "$1/library")"; else echo "$1"; fi; }; e=$(of .)
mine=$(git -C "$e" rev-parse HEAD:engine 2>/dev/null) || exit 0
free=$(df -Pk "$ws" | awk 'NR == 2 { print $4 }')  # KB
blood ${slot:+--slot "$slot"} load --stage-only . >/dev/null 2>&1 || exit 0
new=$(own) && new=$(ls -d "${new%/origin}"/f*/ | tail -1) && new=${new%/} || exit 0
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT; git -C "$e" ls-tree -r HEAD:engine | sort > "$t/mine"
# Nearest first, by 25 files of the engine that differ; then one of the same name, which has built the same kind of thing; then one in which everything was checked, for that carries over best,
# also after changes (it leaves a memo of about 200 MB, one game under 100); then the largest, which has built the most.
for o in "$ws"/*/origin; do
  from=${o%/origin}/${new##*/}; [ "$from" != "$new" ] && [ -d "$from" ] || continue
  p=$(sed 's/.*"physical_path":"\([^"]*\)".*/\1/' "$o"); p=$(of "$p"); its=$(git -C "$p" rev-parse HEAD:engine 2>/dev/null) || continue
  far=0; [ "$its" = "$mine" ] || { git -C "$p" ls-tree -r HEAD:engine | sort > "$t/its"; far=$(comm -13 "$t/mine" "$t/its" | wc -l); }
  kb=$(du -sk "$from/k2-cache" 2>/dev/null | cut -f1); [ -d "$from/k2-cache/build" ] || [ -f "$from/k2-cache/memo.a" ] && [ "$kb" -lt 2000000 ] || continue
  same=1; ! grep -q "\"slot\":$name," "$o" || same=0
  whole=1; [ -z "$(find "$from/k2-cache/memo.a" -size +150000k 2>/dev/null)" ] || whole=0
  echo "$((far / 25)) $same $whole $kb $((far)) $from $p"
done | sort -k1,1n -k2,2n -k3,3n -k4,4nr | { while read -r near _ _ kb far from p; do
  [ "$near" -lt 8 ] || break
  [ "$((kb * 6))" -lt "$free" ] || continue  # a whole store is up to three times its k2-cache, and as much stays free
  # What says where this store belongs stays its own. Old test programs, often half of a store, and what they answered stay behind.
  if $lock "$new/.prune.lock" $lock "$from/.prune.lock" sh -c 'cp "$2"/k2-cache/checkout-* "$3/" && for d in k2 k2-cache k2-objects ffi-symbols; do [ ! -d "$1/$d" ] || cp -Rp "$1/$d" "$2/"; done && cp "$3"/checkout-* "$2/k2-cache/"' _ "$from" "$new" "$t"; then
    echo "tools/blood: a new store, begun from that of $p ($((kb / 1024)) MB, $far files of the engine differ)" >&2; break; fi
done; }
