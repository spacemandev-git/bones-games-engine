# Organs

Organs are modules that extend the engine. Rain that comes by itself, a fishing rod, a day with an evening, a quest book: a developer adds one to a
game with a command, and it brings its keys, sounds, models, blocks for scenes, settings and rules along. An organ is a small package written in Blood
and built into the game, so it is as fast as the game's own code.

```sh
tools/bones organ list                                        # what is here, who uses it, what it may touch
tools/bones organ add github:owner/tide@v0.1.0 my_game        # shows what it brings and changes nothing
tools/bones organ add github:owner/tide@v0.1.0 my_game --yes  # does what was shown
tools/bones organ undo                                        # takes the last change back
```

An organ is source code that becomes part of your game. Read it, and add only organs from authors you trust.

Two come with the engine: [`weather`](../organs/weather/README.md) and [`fishing`](../organs/fishing/README.md). The game [`lakeside`](../games/lakeside/README.md) is made of both.

## Organ or graft?

- An **organ** is for people who **make** games. It is built into the game, is as fast as the engine and may use all of it.
- A **graft** is for people who **play** them. It is loaded into a finished game while it runs, also in the browser, may do only what the game offers, and runs in a closed box. Nobody independent has checked that box yet.

Making a game, or something for other games? An organ. Changing a game that somebody else has finished? A graft. Both are written in Blood, so a good graft can become an organ.

## Your first organ, in ten minutes

We make a bell that calls the rain. You need a checkout in which `tools/bones screenshot start_third` gives a picture.

**1. Make it.** This writes an organ that already works: a bell on a post, with tests, a demo and a workflow for GitHub.

```sh
tools/bones organ new rain_bell
tools/blood test organs/rain_bell
tools/bones organ demo rain_bell           # copies its demo to games/rain_bell_demo, where games are built
tools/bones screenshot rain_bell_demo --play "hold W 1.6s, press R, wait 0.3s"
```

**2. Read `organs/rain_bell/rain_bell.blood`.** It is 90 lines. A struct holds the state; `impl organ.Organ` says what happens when. You write only the moments you need:

| Moment | When | For |
| --- | --- | --- |
| `bring` | once | keys, sounds, effects, models, blocks for scenes, settings |
| `start`, `end` | a round begins, ends | putting back what belongs to a round |
| `before`, `tick`, `after` | 60 times a second, around the game's own tick | rules |
| `show` | every picture | models, lights, weather, sounds that go on |
| `interface` | every picture, while playing | words and buttons on the screen |
| `draw` | every pass of a picture | shaders of your own |

**3. Let it meet another organ.** `weather` hears wishes. To say one, name the package below `deps: [` in `organs/rain_bell/package.blood`:

```blood
        Dep { name: "weather", caps: [.Scheduler] }
```

Give the bell something to say it with, below `pub struct RainBell {` in `organs/rain_bell/rain_bell.blood`:

```blood
    pub wishes: organ.Say<weather.Wish> = organ.say()
```

And say it when the bell rings, below `m.rung.say(`:

```blood
            m.wishes.say(weather.Wish { kind: .Rain, seconds: 60.0 })
```

That is all. The build joins what one organ says to what another hears, by type. In a game without `weather` the wish goes nowhere, and nothing breaks.
See it: `tools/bones organ add weather rain_bell_demo`, again with `--yes`, then the picture again with `wait 25s`. `tools/bones organ demo rain_bell --keep` takes the changed demo back into the organ.

**4. Say what it is.** The first line of `package.blood` and the numbers in `organ.toml` are what people see before they add it. Write the README, with a picture.

**5. Publish it.** An organ is a Git repository with `package.blood` at the top. Nothing has to be uploaded anywhere else.

```sh
cd organs/rain_bell
git init -b main && git add -A && git commit -m "rain_bell 0.1.0" && git tag v0.1.0
gh repo create rain_bell --public --source . --push && git push --tags
```

The workflow in it adds the organ to a fresh engine, checks it with its demo and runs its tests, on every push. Now anybody can add `github:YOU/rain_bell@v0.1.0`.

