"""Makes ready what the film `players` shows, from one run of `tools/bones players planted --variant 1`:
the pictures as raw files in build/trailer/views, and players.stage, the text the card reads.

python3 games/trailer/data/views.py ENGINE RUN
ENGINE is the checkout that played, with tracks.patch, which makes tools/players write each round's inputs, verbs and hashes. RUN is the folder
the tool wrote. It played in harbour/, the yard of `planted` with a harbour around it: `--exe` was a script that sets BONES_ASSETS to that folder
and starts the game. Two players do something else at the same moments; the third is the one the tool credits with the finding.
"""
import re
from concurrent.futures import ThreadPoolExecutor
from again import *

HERE, VIEWS = Path(__file__).parent, Path("build/trailer/views")
# What the film calls the players, their verbs, the replay and the finding: a new name is one line here.
NAMES = {"newcomer": "newcomer", "explorer": "explorer", "hurried": "hurried", "rule_breaker": "rule breaker", "replay": "replay", "fell": "found: it fell"}
VERBS = {"take coin": "take the coin", "take chest": "find the chest"}
BESIDE = ("newcomer", "rule_breaker")
# From behind the edge of the quay: the yard on its left, the water on its right.
CAMERA, SEA = "14.2 2.5 {0:.2f} 11.2 -0.3 {1:.2f} 0.85", -2.3
MARKED, GROWS, AGAIN, PROVEN = 2.4, 2.65, 3.0, 4.2
# The outer edge is 96 left and right, in line with the mark and the name. The mark stands in the upper left and the name in the lower left: nothing before y 180, nothing left of x 900 below y 900.
WIDE, HIGH, LEFT, TOP, BIG = 562, 422, (96, 679, 1262), 180, (1200, 675)
LARGE = f"624 {TOP} {BIG[0]} {BIG[1]}"


def short(verb):
    verb = re.sub(r" within .*| -?[\d.]+$", "", verb.split(";")[0])
    verb = re.sub(r"[ _]-?[\d.]+$", "", verb).replace("_", " ")
    return VERBS.get(verb, verb)


def falls(exe, assets, line, inputs, ticks):
    """The ticks at which the ground is gone and the water is reached, and where that is."""
    game, now, gone = Game(exe, assets, line, BIG), ticks - 300, None
    try:
        play(game, inputs, 0, now, (), {})
        while now < ticks:
            x, y, z = play(game, inputs, now, now + 1, (), {})["player"][:3]
            now += 1
            if gone is None and y < -0.05:
                gone = now, z
            if y < SEA:
                return *gone, now
    finally:
        game.end()


def main(engine, run):
    engine, run = Path(engine), Path(run)
    exe, assets = engine / "build/players-planted", HERE / "harbour"
    found = next(f for f in map(json.loads, open(run / "findings.jsonl")) if f["proven"])
    finder, number = found["who"], found["round"]
    line, ticks, verbs, marks, inputs = read_track(run / f"track-{finder}-{number}.txt")
    fall, z, wet = falls(exe, assets, line, inputs, ticks)
    first, camera = fall - round(MARKED * 60), CAMERA.format(z + 6.5, z - 1.2)
    with ThreadPoolExecutor(3) as pool:
        beside = [pool.submit(other, exe, assets, run / f"track-{who}-{number}.txt", first, i) for i, who in enumerate(BESIDE)]
        shown = pool.submit(film, exe, assets, line, inputs, first, first + 210, VIEWS / "view2", *BIG, size=BIG, camera=camera, marks=marks, until=ticks)
        o = [w for i, who in enumerate(BESIDE) for w in view(i, who, beside[i].result(), first, 2.7)]
        same_as(marks, shown.result()[1])
    o += view(2, finder, verbs, first, MARKED, BIG)
    # The replay is a fresh game that gets the inputs once more, to the end of the round; its world is held against the one that was played.
    same = same_as(marks, film(exe, assets, line, inputs, first, fall + 90, VIEWS / "again", *BIG, size=BIG, camera=camera, marks=marks, until=ticks)[1])
    o += [f"view again {VIEWS / 'again'} {BIG[0]} {BIG[1]}", f"ring view2 {MARKED} ff5a4a", f"text {MARKED} {GROWS} {LEFT[2]} 620 76 ff7a6a left bold {NAMES[found['kind']]}", f"text {GROWS + 0.2:.2f} {PROVEN} 1824 870 62 ff7a6a right bold {NAMES[found['kind']]}"]
    # The view grows, then the replay takes its place: the same quay, and the figure stands on it again.
    o += [f"place view2 {GROWS} {LARGE} 0.35", f"place again 0 {LARGE}", "fade again -1 0", f"fade again {AGAIN - 0.1:.1f} 1", f"play again {AGAIN} {fall - first - round((PROVEN - 0.1 - AGAIN) * 60)}", f"ring again {PROVEN - 0.1:.1f} ff5a4a"]
    # The rotten wall also catches who drifts under it, and drops it once more: the film ends with the first fall, when nobody is left in the picture.
    o += [f"hold again {PROVEN + 0.85:.2f}"]
    o += [f"text {AGAIN} {PROVEN} 920 870 62 9fb4d0 left bold {NAMES['replay']}", f"text {PROVEN} 9 1744 870 62 8df0b4 right bold same, {same} of {len(marks)} states", f"tick {PROVEN} 1756 872 68 8df0b4"]
    o[:0] = [f"# Made by games/trailer/data/views.py: round {number} of {', '.join((*BESIDE, finder))} in planted, from tick {first}; the ground is gone at {fall}, the water reached at {wet}; {same} of {len(marks)} states of the replay are the same."]
    (HERE / "players.stage").write_text("\n".join(o) + "\n")
    print("\n".join(o))
    print(f"splash at {MARKED + (wet - fall) / 60:.2f} and {PROVEN - 0.1 + (wet - fall) / 60:.2f}")


def same_as(marks, hashes):
    same = sum(hashes.get(t) == h for t, h in marks.items())
    assert same == len(marks), f"it went another way: {same} of {len(marks)}"
    return same


def other(exe, assets, track, first, i):
    line, ticks, verbs, marks, inputs = read_track(track)
    same_as(marks, film(exe, assets, line, inputs, first, first + 170, VIEWS / f"view{i}", WIDE, HIGH, size=(960, 720), crop="768:576:96:120", marks=marks, until=ticks)[1])
    return verbs


def view(i, who, verbs, first, until, size=(WIDE, HIGH)):
    o = [f"view view{i} {VIEWS / f'view{i}'} {size[0]} {size[1]}", f"place view{i} 0 {LEFT[i]} {TOP} {WIDE} {HIGH}", f"play view{i} 0 0", f"fade view{i} {GROWS if i < 2 else 3.4} 0", f"text -1 2.7 {LEFT[i]} 710 54 9fb4d0 left bold {NAMES[who]}"]
    was = ""
    for k, (at, verb) in enumerate(verbs):
        begin = max((at - first) / 60, -1)
        end = min((verbs[k + 1][0] - first) / 60 if k + 1 < len(verbs) else 9, until)
        if end - begin < 0.25:
            continue
        # The same verb once more is one line.
        if short(verb) == was:
            begin = float(o.pop().split(" ")[1])
        was = short(verb)
        o += [f"text {begin:.3f} {end:.3f} {LEFT[i]} 620 76 ffffff left bold {was}"]
    return o


main(*sys.argv[1:3])
