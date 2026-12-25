# What the next version brings

Every change that a game maker will notice has an entry here, in a file of its own, so that branches do not meet in `CHANGELOG.md`.
Name the file after your change or branch: `changes/quick-shadows.md`. Several entries in one file are fine:

```md
### Added
- `gfx.Frame.example`: what it is for, in one line.

### Fixed
- `kit`: what went wrong before, and that it no longer does.
```

- The headings are Changed, Removed, Added, Faster, Fixed, Security and Known limits, in this order. What asks something of people stands under Changed or Removed, at the top, and says what to do.
- `node tools/release.mjs check` says what is wrong with a file, and shows the next version in short; `node tools/release.mjs notes Unreleased` shows it in full.
- A release puts all files into `CHANGELOG.md` and removes them. Entries that already stand there under Unreleased are kept and come first.
