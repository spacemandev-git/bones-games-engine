### Changed
- The web site says first why somebody would use Bones, each reason with a measured proof, and what Bones is not good at. All 136 features stand in one list by what you want to do, with a search and a link to the guide of each, and "What came when" shows what each version brought.
- `site/features.tsv` holds that list, one line each, `site/versions.txt` the versions and `site/packages.txt` the packages. Who adds a feature adds a line; `node tools/site-features.mjs --check` says what is wrong with it.
- The README says at its top why to use Bones and what it is not good at.

### Removed
- `tools/site-loop.sh`, and the films and sixteen pictures of the web site that only its old page used. The sixteen starters stand in one place there now.

### Faster
- The web site loads 313 KB on a phone before the first tap instead of 480, and about 3 MB instead of 7 to 10 when all of it is read.

### Fixed
- The web site: on an iPhone with a Safari before 27.3, Isles and Dogfight show their film. A fault of WebKit (321876) can hang the graphics card of an iPhone 15 Pro or newer where many plants are drawn; nobody has seen it with Bones. `?demo=light` in the address plays them all the same.
