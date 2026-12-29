### Added
- Several people or agents can add features to one game at the same time. `bones feature add my_game shop` writes `shop.blood`, a file with all of the feature: what it remembers, its keys and sounds, its rules, its picture and its words on the screen, and `shop_tests.blood` for its rules. It is a namespace of its own, so two features may use the same names. Two lines in `features.blood` join it to the game, and Git keeps those of both sides when branches are merged.
- Empty games for one player (`bones new NAME --empty`) call their features by `g.run_features(...)`. A game without features can stay in one file. Games that exist already stay as they are; `bones feature add` says what to add to them.
- `kit.Level.also("shop")`: the things of `assets/shop.scene` stand in the level too, and the prefabs of each file serve the other. So two features never meet in one scene file.
- `scene.Doc.join`: the same for whoever reads scenes without a level.
