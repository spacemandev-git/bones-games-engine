```ui
screen forge key=f
  window "Forge"
    row align=center
      tabs "All" "Weapons" "Tools" sets=tab
      spring
      text "{coins} coins"
    grid recipes columns=2 gap=8 if=tab==All empty="Nothing to make here"
      card w=fill
        column
          row align=center
            slot icon={icon} tip="{about}"
            heading "{name}"
          column needs gap=2
            text "{name} {have} / {count}" tone=danger if=have<count
            text "{name} {have} / {count}" if=have>=count
          button "Make" does=make off=!can w=fill
    grid recipes columns=2 gap=8 where="group==Weapons" if=tab==Weapons empty="Nothing to make here"
      card w=fill
        column
          row align=center
            slot icon={icon} tip="{about}"
            heading "{name}"
          column needs gap=2
            text "{name} {have} / {count}" tone=danger if=have<count
            text "{name} {have} / {count}" if=have>=count
          button "Make" does=make off=!can w=fill
    grid recipes columns=2 gap=8 where="group==Tools" if=tab==Tools empty="Nothing to make here"
      card w=fill
        column
          row align=center
            slot icon={icon} tip="{about}"
            heading "{name}"
          column needs gap=2
            text "{name} {have} / {count}" tone=danger if=have<count
            text "{name} {have} / {count}" if=have>=count
          button "Make" does=make off=!can w=fill
    column gap=8
      slider "Amount" sets=amount from=1 to=10 step=1 w=fill
      bar fire of=1.0 icon=flame w=fill
```

```fields
```

```blood
fn Game.screens(mut g: Game) {
    g.s.show(mut g.ui, "forge", g.run)
    if g.s.did("make") is .Some(i) {
        g.make(i, g.s.num("forge", "amount").to_u32())
    }
}
```
