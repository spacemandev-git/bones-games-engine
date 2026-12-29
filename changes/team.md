### Added
- Several people or agents can add features to one game at the same time. `bones feature add my_game shop` writes `shop.blood`, a file with all of the feature: what it remembers, its keys and sounds, its rules, its picture and its words on the screen, and `shop_tests.blood` for its rules. It is a namespace of its own, so two features may use the same names. Two lines in `features.blood` join it to the game, and Git keeps those of both sides when branches are merged.
- Empty games for one player (`bones new NAME --empty`) call their features by `g.run_features(...)`. A game without features can stay in one file. Games that exist already stay as they are; `bones feature add` says what to add to them.
- `kit.Level.also("shop")`: the things of `assets/shop.scene` stand in the level too, and the prefabs of each file serve the other. So two features never meet in one scene file.
- `scene.Doc.join`: the same for whoever reads scenes without a level.
- `bones team 5` gives five agents or people a checkout of one game each, on a branch of its own, beside the game's repository. It starts nobody. `bones join` brings their work together, one branch after the other. A branch that has a name the game has got meanwhile (a function, a key, a control, a sound, a goal, a save, a thing in a scene) or that changed the same lines stays out whole, and `join` says where and what to do. New packages are named. At the end the game is checked, tested, played and shown once. `bones team --remove` takes away the checkouts whose work is joined.
- In a game with `features.blood`, `bones ui add` writes there, and no longer into the main file. The screen's own things are then in `g.features.bag`, and the screens in `g.features.screens`. Only the wardrobe still changes the hero in the main file.
- `bones feature add shop` is enough in the folder of a game. It names the packages that `package.blood` lacks.

### Fixed
- A control that is bound after `Kit.ready` gets the key that the player once chose for it. Before, the choice was saved but not read.
