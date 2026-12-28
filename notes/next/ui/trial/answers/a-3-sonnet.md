```ui
screen forge key=f
  window "Forge"
    row
      tabs "All" "Weapons" "Tools" sets=kind
      spring
      icon coin
      text "{coins}"
    list
      grid recipes columns=2 gap=8 empty="Nothing to make here" if="kind!=Weapons and kind!=Tools"
        recipe
      grid recipes columns=2 gap=8 where="group==Weapons" empty="Nothing to make here" if="kind==Weapons"
        recipe
      grid recipes columns=2 gap=8 where="group==Tools" empty="Nothing to make here" if="kind==Tools"
        recipe
    slider "Amount" sets=amount from=1 to=10 step=1
    bar fire of=1 icon=flame tone=warn

part recipe
  card
    row gap=6
      icon {icon} tip="{about}"
      heading "{name}"
    column needs
      text "{name} {have} / {count}" if="have>=count"
      text "{name} {have} / {count}" tone=danger if="have<count"
    spring
    button "Make" does=make off=!can w=fill
```

```fields
```

```blood
fn Game.screens(mut g: Game) {
    g.s.show(mut g.ui, "forge", g.run)
    if g.s.did("make") is .Some(i) {
        let n = g.s.num("forge", "amount").to_u32()
        g.make(i, n)
    }
}
```
