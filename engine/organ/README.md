# organ: modules that extend the engine

One trait, `Organ`, for anything that somebody else's game should be able to take in: weather, fishing, a quest book. How to make, publish and add one: [docs/ORGANS.md](../../docs/ORGANS.md).
This page is about the package. Games on `engine/kit` host organs with `kit.Body`.

```blood
@derive(logic.State) pub struct Tide { pub level: organ.Tell<Height> = organ.tell(Height {}), pub hours: f32 = 6.0 }
impl organ.Organ for Tide {
    fn bring(_t: Self, mut b: organ.Bring) { b.slider("hours", "Hours between tides", 6.0, 1.0, 12.0, 1.0) }
    fn tick(mut t: Self, mut w: organ.World) { t.level.value = height_at(w.tick, w.setting("hours")) }
}

@derive(organ.Set, logic.State) pub struct Organs { tide: tide.Tide = tide.Tide {}, boats: boats.Boats = boats.Boats {} }
```

`Bring` takes what an organ brings, `World` what it sees and does in a tick, `Show` what it adds to a picture, `Paint` the passes for shaders of its own.
`Tell`, `Ask`, `Say`, `Hear`, `After`, `Before` and `Needs` say how organs meet. `derive(Set)` works the order out while the game is built, and refuses a circle, a missing organ and two that tell one type, in a sentence that says what to do.

## What an organ cannot do

An organ cannot reach files, the network, the clock or other programs by itself. No moment has a `needs`, so the compiler refuses such a call wherever it hides; and what an organ may
offer besides, in functions that the game calls, is limited by the `caps` of its package. For the same reason organs are the same on every machine, in replays and in browsers.

## Why it looks like this

- **One trait with optional moments**, not a trait for each. With one for each, an organ carries a list of up to eight derives, and one forgotten leaves it half dead without a word. Here a moment that is not written is an empty function, which the compiler removes.
- **A struct, not a registry.** The organs of a game are fields. The build knows them all, calls them directly, saves them with `logic.State`, and the game reaches into them by name. Nothing is looked up in play.
- **Names belong to their organ.** Two may both bring a sound `splash`. Only words for scenes are shared, so they begin with the organ's name.

## Limits

- An organ that wants threads or a service in play cannot have it in a moment. It offers an ordinary function, and the game calls that.
- GPU objects are made in a function such as `open(f: gfx.Frame) needs { rhi.Host }`, which the game calls when it fills the struct. The passes are tested in `games/gputest/organ_tests.blood`, which is also the shortest example; no organ in `organs/` has a shader yet.
- One player: `World.who` is a list, but `kit.Body` fills in one.
- One organ twice in a set brings its scene blocks twice, and the second is left out with a complaint. Make one organ that knows several places instead.

A game without organs is not slower: `Body.show` is `Kit.show` then, and its picture is the same to the last bit. What stays is three calls a frame that return at once, together about 0.5 ns, and 32 KB of code. `games/start_third` with an empty set against the same game before organs, five pairs of 900 frames in turns on a busy M-series Mac: 46.3 against 46.6 thousand million instructions (median), 6.8 against 6.9 s of processor time; the runs of one side differ by 5 to 8 %.
