# Papers for 0.5.1: what the merger has to know

Goes away before the release, with `papers-patch-rule.patch` beside it.

## 1. `patch` refuses this version, and by the written rule it is right
`tools/release.mjs` line 79 refuses a patch with Added, Changed or Removed. It is no whim of the tool: the head of `CHANGELOG.md` promises readers that PATCH goes up "when things are only repaired or made faster", and `docs/ENGINE.md` ("Releases") says the same.
0.5.1 adds much (drawings, styles, `--empty`, `api`), changes some (pictures from above and below, levels of detail), and its Blood refuses a few spellings, which `docs/ENGINE.md` calls a `minor`. **By the rule as it stands this is 0.6.0.** The user has named it 0.5.1. Two honest ways:

- **Call it 0.6.0**: `node tools/release.mjs minor`, nothing to change but "0.5.1" in the texts (`git grep -n '0\.5\.1\|#051-'`).
- **Keep 0.5.1 and change the promise in the open**: `git apply notes/papers-patch-rule.patch`. The rule then reads: PATCH when games of the version before need no change, but for what a new Blood refuses in rare cases.
  `patch` goes on refusing Added and Changed unless somebody says `--compatible`, which stands in the release's commit; with Removed it is never a patch. 8 tests pass, one of them new; a whole trial release was made in a throwaway clone.
  Use `--compatible` only once `compat` has built the games of 0.5.0 unchanged.

Moving entries out of Added and Changed, to get past the check, would be the dishonest way: they are what a maker looks for.

## 2. Gaps: `git grep -n 'TO MEASURE' -- ':!notes'` has to be empty before the release
The release tool does not look for them.

| Where | What | Who |
| --- | --- | --- |
| `docs/PERFORMANCE.md`, 0.5.1 beside 0.5.0 | five starters and five demos, Chrome, Safari's engine, Firefox | MacBook |
| the same | the same in Chrome, Edge, Firefox | gaming PC |
| the same | Firefox on Linux with everything joined | SpaceTower |
| the same | a screen of 120 Hz | MacBook |
| `docs/PERFORMANCE.md`, the five demos | the table with 0.5.1 | both |
| `docs/PERFORMANCE.md`, beside three.js | the tables with 0.5.1 | MacBook |
| `docs/WINDOWS.md`, the tests | with Blood 0.0.23 | gaming PC |
| `README.md`, Firefox and `show_players` | first pictures with 0.5.1 | gaming PC |

The table of twelve starters is of 507f187d. After it came the second round, a draw call worth 3000 instead of 1000 triangles (bae81855), and still to come are `anywhere` and `mix-join`: measure it again, or leave the sentence that says so.
Whether pauses over 33 ms were there in the other six starters was not told to me, so the page says nothing about them.
Sizes in README and `docs/PERFORMANCE.md` are of 98fd6e48, built on x86-64.

## 3. Still to write, by whoever joins it
- `anywhere` brings no entry and no papers: it needs `changes/anywhere.md`, the row "Browsers without WebGPU" of `README.md` ("3D games run without grass, particles …", "Nine of the thirteen"), and the list in `engine/rhi/README.md`.
- The 19 files of `changes/` are one text under Unreleased in `CHANGELOG.md` now. A branch that still edits one of them gives a conflict (deleted here): take its new fact into `CHANGELOG.md` and leave the file away. New files in `changes/` work as ever and stand behind mine.
- `start_coop` plays with `rollback` and still says `version: 1` in its room. 0.5.0 and 0.5.1 builds of it would meet and may drift apart: raise it to 2 (`games/start_coop/start_coop.blood:91`). `start_party` and `dogfight` have one host whose word counts, so it matters less there. Not tried, read in the code.

## 4. Not checked
That every game of 0.5.0 builds and looks the same rests on `compat`. Numbers of single pieces are those of their own entries; I measured none of them again. What I tried: `--view top`, `above`, `bottom`, `"0 89.9"` and `"0 -89.9"` as pictures, the sizes of three builds, and that every name in the old entries is in the source.
