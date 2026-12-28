```ui
screen forge key=f
  window "Forge"
    row
      tabs "All" "Weapons" "Tools" sets=kind
      spring
      icon coin
      number "{coins}"
    list
      grid recipes columns=2 gap=8 where="kind==All or group==kind" empty="Nothing to make here"
        card w=fill gap=6
          row gap=6
            slot icon={icon} size=44 tip="{about}"
            heading "{name}"
          column needs gap=2
            text "{name} {have} / {count}" tone=danger if="have<count"
            text "{name} {have} / {count}" if="have>=count"
          button "Make" does=make tone=accent off=!can w=fill
    slider "Amount" sets=amount from=1 to=10 step=1
    bar fire of=1 icon=flame tone=warn w=fill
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
