```ui
screen quest_hud
  right
    column quests at=tracked w=200
      panel gap=4
        heading "{name}"
        column steps where=!done gap=4
          text "{text}"
```

```ui
screen quests key=j
  window "Quests"
    row gap=8
      list quests w=40%
        option "{name}" icon={icon} picks=chosen
      card w=fill
        column quests at=chosen empty="Choose a quest"
          column gap=8
            heading "{name}"
            text "{about}"
            column steps gap=4
              row gap=6
                icon check tone=good if=done
                icon flag if=!done
                text "{text}" w=fill
            row gap=6
              icon coin
              text "{reward} coins"
            button "Track" does=track off="chosen==tracked" w=fill
            button "Give up" does=give_up tone=quiet w=fill
```

```fields
```

```blood
fn Game.screens(mut g: Game) {
    g.s.show(mut g.ui, "quest_hud", g.run)
    g.s.show(mut g.ui, "quests", g.run)
    if g.s.did("track") is .Some(i) { g.track(i) }
    if g.s.did("give_up") is .Some(i) { g.give_up(i) }
}
```
