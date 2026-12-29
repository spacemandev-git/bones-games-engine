### Added
- Menus and dialogs for people who use a screen reader, in browsers and for every game, without a line in it: headings, buttons, switches, sliders, choices, fields, tabs, lists and bars are elements of the page that only a reader finds, with name, value and state. What the reader focuses, presses, sets or types is what a key would have done. An open dialog keeps the focus, and in play it goes back to the canvas.
- `g.k.announce("Goal! 2 to 1")` says something to who hears the screen, `ui.Ui.announce` the same without `kit`; with `true` behind it, it interrupts. Short messages, prompts, speech bubbles without a voice, and talks do it by themselves.
- `ui.Ui.heard` lists what the interface says in this picture: role, name, value, state, place, focus. A game without `kit` calls `g.app.tell(g.ui.tells())` after `finish`.
- `ui.Ui.check` and the check of `.ui` files find a button that is only a picture and has no name.
