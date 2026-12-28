# floorplan

A drawing of a floor plan becomes a building one can walk through. In between stands a plain plan in metres, which text, a tool or a person can make as well.

```blood
let r = floorplan.read(png, floorplan.Read { width: 12.5 })?          // Unreadable { why } says what to change; without `width`, doors give the scale
r.plan.name(3.0, 2.0, "kitchen")                                       // labels are not read; kitchen, bath, wc, shower and ward get tiles
for f in floorplan.critique(r.plan, floorplan.Taste {}) { app.log(f.text) }
let h = floorplan.build(r.plan, floorplan.Build {})                       // Build { top: .Flat, pitch, eave, base, skirting, colours }

let p = plans.Plan {}                                                  // or by hand
let w = p.wall(0.1, 0.1, 5.9, 0.1, 0.2)                                // centre line and thickness
p.window(w, 2.0, 1.4)                                                  // metres along the wall to the middle, width
p.find_rooms()                                                         // fills rooms and outline; returns walls that close nothing
```

- **Plan:** `plans.Plan`, from the small package [`plans`](../plans), which [`town`](../town/README.md) shares: a plan written in letters is criticised and built here, and a drawing becomes a furnished town house (`games/together/plan_tests.blood`). `walls` (`a`, `b`, `thick`), `openings` (`wall`, `at`, `w`, `kind`, `sill`, `h`, hinge and swing), `rooms` (name, corners, holes). x right, y down the sheet: the
  world's x and z, from the outer upper left corner, floor at 0. `p.text()` prints it; `room_at`, `beside`, `outward`, `Room.heart` find the way round.
- **House:** `shell` and `lid` (ceilings and roof; leave it out to look in), `leaves` with `at(open)`, `solid` for physics and `nav`, `floor`, `lamps`.
- **Reading:** `plan`, `scale`, `turned`, `guessed`, `notes` (what was left out) and `on_picture(p)` to draw over the sheet.
- **Test drawings:** `draw(plan, Sketch { turn: 3.0, grain: 0.25, shade: 0.35 })`, and five plans under `sample(name)`.

**Reads:** filled walls, dark on light, of several thicknesses and at any angle; gaps as doorways, with a leaf and arc as doors that swing the drawn way; one to three thin lines
in a gap as windows; any outline, rooms within rooms; sheets up to about 7 degrees askew, grainy or unevenly lit. Labels, sizes and furniture in thin lines are passed over.

**Refuses,** each with a sentence: not a PNG, damaged, too small or large, faint, light on dark, a photo, walls as outlines only, curved walls, solid shapes that are no wall, an open
outline (with the pixel), no door and no width, a width that makes walls absurd.

**Critique:** `no-room no-entrance no-door cut-off tiny narrow tight-door too-high touching off-wall nowhere leaves`, each with a place and a sentence.

## How
Paper level per tile, median and Otsu's threshold; borders of the ink, thinned to corners, fitted with straight edges; opposite edges pair into walls; the turn comes from the
longest; gaps between walls in line are looked into for panes and arcs; walls meet; rooms are the faces of that graph. Read once to learn the turn and scale, once with both known.
Floors are cut into triangles by ears; the hip roof is the lowest of equal slopes over a convex outline, any other outline gets a flat one.

## Numbers
Five samples at 50 pixels a metre: clean, every wall, opening and room corner within 1 cm; turned 3 degrees, grainy, speckled and shaded, within 3 cm. Scale from doors alone within 2 to
3 %. In [`plan_demo`](https://github.com/spacemandev-git/bones-games-engine/tree/v0.4.0/games/plan_demo) of v0.4.0 a body walks from the front step to every room of all five scans, and cannot enter through a window.
CPU, one thread of a busy 24-core Linux PC: 11 to 75 ms to read 0.16 to 0.85 megapixels, 0.15 to 0.45 s to build, most of it painting three textures. The demo's frame at 1920x1080 on an
RTX 5090 shared with others, least seen: opaque 0.25, late 0.03, post 0.014, sky 0.03 to 0.12, bounce light 0.1 ms; 0.53 ms of CPU. Not measured on an M4.

## Limits
- One storey, and one height for all sills and heads: a plan does not show them. No stairs, no curved walls, no hollow or hatched walls.
- Words and written sizes are not read. Give `width`, the outer width of the building, for a true scale.
- A window or door that fills a wall from corner to corner is not found. A doorway with lines across it and no arc is taken for a window. Solid columns are left out with a note.
- Test drawings are made by code. Two scanned survey sheets, full of dimension lines, hatching and lettering, were tried: both are refused, and the reason given, "a wall curves", is wrong there:
  it is a line of lettering on one and a straight pavement edge on the other. Crop such a sheet to the building, wipe out the lettering and fill the walls.

## Papers
Otsu 1979 (threshold), Douglas and Peucker 1973 (thinning lines), Meisters 1975 (cutting ears).
