```ui
screen hud
top-left
  column gap=2 align=start
    heading "Lap {lap} / {laps}"
    text "{time:clock}" size=title
    text "Best {best:clock}" size=small if=best>0
top-right
  title "#{place}"
bottom-right
  column gap=8 align=end
    row gap=8 align=center
      gauge speed of=top_speed text="{speed:0}" size=90
      number gear
    bar fuel of=100 tone=good if=fuel>=25
    bar fuel of=100 tone=danger if=fuel<25
bottom
  row powers gap=12 align=end
    column gap=4 align=center
      gauge ready of=1.0 icon={icon} size=70
      text "{name}" size=small
center
  text "Low fuel!" tone=danger size=heading if=fuel<15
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
