"""Plays the inputs of a run once more in a fresh game, over the link of engine/agent, and keeps what the film shows: a picture for each tick, and the world's hash.
`film` gives (hashes by tick, the last state); the pictures go to OUT/00000.rgba and on. A run is (episode line, [(tick, kind, code, x, y)])."""
import io, json, os, secrets, socket, subprocess, sys, tarfile, tempfile, time
from pathlib import Path


class Game:
    def __init__(self, exe, assets, line, size=(1280, 720)):
        self.dir = tempfile.TemporaryDirectory(prefix="b")
        path, token = f"{self.dir.name}/s", secrets.token_hex(16)
        env = {k: v for k, v in os.environ.items() if not k.startswith(("BONES_", "KIT_"))}
        env |= dict(BONES_LINK=path, BONES_LINK_TOKEN=token, BONES_LINK_IDLE="120", BONES_HEADLESS="1", BONES_PAUSED="1", BONES_LAZY="1", BONES_SIZE="%dx%d" % size, BONES_SAVE=f"{self.dir.name}/save", BONES_ASSETS=str(assets), BONES_EPISODE=line)
        self.log = open(f"{self.dir.name}/log", "wb")
        self.child = subprocess.Popen([str(Path(exe).resolve())], env=env, stdin=subprocess.DEVNULL, stdout=self.log, stderr=self.log)
        self.link, self.asked = socket.socket(socket.AF_UNIX), 0
        for _ in range(6000):
            try:
                self.link.connect(path)
                break
            except OSError:
                assert self.child.poll() is None, open(self.log.name).read()[-2000:]
                time.sleep(0.02)
        self.link.sendall(f"{token}\n".encode())
        self.back = self.link.makefile("rb")
        while True:
            told = self.ask(f"episode {line}", False)
            if "again" not in told:
                break
        assert told.get("ok"), told

    def ask(self, request, must=True):
        self.asked += 1
        self.link.sendall(f"{self.asked} {request}\n".encode())
        line = self.back.readline()
        assert line, open(self.log.name).read()[-2000:]
        told = json.loads(line)
        assert told.get("ok") or not must, (request[:80], told)
        return told

    def end(self):
        self.child.kill()
        self.child.wait()
        self.dir.cleanup()


def play(game, inputs, now, to, marks, hashes):
    """Plays on to tick `to` and notes the hash at each of `marks`."""
    told = None
    for stop in sorted({m for m in marks if now < m < to} | {to}):
        part = [e for e in inputs if now <= e[0] < stop]
        told = game.ask(f"act {stop - now} " + " ".join(f"{e[1]}:{e[2]}:{e[3]:g}:{e[4]:g}@{e[0] - now}" for e in part))
        hashes[stop] = told["hash"]
        now = stop
    return told


def film(exe, assets, line, inputs, first, last, out, wide, high, step=1, marks=(), size=(1280, 720), camera="", crop="iw:ih", until=0):
    """Pictures of the ticks `first` to `last`, every `step`, cut to `crop` and scaled to wide x high. `camera` looks from elsewhere (eye, target, angle); the play stays as it was. It plays on to `until` without pictures."""
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    # Clouds and light settle over some pictures, which nobody sees.
    begin = max(first - 24 * step, 0)
    game, hashes = Game(exe, assets, line, size), {}
    try:
        if begin:
            play(game, inputs, 0, begin, marks, hashes)
        if camera:
            game.ask(f"camera {camera}")
        roll = Path(game.dir.name) / "roll"
        game.ask(f"watch rgb {size[0]}x{size[1]} {step} {roll}")
        told = play(game, inputs, begin, last, marks, hashes)
        game.ask("watch off")
        if until > last:
            told = play(game, inputs, last, until, marks, hashes)
        pictures = []
        for tar in sorted(Path(game.dir.name).glob("roll*.tar")):
            with tarfile.open(tar) as t:
                pictures += [(m.name, t.extractfile(m).read()) for m in t if m.name.endswith("rgb.png")]
    finally:
        game.end()
    pictures = sorted(pictures)[(first - begin) // step:]
    pipe = ["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", "60", "-c:v", "png", "-i", "-", "-vf", f"crop={crop},scale={wide}:{high}:flags=area",
            "-start_number", "0", "-f", "image2", "-c:v", "rawvideo", "-pix_fmt", "rgba", str(out / "%05d.rgba")]
    subprocess.run(pipe, input=b"".join(p for _, p in pictures), check=True)
    return len(pictures), hashes, told


def read_track(file):
    """(episode line, ticks, [(tick, verb)], {tick: hash}, inputs) of a round."""
    line, ticks, verbs, marks, inputs = "", 0, [], {}, []
    for l in open(file):
        w = l.rstrip("\n").split(" ")
        if l.startswith("# episode "):
            line = " ".join(w[2:])
        elif l.startswith("# ticks "):
            ticks = int(w[2])
        elif l.startswith("# hash "):
            marks[int(w[2])] = w[3]
        elif l.startswith("# verb "):
            verbs.append((int(w[2]), " ".join(w[3:])))
        elif not l.startswith("#") and l.strip():
            inputs.append((int(w[0]), int(w[1]), int(w[2]), float(w[3]), float(w[4])))
    return line, ticks, verbs, marks, inputs
