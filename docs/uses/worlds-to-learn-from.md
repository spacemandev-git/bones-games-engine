# Worlds to learn from

Any game made with Bones can record itself as training data for a **world model**: a model that learns how a world looks and what actions do to it. You get pictures, the input that led from each
to the next, and exact labels: distance, which thing, what kind of thing, the slope of surfaces, how every spot moved. The files are plain tar, PNG, NumPy and JSON. Nothing of ours is needed to read them.

![Six moments of one game, each as a row: picture, distance, slope, things, classes, motion](worlds-to-learn-from.webp)

*Six moments from the small set recorded below. From left to right: picture, distance, slope of the surface, things, classes, motion. Each variant has its own season, sky, houses and hero.*

**You need** a working checkout ([README, Quick start](../../README.md#quick-start)) and Python 3. For the loader at the end: `pip install numpy torch pillow`.
**Recording needs a graphics card**, also with `--layers none`. Everything after it does not. Without a card, make a small set of boxes with exact labels and go on at step 4 with `data/sample`:
`tools/blood build record_check.main -o build/record_check`, then `build/record_check --sample data/sample`.
An **episode** is one uncut stretch of play. A **variant** is a number from which the game makes another world.

## From nothing to a batch of clips

**1. Take a game.** Yours, or a new one. The starter `third` already knows how to make variants.
```sh
tools/bones new sheep_run --kind third
```

**2. Record.** Four episodes of ten seconds, with all labels, in four variants, of which one is kept for testing only.
```sh
tools/bones record sheep_run --episodes 4 --length 10 --layers rgb,depth,ids,classes,normals,flow \
    --variants 4 --hold-out 25% --players goals=1,explore=1 --out data/sheep_layers
```
```
sheep_run makes its own variants
sheep_run is walked: forward, back, left, right, jump, run
0.01 h of play are 800 pictures; about 285.7 MB more, and 30.0 s or longer with 4 games at once
data/sheep_layers: 4 episodes, 800 pictures, 0.01 h, 347.2 MB; 0 dropped, 0 broke
keys: forward 91.6 %, back 0.9 %, left 19.0 %, right 9.5 %, jump 1.3 %, run 40.5 %
thin: the goal "mill" was met in 0 of 4 episodes
thin: 91 of 121 squares were seen only once
```
That took 109 seconds on a very busy Mac, building the game included. **Two players** did the playing: `goals` seeks the goals, `explore` looks for places it has not seen. The numbers behind
them are shares, not counts: `goals=1,explore=1` is half and half, `goals=3,explore=1` three episodes in four.
Lines that begin with `thin:` tell what the set lacks. A small set lacks a lot.

**3. Check it.** The checker shares no code with the recorder and looks for what spoils a set: labels one picture late, sudden cuts, a player who moves without input, a world in both training and test.
The first command also builds the checker as a program, `build/record_check`, which can do more. The second draws a sheet of `6` moments from all over the set; `3` picks which, any other number gives others.
```sh
tools/bones record --check data/sheep_layers
build/record_check --sheet data/sheep_layers build/sheet.png 6 3      # the picture above; look at it before you record for days
```
```
depth of 99.6 % of the pixels meets the picture before; ids of 100.0 %; normals of 99.0 % fit the slope
flow against camera and depth, still things: half within 0.01 px, 95 % within 0.01 px
ok: no fault found
```

**4. See what is inside.** [world_data.py](../world_data.py) is a complete reader in one file, and the standard library is enough for it.
```sh
python3 docs/world_data.py data/sheep_layers
```
```
sheep_run: 256 x 256 at 20 pictures a second, layers rgb, depth, ids, classes, normals, flow
train: 3 episodes, 600 frames
test: 1 episodes, 200 frames
E000000: 200 frames, 597 ticks of input, ended by time, {'sky': 'golden hour', 'season': 'dry', 'hero': 'knight', 'houses': 'adobe', 'sun height': '8.0'}
depth, cameras and flow agree within 0.004 pixels at 20702 places
a clip: 8 pictures of (256, 256, 3), 7 actions of 18 numbers
```

**5. Open an episode yourself.** Save this as `look.py` in the checkout:
```python
import json, sys
sys.path.insert(0, "docs")
import world_data as wd

episode, ticks, frames = next(wd.episodes("data/sheep_layers"))        # the first of the split "train"
print(episode["id"], episode["varied"])
now, info = wd.labels(frames[40]["labels.npz"]), json.loads(frames[40]["json"])
print(list(now))
print("in the middle of the picture:", now["depth"][128, 128], "m away, thing", now["ids"][128, 128])
print("the player did", info["action"]["vector"][:6])
```
```
E000000 {'sky': 'golden hour', 'season': 'dry', 'hero': 'knight', 'houses': 'adobe', 'sun height': '8.0'}
['depth', 'ids', 'classes', 'normals', 'flow', 'marks']
in the middle of the picture: 7.133 m away, thing 576
the player did [1.0, 0.0, 0.0, 0.0, 0.0, 1.0]
```
`marks` comes along with the labels, unasked. It is 0 where the labels of a pixel can be taken as they are, and tells otherwise why not: 1 glass, smoke or rain lies in front, 2 nobody
described this surface, 4 an edge.
The six numbers are forward, back, left, right, jump, run: this player ran straight ahead. `dataset.json` names all of them.

**6. Feed a model.** Clips of 16 pictures and the 15 actions between them, as PyTorch batches. Save as `loader.py`:
```python
import io, json, sys
sys.path.insert(0, "docs")
import numpy as np, torch, world_data as wd
from PIL import Image
from torch.utils.data import DataLoader, IterableDataset, get_worker_info

class Clips(IterableDataset):
    """`length` pictures and the `length - 1` actions between them, never across two episodes. Each worker takes its own episodes."""
    def __init__(self, folder, length=16, split="train"):
        self.folder, self.length, self.split = folder, length, split

    def __iter__(self):
        me = get_worker_info()
        for i, (_, _, frames) in enumerate(wd.episodes(self.folder, self.split)):
            if me and i % me.num_workers != me.id:
                continue
            for at in range(0, len(frames) - self.length + 1, self.length):
                part = frames[at:at + self.length]
                yield (torch.stack([torch.from_numpy(np.array(Image.open(io.BytesIO(f["rgb.png"])))) for f in part]),
                       torch.tensor([json.loads(f["json"])["action"]["vector"] for f in part[:-1]]))

if __name__ == "__main__":
    for pictures, actions in DataLoader(Clips("data/sheep_layers"), batch_size=4, num_workers=2):
        print(pictures.shape, pictures.dtype, actions.shape)
```
```
torch.Size([4, 16, 256, 256, 3]) torch.uint8 torch.Size([4, 15, 18])
…                                                                        nine batches in all
```
Use Pillow or another image library for the pictures, as here. `world_data.picture` needs none, and is far too slow to train with.

## What else is possible

- **Your own game.** Every game that opens the link of `agent` can be recorded, so all starters and everything on `kit`. In a `kit` game the recorder varies sun, clouds, haze and fog by
  itself; the place stays the same.
  For other worlds ask for `variant()` at the start of `frame`, and make the world from that number alone (without `kit` it is `g.agent`):
  ```blood
  if g.k.agent.variant() is .Some(v) {                              // once, when an episode begins
      let height = agent.between(v, "sun height", 8.0, 60.0)        // each choice has a name, so a new one leaves the others as they are
      let trees = 5 + agent.choose(v, "trees", 40)                  // 5 to 44; now build the world from the two
      g.k.agent.varied("trees", "$trees")                           // written down with the episode
  }
  ```
  `games/sheep_run/variant.blood` is a whole one. `BONES_VARIANT=7 tools/shot.sh sheep_run build/v7.png` shows variant 7 without recording. More: [From a game to a data
  set](../WORLD_DATA.md#from-a-game-to-a-data-set).
- **Rewards and ends**: `agent.reward("coin", 1.0)` and `agent.done("fell into the lake")`.
- **The same episodes, other pictures**: `tools/bones record --again data/sheep_layers --size 512x288 --layers rgb,depth --out data/sheep_wide` plays them again and draws them larger. A set
  can be handed on as its recipe.
- **What if**: `--episodes 8 --branches 4` records two moments, each going on in four ways with other actions.
- **More, or longer**: `--hours 10 --jobs 8`. The same command goes on where a stopped one ended.
- **Your own player**: `--yours "python3 my_player.py"` lets your program see the state and choose the input; `--script FILE` plays a file. [How it speaks](../../tools/record/README.md#players).
- **Who plays better?** `tools/bones bench run start_third` lets your program and ours play a task over many worlds and prints a table; `bench models` checks what a model predicts: [Bench](../BENCH.md). A player runs on your machine with your rights; the Bench measures honest players, it does not catch every cheat. No learned model has been measured.
- **Find faults by playing**: `tools/bones players my_game`: [Players](../PLAYERS.md).
- **See it before you record**: `tools/dev.sh show_worlds` shows the labels live beside the picture, another world for every number, and four futures of one moment. It records nothing.
- **Other worlds to begin with**: `rally` (a car on a hill road, three kinds of weather) and `show_neon` (a street at night in the rain) make variants too.

`tools/bones record --help` lists every option.

## Limits

- **The state repeats bit for bit, pictures nearly.** The same build and seed give the same play on any machine. No second graphics card has been tried: expect the last bits of a colour to differ there.
- **Glass, smoke, rain and mirrors** have no distance or motion of their own; the label shows the solid surface behind, or the surface of the mirror. `marks` tells where.
- **It is a game.** A model learns the physics, light and people that the game has, not nature. The players that come with it know keys, places and markers, not the rules of a game: they do
  not act like people, and in some games they do not get far. There, let your own program play (`--yours`).
- **Size**: 0.4 to 0.6 MB a moment with all labels at 256 × 256, by game, and here 0.12 MB for the picture alone. The recorder says before it starts what it will need; that is an estimate,
  and the set above came out a fifth larger.
- **Speed** hangs on the game, the labels and the machine. The recorder prints its own. An M4 Mac that was busy with other work recorded 3.9 hours of play in an hour: 8 episodes of 30
  seconds at 256 × 256 with all labels, four games at once, 4,800 pictures and 2.1 GB in 74 seconds. Short episodes come out slower, for each game has to start. Try a minute before you plan
  a week.
- What you record from your own game is yours. Models and sounds of others must allow it, and other people's play needs their consent: [Whose data it is](../WORLD_DATA.md#whose-data-it-is).

Every file, field and unit is described in [WORLD_DATA.md](../WORLD_DATA.md).
