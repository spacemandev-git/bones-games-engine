from world_data import *
runs = episodes("data/start_third")
run, actions, frames = next(runs)
now = frames[336]
rgb = picture(now["rgb.png"])
seen = labels(now["labels.npz"])
# The film `reading` types the six lines above. Those below write down what they returned, beside this file, for it to show:
#   tools/bones record --again DIR --fps 60 --size 960x540 --layers rgb,depth,ids,classes,normals,flow --out data/start_third
#   PYTHONPATH=docs python3 games/trailer/data/reading.py
import math

HERE = Path(__file__).parent
HIGH, WIDE = seen["depth"].shape


def save(name, high, wide, colour):
    rows = b"".join(b"\0" + bytes(c for x in range(wide) for c in colour(y, x)) for y in range(high))
    part = lambda kind, data: struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    head = struct.pack(">IIBBBBB", wide, high, 8, 2, 0, 0, 0)
    (HERE / f"reading_{name}.png").write_bytes(b"\x89PNG\r\n\x1a\n" + part(b"IHDR", head) + part(b"IDAT", zlib.compress(rows, 9)) + part(b"IEND", b""))


def mean(y, x):
    four = [rgb[y * 2 + j, x * 2 + i] for j in (0, 1) for i in (0, 1)]
    return [sum(int(p[c]) for p in four) // 4 for c in range(3)]


def near(y, x):  # near is light, far is dark, by the logarithm from 2 m to 120 m
    k = 1 - math.log(min(max(float(seen["depth"][y * 2, x * 2]), 2), 120) / 2) / math.log(60)
    return int(20 + 235 * k), int(28 + 205 * k ** 1.3), int(70 + 110 * k ** 2)


def paint(y, x):  # every thing a colour of its own
    n = int(seen["ids"][y * 2, x * 2])
    return [40 + zlib.crc32(b"129 %d %d" % (n, c)) % 200 for c in range(3)] if n else (24, 28, 38)


MOST = [max(abs(float(actions[t, y])) for t in range(actions.shape[0])) or 1 for y in range(actions.shape[1])]


def held(y, x):  # one line for each control, one column for each tick: how far it was pushed, of its most
    k = (abs(float(actions[x, y])) / MOST[y]) ** 0.5
    return [int(a + (b - a) * k) for a, b in zip((22, 27, 38), (111, 188, 255))]


save("rgb", HIGH // 2, WIDE // 2, mean)
save("depth", HIGH // 2, WIDE // 2, near)
save("normals", HIGH // 2, WIDE // 2, lambda y, x: [int(seen["normals"][y * 2, x * 2][c]) + 128 for c in range(3)])
save("ids", HIGH // 2, WIDE // 2, paint)
save("actions", actions.shape[1], actions.shape[0], held)
shapes = {"actions": actions, "rgb": rgb, **seen}
(HERE / "reading.txt").write_text("".join(f"{name} {a.shape}\n" for name, a in shapes.items()))
