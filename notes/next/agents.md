# Rules for every agent at work on Bones beside another

Your own brief goes before this page where they differ.

- You are a sub-agent: do your piece yourself, start no other agents. If it turns out not to pay, stop and say so with the numbers.
- **Code:** clone `bones.git` from the exchange (your brief gives its address) into `~/bones-build/agents/BRANCH` (slashes become dashes) and work on your branch. Comparisons with three.js: `versus.git` there. Never work in the user's own checkouts. Read `AGENTS.md` of Bones and the README of what you change, load the `blood` skill (else `blood-skill.git` from the exchange), always `tools/blood` inside Bones. On a desktop with an arm64 chip: `~/.local/bin` first in the PATH; on an x86-64 one: `. ~/bones-build/env.sh`.
- **Measuring times:** only under the lock, `mkdir ~/bones-build/agents/measuring` plus an empty file `NAME.PID` in it; remove both right after; if that process is gone, the lock is free. One block of a few minutes at a time, by turns (old, new, three.js), three each, and say how much they scatter. While somebody else holds it, only type checks, small tests and builds on at most 4 cores (`taskset`). Finding causes, traces and counts need no lock.
- **Heavy jobs** (cold build, whole suites): one of yours at a time, on at most 8 cores. Work for 0.8 gives way to work for 0.7.
- Over 2 minutes: in the background. No `sleep` to wait, no `pgrep -f` loops. Reads and searches that do not need each other go in one step.
- The picture stays as good, old games go on working unchanged, `game.wasm` of a starter grows by at most 1 % unless your brief says otherwise. No shortcut that fits only a benchmark.
- Own code only. three.js is MIT, but ideas only; name where an idea comes from. The pictures in the user's art styles guide belong to others: never copy or commit them.
- Tests for what you make; `check` and lint clean. Papers of the packages you change are yours, and a file `changes/PIECE.md` for the change log. Root README tables, `docs/PERFORMANCE.md` and CHANGELOG have one writer: bring numbers and lines in your report.
- **Commits** as `spacemandev-git <3674978+spacemandev-git@users.noreply.github.com>`, ending with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. No private names, mail addresses or paths of the user in anything. Push only to the exchange, never to GitHub. Publish nothing, spend nothing.
- Push after each part that stands alone. Report: the cause or the design, before and after with numbers, what is weak, what was not tested, the commit. Then remove builds, browser profiles and the stores in `~/.cache/blood/v1/ws` whose `origin` names your clone; the clone stays until it is joined.
- **Never `npx playwright install` or `playwright-core install`** on a machine others use: it deletes the browsers of every other version there. (On 27 December it took the shared Chromium away for four minutes.)
