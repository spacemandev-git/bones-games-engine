#!/bin/sh
# tools/build-wgpu-rays.sh [test]: builds the pinned wgpu-native from source with engine/rhi/native/rays/wgpu-native.patch, which lets C build and
# bind what hardware rays need, and puts it where tools/fetch-native.sh put the released one. Optional: without it games run with rhi.has_rays() false.
# Needs git, a Rust toolchain (rustup.rs; the source names the version) and libclang. A minute or two. tools/fetch-native.sh goes back.
set -eu
cd "$(dirname "$0")/.."; root=$PWD; ver=v29.0.1.1; src=$root/.work/wgpu-native; rays=$root/engine/rhi/native/rays
commit=6aed50955d934ac36049ba8d002034841633ae02
case "$(uname -s)" in
  Darwin) d=macos-arm64; l="-framework Metal -framework QuartzCore -framework Foundation -framework CoreFoundation -framework CoreGraphics -framework IOKit" ;;
  *) d=linux; l="-lm -ldl -lpthread" ;;
esac
t=$root/engine/rhi/third_party/wgpu/$d; h=$t/include/webgpu
[ -f "$h/wgpu.h" ] || { echo "run tools/fetch-native.sh first" >&2; exit 1; }
if [ "${1:-}" != test ]; then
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
  cp "$src/target/release/libwgpu_native.a" "$t/lib/" && cp "$src/ffi/wgpu_rays.h" "$h/"
fi
[ -f "$h/wgpu_rays.h" ] || { echo "the released wgpu-native is in place: no rays"; exit 1; }
mkdir -p build
# shellcheck disable=SC2086
${CC:-cc} -std=gnu17 -I"$t/include" "$rays/probe.c" -L"$t/lib" -lwgpu_native $l -o build/rays_probe && build/rays_probe
