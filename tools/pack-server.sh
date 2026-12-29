#!/bin/sh
# tools/pack-server.sh GAME: the server of a shared world alone, for this kind of processor, in build/release/GAME-server and as a .tar.gz beside it; `bones pack GAME --server`.
#   It is one file without the renderer and without a C library to look for, so it starts in every Linux container, also in an empty one. With it come realm-data, which looks
#   after what is kept, a Dockerfile, the licences and README.txt, which says how to start it and what it cannot do.
#   Built is GAME.server.main: games/GAME/alone.blood, as `bones new NAME --kind world` makes it. Needs tools/fetch-native.sh, clang and lld.
set -eu
cd "$(dirname "$0")/.."
g=${1:?usage: tools/pack-server.sh GAME}
case $g in *[!a-z0-9_]*) echo "a game name has small letters, digits and _" >&2; exit 2 ;; esac
[ -f "games/$g/package.blood" ] || { echo "there is no games/$g/package.blood" >&2; exit 1; }
[ "$(uname -s)" = Linux ] || { echo "a server for containers is built on Linux only" >&2; exit 1; }
grep -qs "^namespace $g\.server$" "games/$g"/*.blood || { cat >&2 <<TEXT
$g has no program that is its server alone. When it has \`serve\`, as \`bones new NAME --kind world\` writes it, this is all of games/$g/alone.blood:

$(sed "s/NAME/$g/g" tools/agent/empty/world_alone.blood)
TEXT
exit 1; }
root=$PWD/engine/rhi/third_party/sysroot; [ -d "$root" ] || { echo "missing: $root (run tools/fetch-native.sh)" >&2; exit 1; }
for t in clang ld.lld readelf; do command -v $t >/dev/null || { echo "missing: $t (packages clang, lld and binutils)" >&2; exit 1; }; done
name=$g-server; out=build/release/$name; rm -rf "$out" "$out.tar.gz"; mkdir -p "$out/licences" "$out/data"; chmod 700 "$out/data"

# Linked against the C library in third_party/sysroot, all of it inside. The libraries that draw and open windows are left out of the link: a server that calls them does not build, so one that
# builds holds nothing of them. The one thing that would call them unasked is what engine/rhi/native/gpu.c does at the start (__attribute__((constructor))), which is taken for an unused function here.
# The unwinder of a newer GCC asks the C library for _dl_find_object, which this one has not. Only a cancelled thread would unwind, and nothing here cancels any.
gcc=$(dirname "$(clang --rtlib=libgcc -print-libgcc-file-name)"); cc=$PWD/build/cc-server.sh; own="--sysroot=\"$root\" --gcc-install-dir=\"$gcc\""
cat > "$cc.$$" <<CC
#!/bin/sh
for a; do case "\$a" in -c|-E|-S|--version|-v) exec clang -Dconstructor=unused -ffunction-sections -fdata-sections $own "\$@" ;; esac; done
for a; do shift; case "\$a" in -lSDL3|-lwgpu_native|-lbones_player) ;; *) set -- "\$@" "\$a" ;; esac; done
exec clang -static -fuse-ld=lld $own "\$@" -Wl,--defsym=_dl_find_object=abort
CC
chmod +x "$cc.$$"; mv "$cc.$$" "$cc"
make() { # ENTRY FILE
  said=$(BLOOD_CC=$cc BLOOD_NO_RELR=1 tools/blood build "$1" -o "$out/$2" 2>&1) || {
    echo "$said" >&2; ! echo "$said" | grep -qE 'undefined symbol: (SDL_|wgpu|bones_player)' || echo "$1 calls something that draws, plays sound or opens a window. What the server runs may use none of that: see which function the lines above name." >&2; exit 1; }
  ! readelf -lW "$out/$2" | grep -q INTERP || { echo "$2 still looks for a C library" >&2; exit 1; }
}
make "$g.server.main" "$name"; make realm_data.main realm-data
# A server that opens a scene for its walls and ways (kit.Ground.open) reads it, and the shapes it names, at the path they have here. What one only sees or hears stays out.
beside=
if grep -qs 'Ground\.open(' "games/$g"/*.blood && [ -d "games/$g/assets" ]; then
  mkdir -p "$out/games/$g"; beside="COPY games /games"
  tar -C "games/$g" -ch --exclude='*.png' --exclude='*.jpg' --exclude='*.webp' --exclude='*.ktx2' --exclude='*.wav' --exclude='*.ogg' --exclude='*.mp3' --exclude='*.opus' --exclude='*.mp4' --exclude='*.webm' assets | tar -C "$out/games/$g" -x
fi
cp LICENSE "$out/licences/bones.txt"; cp THIRD_PARTY.md "$out/licences/third-party.txt"

cat > "$out/Dockerfile" <<TEXT
# docker build -t $name . && docker run --network host --stop-timeout 60 --ulimit nofile=65536 -v $name:/data $name
# Any image will do, also --build-arg BASE=alpine or an empty one, BASE=scratch: the program brings all it needs.
ARG BASE=debian:stable-slim
FROM \$BASE
COPY $name realm-data /usr/local/bin/
COPY --chown=900:900 data /data
$beside
WORKDIR /
USER 900:900
VOLUME /data
STOPSIGNAL SIGTERM
ENTRYPOINT ["/usr/local/bin/$name", "--lan", "--data", "/data"]
TEXT
case $(uname -m) in x86_64) cpu="an x86-64 processor with AVX2 (Intel from 2013, AMD from 2015)" ;; *) cpu="a 64-bit ARM processor of version 8.2 or newer" ;; esac
cat > "$out/README.txt" <<TEXT
The server of $g

  ./$name --lan --data my-world     starts it, and prints the key that players need; --help lists the settings
  ./realm-data                      looks after my-world/world: copies, bans, roles, passwords
  Dockerfile                        the same in a container

It needs Linux on $cpu and nothing else: no graphics, no C library.
Stop it with SIGTERM and give it a minute: then everything is saved.
my-world/server.key is its secret. Keep a copy of it, and show it to nobody.

What it cannot do:
- wss://, which pages on https:// need: put a proxy that speaks TLS before it, and start it with --proxy X-Forwarded-For.
- Draw, play or send simulated players (\`crowd\`): that is the game itself.
- Run on another kind of processor, on Windows or on macOS: build it there, or on a machine of that kind.
- Find files of the game other than those of its scene, which lie in games/ when it has one: start it in this folder. If your world reads more, put them beside it, and into the Dockerfile.
TEXT
tar -czf "$out.tar.gz" --owner=0 --group=0 -C build/release "$name"
for f in "$out/$name" "$out/realm-data" "$out.tar.gz"; do echo "$(( ($(wc -c < "$f") + 512) / 1024 )) KB  $f"; done
