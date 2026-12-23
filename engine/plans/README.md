# plans

One storey of a building as plain data: walls by their centre lines, openings in them, and the rooms they close.

```blood
let p = plans.Plan {}
let w = p.wall(0.1, 0.1, 5.9, 0.1, 0.2)      // centre line and thickness, metres; x right, y down the sheet: the world's x and z
p.window(w, 2.0, 1.4)                        // metres along the wall to the middle, width; also `door`
let loose = p.find_rooms()                   // fills rooms, stubs and outline; returns walls that close nothing
p.name(3.0, 2.0, "kitchen")
p.room_at(at), p.beside(opening), p.outward(opening), room.heart(), room.area(), p.text()
```

Where plans come from and go to:

| | makes a plan | makes a building of a plan |
| --- | --- | --- |
| [`floorplan`](../floorplan/README.md) | `read(png, …)`: from a drawing | `build(plan, …)`: any angle, walls as drawn, hip or flat roof |
| [`town`](../town/README.md) | `Kit.sketch(text)?.plan(storey)`: from letters | `Kit.from_plan(name, plan, style, seed)`: boxes in a style, furnished |

`floorplan.critique(plan, …)` finds faults in either. Walls are straight; a plan has one storey and no stairs.
