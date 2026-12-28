```ui
screen hud
  top-left
    column gap=2
      heading "Lap {lap} / {laps}"
      number "{time:clock}" size=28
      small "Best {best:clock}" if="best>0"
  top-right
    number "#{place}" size=56
  center
    text "Low fuel!" size=32 tone=danger if="fuel<15"
  bottom
    row powers gap=8
      column w=56 gap=2 align=center
        gauge ready of=1 icon={icon} size=48
        small "{name}"
  bottom-right
    column gap=6 align=end
      row gap=6 align=center
        gauge speed of=top_speed text="{speed}" size=90
        column align=center
          number "{gear}" size=32
          small "gear"
      bar fuel of=100 icon=flame tone=danger w=130 if="fuel<25"
      bar fuel of=100 icon=flame tone=good w=130 if="fuel>=25"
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
