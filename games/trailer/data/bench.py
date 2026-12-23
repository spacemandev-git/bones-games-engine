"""Makes ready what the film `bench` shows, from one table of `tools/bones bench run GAME --json bench.json` and the runs it counts:
the pictures as raw files in build/trailer/views, and bench.stage, the text the card reads. `tools/film-bench.sh` does this and films it.

python3 games/trailer/data/bench.py RUNS CHECKOUT
The table is bench.json beside this file. RUNS is the folder with its `.run` files, CHECKOUT the state of Bones that played them, with the game as build/bench-GAME.
Shown are the player at the head of the table and `random`, each in the first five seeds. Every tile is a run handed in, played once more from its
inputs up to its end, where its time appears; at the right stands the median of these five. Nothing is shown when `bench score` counts a run otherwise
than the table does or names another build, when the guide of CHECKOUT (or GUIDE=FILE) tells other numbers, or when a run goes another way than it was noted.
"""
import re
from concurrent.futures import ThreadPoolExecutor
from again import *

HERE, VIEWS, SHOWN = Path(__file__).parent, Path("build/trailer/views"), 5
WIDE, HIGH, NEAR = 277, 330, "504:600:388:90"


def fit(text, size, room):
    """The size at which bold letters fit into `room` pixels, at most `size`."""
    wide = sum({".": 0.31, " ": 0.26, "i": 0.29, "l": 0.29, "r": 0.41, "m": 0.93, "w": 0.86}.get(c, 0.65) for c in text)
    return min(size, int(room / wide))


def counted(checkout, table, files):
    """What `bench score` makes of the runs, by the file's name."""
    # The store of another checkout's builds is no use there.
    env = {k: v for k, v in os.environ.items() if k != "BLOOD_DB"}
    told = subprocess.run(["tools/bones", "bench", "score", *(str(f.resolve()) for f in files)], cwd=checkout, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True).stdout
    assert f"build {table['build']}," in told, f"{checkout} is not the state that played build {table['build']}: {told[-600:]}"
    return {Path(name).name: {m: float(v) for m, v in re.findall(r"(\w+) ([\d.]+)", values)} for name, values in re.findall(r"^(\S+\.run): (.*?);", told, re.M)}


def tile(checkout, game, name, file, frames, seed):
    run = json.loads(file.read_text())
    last = run["ticks"]
    line = f"{seed} {seed} cut=100000000" + (" senses=1" if run["senses"] else "")
    inputs = [(int(q[0]), int(q[1]), int(q[2]), q[3], q[4]) for q in run["inputs"]]
    marks = {m["tick"]: m["hash"] for m in run["hashes"] if m["tick"] <= last}
    _, hashes, _ = film(checkout / f"build/bench-{game}", checkout / f"games/{game}/assets", line, inputs, last - frames, last, VIEWS / name, WIDE, HIGH, marks=marks, crop=NEAR)
    assert marks and all(hashes[t] == h for t, h in marks.items()), f"{name} went another way"
    for old in VIEWS.glob(f"{name}/*.rgba"):
        if int(old.stem) > frames:
            old.unlink()
    return len(marks)


def main(runs, checkout):
    runs, checkout, table, o = Path(runs), Path(checkout), json.loads((HERE / "bench.json").read_text()), []
    game, guide = table["game"], Path(os.environ.get("GUIDE") or checkout / "docs/BENCH.md").read_text()
    rows = [next(r for r in table["rows"] if r["player"] == "random"), table["rows"][0]]
    file = lambda row, n: runs / f"{row['player']}.{row['sees']}.{table['clock']}.{n}.run"
    # Of each player the five values that are shown, by seed.
    shown = [{n: {m["measure"]: m["each"][k] for m in row["measures"]} for k, n in enumerate(row["seeds"][:SHOWN])} for row in rows]
    again = counted(checkout, table, [file(row, n) for row, some in zip(rows, shown) for n in some])
    for row, some in zip(rows, shown):
        for n, values in some.items():
            assert all(abs(again[file(row, n).name][m] - v) <= 0.00501 for m, v in values.items()), f"{file(row, n)}: {again[file(row, n).name]}, but {values} in the table"
        # Five are an odd number: the one in the middle is a run that is shown. Who did not get there comes after all who did.
        row["median"] = sorted((v["finished"] != 1, v["time"]) for v in some.values())[SHOWN // 2]
        line = ", ".join(f"{v['time']:.2f}" for v in some.values()) + f", median {row['median'][1]:.2f}"
        line = f"{row['player']} " + (line if any(v["finished"] == 1 for v in some.values()) else f"{row['median'][1]:.0f} each time")
        assert line in " ".join(guide.replace("`", "").split()), f"the guide does not say: {line}"
        print(line)
    told = lambda time, there: f"{time:.2f} s" if there else f"> {time:.0f} s"
    with ThreadPoolExecutor(3) as pool:
        played = [pool.submit(tile, checkout, game, f"{row['player']}{n}", file(row, n), 36 * (k + 1), n) for row, some in zip(rows, shown) for k, n in enumerate(some)]
        states = sum(p.result() for p in played)
    o += ["text -1 9 1824 866 60 9fb4d0 right thin time to the windmill"]
    for r, tone in enumerate(("ffb07c", "8df0b4")):
        top, player = 180 + r * 340, rows[r]["player"]
        o += [f"text -1 9 1824 {top} {fit(player, 68, 296)} {tone} right bold {player}"]
        for k, (n, values) in enumerate(shown[r].items()):
            name, x, t = f"{player}{n}", 96 + k * 285, 0.6 * (k + 1)
            there = values["finished"] == 1
            time = told(values["time"], there)
            o += [f"view {name} {VIEWS / name} {WIDE} {HIGH}", f"place {name} 0 {x} {top} {WIDE} {HIGH}", f"play {name} 0 0", f"hold {name} {t:.1f}"]
            o += [f"box {t:.1f} 9 {x - 2} {top + HIGH - 74} 266 80 0b0e14", f"text {t:.1f} 9 {x + 10} {top + HIGH - 70} {fit(time, 66, 250)} {'ffffff' if there else tone} left bold {time}"]
        time = told(rows[r]["median"][1], not rows[r]["median"][0])
        o += [f"text 3.6 9 1824 {top + 92} {fit(time, 80, 300)} {tone} right bold {time}", f"text 3.6 9 1824 {top + 204} 60 9fb4d0 right thin median"]
    o[:0] = [f"# Made by games/trailer/data/bench.py: {game}, task {table['task']}, build {table['build']}, bench {table['bench']}; all {states} states noted in the runs came again."]
    (HERE / "bench.stage").write_text("\n".join(o) + "\n")


main(*sys.argv[1:])
