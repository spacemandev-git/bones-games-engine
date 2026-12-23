"""Reads what `tools/bones record` writes. The standard library is enough; with numpy the arrays are numpy's.

python3 docs/world_data.py data/my_game      tells what is in a set, and tries depth, camera and flow of one episode on each other
"""
import ast, io, json, struct, sys, tarfile, zipfile, zlib
from pathlib import Path

try:
    import numpy as np
except ImportError:
    np = None


def samples(shard):
    """All files that share a name, in order: first ("E000123", its actions and objects), then ("E000123-000000", its layers), ..."""
    with tarfile.open(shard) as tar:
        name, parts = None, {}
        for entry in tar:
            own, _, part = entry.name.partition(".")
            if own != name and parts:
                yield name, parts
                parts = {}
            name, parts[part] = own, tar.extractfile(entry).read()
        if parts:
            yield name, parts


def episodes(folder, split="train"):
    """(line of episodes.jsonl, actions of every tick, frames) for each episode of a split."""
    folder = Path(folder)
    about = {e["id"]: e for e in map(json.loads, open(folder / "episodes.jsonl"))}
    for shard in json.load(open(folder / "dataset.json"))["splits"][split]["shards"]:
        episode, frames = None, []
        for name, parts in samples(folder / shard["file"]):
            if "-" in name:
                frames.append(parts)
                continue
            if episode:
                yield episode, ticks, frames
            episode, ticks, frames = about[name], array(parts["actions.npy"]), []
        if episode:
            yield episode, ticks, frames


class Plain:
    """As much of an array as this file needs, for where numpy is missing."""
    def __init__(self, shape, values):
        self.shape, self.values = shape, values

    def __getitem__(self, at):
        step, start = 1, 0
        for size in self.shape[len(at):]:
            step *= size
        for size, i in zip(self.shape, at):
            start = start * size + i
        return self.values[start] if step == 1 else self.values[start * step:(start + 1) * step]


def array(data):
    """An .npy file. Rows from the top: a[y, x]."""
    if np:
        return np.load(io.BytesIO(data))
    end = 10 + int.from_bytes(data[8:10], "little")
    head = ast.literal_eval(data[10:end].decode())
    letter = {"<f2": "e", "<f4": "f", "<u4": "I", "<u2": "H", "|u1": "B", "|i1": "b"}[head["descr"]]
    return Plain(head["shape"], struct.unpack(f"<{(len(data) - end) // struct.calcsize(letter)}{letter}", data[end:]))


def labels(data):
    """All arrays of one labels.npz by their names: depth, ids, classes, normals, flow, marks."""
    if np:
        return dict(np.load(io.BytesIO(data)))
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        return {name.removesuffix(".npy"): array(z.read(name)) for name in z.namelist()}


def picture(data):
    """A .png file of 8 bits a channel, as (height, width, 3). Any image library does the same, faster."""
    at, packed = 8, b""
    while at < len(data):
        size, kind = struct.unpack(">I4s", data[at:at + 8])
        body, at = data[at + 8:at + 8 + size], at + 12 + size
        if kind == b"IHDR":
            wide, high, _, colour = struct.unpack(">IIBB", body[:10])
        packed += body if kind == b"IDAT" else b""
    raw, n = zlib.decompress(packed), {0: 1, 2: 3, 6: 4}[colour]
    row, out, above = wide * n, bytearray(), bytes(wide * n)
    for y in range(high):
        how, line = raw[y * (row + 1)], bytearray(raw[y * (row + 1) + 1:(y + 1) * (row + 1)])
        for i in range(row if how else 0):
            left, up, corner = line[i - n] if i >= n else 0, above[i], above[i - n] if i >= n else 0
            guess = left + up - corner
            near = min((abs(guess - left), 0, left), (abs(guess - up), 1, up), (abs(guess - corner), 2, corner))[2]
            line[i] = line[i] + (0, left, up, (left + up) // 2, near)[how] & 255
        out, above = out + line, line
    rgb = b"".join(bytes(out[i::n] if n > 2 else out[::n]) for i in range(3))
    size = wide * high
    if np:
        return np.frombuffer(rgb, np.uint8).reshape(3, high, wide).transpose(1, 2, 0)
    return Plain((high, wide, 3), bytes(rgb[c * size + i] for i in range(size) for c in range(3)))


def turn(q, v):
    """v turned by the unit quaternion q = (x, y, z, w)."""
    x, y, z, w = q
    tx, ty, tz = 2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])
    return v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx


