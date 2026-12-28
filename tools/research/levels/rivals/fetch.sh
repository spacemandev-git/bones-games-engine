#!/bin/sh
# rivals/fetch.sh: fetches what the rivals need into build/rivals (never committed). Licences were read on 28 December 2026:
#   rot.js 2.2.1         BSD-3-Clause   generators Digger, Uniform, Rogue, Cellular (O. Zara and others)
#   NetHack 3.6.7 dat/   NetHack General Public License   levels drawn by hand: castle, oracle, mine towns, Medusa, big room, Fort Ludios
#   SuperTux 0.6.3 data  levels GPL-2.0-or-later and CC-BY-SA (each file says which)   stages drawn by hand
set -eu
cd "$(dirname "$0")/../build/rivals"
[ -d rot-js ] || { npm pack rot-js@2.2.1 --silent >/dev/null; tar xzf rot-js-2.2.1.tgz; mv package rot-js; rm rot-js-2.2.1.tgz; }
mkdir -p nethack; for f in castle oracle mines medusa bigroom knox; do [ -s nethack/$f.des ] || curl -fsSL -o nethack/$f.des "https://raw.githubusercontent.com/NetHack/NetHack/NetHack-3.6.7_Released/dat/$f.des"; done
[ -s nethack/license ] || curl -fsSL -o nethack/license "https://raw.githubusercontent.com/NetHack/NetHack/NetHack-3.6.7_Released/dat/license"
mkdir -p supertux; base=https://raw.githubusercontent.com/SuperTux/supertux/v0.6.3/data
[ -s supertux/tiles.strf ] || curl -fsSL -o supertux/tiles.strf "$base/images/tiles.strf"
for f in welcome_antarctica journey_begins somewhat_smaller_bath via_nostalgica tobgle_road fork_in_the_road the_shattered_bridge; do [ -s supertux/$f.stl ] || curl -fsSL -o supertux/$f.stl "$base/levels/world1/$f.stl" || echo "missing $f"; done
ls rot-js/LICENSE* nethack supertux
