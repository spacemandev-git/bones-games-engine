```ui
screen forge key=f pad=y
  window "Forge"
    row
      tabs "All" "Weapons" "Tools" sets=kind
      spring
      icon coin
      number "{coins}"
    grid recipes columns=2 gap=8 w=fill where="kind==All or group==kind" empty="Nothing to make here"
      card w=fill
        row
          slot icon={icon} tip="{about}" size=56
          column
            heading "{name}"
            column needs
              text "{name} {have} / {count}" tone=danger if=have<count
              text "{name} {have} / {count}" tone=quiet if=have>=count
        button "Make" does=make tone=accent off="!can" w=fill
    slider "Amount" sets=amount from=1 to=10 step=1 w=fill
    row
      bar fire of=1 icon=flame tone=warn w=fill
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
