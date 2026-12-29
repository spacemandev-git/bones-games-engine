### Changed
- The web site says first why somebody would use Bones, each reason with a measured proof, and what Bones is not good at. All 155 features stand in one list by what you want to do, with a search and a link to the guide of each, and "What came when" shows what each version brought.
- `site/features.tsv` holds that list, one line each, `site/versions.txt` the versions and `site/packages.txt` the packages. Who adds a feature adds a line; `node tools/site-features.mjs --check` says what is wrong with it.
- The README says at its top why to use Bones and what it is not good at.
- The finished demos of the web site are a file of the release, `site-demos.tar`, and no longer in the repository. `node tools/site-demos.mjs make VERSION` builds them all and says with which Clang and LLD; `tools/build-site.sh` fetches them. If the release cannot be reached, nothing is published and the page online stays.
- A demo of the web site shows the loading picture of the engine over its still, instead of a thin bar.
- The web site, `docs/llms.txt` and the README say what 0.10 does in the browser of a phone, with phone and date, and that a game sends nothing unless its maker gives an address and the player says yes.

### Removed
- `tools/build-site.sh --demos`: it is `tools/site-demos.mjs make` now. `tools/build-site.sh --without-demos` shows films only, to look at the page without them.
- `tools/site-loop.sh`, and the films and sixteen pictures of the web site that only its old page used. The sixteen starters stand in one place there now.

### Faster
- The web site loads 313 KB on a phone before the first tap instead of 480, and about 3 MB instead of 7 to 10 when all of it is read.

### Fixed
- The web site: on an iPhone with a Safari before 27.3, Isles and Dogfight show their film. A fault of WebKit (321876) can hang the graphics card of an iPhone 15 Pro or newer where many plants are drawn; nobody has seen it with Bones. `?demo=light` in the address plays them all the same.
- The web site: on a phone, demos again know that there are fingers. 0.10 takes no `TOUCH` from an address, so the page of a demo says it itself.
