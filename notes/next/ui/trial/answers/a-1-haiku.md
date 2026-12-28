```ui
screen tracker
right
  card w=240
    column quests at=tracked
      heading "{name}"
      column steps where="!done"
        text "{text}"
```

```ui
screen quests key=j pad=x
  window "Quests"
    row gap=12
      list quests w=40%
        option "{name}" icon={icon} picks=chosen
      card w=fill
        column quests at=chosen empty="Choose a quest"
          column
            heading "{name}"
            text "{about}"
            list steps
              row
                icon check if=done
                icon flag if=!done
                text "{text}"
            row
              icon coin
              text "{reward}"
            row gap=8
              button "Track" does=track tone=accent off=chosen==tracked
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