def to_world(camera, u, v, depth):
    """The place in the world, in metres, of what is seen at (u, v); the middle of the first pixel is (0.5, 0.5). Numbers or whole arrays."""
    fx, fy, cx, cy = camera["k"]
    p = turn(camera["rot"], ((u - cx) / fx * depth, (cy - v) / fy * depth, -depth))
    return tuple(a + b for a, b in zip(camera["pos"], p))


def to_pixel(camera, place):
    """(u, v, depth) of a place in the world; it is in front of the camera when depth > 0."""
    fx, fy, cx, cy = camera["k"]
    x, y, z, w = camera["rot"]
    a, b, c = turn((-x, -y, -z, w), tuple(p - q for p, q in zip(place, camera["pos"])))
    return cx - fx * a / c, cy + fy * b / c, -c


def clips(folder, length, split="train"):
    """What a world model trains on: `length` pictures and the `length - 1` actions between them, never across two episodes."""
    for _, _, frames in episodes(folder, split):
        for start in range(0, len(frames) - length + 1, length):
            part = frames[start:start + length]
            yield [picture(f["rgb.png"]) for f in part], [json.loads(f["json"])["action"]["vector"] for f in part[:-1]]


def try_geometry(frames, still):
    """Mean distance in pixels between where depth and cameras say a still thing was one frame ago, and where the flow says so."""
    off, count = 0.0, 0
    for old, new in zip(frames, frames[1:]):
        then, now = json.loads(old["json"])["camera"], json.loads(new["json"])["camera"]
        seen_now = labels(new["labels.npz"])
        depth, flow, classes = seen_now["depth"], seen_now["flow"], seen_now["classes"]
        high, wide = depth.shape
        for y in range(3, high, 7):
            for x in range(3, wide, 7):
                dx, dy, seen = (float(f) for f in flow[y, x])
                if seen and int(classes[y, x]) in still:
                    u, v, _ = to_pixel(then, to_world(now, x + 0.5, y + 0.5, float(depth[y, x])))
                    off, count = off + ((u - x - 0.5 - dx) ** 2 + (v - y - 0.5 - dy) ** 2) ** 0.5, count + 1
    return off / max(count, 1), count


def main(folder):
    about = json.load(open(Path(folder) / "dataset.json"))
    print(f"{about['game']}: {about['size'][0]} x {about['size'][1]} at {about['fps']} pictures a second, layers {', '.join(about['layers'])}")
    print("actions:", ", ".join(a["name"] for a in about["actions"]))
    for split, s in about["splits"].items():
        print(f"{split}: {s['episodes']} episodes, {s['frames']} frames")
    episode, ticks, frames = next(episodes(folder))
    print(f"{episode['id']}: {len(frames)} frames, {ticks.shape[0]} ticks of input, ended by {episode['end']['why']}, {episode['varied']}")
    if {"depth", "flow", "classes"} <= set(about["layers"]):
        still = {i for name, i in about["classes"].items() if name in ("ground", "road", "building")}
        off, count = try_geometry(frames[:20], still)
        print(f"depth, cameras and flow agree within {off:.3f} pixels at {count} places")
    pictures, actions = next(clips(folder, 8))
    print(f"a clip: {len(pictures)} pictures of {pictures[0].shape}, {len(actions)} actions of {len(actions[0])} numbers")


if __name__ == "__main__":
    main(sys.argv[1])
