#!/bin/bash
# tools/film-layers.sh [draft|2k|4k]: the picture `layers` of the trailer: a walk through games/show_neon, recorded with every layer `tools/bones record` knows,
# and shown by `record_check --film`: picture, depth, normals, objects, classes, motion, 1.2 s each. Every layer is of the same frames as the picture.
# 1920x1080 into build/trailer/shots, or 960x540 into drafts, 2560x1440 into 2k, 3840x2160 into 4k. The recording stays in build/layers and is used again
# until the game or the world changes; it takes 6 GB, 11 in 2k.
# The world is the line in games/trailer/data/layers: seed 87146168710, variant 9, W held from tick 0 on. Frame 0 of the film is tick 24, the film has 456 frames.
# `tools/bones record --seed` does not find this street: in the first take people came from the variant alone, and this seed is one whose dice for them are 0.
set -eu
cd "$(dirname "$0")/.."; kind=shots size=1920x1080 world=games/trailer/data/layers
case "${1:-}" in draft) kind=drafts size=960x540 ;; 2k) kind=2k size=2560x1440 ;; 4k) kind=4k size=3840x2160 ;; '') ;; *) sed -n '2,7p' "$0"; exit 2 ;; esac
set=build/layers/$size out=build/trailer/$kind; mkdir -p "$out" build/layers
# The recording belongs to the program that made it: after a change to the game or the engine it is made anew.
tools/blood build show_neon.main -o build/show_neon; now=$(cat build/show_neon $world/episodes.jsonl | { sha256sum 2>/dev/null || shasum -a 256; })
if [ ! -f "$set/dataset.json" ] || [ "$(cat "$set.of" 2>/dev/null)" != "$now" ]; then rm -rf "${set:?}"
  tools/bones record --again $world --size $size --layers rgb,depth,normals,ids,classes,flow --plain --jobs 1 --out "$set"; echo "$now" > "$set.of"
fi
tools/blood build record_check.main --release -o build/record_check
enc="-c:v libx264 -preset veryfast -crf 7"; [[ $kind = [24]k ]] && ffmpeg -v error -f lavfi -i color=s=256x256:d=0.1 -c:v hevc_nvenc -f null - 2>/dev/null && enc="-c:v hevc_nvenc -preset p5 -profile:v main10 -rc constqp -qp 9"
set -o pipefail
build/record_check --film "$set" "$(sed -n '1s/^{"id":"\([^"]*\)".*/\1/p' "$set/episodes.jsonl")" at=1.2,2.4,3.6,4.8,6 | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -video_size $size -framerate 60 -i - -frames:v 456 \
  -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le $enc -color_primaries bt709 -color_trc bt709 -colorspace bt709 "$out/layers.part.mkv" || { [ -s "$out/layers.part.mkv" ] || exit 1; } # it stops after 456 frames, and the program notices
mv "$out/layers.part.mkv" "$out/layers.mkv"
n=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$out/layers.mkv"); [ "$n" = 456 ] || { echo "FAIL layers: $n frames of 456"; exit 1; }
ffmpeg -v error -y -i "$out/layers.mkv" -vf "select='not(mod(n,36))',scale=640:-2,tile=4x3:padding=4" -frames:v 1 "$out/layers.jpg"; echo "ok   layers: $n frames"