**6. Have it listed.** [Open an issue](https://github.com/spacemandev-git/bones-games-engine/issues/new?template=organ.yml) with the address. We look at it and add a line below.
We take no pull requests, here as everywhere. Being listed means that we built it and played its demo, not that we answer for it.

## How organs meet

| In the struct | Means |
| --- | --- |
| `now: organ.Tell<Report>` | keeps a value up to date for others; one organ of a game may tell a type |
| `sky: organ.Ask<weather.Report>` | reads it, fresh in every moment; `.None` when nobody tells it |
| `caught: organ.Say<Catch>` | says events; the game may read `caught.said` after its tick |
| `wishes: organ.Hear<Wish>` | hears those of every organ, each exactly once; the game may `send` one |
| `organ.After<X>`, `Before<X>`, `Needs<X>` | is called after or before `X`; with `Needs` the game does not build without it |

Whoever asks is called after whoever tells. The order is worked out when the game is built and is the same everywhere; `Organs.order()` prints it with its reasons. A circle, a missing
organ or two that tell the same type stop the build, with a sentence that says what to do.

## A game that takes organs

A game made with `tools/bones new NAME --kind third` is ready. Any other game on `engine/kit` needs these lines once:

```
@derive(organ.Set, logic.State) pub struct Organs {}             // `organ add` writes a field for each

organs: kit.Body<Organs>                                         // in your Game
let organs = kit.Body.open(mut k, Organs {})                     // before k.ready() and before the level is opened
g.organs.follow(g.level)                                         // each frame, after level.follow
g.organs.tick(mut g.k, feet, yaw)                                // at the end of your tick
g.organs.show(mut g.k)                                           // instead of g.k.show()
```

It depends on `organ` and `logic`. Reach into an organ with `g.organs.all.fishing`; keep their state with `g.organs.save("slot")` and `load`. When two want the same key, `k.rebind("fishing.rod", key, pad)`; players can change it in the settings.

## What an organ may touch

By itself an organ cannot open files, use the network, read the clock or start programs: its moments are not given any of that, and the compiler holds it to that.
An organ that offers such things has to say so in its `package.blood` (`caps: [.Net]`), your game must allow it, and `add` asks you by name (`--allow "net"`). It then hands your game a function to
call; the moments stay as they are.

One way out needs no such word: any organ may offer a function that asks for `rhi.Host`, `plat.Plat` or the like. If your game calls it, it gets files, saves and the network as your game has them.
`add` reminds you of that, and says so when the source names such services. Read those functions before you call them. A demo is a game, so it has all of that as soon as you run it.

`add` also says what an organ's tests and its demo may do, because `tools/blood test` runs the ones with everything else and `bones organ demo` copies the other to `games/`: `--allow "tests-fs demo-net"`.
It refuses a `package.blood` that it cannot read for certain, so write yours as `new` does: one `Package { … }`, plain texts, capabilities as a list of names. The struct of the organ stands in the namespace of
the package. Folders that tools fill (`build`, `.blood`, `node_modules`) stay behind, and so does what steers editors, agents and git: every file or folder that begins with a dot, `CLAUDE.md`, `AGENTS.md` and their like. `add` names them. `--yes` does only what has been shown before.

`add` fetches files and reads them as text. It runs nothing of the organ, takes no links out of it, and writes down where it came from, with the commit, in `organs/NAME/origin.toml`.
What you build and play is somebody else's code all the same: look at it, as at any package.

## Versions

- Name a tag when you add an organ. The commit is kept, so your game builds the same next year.
- `organ.toml` says with which versions of the engine an organ was tried. `add` and `list` compare it with yours and say so when it was not; it may still work.
- The engine is before 1.0. A patch (0.2.1 to 0.2.2) does not break organs. A minor version (0.2 to 0.3) may; every change that asks something of you stands in [CHANGELOG.md](../CHANGELOG.md) under **Changed**, with what to do.
- An organ that you changed is never overwritten. `list` marks it.

## Organs by others

None is listed yet. Yours could be the first.
