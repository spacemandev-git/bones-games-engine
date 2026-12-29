### Changed
- A fresh copy of Bones is 50 MB smaller, and the install lines say `git clone --depth 1`: 70 MB to fetch in place of 420. `git fetch --unshallow` brings the history. Pictures and measurements of the notes and the finished trials of `tools/research` lie under the tag v0.9.0.

### Removed
- `rhi.Plat` and `rhi.Net`, the names from before 0.5: write `plat.Plat` and `plat.Net`, and name `plat` among the `deps`.
- `globe`: floor plans (`Plan`, `Storey`, `House`, `Room`, `Named`, `ITEMS`, `OUTSIDE`). Houses from plans are made by `town` (`Kit.from_plan`) and `floorplan`.
- `scene`: `IdView`, `Lens`, `Built.id_view`, `pick`, `label`, and `merge` with `Merged` and `Conflict`. `agent.Agent.label` puts names on a picture.
- `anim`: `contact_sheet`, `Sheet`, `SheetDesc`. `tools/bones character film WHO --move walk` shows a motion.
- `city.SAMPLE_MAP`, a map that only a test read.
- Names that nothing used, in Bones or in its papers: `fluid.CoatDesc.BLOOD` (write `CoatDesc {}`), `fluid.StrandDesc.fur` (`StrandDesc {}`), `geo.Look.cost`, `gfx.Wall.free`, `globe.Place.show` and `tidy`, `globe.View.cover`, `View.stats` and `Stats`, `gltf.fbx.Pen.letter` and `prop_word`, `kept.In.strange`, `lines.script_of`, `lines.Tables.is_word` and the constants `ARABIC`, `HEBREW`, `THAI`, `LAO`, `KHMER`, `MYANMAR` (compare `lines.script_name`), `lobby.Lobby.ticks` (use `tick`), `puppet.Player.draw_bones`, `seq.clear_of_walls`, `vehicle.sail_model` and `TankDesc.track_link`, `voxel.Map.measure`, `wasm.Value.i32`, `i64`, `f32`, `f64` (match on the value), `water.shaders`. `globe.Planet.map_of`, `Ground.color` and `seq.lens_of_fov` still work inside their packages only.
