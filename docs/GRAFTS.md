# Grafts: mods for Bones games

A **graft** is a mod: something a player adds to a finished game. It is grown onto a body it was not born with, hence the name. A graft can bring new looks, new creatures,
new rules, or a whole new way to play. Its rules are written in Blood, the whole language, and run in a closed box inside the game, in browsers too.

![Four pictures: a garden in snow, a wolf that attacks the hero, two shining drops to gather, and the menu page Mods with its switches](grafts.webp)

*The game `start_top` with three grafts from this repository, and the menu page where players switch them.*

- [Play with grafts](#play-with-grafts)
- [Your first graft in ten minutes](#your-first-graft-in-ten-minutes)
- [What a graft can do, and what it cannot](#what-a-graft-can-do-and-what-it-cannot)
- [Let your own game take grafts](#let-your-own-game-take-grafts)
- [Several players](#several-players)
- [Speed](#speed)
- [Organ or graft?](#organ-or-graft)

## Play with grafts
You need no tools and no compiler. A graft is one file that ends in `.graft`.

- **Drop the file on the game's window**, or on its page in the browser. It is on at once and stays with your saves.
- **The page Mods in the title menu** lists what you have and switches it. The next round has it.
- **Many at once**: put the files into the folder `grafts` beside the game's other files.
- **On the web** whoever publishes a game can put grafts beside it, and a link switches them on: `…/index.html?BONES_GRAFTS=grafts/ghost_wolf.graft`. A link cannot bring files from
  anywhere else, for anybody can write one: get the file and drop it on the page.

**Whom to trust.** Grafts run in a closed box that nobody independent has checked yet. Switch on only grafts from authors you trust.

A graft that breaks is let go of, and the game goes on without it. Its line on the page Mods says why.

## Your first graft in ten minutes
You need this repository and the Blood compiler ([Quick start](../README.md#quick-start), steps 1 and 2). `bones` below is `tools/bones`.

**1. Make one**, here for the game `start_top`, in which jellies climb out of wells at night:
```
bones graft new my_first start_top
```
**2. Build it and play.** Building takes a few seconds.
```
bones graft build my_first
bones graft play my_first
```
Strike a jelly down. An orange imp climbs out where it fell: that is your graft. Leave the game open.

**3. Change it.** Open `grafts/my_first/my_first.blood`. The game calls `on` whenever something happens, and `garden.World` is what you may do. Replace the struct `Mine` and
the function `on` with this:
```blood
/// What the graft remembers. It is kept in saves, and when you build the graft again while the game runs.
@derive(nerve.Data) pub struct Mine { fallen: u32 = 0, lights: Map<u32, math.Vec3> = Map.new() }

fn on(mut m: Mine, e: garden.Event) needs { garden.World, nerve.Me } {
    match e {
        // Every second jelly that falls leaves a light.
        .Killed { kind, at, .. } => if kind == "jelly" {
            m.fallen += 1
            if m.fallen % 2 == 0 {
                let who = garden.World.put(garden.Thing { model: "slime.txt", at, size: 0.4, floats: true, glow: math.Vec3.new(9.0, 2.0, 3.0) })
                m.lights.insert(who, at)
                garden.World.say("It dropped something")
            }
        }
        // Whoever walks over it gets a heart back.
        .Tick { .. } => {
            let me = garden.World.player().at
            for who in [w for w in m.lights.keys_view() if (m.lights.lookup(w) ?? me).distance(me) < 1.0] {
                let _ = m.lights.remove(who)
                garden.World.remove(who)
                garden.World.heal(1)
                garden.World.sound("pop", me)
            }
        }
        _ => {}
    }
}
```
Save, and run `bones graft build my_first` in a second terminal. The game that is still open takes the new one at once and goes on where it was.

**4. Give it a shape.** Files in `assets/` belong to the graft. A model is a few lines of text; this is `grafts/my_first/assets/heart.txt`:
```
model heart
blob body blend=0.08 cell=0.02 mat=glow color=#ff5d7c glow=1.6
  mirror x
    lobe: ball (0.24,0.24,0.18) at=(0.17,0.62,0)
    side: limb from=(0.2,0.56,0) to=(0,0.18,0) r=[0.2,0.05]
```
The game draws models that stand in its scene. `grafts/my_first/assets/garden.scene.add` puts yours there, out of sight:
```
entity my_heart at=0,0,20 tags=stock
  model file=heart.txt
```
In the code, write `model: "heart.txt", at,` in the place of `model: "slime.txt", at, size: 0.4,`. Build again.

**5. Try it without playing**, and look at the picture it leaves:
```
bones graft test my_first
```
Twenty seconds of the game run without a window, with somebody fighting. If the graft breaks, the message names the function in which it did.

**6. Give it away.** Write into `grafts/my_first/graft.toml` what it is about and who you are, then:
```
bones graft pack my_first
```
`my_first-1.0.graft` is everything. Your friend drops it on the game.

**From here.** `games/start_top_api/api.blood` lists all events and everything you may ask for, with a line on each. `grafts/ghost_wolf` is an enemy in 20 lines, `grafts/moon_harvest`
another way to play in 90, `grafts/frost_garden` a winter without a line of code. `grafts/gusty_night` is for another game, `start_coop`, which two people play over the network.

### All commands
| | |
| --- | --- |
| `bones graft new NAME GAME` | makes `grafts/NAME` |
| `bones graft build NAME` or `all` | compiles it into `build/grafts/NAME.graft`, and writes into its graft.toml what it may do |
| `bones graft play NAME` | builds it and opens the game with it |
| `bones graft check NAME` | builds it and holds it against the game's present api |
| `bones graft test NAME` | its own tests (`*_tests.blood`), then 20 seconds of the game without a window; fails when the graft breaks |
| `bones graft pack NAME [FILE.graft or GAME]` | one file to give away; with the name of a game, that game lists it in its menu |
| `bones graft list [GAME, FILE or FOLDER]` | what there is, what each may do and brings |
| `tools/dev.sh GAME NAME …` | the game and its grafts, both rebuilt whenever you save |

### graft.toml
```toml
name = "ghost_wolf"            # small letters, digits, _
game = "start_top"
about = "A wolf comes with every wave, and leaves a ghost."
version = "1.0"
author = "Bones"
asks = ["kind", "place", "say", "spawn"]     # what it may do; bones graft build writes this line
after = ["frost_garden"]       # optional: loads after these, if they are there; otherwise grafts load by name
memory = 2                     # optional: MB, if one is not enough
```

The file is a small part of TOML: these eight keys, each once, with a text in `"` or `'` on one line, a list of such texts, or a whole number; comments with `#`. What is not of this kind, such as `[tables]`, dates or texts over several lines, is refused with its line.

### Files in the place of the game's
A file in `assets/` with the name of one of the game's files takes its place: model, picture, sound, scene. `NAME.add` is put behind what `NAME` holds, so several grafts can add to one scene.
Where two bring the same file, the one that loads later wins. The game's log says who replaced what:
```
[graft] slime.txt: frost_garden
[graft] garden.scene: ghost_wolf adds to it
```
Armour, clothes and weapons that people put on (`gear.txt`, `gear` and `npc wears=` in a scene): a graft brings new ones only to a game that has such things itself. `gear.txt.add` puts them behind the game's list, with their recipes and models beside it.
In another game they work natively, but its page in the browser leaves them out, and its log says so.

### When something is wrong
| The game says | Do |
| --- | --- |
| `Graft rejected: my_first ran out of time (tick 812, on Killed). …` | It did too much for one event, or never ended. Spread the work over several ticks. |
| `… read past the end of a list or text (tick 249, on Killed, in my_first.third). …` | A mistake in that function. `bones graft test` names functions best; in a packed graft small ones melt into others. |
| `… asks for X, which this version of the game does not offer` | The graft is older or newer than the game. Build it again, or get a newer one. |
| `… spawns a "dragon", and no kind has that name` | The game did not accept what you asked. |
| `… wants 8 MB of memory, and this game gives 4` | Let it keep less, or ask the game's author. |
| `level: dance.bvh cannot be read: this build holds no motion capture (.bvh): …` | A graft cannot teach a person a recorded move: only the code of the game takes such files. Ask its author. |
| `graft.toml, line 3: …` | That line is not of the kind shown under [graft.toml](#grafttoml): `key = value`, where the value is a text in quotes on one line, a list of such texts, or a whole number. |
| Nothing happens | Is it on? Does the log have a line `[graft]`? `nerve.Me.log("here")` writes one from your code. |

## What a graft can do, and what it cannot
**It can** use the whole language: structs, enums, lists, maps, traits, generics, its own packages as long as they are plain Blood. It keeps a state of its own, which the game saves, sends and takes
back with the rest. It has dice (`nerve.Me.random()`, `below`) that fall the same on every machine.

**It can only do in the game what the game offers.** That is the point, and also the limit: when `World` has no `open_door`, no graft opens a door. Ask the game's author for a line in the api.
It cannot draw by itself, add buttons, or change rules the game does not ask about.

**It cannot reach anything else.** No files, no network, no clock, no keys, no other graft, nothing of the machine: a graft sees its own memory and the answers of the game. What it asks for
stands in its `graft.toml`, and the game refuses anything more. A game in turn must take care what it offers and doubt what comes: a position may be "not a number".

Its files reach no further: a scene or any other file it brings may name only files in the game's own folder. While grafts are in use the game opens nothing outside of it, and calls no other server.

**It has a share, and no more.** 3 million instructions a tick (6 million for all grafts together, of which each is sure of its part), 2,000 asks of 16 KB, 1 MB of memory unless it says otherwise (4 at most, 24 for all), 1 MB of code. The game's author can change these numbers. A graft that takes
more is let go of, at the same instruction on every machine.

**What this does not promise.** The box is our own work, tested with thousands of damaged and hostile modules and with the public test suite of WebAssembly, but nobody independent has checked it yet. And a graft may still
be ugly, unfair or rude in what it says and shows.

**For whoever offers something to grafts:** never make shaders from text that came from a player, a graft or a room. Offer names, numbers and colours instead.

**Not there yet**: grafts cannot talk to each other, come in several languages, or bring sounds as code. There is no catalogue to download from.

## Let your own game take grafts
`games/start_top` does all of this in one file, `grafts.blood`. `games/show_isle` lets grafts make shapes, turn the hour and bring snow, with `frost_night` and `sky_whales` to read.

**1. Say what grafts see and may do**, in a small package of its own, `games/my_game_api`. Game and grafts both use it, so a call that does not fit is an error when the graft is built.
```blood
namespace my_world                                     // the name in package.blood too

/// What the game tells.
@derive(nerve.Data) pub enum Event { Start, Tick { n: u64 }, Killed { who: u32, kind: str, at: math.Vec3 } }
/// What a graft may ask for.
@derive(graft.Api) pub service World {
    /// Its number, or 0 when the world is full.
    fn spawn(kind: str, at: math.Vec3) -> u32
    fn say(text: str)
}
```
Numbers, `bool`, `str`, `math` vectors, `Option`, `Vec`, `Map` and your own `@derive(nerve.Data)` types travel. The comments are what authors of grafts read, so write them for people.
You may add events, fields with a default and functions at any time: older grafts go on working. Taking away or renaming breaks those that use it, and they are told so by name.

**2. Keep the grafts in the game's state**, tell them what happens, and answer:
```blood
struct Game { …, shelf: graft.Shelf, grafts: graft.Grafts = graft.Grafts {} }
shelf: graft.Shelf.new<my_world.World.Ask>("my_game", k.path(""))      // in init

g.grafts = g.shelf.round(graft.Rules {}, seed)                         // when a round begins
g.grafts.post(my_world.Event.Start)

g.grafts.tick()                                                        // 60 times a second, after your own rules
g.grafts.post(my_world.Event.Tick { n })
while g.grafts.next<my_world.World.Ask>() is .Some(ask) {
    let a = match ask {                                                // a new function in the api is an error here until you answer it
        .Spawn { kind, at, to } => if known(kind) { to.give(g.spawn(kind, at)) } else { to.refuse("spawns a `$kind`, and no kind has that name") }
        .Say { text, to } => { g.words = text.clone(); to.done() }
    }
    g.grafts.reply(a)
}
```
`refuse` lets go of the graft with your sentence; use it for mistakes of its author. For what may happen in play, such as a full world, give an answer that says so.

**3. Look for grafts, and show the page**, once a frame:
```blood
if g.shelf.tick(mut g.grafts) {                                         // other files are in place now
    g.k.unlearn()                                                      // of effects, sounds and things to wear too
    open_the_level_again()
}
if g.shelf.busy() { g.k.loading() }                                    // wait with the first level
if g.k.switched() is .Some((name, on)) { g.shelf.turn(name, on) }
g.k.page = kit.Page { title: "Mods", hint: graft.TRUST, rows: [kit.Switch { name: i.parcel.about.name.clone(), label: i.title(), note: i.note(), on: i.on, bad: !i.why.is_empty() } for i in g.shelf.items] }
```
Your players may know mods by another name: `title` is yours to choose. Leave `graft.TRUST` on the page: it says whom to trust.

From the first graft on until the game ends, files outside the folder given to `Shelf.new` count as missing, for your own code too. A game with rollback keeps a copy of
the grafts' memory for each of its last ticks: give it less, such as `graft.Rules { memory: 2, together: 6 }`.

**4. Help them begin.** `games/my_game_api/new.txt` is what `bones graft new` writes, with NAME where the name goes; `test.txt` holds the keys pressed in `bones graft test` (lines of `frame kind code x y`).
Grafts that come with the game go into its `assets/grafts` with `bones graft pack NAME my_game`.

`Grafts` is part of your state: it implements `logic.State` for saves and hashes, and `save` and `back` are quick enough for rollback in every tick.
[engine/graft](../engine/graft/README.md) has the details, [engine/nerve](../engine/nerve/README.md) what a graft is written with, [engine/wasm](../engine/wasm/README.md) the box it runs in.

## Several players
Everybody in a round needs the same grafts, for they are part of the rules. A room of [`net`](../engine/net/README.md) checks that at the door: who comes with others is turned away and told
what differs, for example "The host plays with other grafts. You lack gusty_night. Switch off big_owls." The host can hand out its own; the guest's game must ask its player first.
`games/start_coop`, for two, does all of it in `grafts.blood`: try it with `BONES_GRAFTS` set for the one who hosts only.
```blood
// Host and guest: what they play with is part of the room.
let worn = g.shelf.worn()                                              // name, print and packed bytes of each graft that is on
let extras = [net.Extra { name: w.name.clone(), print: w.print.clone(), size: w.data.len().to_u32() } for w in worn]
let o = net.Online.open(net.RoomDesc { game: "my_game", extras, … })
let _ = o.lend([w.data.clone() for w in worn])                         // the host only

// The guest, turned away, once a frame. The engine writes the question; a yes counts once somebody can have read it.
match o.room.offer(20_000_000) {                                       // at most so many bytes
    .Ask { question } => if show(question) is .Some(yes) { if o.answer(yes) { … } }     // true: they are coming
    .TooLarge | .Nothing => { … }
}
let agreed = [(w.name.clone(), w.print.clone()) for w in o.room.wanted]
if o.files[0].done() { let why = g.shelf.borrow(o.files[0].got, agreed) }    // then enter again, with the new `extras`; `files[0].failed` says why not
g.shelf.give_back()                                                    // afterwards: the player's own are on again
```
Enter only when the level stands with the files of the grafts and a few frames have come since (`CALM` in `start_coop`): to build it takes a slow phone many seconds in one frame, and in a room the others wait for that.
The same source gives the same graft on every computer with the same versions of Bones, Blood and Clang, whatever else lies in the folder and wherever that is. Still, hand out the file: another version gives another one.
With rollback, `Grafts` belongs into the state that is saved and loaded: `to.bytes(g.grafts.save())`, and `g.grafts.back(bytes)`. For another round inside a tick there is `g.grafts.again(seed)`.
Borrowed grafts are gone when the round is over; nothing is written to the guest's disk. What came must have the name and the content that were announced, and runs in the same closed box.
At most 12 grafts can be lent, of 8 MB each, and 64 MB together once unpacked; with more than 12, everybody needs the same files beforehand.
Rooms are for people who trust each other: everybody inside has the same code. If somebody poses as the host at the door and offers other grafts, the guest gets none and is told; once the host is gone, nobody can tell. Large shared worlds ([`realm`](../engine/realm/README.md)) run grafts on the server only, for now: players see what they do and need none themselves.

## Speed
On an Apple M4 with other work going on, one core:

| | |
| --- | --- |
| a graft joins the round | 1.1 ms |
| `ghost_wolf`, a tick | 0.005 ms, in Chromium 0.02 |
| `moon_harvest`, a tick | 0.005 ms, in Chromium 0.03 |
| a graft that uses up its whole share of 3 million instructions | 2.3 ms |
| a graft with code, packed | 11 to 38 KB |

The same 22,500 distances between points take a graft 0.75 ms and the game's own code 0.03 ms: a graft is about 25 times slower. That is plenty for rules and a few hundred things, and wrong for pictures, physics or thousands of creatures: let the game offer those as one ask.

## Organ or graft?
An **organ** is built into the game by its author and may do everything the author allows. A **graft** is added by a player afterwards and runs in a closed box.
Both are written in Blood, so a good graft can become an organ later.
