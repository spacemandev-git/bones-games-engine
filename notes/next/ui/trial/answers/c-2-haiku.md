```ui
screen race
  top-left
    column
      heading "Lap {lap} / {laps}"
      number "{time:clock}" size=36
      small "Best {best:clock}" if=best>0
  top-right
    number "#{place}" size=48
  center
    text "Low fuel!" tone=danger if=fuel<15
  bottom
    row powers gap=16 align=center
      column align=center
        gauge ready of=1 icon={icon} size=64
        small "{name}"
  bottom-right
    column align=end gap=8
      row align=center gap=12
        gauge speed of=top_speed text="{speed:0}" size=90
        number "{gear}" size=36
      bar fuel of=100 icon=flame tone=danger if=fuel<25 w=fill
      bar fuel of=100 icon=flame tone=good if=fuel>=25 w=fill

```

```fields
```

```blood
fn Game.screens(mut g: Game) {
    if !g.run.paused {
        g.s.show(mut g.ui, "race", g.run)
    }
}
```
