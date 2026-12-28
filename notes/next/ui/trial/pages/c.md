# Screens as text files
A screen is a file `NAME.ui`: a line for each part, further in what is inside it (two spaces). The game hands its values over by name; the player's presses come back by name.
```
screen bag key=i pad=y                  its name; the key and gamepad button that open and close it (only for windows)
  window "Bag"                          shown only while open, has its own close button; without `window` a screen is always shown
    row
      grid items columns=6 cells=24     a holder with the name of a list repeats what is in it for every row; `cells` fills up with empty places
        slot icon={icon} count={count} tone={rarity} picks=chosen tip="{about}"
      card w=240
        column items at=chosen empty="Choose a thing"      only the row that is chosen; else the words of `empty`
          column
            heading "{name}"
            text "{about}"
            button "Use" does=use off="count<1 or locked"
    row
      slider "How many" sets=many from=1 to=9 step=1
      text "{coins} coins" if=coins>0
```
The game's side, called every frame:
```blood
g.s.show(mut g.ui, "bag", g.run)                      // all fields of g.run, a struct with @derive(ui.Shown), are values of the screen
if g.s.did("use") is .Some(i) { g.use_item(i) }       // a part with does=use was pressed; i is its row, from 0
g.s.num("bag", "many")                                // f64: what a slider says now; g.s.text("bag", "kind") for tabs and choices
```
**Places** at the left edge of the file, for a display over the game: `top-left top top-right left center right bottom-left bottom bottom-right`.
**Holders**: `row column grid list panel card` with `gap= w= (240, 50%, fill) align=start|center|end`; with a list's name also `where="kind==food"`, `at=chosen`, `most=3`, `empty="…"`. A row's own lists can be named inside it. `list` scrolls.
**Parts**: `text small heading title number` with words in quotes (`size=`, text also `tone=`) · `icon sword` · `bar fuel of=max_fuel icon=bolt tone=danger` · `gauge speed of=200 icon= tone= text="{speed}" size=90` (a ring) ·
`button "Buy" does=buy icon=coin tone=accent off=price>coins w=fill` · `slot` (square with icon) · `option "{name}" right="{price}" icon= picks=chosen` (a line to choose in a list) · `toggle "Sound" sets=sound` · `slider` ·
`tabs "All" "Food" sets=kind` · `choice "Level" easy hard sets=level` · `field "Name" sets=name` · `prompt E "Open"` · `map` · `rule` (a line) · `space 12` · `spring` (pushes the rest to the end).
**Values**: `{name}`, `{time:clock}` 1:05, `{part:%}`, `{x:1}` one digit behind the point. A name alone is a value (`bar fuel`), words stand in quotes. `{nr}` is the row's number from 1, `{things}` of a list how many it has.
**On every line**: `if=`, with `== != < > <= >= !name and or`; in quotes when there are spaces. `tip="…"`.
**Tones**: `accent danger good warn quiet`, `common uncommon rare epic legendary`. **Icons**: `heart star coin shield sword bolt potion key map flag home clock target trophy lock flame gem bag user check close plus minus gear skull leaf info`.
**A part of your own**, at the left edge: `part price` and lines below it, used as `price of=cost`; inside, `{of}` is what was given.

# Two ready screens to take and change
You need not begin with nothing: take what fits and change it. What a text cannot say, `draw NAME w=200 h=80` leaves room for, and Blood fills it.
```
screen shop
  window "Mira's Goods"
    row
      tabs "All" "Weapons" "Potions" sets=kind
      spring
      icon coin
      number "{coins}"
    grid goods columns=3 where="kind==All or group==kind" empty="Nothing of this kind today"
      card w=230
        row
          slot icon={icon} tone={rarity} size=56
          column
            heading "{name}"
            small "{about}"
        button "{price} coins" icon=coin tone=accent does=buy off="price>coins or sold" w=fill

```
```
screen hud
  top-left
    bar health of=max_health icon=heart tone=danger
    bar stamina of=100 icon=bolt tone=good w=180
  top-right
    map
  bottom-right
    row
      icon target
      number "{ammo} / {reserve}" size=36
  bottom if=quest
    text "{quest}"

```
