```ui
screen tracker
  right
    column w=240
      column quests at=tracked
        column
          heading "{name}"
          column steps where="!done"
            text "{text}"
```

```ui
screen quests key=j
  window "Quests"
    row
      list quests w=40%
        option "{name}" icon={icon} picks=chosen
      column w=fill
        column quests at=chosen empty="Choose a quest"
          column
            row
              slot icon={icon} size=40
              heading "{name}"
            text "{about}"
            column steps
              row
                icon check if=done
                icon flag if=!done
                text "{text}"
            row
              icon coin
              text "{reward} coins"
            row
              button "Track" does=track off="tracked==chosen"
              button "Give up" does=give_up tone=quiet
```

```fields
```

```blood
fn Game.screens(mut g: Game) {
    g.s.show(mut g.ui, "tracker", g.run)
    g.s.show(mut g.ui, "quests", g.run)
    if g.s.did("track") is .Some(i) { g.track(i) }
    if g.s.did("give_up") is .Some(i) { g.give_up(i) }
}
```
