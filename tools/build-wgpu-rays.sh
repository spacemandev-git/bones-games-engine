#!/bin/sh
# Build the pinned wgpu-native with ray queries. Probe before installing. See docs/RAY_TRACING.md.
# test, pack, install ARCHIVE SHA256 and restore need no Rust toolchain.
set -eu
archive=${2:-}
case "$archive" in /*) ;; *) archive=$PWD/$archive ;; esac
cd "$(dirname "$0")/.."; root=$PWD; ver=v29.0.1.1; src=$root/.work/wgpu-native; rays=$root/engine/rhi/native/rays
commit=6aed50955d934ac36049ba8d002034841633ae02
case "$(uname -s)" in
  Darwin) d=macos-arm64; l="-framework Metal -framework QuartzCore -framework Foundation -framework CoreFoundation -framework CoreGraphics -framework IOKit" ;;
  *) d=linux; l="-lm -ldl -lpthread" ;;
esac
t=$root/engine/rhi/third_party/wgpu/$d; h=$t/include/webgpu
[ -f "$h/wgpu.h" ] || { echo "run tools/fetch-native.sh first" >&2; exit 1; }
lib=libwgpu_native.a
backup=$t/lib/$lib.stock-$ver
digest() { if command -v shasum >/dev/null; then shasum -a 256 "$1"; else sha256sum "$1"; fi; }
probe() {
  mkdir -p build
  # shellcheck disable=SC2086
  ${CC:-cc} -std=gnu17 -I"$1/include" "$rays/probe.c" "$1/lib/$lib" $l -o build/rays_probe
  build/rays_probe
}
case "${1:-build}" in
  test|pack)
    [ -f "$h/wgpu_rays.h" ] || { echo "the released wgpu-native is in place: no rays" >&2; exit 1; }
    probe "$t"
    if [ "$1" = pack ]; then
      out=$root/build/wgpu-rays-$ver-$(uname -s)-$(uname -m).tar.gz
      COPYFILE_DISABLE=1 tar -czf "$out" -C "$t" "lib/$lib" include/webgpu/wgpu_rays.h -C "$root" THIRD_PARTY.md engine/rhi/native/rays/wgpu-native.patch
      digest "$out"
    fi
    exit 0 ;;
  restore)
    [ -f "$h/wgpu_rays.h" ] || { echo "the released wgpu-native is already in place"; exit 0; }
    [ -f "$backup" ] || { echo "no saved library, use tools/fetch-native.sh" >&2; exit 1; }
    rm -f "$h/wgpu_rays.h"
    mv "$backup" "$t/lib/$lib"
    exit 0 ;;
  build) ;;
  install) [ "$#" = 3 ] || { echo "install needs ARCHIVE SHA256" >&2; exit 1; } ;;
  *) echo "usage: $0 [build|test|pack|install ARCHIVE SHA256|restore]" >&2; exit 1 ;;
esac
stage=$(mktemp -d "$t/.candidate.XXXXXX")
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/include/webgpu" "$stage/lib"
cp "$h/webgpu.h" "$h/wgpu.h" "$stage/include/webgpu/"
if [ "${1:-build}" = install ]; then
  cp "$archive" "$stage/archive"
  sum=$(digest "$stage/archive")
  [ "${sum%% *}" = "$3" ] || { echo "wrong SHA256 for ray library" >&2; exit 1; }
  tar -xOzf "$stage/archive" engine/rhi/native/rays/wgpu-native.patch > "$stage/patch"
  cmp "$stage/patch" "$rays/wgpu-native.patch"
  for file in "lib/$lib" include/webgpu/wgpu_rays.h; do tar -xOzf "$stage/archive" "$file" > "$stage/$file"; done
else
  command -v cargo >/dev/null || { echo "no cargo: install Rust from https://rustup.rs" >&2; exit 1; }
  [ -d "$src/.git" ] || git clone -q --depth 1 --branch "$ver" https://github.com/gfx-rs/wgpu-native "$src"
  [ "$(git -C "$src" rev-parse "refs/tags/$ver^{commit}")" = "$commit" ] || { echo "wrong wgpu-native revision for $ver" >&2; exit 1; }
  git -C "$src" checkout --detach -qf "$commit"
  git -C "$src" clean -qfd
  git -C "$src" submodule update --init --recursive --checkout
  mods=$(git -C "$src" submodule status --recursive)
  if printf '%s\n' "$mods" | grep -q '^[-+U]'; then echo "wrong wgpu-native submodule revision" >&2; exit 1; fi
  git -C "$src" diff --quiet --ignore-submodules=none HEAD
  git -C "$src" apply "$rays/wgpu-native.patch"
  # The release of macOS that SDL is built for, too; the linker complains about objects made for a later one.
  (cd "$src" && MACOSX_DEPLOYMENT_TARGET=15.0 cargo build --release --locked)
  cp "$src/target/release/$lib" "$stage/lib/"
  cp "$src/ffi/wgpu_rays.h" "$stage/include/webgpu/"
fi
probe "$stage"
if [ ! -f "$h/wgpu_rays.h" ]; then cp "$t/lib/$lib" "$backup"; fi
mv "$stage/lib/$lib" "$t/lib/$lib"
mv "$stage/include/webgpu/wgpu_rays.h" "$h/"
