#!/bin/sh
# tools/fetch-native.sh: fetches pinned wgpu-native and builds pinned SDL3 as static libraries under third_party of engine/rhi and engine/plat.
#   Once for a machine: they are kept in ~/.cache/bones/native ($BONES_NATIVE), and every other checkout copies them from there in a moment. Remove that folder to fetch them anew.
#   Needs curl, unzip and cmake, and says at once what is missing. Linux also needs a C compiler, ar, xz and the development packages listed in `packages` below; SDL
#   finds the libraries themselves when a game starts, so a player needs none of them, and one with only X11 or only ALSA is fine.
#   Linux also gets third_party/player, a small free player for the videos of games, built by tools/build-player.sh, and
#   third_party/sysroot: the C library of Debian 11 (glibc 2.31), which tools/pack.sh links releases against.
# tools/fetch-native.sh windows: the libraries for 64-bit Windows, all prebuilt, from any system; on Windows itself also without the word. See docs/WINDOWS.md.
# tools/fetch-native.sh ios: on a Mac with Xcode, the libraries for iPhone and iPad and for their simulator, beside those of the Mac. See docs/PHONES.md.
# tools/fetch-native.sh android: the libraries for 64-bit Android phones, all prebuilt, from any system. Google's own tools are not among them. See docs/PHONES_ANDROID.md.
set -eu
case "$(uname -s)" in MINGW*|MSYS*) [ $# -gt 0 ] || set -- windows ;; esac
# Git for Windows brings no unzip, but the tar of Windows itself reads zip files.
command -v unzip >/dev/null || case "$(uname -s)" in MINGW*|MSYS*) unzip() { "$SYSTEMROOT/System32/tar.exe" -xf "$2" -C "$4"; } ;; esac
sum() { if command -v shasum >/dev/null; then shasum -a 256 -c -; else sha256sum -c -; fi; }
cd "$(dirname "$0")"; tools=$PWD; engine=${PWD%/*}/engine
# What lies in the store is named after the system and the pins below, so a checkout of another version has its own.
case "${1:-}" in '') os=$(uname -sm | tr ' ' -) ;; windows|ios|android) os=$1 ;; *) echo "usage: tools/fetch-native.sh [windows|ios|android]" >&2; exit 2 ;; esac
all=${BONES_NATIVE:-$HOME/.cache/bones/native}; store=$all/$os-$(cat fetch-native.sh build-player.sh | cksum | tr ' ' -)
give() { # copies what is in folder $1 into the checkout: each library whole, beside those for other systems
  for f in rhi/third_party/wgpu rhi/third_party/player plat/third_party/sdl3; do [ ! -d "$1/$f" ] || for l in "$1/$f"/*; do mkdir -p "$engine/$f"; rm -rf "$engine/$f/${l##*/}"; cp -R $clone "$l" "$engine/$f/"; done; done
  [ ! -d "$1/rhi/third_party/sysroot" ] || { rm -rf "$engine/rhi/third_party/sysroot"; cp -R $clone "$1/rhi/third_party/sysroot" "$engine/rhi/third_party/"; }
}
clone=; [ "$(uname -s)" != Darwin ] || clone=-c  # the copy shares its room on the disk; cp of Linux does so by itself where the disk can
if [ -d "$store" ]; then touch "$store"; give "$store"; echo "the libraries for $os are in this checkout, copied from $store"; exit; fi
mkdir -p "$all"; work=$(mktemp -d "$all/.new.XXXXXX"); tmp=$work/tmp; mkdir -p "$tmp" "$work/rhi/third_party" "$work/plat/third_party"; trap 'rm -rf "$work"' EXIT; trap 'exit 130' INT; trap 'exit 143' TERM HUP
sdl=$work/plat/third_party/sdl3; cd "$work/rhi/third_party"
# The end of every way below: into the checkout and into the store. Of two that fetch at once, the first one's stays there. What no checkout has asked for in 60 days goes.
keep() { cd "$all"; give "$work"; rm -rf "$tmp"; [ -d "$store" ] || mv "$work" "$store" 2>/dev/null || :; find "$all" -mindepth 1 -maxdepth 1 -mtime +60 -exec rm -rf {} +; exit 0; }
packages() { echo "$1" >&2; cat >&2 <<'TEXT'
Install these development packages and run this again:
  Debian, Ubuntu  sudo apt install clang cmake make unzip xz-utils pkg-config libx11-dev libxext-dev libxrandr-dev libxcursor-dev libxfixes-dev libxi-dev libxss-dev libxtst-dev libxkbcommon-dev libwayland-dev wayland-protocols libdecor-0-dev libegl-dev libpipewire-0.3-dev libpulse-dev libasound2-dev libudev-dev libdbus-1-dev
  Fedora          sudo dnf install clang cmake make unzip xz pkgconf libX11-devel libXext-devel libXrandr-devel libXcursor-devel libXfixes-devel libXi-devel libXScrnSaver-devel libXtst-devel libxkbcommon-devel wayland-devel wayland-protocols-devel libdecor-devel mesa-libEGL-devel pipewire-devel pulseaudio-libs-devel alsa-lib-devel systemd-devel dbus-devel
  Arch            sudo pacman -S --needed clang cmake make unzip xz pkgconf libx11 libxext libxrandr libxcursor libxfixes libxi libxss libxtst libxkbcommon wayland wayland-protocols libdecor mesa pipewire libpulse alsa-lib systemd-libs dbus
TEXT
}
ver=v29.0.1.1
v=3.4.14; sdl_sum=30d4aa2b3037718142b32dffd4e72f917ebb6cc5227150e7bb9c45efb2153aeb
if [ "${1:-}" = ios ]; then
  # What is missing is said before anything is fetched. An Xcode that is installed but not chosen with xcode-select will do.
  [ -n "${DEVELOPER_DIR:-}" ] || xcrun --sdk iphoneos --show-sdk-path >/dev/null 2>&1 || for x in /Applications/Xcode*.app; do [ ! -d "$x/Contents/Developer" ] || export DEVELOPER_DIR="$x/Contents/Developer"; done
  for k in iphoneos iphonesimulator; do xcrun --sdk $k --show-sdk-path >/dev/null 2>&1 || { echo "missing: Xcode with the SDK of iOS. The Command Line Tools alone do not have it: docs/PHONES.md says how to get it." >&2; exit 1; }; done
  for p in curl unzip cmake; do command -v $p >/dev/null || { echo "missing: $p. Run: brew install $p" >&2; exit 1; }; done
  curl -fsSL "https://github.com/libsdl-org/SDL/releases/download/release-$v/SDL3-$v.tar.gz" -o "$tmp/sdl.tgz"; echo "$sdl_sum  $tmp/sdl.tgz" | sum; tar xzf "$tmp/sdl.tgz" -C "$tmp"
  while read -r d k a h; do
    curl -fsSL "https://github.com/gfx-rs/wgpu-native/releases/download/$ver/$a" -o "$tmp/$a"; echo "$h  $tmp/$a" | sum
    rm -rf "wgpu/$d" "$sdl/$d"; mkdir -p "wgpu/$d"; unzip -qo "$tmp/$a" -d "wgpu/$d"; rm -f "wgpu/$d"/lib/*.dylib; echo "wgpu-native $ver ready in engine/rhi/third_party/wgpu/$d"
    # Blood's own code asks for iOS 17.4. Without HIDAPI and the sensors, for an app that names Bluetooth or the motion of the phone has to tell the App Store what for; gamepads come through Apple's GameController.
    cmake -S "$tmp/SDL3-$v" -B "$tmp/$d" -DCMAKE_SYSTEM_NAME=iOS -DCMAKE_OSX_SYSROOT=$k -DCMAKE_OSX_ARCHITECTURES=arm64 -DCMAKE_OSX_DEPLOYMENT_TARGET=17.4 -DCMAKE_BUILD_TYPE=Release -DSDL_STATIC=ON -DSDL_SHARED=OFF -DSDL_TESTS=OFF -DSDL_EXAMPLES=OFF -DSDL_CAMERA=OFF -DSDL_RENDER=OFF -DSDL_HIDAPI=OFF -DSDL_SENSOR=OFF -DCMAKE_INSTALL_LIBDIR=lib -DCMAKE_INSTALL_PREFIX="$sdl/$d" > "$tmp/cmake.txt" 2>&1 || { cat "$tmp/cmake.txt" >&2; exit 1; }
    cmake --build "$tmp/$d" -j "$(nproc 2>/dev/null || getconf _NPROCESSORS_ONLN)" >/dev/null && cmake --install "$tmp/$d" >/dev/null; echo "SDL $v ready in engine/plat/third_party/sdl3/$d"
  done <<LIST
ios-arm64 iphoneos wgpu-ios-aarch64-release.zip e36c9913b9e5095a530fa9121c50b16a4e3dd020e1eebf601f2f47ce24d56941
ios-sim-arm64 iphonesimulator wgpu-ios-aarch64-simulator-release.zip 750e706765bef3744313745194774d095c916fc21d2a0e7d4d7b0bc4d0c92789
LIST
  keep
fi
case "${1:-$(uname -sm)}" in
  windows) a=wgpu-windows-x86_64-msvc-release.zip; d=windows; h=7e67d7445c42aeb85e30f88930fd8d7d83ee769e3390aeb1ada75ebf3cf78132 ;;
  android) a=wgpu-android-aarch64-release.zip; d=android-arm64; h=721741f1b05a20c1738166bedf7a5efb2ba4b382da689526d3fc33de22bdd573 ;;
  "Darwin arm64") a=wgpu-macos-aarch64-release.zip; d=macos-arm64; h=a5797a37b1adf720bcd5dcffb291edbbd5b7b14be0a3874c28e6393a655a7a3e ;;
  "Linux x86_64") a=wgpu-linux-x86_64-release.zip; d=linux; h=95a4d90c071005a98d03eab348beaa6b07e16eb00d1dcdb9f8348f75eb97ec5a ;;
  "Linux aarch64") a=wgpu-linux-aarch64-release.zip; d=linux; h=015fcdf1dbae82e614a783cc38017e5399ae0927a889fe9b69c9b664bc61b47a ;;
  *) echo "no pinned wgpu-native for ${1:-$(uname -sm)}" >&2; exit 1 ;;
esac
# What is missing is said before anything is fetched. SDL looks closer at the headers later.
miss=; need() { for p in "$@"; do command -v "$p" >/dev/null || miss="$miss, $p"; done; }
header() { for p in $(echo "${CMAKE_PREFIX_PATH:-}" | tr ':;' '  '); do set -- "$1" "$2" "${3:-} -I$p/include"; done; echo "#include <$1>" | $cc ${3:-} -E - >/dev/null 2>&1 || pkg-config --exists "$2" 2>/dev/null; }
need curl unzip; case "$d" in windows|android-arm64) ;; *) need cmake ;; esac
if [ "$d" = linux ]; then
  need ar xz nm; [ "$(uname -m)" != x86_64 ] || need make; cc=${CC:-$(command -v cc || command -v gcc || command -v clang || true)}
  if [ -z "$cc" ]; then miss="$miss, a C compiler"; else
    header X11/Xlib.h x11 || header wayland-client.h wayland-client || miss="$miss, the headers of X11 or Wayland (windows)"
    header alsa/asoundlib.h alsa || header pulse/pulseaudio.h libpulse || header pipewire/pipewire.h libpipewire-0.3 || miss="$miss, the headers of ALSA, PulseAudio or PipeWire (sound)"
  fi
fi
if [ -n "$miss" ]; then
  miss="missing: ${miss#, }"
  case "$d" in linux) packages "$miss" ;; macos*) echo "$miss. Run: brew install cmake" >&2 ;; *) echo "$miss. Install it and run this again." >&2 ;; esac; exit 1
fi
curl -fsSL "https://github.com/gfx-rs/wgpu-native/releases/download/$ver/$a" -o "$tmp/$a"
echo "$h  $tmp/$a" | sum
mkdir -p "wgpu/$d" && unzip -qo "$tmp/$a" -d "wgpu/$d" && rm -f "wgpu/$d"/lib/*.dylib "wgpu/$d"/lib/*.so "wgpu/$d"/lib/*.pdb "wgpu/$d/include/webgpu/wgpu_rays.h"
echo "wgpu-native $ver ready in engine/rhi/third_party/wgpu/$d"
if [ "$d" = windows ]; then
  curl -fsSL "https://github.com/libsdl-org/SDL/releases/download/release-$v/SDL3-devel-$v-VC.zip" -o "$tmp/sdl.zip"
  echo "2fe279e70d426e9c644b625acb3083eb3cfb263a92f2c5718aff18d24a8b6e96  $tmp/sdl.zip" | sum
  unzip -qo "$tmp/sdl.zip" -d "$tmp"; rm -rf "$sdl/windows"; mkdir -p "$sdl/windows/lib"; cp -R "$tmp/SDL3-$v/include" "$sdl/windows/"; cp "$tmp/SDL3-$v/lib/x64/SDL3.dll" "$tmp/SDL3-$v/lib/x64/SDL3.lib" "$sdl/windows/lib/"
  echo "SDL $v ready in engine/plat/third_party/sdl3/windows"; keep
fi
if [ "$d" = android-arm64 ]; then
  # The library, its headers and the Java half of it, which opens the window: nothing of ours is written in Java. The .aar is a zip.
  curl -fsSL "https://github.com/libsdl-org/SDL/releases/download/release-$v/SDL3-devel-$v-android.zip" -o "$tmp/sdl.zip"
  echo "e41691e75433b2a0a75685781bed2160fe4a85f75f3803f7f43d1811e212e3ef  $tmp/sdl.zip" | sum
  unzip -qo "$tmp/sdl.zip" -d "$tmp/sdl"; unzip -qo "$tmp/sdl/SDL3-$v.aar" -d "$tmp/aar"; rm -rf "$sdl/$d"; mkdir -p "$sdl/$d/lib"; m=$tmp/aar/prefab/modules
  cp -R "$m/SDL3-Headers/include" "$sdl/$d/"; cp "$m/SDL3-shared/libs/android.arm64-v8a/libSDL3.so" "$tmp/aar/classes.jar" "$sdl/$d/lib/"
  echo "SDL $v ready in engine/plat/third_party/sdl3/$d"; keep
fi
if [ "$d" = linux ]; then
  # Three packages of Debian 11, unpacked and not installed. Files take the place of links, because Blood reads no package with links in it.
  case "$(uname -m)" in
    x86_64) deb=amd64; k=20260528T113501Z; hc=05f7264da867b37f4c5ce49266b558ea1e81e05a9464f623152fca70f3550282; hd=e7f7b45d9c5cfcf37609f0b6efd3c645272c812144703af89dfd32218fcb0fd3; hl=71f72dc213a0817cf17d9ba58101c3e1aad36cc8b4a25d32d199df7058cb0730 ;;
    *) deb=arm64; k=20260528T110200Z; hc=baaa9aa184e2f21738c5819055e6740cc5b22f198e3f416e33f82b40ff6933d8; hd=28d478134722dcd4b0bd2045a199301d18713bf95947b9fce66634e7aeacab2e; hl=ab42a3cab5d7bf3089b3bfbbfce283f0b19303bf07e50638e71da541018cf62f ;;
  esac
  mkdir "$tmp/sysroot"; from=https://snapshot.debian.org/archive
  while read -r h u; do
    curl -fsSL "$from/$u" -o "$tmp/part.deb"; echo "$h  $tmp/part.deb" | sum; ar p "$tmp/part.deb" data.tar.xz > "$tmp/part.tar.xz"; tar xJf "$tmp/part.tar.xz" -C "$tmp/sysroot"
  done <<LIST
$hc debian/20240817T023924Z/pool/main/g/glibc/libc6_2.31-13+deb11u11_$deb.deb
$hd debian/20240817T023924Z/pool/main/g/glibc/libc6-dev_2.31-13+deb11u11_$deb.deb
$hl debian-security/$k/pool/updates/main/l/linux/linux-libc-dev_5.10.257-1_$deb.deb
LIST
  (cd "$tmp/sysroot" && find . -type l -lname '/*' | while read -r l; do ln -sfn "$(dirname "$l" | sed 's|^\./||; s|[^/][^/]*|..|g')$(readlink "$l")" "$l"; done)
  rm -rf sysroot "$tmp/sysroot/etc" "$tmp/sysroot/usr/share"; cp -RL "$tmp/sysroot" sysroot; echo "glibc 2.31 ready in third_party/sysroot"
fi
curl -fsSL "https://github.com/libsdl-org/SDL/releases/download/release-$v/SDL3-$v.tar.gz" -o "$tmp/sdl.tgz"
echo "$sdl_sum  $tmp/sdl.tgz" | sum
tar xzf "$tmp/sdl.tgz" -C "$tmp"
# SDL is built with this machine's headers. What glibc 2.38 added must stay out of it, or no older system could start a game: strlcpy and
# its family, and the C23 forms of strtol and scanf that new headers put in place of the old ones.
old=; if [ "$d" = linux ]; then
  printf '#include <features.h>\n#undef __GLIBC_USE_C2X_STRTOL\n#undef __GLIBC_USE_C23_STRTOL\n#define __GLIBC_USE_C2X_STRTOL 0\n#define __GLIBC_USE_C23_STRTOL 0\n' > "$tmp/old.h"
  old="-DCMAKE_C_FLAGS=-D_GNU_SOURCE=1\ -include\ $tmp/old.h -DLIBC_HAS_STRLCPY=0 -DLIBC_HAS_STRLCAT=0 -DLIBC_HAS_WCSLCPY=0 -DLIBC_HAS_WCSLCAT=0"
fi
eval "set -- $old"
cmake -S "$tmp/SDL3-$v" -B "$tmp/b" -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_DEPLOYMENT_TARGET=15.0 -DSDL_STATIC=ON -DSDL_SHARED=OFF -DSDL_TESTS=OFF -DSDL_EXAMPLES=OFF -DSDL_CAMERA=OFF -DSDL_RENDER=OFF -DCMAKE_INSTALL_LIBDIR=lib -DCMAKE_INSTALL_PREFIX="$sdl/$d" "$@" > "$tmp/cmake.txt" 2>&1 || { cat "$tmp/cmake.txt" >&2; [ "$d" != linux ] || packages "SDL could not be set up; its reasons are above."; exit 1; }
if [ "$d" = linux ]; then
  # Built for the libxkbcommon that is here, SDL would refuse Wayland wherever it is older than 1.10. So it takes the way it has for 1.0.
  h=$(echo "$tmp"/b/include-config-*/build_config/SDL_build_config.h); sed 's/^\(#define SDL_XKBCOMMON_VERSION_MINOR\) .*/\1 0/' "$h" > "$tmp/h"; cat "$tmp/h" > "$h"
  has() { for n in "$@"; do ! grep -q "^#define SDL_$n 1" "$h" || printf ' %s' "${n##*DRIVER_}"; done; }
  video=$(has VIDEO_DRIVER_WAYLAND VIDEO_DRIVER_X11); audio=$(has AUDIO_DRIVER_PIPEWIRE AUDIO_DRIVER_PULSEAUDIO AUDIO_DRIVER_ALSA)
  [ -n "$video" ] && [ -n "$audio" ] || { packages "SDL found no way to open a window, or none to make sound."; exit 1; }
  echo "SDL gets windows from:$video; sound from:$audio"
  case "$video" in *WAYLAND*) ;; *) echo "without Wayland: on a Wayland desktop games run through XWayland" ;; esac
fi
cmake --build "$tmp/b" -j "$(nproc 2>/dev/null || getconf _NPROCESSORS_ONLN)" >/dev/null && cmake --install "$tmp/b" >/dev/null
echo "SDL $v ready in engine/plat/third_party/sdl3/$d"
# What Linux games play their videos with. Systems have no such thing of their own there that is sure to be on every machine.
[ "$d" != linux ] || CC=$cc sh "$tools/build-player.sh" "$PWD/player/linux" || { give "$work"; echo "Everything else is ready. Without the player, games on Linux show no videos." >&2; exit 1; }
keep
