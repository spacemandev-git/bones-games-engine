```ui
screen hud
top-left
  panel
    column gap=2
      heading "Lap {lap} / {laps}"
      number "{time:clock}"
      small "Best {best:clock}" if=best>0
top-right
  panel
    number "#{place}" size=48
center
  text "Low fuel!" size=32 tone=danger if=fuel<15
bottom
  row gap=8
    row powers gap=8
      column gap=2 align=center
        gauge ready of=1 icon={icon} size=48
        small "{name}"
bottom-right
  column gap=6 align=end
    row gap=8 align=center
      column gap=0 align=center
        small "Gear"
        number "{gear}" size=32
      gauge speed of=top_speed text="{speed}" size=90
    bar fuel of=100 w=130 icon=flame tone=danger if=fuel<25
    bar fuel of=100 w=130 icon=flame tone=good if=fuel>=25
```
```fields
```
```blood
fn Game.screens(mut g: Game) {
    if !g.run.paused {
        g.s.show(mut g.ui, "hud", g.run)
    }
}
```
