# episode

The files and hashes of recorded play: tar, PNG, NPY and NPZ, WAV, written in Blood without a foreign library. Most people never call this package:
`tools/bones record my_game` makes a whole data set ([docs/WORLD_DATA.md](../../docs/WORLD_DATA.md)), and the calls a game may make are in [`agent`](../agent/README.md).
[DESIGN.md](DESIGN.md) holds the format, every rule behind it and the protocol.

| Call | What it gives |
| --- | --- |
| `tar_add`, `tar_end`, `tar_body`, `tar_until` | archives, and joining them |
| `png`, `npy`, `npz`, `wav` | one file each, as bytes |
| `bytes_f16`, `bytes_f32`, `bytes_u16`, `bytes_u32`, `bytes_i8` | numbers as they lie in an array file |
| `mix`, `mix_text`, `hex` | the hash that says whether two runs went the same way |

## Live
A trainer can hold many games and step them. Each is a process without a window; a line goes in, and the answer comes back with the picture:

```python
import json, os, secrets, socket, subprocess, tempfile, time

class Live:
    def __init__(self, exe, seed, variant, size="128x128", layers="rgb", every=3):
        folder, token, first = tempfile.mkdtemp(), secrets.token_hex(24), f"{seed} {variant}"
        self.game = subprocess.Popen([exe], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=os.environ | dict(
            BONES_LINK=folder + "/link", BONES_LINK_TOKEN=token, BONES_LINK_ONCE="1", BONES_HEADLESS="1", BONES_PAUSED="1", BONES_SIZE=size, BONES_EPISODE=first))
        self.link, self.every, self.asked = socket.socket(socket.AF_UNIX), every, 0
        while self.link.connect_ex(folder + "/link"):
            time.sleep(0.01)
        self.link.sendall((token + "\n").encode())
        self.answers = self.link.makefile("rb")
        for line in ("episode " + first, "step 24 all", f"watch {layers} {size} {every} -"):
            self.ask(line)

    def ask(self, line):
        """The answer, and the pictures that came before it: (what is in them, bytes)."""
        self.asked += 1
        self.link.sendall(f"{self.asked} {line}\n".encode())
        pictures = []
        while True:
            head = json.loads(self.answers.readline())
            if "id" in head:
                return head, pictures
            pictures.append((head, self.answers.read(head["bytes"])))
            if head["bytes"]:
                self.answers.read(1)

    def step(self, inputs=""):
        """`1:26:0:0` presses W (key 26), `2:26:0:0` lets it go, `4:0:5:0` moves the mouse 5 pixels to the right."""
        state, pictures = self.ask(f"act {self.every} {inputs}")
        return pictures, state["reward"], "done" in state, state

    def close(self):
        """The game ends when its link closes, so none stays behind when the trainer crashes."""
        self.answers.close()
        self.link.close()
        self.game.wait()
```
The first step brings two pictures: that of the start and that after it. Run it in the folder of the engine, with a game built by `tools/blood build my_game.main --release -o build/my_game` and `BONES_ASSETS` set to its `assets` folder. **One process plays one episode**: for a reset start a new one, and have the next
loading while the present one plays. `done` with `cut` true means that the camera or the player was put elsewhere: truncated, not terminated.

Measured in `start_third`, a village on foot, 3 ticks a step, on a 20-core ARM machine whose graphics card was 94 % busy with other work besides (load 18 to 33):

| Games at once | Picture | Steps a second in all | Half of the answers within |
| --- | --- | --- | --- |
| 4 | none, state only | 3,725 | 1.0 ms |
| 1 | 128x128 | 10 | 89 ms |
| 4 | 128x128 | 39 | 95 ms |
| 8 | 128x128 | 98 | 79 ms |
| 12 | 128x128 | 98 | 121 ms |
| 1 | 256x256 | 12 | 66 ms |
| 4 | 256x256 | 57 | 70 ms |
| 8 | 256x256 | 109 | 74 ms |
| 8 | 256x256 with all layers | 67 | 117 ms |

The size of the picture hardly matters; the graphics card does. A start took 4 s alone and 12 s with eight games starting at once.
