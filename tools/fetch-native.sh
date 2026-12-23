#!/bin/sh
# Fetches pinned wgpu-native and builds pinned SDL3 as static libraries under engine/rhi/third_party. Needs cmake, and on Linux
# also unzip and the development packages of X11 or Wayland and of PulseAudio, PipeWire or ALSA, or the game gets no window or sound.
set -eu
sum() { if command -v shasum >/dev/null; then shasum -a 256 -c -; else sha256sum -c -; fi; }
cd "$(dirname "$0")/../engine/rhi/third_party" 2>/dev/null || { mkdir -p "$(dirname "$0")/../engine/rhi/third_party"; cd "$(dirname "$0")/../engine/rhi/third_party"; }
ver=v29.0.1.1
case "$(uname -sm)" in
  "Darwin arm64") a=wgpu-macos-aarch64-release.zip; d=macos-arm64; h=a5797a37b1adf720bcd5dcffb291edbbd5b7b14be0a3874c28e6393a655a7a3e ;;
  "Linux x86_64") a=wgpu-linux-x86_64-release.zip; d=linux; h=95a4d90c071005a98d03eab348beaa6b07e16eb00d1dcdb9f8348f75eb97ec5a ;;
  "Linux aarch64") a=wgpu-linux-aarch64-release.zip; d=linux; h=015fcdf1dbae82e614a783cc38017e5399ae0927a889fe9b69c9b664bc61b47a ;;
  *) echo "no pinned wgpu-native for $(uname -sm)" >&2; exit 1 ;;
esac
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
curl -fsSL "https://github.com/gfx-rs/wgpu-native/releases/download/$ver/$a" -o "$tmp/$a"
echo "$h  $tmp/$a" | sum
mkdir -p "wgpu/$d" && unzip -qo "$tmp/$a" -d "wgpu/$d" && rm -f "wgpu/$d"/lib/*.dylib "wgpu/$d"/lib/*.so "wgpu/$d/include/webgpu/wgpu_rays.h"
echo "wgpu-native $ver ready in third_party/wgpu/$d"
v=3.4.14
curl -fsSL "https://github.com/libsdl-org/SDL/releases/download/release-$v/SDL3-$v.tar.gz" -o "$tmp/sdl.tgz"
echo "30d4aa2b3037718142b32dffd4e72f917ebb6cc5227150e7bb9c45efb2153aeb  $tmp/sdl.tgz" | sum
tar xzf "$tmp/sdl.tgz" -C "$tmp"
cmake -S "$tmp/SDL3-$v" -B "$tmp/b" -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_DEPLOYMENT_TARGET=15.0 -DSDL_STATIC=ON -DSDL_SHARED=OFF -DSDL_TESTS=OFF -DSDL_EXAMPLES=OFF -DSDL_CAMERA=OFF -DSDL_RENDER=OFF -DCMAKE_INSTALL_LIBDIR=lib -DCMAKE_INSTALL_PREFIX="$PWD/sdl3/$d" >/dev/null
cmake --build "$tmp/b" -j "$(getconf _NPROCESSORS_ONLN)" >/dev/null && cmake --install "$tmp/b" >/dev/null
echo "SDL $v ready in third_party/sdl3/$d"
