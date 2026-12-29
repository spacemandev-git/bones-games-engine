### Changed
- `cast.Job.finish` and `finish_with` take the steps that nobody has taken yet. `cast.from_text(name, text, o)?.finish()?` gave a figure without a body, and said nothing.

### Added
- `bones character` works on Windows: it draws, checks, films and exports in the browser build, as `playtest` does there.
- `ui.Theme.parse` takes `name Evening` as well as `theme Evening`.
- `bones api` finds `ui.rgb` when it is asked for `ui.Color.rgb`, and its map of a package writes such functions with the package before them.

### Fixed
- `kit.Kit.model`: a recipe with `style art=low-poly` finds the style by itself, among the game's own and in the library, as in a scene. Builds for the browser and packed games carry the styles that the code of a game names.
- `bones api` with more than 20 names says which ones it did not answer.
