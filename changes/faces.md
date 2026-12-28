### Changed
- `look facet`: people have a new head, carved in few large planes that keep the light clean: children, women, men and the old are told apart by the shape of the skull and the jaw, moods and speech read from farther away, and the far levels are the same person. Recipes stay as they are. `drawn as=0.8` keeps the earlier face, hair and `seed` together.
- A low-poly person whose recipe names no `sex`, but a `bust`, has the face of a woman.
- Browser builds of games that name no low-poly person leave out the code for them: `starter`, `start_side` and `start_first` are about half a megabyte smaller. A recipe with `look facet` that such a page gets later is refused with the reason. Code for `drawn as=` stays out in the same way. So does the code for people with the head of an animal and for golems in games that name neither `animal_head` nor `golem`: about 35 KB.
- The same people age by their form: bags, folds, sunken cheeks and jowls come with `age` from 45 on, for women too, and dealt and ready people get them by themselves.
- A low-poly head with a very short neck no longer floats above it.
- Children below 12 have a flat chest in `look facet` and `look painted`, girls and boys the same; it grows until 17. `drawn as=0.8` keeps the old shape.
### Added
- Numbers of a low-poly face that only other looks had, or none: `wide slant open corners lash`, and `temple middle slope fore back apart hood high tip`.

### Fixed
- A browser build left out the code of a part that only a text with line breaks named, such as `"look facet\nanimal_head kind=fox"` in the code of a game.
