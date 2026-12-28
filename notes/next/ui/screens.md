# The ten ready screens a small game needs most

Part of the verdict of `v09/ui-critic` (28 December 2026). Sizes are in interface units (1/720 of the height, 1/430 of a phone's width). "Edge" is 24 units from the safe area, 16 on a phone. Colours are the theme's names. Times are seconds; with reduced motion every movement becomes a fade of 0.1 s or nothing. Every screen takes its data as a short list of plain records and answers with what the player did; none keeps the game's state.

Shared rules, so that they need not be said ten times:

- **Opening a window** (3, 4, 7, 8, 9, 10): the theme's `motion` over 0.18 s, the game dimmed by `Look.Veil`; closing 0.12 s. `B` or Escape closes; the key that opened it closes it too. The game's own keys are deaf while it is open (`u.busy`).
- **Focus**: the first press of a pad or an arrow key shows the ring on the part chosen last time, else on the first. The ring is the theme's accent, 2 units, 3 units outside the part, and moves in 0.08 s. The left stick and the cross move it to the nearest part in that direction; in a grid it never leaves the grid sideways while a cell is there.
- **Foot line**: every window ends in one line of prompts, right-aligned, made of `prompt`: the signs follow the device used last. On touch the foot line is hidden and the same deeds are buttons of at least 44 units.
- **Tooltip**: a card 240 wide beside the part, 8 away, on the side with more room, after 0.35 s of rest with a pointer and at once with focus; on touch after a long press of 0.4 s, gone on release. It holds a name (heading), one dim line of kind, up to four rows `label … value` and one sentence.
- **Numbers that change** count to their new value in 0.3 s; a value that fell flashes `bad` for 0.2 s, one that rose `good`.
- **A phone upright** gets one column: what stood side by side stands one under the other, lists scroll, the detail becomes a sheet from the bottom, 60 % high.

## 1. Display (`hud`)

- **Parts**: *vitals* bottom left: up to three bars one under the other, gap 6: the first 260 x 22 with an icon in a disc of 30 at its left end and the number right-aligned inside, the others 200 x 12 without number. *Resource* bottom right: an icon of 28, the count at size 44 in the theme's counter letters, a dim "/ 96" at size 20, baseline shared. *Objective* top left: a small label in accent (size 12, capitals, spacing 0.12), the title at size 20, up to three lines of steps at size 15 with a box or a check before each; at most 320 wide. *Map* top right: round, 148 across, north mark, the player as an arrow in the middle, up to 16 marks (icon 14) that stick to the rim when outside; a place name at size 14 beneath. *Centre*: a dot or cross of 6, only when the game asks.
- **Order of reading**: health, then what the hand holds, then the objective, then the map. Nothing within 200 units of the centre.
- **On the scene**: no panel behind vitals and resource: letters wear the theme's `mark` with `edge`; objective and map stand on `Look.Dusk`.
- **States**: a bar under 25 % turns `bad` and pulses (alpha 1 to 0.6, 0.8 s); a hit leaves a pale part where the health was, which stays 0.4 s and then shrinks over 0.3 s; healing grows in `good` over 0.3 s; an empty resource shows the count in `bad` and shakes 4 units for 0.2 s when the player tries; a finished step is struck through, turns `good`, and slides out after 1.2 s; a new objective slides in from the left over 0.25 s with the theme's sound.
- **Quiet**: with `fade: true` vitals at full and the objective fade to 35 % after 4 s without change and return at once.
- **Gamepad**: nothing is focusable. **Touch**: the bottom corners belong to the sticks, so vitals move to the top left under the objective and the resource to the top right under the map, both at 0.85 size; the map shrinks to 110.
- **Small**: upright phone as for touch; at 150 % text only the numbers and the objective grow, bars keep their height.

## 2. Marks in the world (`world`)

Four parts that stand at a point of the world, given as a place and a few words. All shrink with distance between 1.0 (nearer than 6 m) and 0.6 (25 m), are hidden beyond their `reach`, behind the camera and, if `hides` is asked, behind walls (fade 0.15 s).

- **Bar over a head**: 84 x 8, 0.35 m above the head's top, dark rim of 2, fill `good`, under 25 % `bad`; a name at size 14 above when within 12 m or aimed at. Shown only after the first hit and for 5 s after the last; the lost part lags as in 1. A boss instead gets a bar 520 x 14 at the top middle with its name at size 20.
- **Number of damage**: size 24 (a critical one 34 in `warn`, healing in `good` with "+"), outline 0.18; pops from 1.5 to 1.0 size in 0.12 s, rises 50 units in 0.9 s on a slight curve to a side chosen by turns, fades in the last 0.3 s. Numbers on the same target within 0.15 s join into one sum. At most 24 at once; the oldest go first.
- **Marker**: an icon of 28 with the metres at size 14 beneath; when the point is outside the picture or behind the camera, a disc of 44 with an arrow on the nearest edge, 44 from it, turning toward the point, with the metres inside the edge. Moves between the two states over 0.15 s. At most one "main" marker in accent; others dim and 0.8 size.
- **Prompt at a thing** ("E Open"): the key's sign in a cap of 30 and the deed at size 18, on `Look.Dusk`, 0.25 m above the thing; appears within `reach` (2.2 m) and in view, the nearest one only; grows from 0.9 in 0.12 s. With `hold: 0.6` a ring runs round the cap while the key is held and the call answers true when it closes; letting go empties it in 0.15 s. A locked thing shows a lock and the reason in `dim`.
- **Gamepad**: the sign is that of the pad. **Touch**: the prompt is itself a button of 56 high; tapping the thing within reach does the same.

## 3. Bag (`bag`)

- **Parts**: a window 760 x 500. Head: title left, purse (coin icon 20 and number) right. Left column 170 wide, "Worn": four to six cells of 64 one under the other, each with its place's name dim beside it and a faint icon of the place when empty. Right: tabs of kinds (All, Arms, Food, Keys) if there are more than 24 things; a grid of cells 64 with gap 8, six a row, scrolling by rows; under it a detail line 56 high: icon 40, name (heading), one sentence, and at the right the deeds for the chosen thing ("Use", "Wear", "Drop") as buttons.
- **A cell**: `well` with radius of the theme, the icon 40 in the middle, the count at size 13 bottom right when above 1, a rim 2 in the colour of rarity if given, a small dot top left for "new". Empty cells are 60 % as strong.
- **States**: hover or focus lifts the cell 2 units and lights its rim (0.08 s); chosen has the accent rim; a thing that cannot be used here is at 40 %.
- **Dragging**: after the pointer moved 6 units with the button down the thing leaves its cell (the cell keeps a ghost at 30 %), follows the pointer at 1.1 size with a shadow, over every window; cells that would take it light their rim `good`, others stay; dropped on an equal kind it joins up to the stack's limit and the rest returns; on another thing they change places; on a worn place of the wrong kind or outside the window it flies back in 0.15 s. Shift-click or `X` on a stack halves it into the hand. Dropping outside asks "Drop 5 herbs?" only if `ask_drop`.
- **Gamepad**: cross and stick move by cells; `A` takes the thing into the hand (it floats over the focused cell), `A` again puts it down, `B` puts it back; `X` uses or wears; `Y` halves; shoulders change tabs; from the left column of the grid, left goes to "Worn".
- **Touch**: a tap chooses and shows the detail; a long press of 0.3 s takes the thing, with a short shake of the phone; the picture scrolls when the finger nears the top or bottom of the grid.
- **Small**: upright: worn places as one row of 52 above a grid of five a row; detail as a sheet.

## 4. Shop (`shop`)

- **Parts**: a window 720 x 440. Head: the seller's name as title, the purse right; the purse counts when it changes. Tabs "Buy" and "Sell". Left a list, each row 48 high: icon 24, name, "x9" dim, and right-aligned the price with a coin of 16; a price the purse cannot pay is `bad`. Right a detail card 250 wide, as high as the list: cell 64 with the thing, name, "You have 2", one sentence, up to three rows of numbers with a green or red difference to what is worn, an amount stepper (- 1 +, held it runs, `max` at its end) when more than one can be had, and the main button "Buy for 120" over the full width.
- **States**: the main button is off with the reason above it ("15 coins short", "Bag is full") in `bad`; a sold-out row is dim with "sold out" and goes to the end.
- **Motion**: on a purchase the button presses (0.08 s), the coin count runs down over 0.3 s, the row's "x9" ticks, a toast "Bought iron sword" with the theme's coin sound; a refused press shakes the button 4 units for 0.2 s.
- **Gamepad**: up and down in the list, `A` buys one, held `A` (0.5 s ring) buys the chosen amount, left and right change the amount, shoulders change Buy and Sell, `B` leaves. **Touch**: rows of 56; the detail is a sheet with the stepper and the button.
- **Variant** `trade`: both sides as two grids of cells as in 3, things dragged across, the difference in coins in the middle.

## 5. Talk (`talk`)

- **Parts**: a band at the bottom, 860 wide at most, 92 % of the width, 24 from the edge. Left a portrait 128 x 128 with the theme's frame, standing 24 above the band's top edge (a picture, a drawn icon, or a camera on the speaker's head). Right: the name (heading) with a dim by-line, the words at size 20, line 1.4, up to four lines, and under them up to four answers as rows of 44 with a number or the pad's sign before each. A small arrow bounces bottom right (4 units, 0.6 s) when the line is done and there are no answers.
- **States**: words appear at 42 letters a second with a soft tick every third letter; the first press completes the line, the second goes on; an answer already taken once is dim; an answer that needs something shows a lock and the need ("needs 20 coins") and cannot be taken; a line of the player's own shows the portrait at the right.
- **Motion**: the band rises 16 units in 0.18 s; the portrait changes by a cross-fade of 0.12 s; with another speaker the name slides.
- **Gamepad**: up and down among answers, `A` takes, `B` asks to leave if the talk allows it. **Keys**: 1 to 4 take an answer. **Touch**: a tap anywhere completes or goes on; answers are 52 high.
- **Small**: upright: portrait 72 inside the band beside the name, answers over the full width. A history of the last 20 lines opens with `Y`.

## 6. Ability bar and wheel (`abilities`, `wheel`)

- **Bar**: bottom middle, 48 from the edge; up to eight cells of 64, gap 10 (56 and 8 on a phone). A cell: `well`, icon 36, the key's sign at size 13 in a cap at the bottom edge, a count top right if the ability has charges.
- **States**: ready: rim in accent. Waiting: icon at 40 %, a dark veil that uncovers clockwise from 12 o'clock, the seconds left in the middle at size 22 (tenths under 1 s). The moment it is ready: a bright flash over the cell fading in 0.25 s and the cell at 1.12 size back to 1 in 0.2 s, with a sound. Not enough of a resource: icon tinted `bad`; pressed anyway: shake 3 units, 0.15 s. Active for a time: a rim that runs out the other way in `good`.
- **Gamepad**: the cells show the pad's signs; nothing takes focus. **Touch**: the bar becomes an arc of round buttons of 64 round the right thumb, the main one 84.
- **Wheel**: opened while a key or shoulder is held; the game slows to 30 % if asked. A ring of 4 to 8 parts, outer radius 190, inner 100, gap of 4 between parts, icon 44 in each, the name of the aimed part at size 26 and one dim line in the middle. The part aimed at is accent, 1.06 size, with the theme's tick as it changes. Opens in 0.12 s from 0.8 size; letting go takes the aimed part; `B` or the middle takes none.
- **Aiming**: the right stick's direction beyond 0.4; the mouse's direction from the middle beyond 30 units; on touch the wheel opens round the finger and sliding chooses. A part that is empty or locked is dim and cannot be aimed at.

## 7. Skill tree (`tree`)

- **Parts**: a window 820 x 480. Head: title, and right the points to spend with a star. Left the tree in a field that scrolls and, if larger, is dragged: places of 64 on a grid with steps of 96, given by row and column; links as lines of 3 from the lower edge of the parent to the upper edge of the child, bent at right angles with corners of 8. Right a card 240 wide: name, "Rank 1 of 3", a sentence, what the next rank adds in `good`, the need in `warn` if locked, and the main button "Learn for 1".
- **States of a place**: learned: icon in accent, full rim, link to its parent in accent; open: bright icon, rim pulses softly (alpha 0.6 to 1, 1.2 s) while points are left; locked: icon at 35 % with a small lock at the corner, link dim and dashed; a rank shows as pips beneath.
- **Motion**: learning fills the link from the parent in 0.3 s, then the place flashes and grows to 1.15 and back (0.25 s), then its children wake one after the other, 0.06 s apart.
- **Gamepad**: the cross follows the links first (down to the nearest child, up to the parent), else the nearest place; `A` learns, held `Y` (0.8 s) takes all back if the game allows. **Touch**: a tap chooses, a second tap on the card's button learns; two fingers move the field.
- **Small**: upright: the card becomes a sheet; places 56 with steps of 80.

## 8. Tasks and news (`quests`, `feed`)

- **Feed**: a column at the left edge, 200 below the top (under the objective of 1): up to four lines of 32, newest lowest: an icon 20, "+3 herbs" at size 16 on `Look.Dusk`. A line slides in from the left in 0.2 s, stays 3 s, fades in 0.4 s; the same thing again within its stay adds up ("+5 herbs") and starts its stay anew. A rare thing gets its rim's colour and 5 s.
- **Tasks**: a window 760 x 480. Left a list 280 wide in groups ("Main", "Side", "Done", each foldable): rows of 44 with a mark (accent for the one followed), the name, and "2 / 3" dim at the right. Right the chosen task: title, giver and place dim, a text of up to six lines, the steps with boxes, what it pays (icons with numbers in a row), and the button "Follow" (which sets the objective of 1 and the main marker of 2).
- **States**: new: a dot; done steps struck through; a failed task in `bad`.
- **Gamepad**: up and down in the list, `A` follows, shoulders jump between groups. **Touch**: rows of 56; upright the task opens over the list with a back arrow.

## 9. Level choice (`levels`)

- **Parts**: a title at the top; a grid of cards 200 x 150, gap 16, four a row (two on an upright phone), scrolling by rows: a picture 200 x 104 (or the theme's pattern with the number at size 44), under it the name at size 16 and up to three stars of 16, at the right the best time or score dim. Above the grid, if worlds are given, tabs. At the foot the main button "Play" for the chosen card and the foot line.
- **States**: locked: picture dimmed to 40 % with a lock of 36 and the need under it ("12 stars"); new: a ribbon "NEW" in accent across the corner; done: a check; the chosen one 1.04 size with the accent rim.
- **Motion**: cards come in one after the other, 0.03 s apart, rising 12 units in 0.18 s; a level just unlocked: the lock falls open, the picture lights over 0.4 s, once.
- **Gamepad**: cross in the grid, shoulders change the world, `A` plays. **Touch**: a tap chooses, a second plays; swiping sideways changes the world.
- **Variant** `saves`: three wide cards 560 x 96 with picture, place, play time and date; an empty one says "New game"; `X` asks before it deletes.

## 10. Scores and lobby (`scores`, `lobby`)

- **Scores**, over the game while a key is held or at a round's end: a window 620 wide. Head: title, right "Round 2 of 3 · 1:32". A table: a head row dim at size 14 and rows of 40: rank (30 wide), a colour dot and the name (grows, cut with an ellipsis), then up to four columns of numbers, 70 wide each, right-aligned in figures of equal width, the last one bold. One's own row on `well` with an accent bar of 3 at the left; a leader has a trophy for the dot. With teams: a band with the team's colour, name and sum above each group. More than ten rows scroll, one's own stays pinned.
- **Motion**: at a round's end rows come in from the last to the first, 0.05 s apart, and points count up over 0.6 s; a row that changed rank slides to its place in 0.25 s.
- **Lobby**: a window 620 wide. Head: title, right the room's code in a `well` card (tap or `X` copies, toast "Copied"). A dim line "4 of 6 players · The Green · 3 rounds". Rows of 48 for every place: colour chip 28 (one's own can be pressed to change), name, "host" dim, and right "Ready" with a check in `good` or "Waiting" with a clock dim; an open place is a dim row with a plus. Foot: "Leave" quiet at the left, "Invite" and the main button "Ready" at the right; for the host the main button is "Start", off with the reason ("2 are not ready") until all are.
- **States**: joining slides a row in from the right (0.2 s) with a sound, leaving fades it; before the start a count 3, 2, 1 at size 96 in the middle, each number popping in 0.15 s.
- **Gamepad**: `A` ready, `Y` invite, `X` copies the code, `B` asks before leaving. **Touch**: buttons of 52 over the full width, one under the other when upright.
