# small: smaller browser games, fewer pipelines before the first picture

`game.wasm` for one thread in kB, as it is / with gzip -9. This piece touched no game. "Now" is with `looks` joined (c9a39a81), whose features and whose changes to the starters add 0 to 64 kB (and a display face of 20 to 55 kB beside the game, fetched at the start where one is named); before it (d94d05e6) all fifteen starters were smaller than in 0.5.0 with gzip too, by 0.2 to 8.7 %.

| Game | 0.5.0 | join at 98fd6e48 | now | against 0.5.0 |
| --- | --- | --- | --- | --- |
| starter | 5,281 / 2,038 | 5,494 / 2,139 | 5,166 / 2,024 | −2.2 % / −0.7 % |
| start_blocks | 4,760 / 1,834 | 5,001 / 1,933 | 4,674 / 1,820 | −1.8 % / −0.7 % |
| start_tiles | 2,090 / 811 | 2,120 / 820 | 1,937 / 743 | −7.3 % / −8.3 % |
| start_boat | 3,707 / 1,406 | 3,760 / 1,423 | 3,575 / 1,341 | −3.6 % / −4.7 % |
| start_flight | 3,713 / 1,411 | 3,765 / 1,427 | 3,581 / 1,346 | −3.5 % / −4.6 % |
| start_race | 3,787 / 1,434 | 3,839 / 1,451 | 3,651 / 1,368 | −3.6 % / −4.6 % |
| start_click | 7,125 / 2,748 | 7,370 / 2,865 | 6,986 / 2,754 | −2.0 % / 0.2 % |
| start_first | 6,705 / 2,589 | 6,959 / 2,709 | 6,610 / 2,606 | −1.4 % / 0.7 % |
| start_side | 6,703 / 2,595 | 6,964 / 2,713 | 6,585 / 2,600 | −1.8 % / 0.2 % |
| start_third | 7,544 / 2,912 | 7,795 / 3,027 | 7,423 / 2,925 | −1.6 % / 0.4 % |
| start_split | 7,443 / 2,876 | 7,692 / 2,989 | 7,327 / 2,888 | −1.6 % / 0.4 % |
| start_party | 8,368 / 3,211 | 8,607 / 3,321 | 8,216 / 3,221 | −1.8 % / 0.3 % |
| start_coop | 11,717 / 4,443 | 11,809 / 4,520 | 11,328 / 4,416 | −3.3 % / −0.6 % |
| start_top | 10,895 / 4,161 | 11,031 / 4,253 | 10,566 / 4,149 | −3.0 % / −0.3 % |
| start_world | 10,588 / 4,073 | 10,737 / 4,157 | 10,281 / 4,052 | −2.9 % / −0.5 % |
| show_players | 7,111 / 2,731 | not built | 6,915 / 2,718 | −2.8 % / −0.5 % |
| show_sprites | 3,384 / 1,308 | not built | 3,172 / 1,230 | −6.3 % / −6.0 % |
| show_worlds | 3,131 / 1,201 | not built | 2,937 / 1,120 | −6.2 % / −6.7 % |
| dogfight | 4,947 / 1,953 | not built | 4,766 / 1,883 | −3.7 % / −3.6 % |
| lakeside | 7,592 / 2,933 | not built | 7,469 / 2,944 | −1.6 % / 0.4 % |

What brought it, in `starter`: shorter addresses and no comments in shaders 183 / 42 kB, letters nobody names 131 / 62, art styles 27 / 11, the table of lights 12 / 8.

## The second visit in Chrome
`start_blocks`, seconds from the click to the first picture, warm, headless Chromium on SpaceSpark, fast cores, lock held; six rounds of two visits, old and new host file in turn, the same `game.wasm`:
old 1.58 (1.45 to 2.12), new 1.47 (1.40 to 2.10), 0.5.0 1.56 (1.44 to 2.31). `start_side`, four rounds: 2.45 (1.75 to 2.56), 2.31 (1.97 to 2.55), 0.5.0 3.11 (2.30 to 3.23).
The graphics card's process alone takes about 1 s of each, and others built meanwhile, so the spread is wide: and a series before it, on a busier machine, disagreed with itself (five visits each: old 1.89 and 1.81, new 2.38 and 1.68, 0.5.0 2.22 and 1.99). So I take the new one as no slower than 0.5.0; how much faster it is stays open. Not measured in Firefox and Safari; their order of pipelines is not touched.

## Left out
- 20 bytes a corner in baked models, and patterns shared between files: not begun. Both change the baked format, so every kept file would be made anew.
- Pipelines that nothing draws with are still made in Chrome, when the game runs and at most four at a time. Not making them would bring a late picture when one is first needed.
- Raw size only: the blanks that comments leave could go too (about 80 kB, 8 kB with gzip), but texts share their ends in the file, so moving anything in them is not safe.
