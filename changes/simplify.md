### Changed
- A fresh copy of Bones is 50 MB smaller, and the install lines say `git clone --depth 1`: 70 MB to fetch in place of 420. `git fetch --unshallow` brings the history. Pictures and measurements of the notes and the finished trials of `tools/research` lie under the tag v0.9.0.

### Removed
- `rhi.Plat` and `rhi.Net`, the names from before 0.5: write `plat.Plat` and `plat.Net`, and name `plat` among the `deps`.
- `globe`: floor plans (`Plan`, `Storey`, `House`, `Room`, `Named`, `ITEMS`, `OUTSIDE`). Houses from plans are made by `town` (`Kit.from_plan`) and `floorplan`.
- `scene`: `IdView`, `Lens`, `Built.id_view`, `pick`, `label`, and `merge` with `Merged` and `Conflict`. `agent.Agent.label` puts names on a picture.
- `anim`: `contact_sheet`, `Sheet`, `SheetDesc`. `tools/bones character film WHO --move walk` shows a motion.
- `city.SAMPLE_MAP`, a map that only a test read.
