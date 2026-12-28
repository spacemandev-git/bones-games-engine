### Added
- Effects from what happens: `k.effect("land", "the boss lands")`, `"the sword hits metal"`, `"the hero picks up a coin"`; `bones vfx describe` says in one line what it guessed. Of 30 sentences kept aside unseen 27 give the right effect, before 7.
- The 46 effects of the library go by name and by words, in `k.effect("hit", "hit_impact")`, in scenes and in `bones vfx`. Builds for browsers and packs lay the files that a game's words lead to beside it; none is in the program.
- `bones vfx review` shows the first six frames one by one, the life by day and by night, from play distance by day and by moonlight, and the outline of the particles alone. `--game` shows it between two people on a meadow, `--style cel` in an art style, `--film build/x.avi` as a film and `--film build/x.png` frame by frame.
- `bones vfx review`, `describe` and `refine` say what is wrong, the worst first, each with a sentence for `refine` that mends it: burnt out to white, a pool of light wider than the effect, popping in or out, too small, gone by moonlight, matter that shines by night, a loop that is long empty. `bones vfx faults a,b,c` says only that.
- `vfx.Effect.describe_from`, `Vfx.recast` (another effect in the place of one that plays), `Studio.review`, `Studio.complaints`, `avi_of`.

### Changed
- An effect from words that nobody would see at play distance is made larger before `describe` hands it out, and the line for the game says so.
- Games that name no effect in code or scene leave the words of effects out of the browser build.
- Games whose effects are named in plain words (`small puff of brown dust`), as in all starters, leave the 72 kB that understand what happens out of the browser build. A mod cannot bring them: there it is plain words or a file.

### Fixed
- `refine` with "1.4x bigger", as `compare` advises it, was taken for a layer named `1`.
