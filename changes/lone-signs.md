### Fixed
- `ui`: a `<` that begins no tag, as in "3 < 10 left", counts as the sign that is drawn. `Ui.dialogue` took what followed it for a tag: it offered the answers before the sentence stood there, and with reduced motion the rest of the sentence never came. A screen reader now hears such a sign, too, also the key `<` of the keyboard for gamepads.
