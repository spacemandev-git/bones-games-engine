#!/bin/bash
# tools/soak.sh [short|long|abuse|web|asan] [GAME…]: plays demos for a long time with random input, or treats them badly; one line each. Exit 1 if any failed.
#   short  600 frames each while the picture changes its size (about a minute)          long   20000 frames each: memory, objects and time per frame must settle
#   abuse  lost GPU, no GPU, no files, bad saves, one frame, 1x1 and huge pictures      web    MINUTES (3) in Chromium for the heaviest demos: memory of the page and of wasm
#   asan   ten demos with the C of engine/rhi and engine/plat built with the address and undefined-behaviour sanitizers
# FRAMES=n, JOBS=n (4 at once), SEED=n, SIZE=WxH change a run. Logs, samples and last pictures land in build/soak.
cd "$(dirname "$0")/.." || exit 1; mkdir -p build/soak; kind=${1:-short}; shift
case "$kind" in short|long|abuse|web|asan) ;; *) sed -n '2,7p' "$0"; exit 2 ;; esac
games=("$@"); heavy=(starter town_demo terrain_demo vfx_demo render_demo start_blocks start_flight show_isle show_worlds show_sprites)
if [ $# -eq 0 ]; then case "$kind" in web|asan) games=("${heavy[@]}") ;; *) games=($(grep -l 'bones_start' games/*/package.blood | xargs -n1 dirname | xargs -n1 basename | while read -r g; do grep -q "entry: \"$g.main\"" "games/$g/package.blood" && echo "$g"; done)) ;; esac; fi
# Packages may not name sanitizers as C flags. So Blood builds an archive from a copy whose `rhi` and `plat` link nothing, and clang links that with the C files.
asan_build() { local n=$S/engine/rhi/native p=$S/engine/plat/native t=$S/engine/rhi/third_party s=$S/engine/plat/third_party d=linux l=(-lm -ldl -lpthread) f; [ "$(uname -s)" = Darwin ] && { d=macos-arm64; l=(); for f in Metal QuartzCore Foundation CoreFoundation CoreGraphics IOKit CoreMedia CoreVideo Cocoa UniformTypeIdentifiers ForceFeedback Carbon CoreAudio AudioToolbox AVFoundation GameController CoreHaptics; do l+=(-framework $f); done; }
  (cd "$C" && tools/blood build "$1.main" --asan --emit staticlib -o "build/$1.a") && "${CC:-clang}" -g -O1 -std=gnu17 -fsanitize=address,undefined -Wno-unused-parameter -I"$n" -I"$t/wgpu/$d/include" -I"$p" -I"$s/sdl3/$d/include" "$n"/{gpu,test/soak_main}.c "$p"/{platform,pads,link,net,ask}.c "$C/build/$1.a" -L"$t/wgpu/$d/lib" -L"$s/sdl3/$d/lib" -lwgpu_native -lSDL3 "${l[@]}" -o "build/asan/$1"; }
if [ "$kind" = asan ]; then
  S=$PWD; C=$S/build/asan/copy; mkdir -p "$C/build"; rm -rf "${C:?}/engine" "${C:?}/games"; export SOAK_BIN=build/asan ASAN_OPTIONS=detect_leaks=0:detect_stack_use_after_return=1 UBSAN_OPTIONS=print_stacktrace=1
  tar cf - --exclude=./build --exclude=./.git --exclude=./.blood --exclude=./node_modules --exclude=third_party . | tar xf - -C "$C"
  node -e 'const f=require("fs"),e=(p,g)=>f.writeFileSync(p,g(f.readFileSync(p,"utf8"))),[c,...g]=process.argv.slice(1)
    for(const p of ["rhi","plat"]) e(`${c}/engine/${p}/package.blood`,s=>s.replace(/(Link \{)[\s\S]*?\n        \}/g,"$1 }")); for(const n of g) for(const b of f.readdirSync(`${c}/games/${n}`,{recursive:true})) if(b.endsWith(".blood")) e(`${c}/games/${n}/${b}`,s=>s.replaceAll("par.Web","std.tasks.PoolTasks"))' "$C" "${games[@]}"
fi
for g in "${games[@]}"; do
  case "$kind" in web) out=$(tools/build-web.sh "$g" 2>&1) ;; asan) out=$(asan_build "$g" 2>&1) ;; *) out=$(tools/blood build "$g.main" -o "build/$g" 2>&1) ;; esac || { echo "FAIL $g does not build"; echo "$out" | tail -8; exit 1; }
done
exec node tools/soak.mjs "$kind" "${games[@]}"
