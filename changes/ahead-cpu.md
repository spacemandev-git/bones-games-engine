### Added
- `sprite.Batch.put_all`: several threads make thousands of sprites at once, where the page may use threads. The many moths of `show_sprites` (`MORE=n`) use it.
- `water`: `floats: false` leaves out the waves that the processor keeps for boats, for games that never ask how high the sea stands.

### Faster
- `water`: the sea works out its waves on the processor only while somebody asks for them. It took 0.35 ms of every frame of `games/dogfight`, where nothing floats. Every answer has the same bits.
- `sprite`: all sprites of a picture go to the graphics card in one piece. Several large writes in one frame held a browser up whenever its graphics process was late.
- `cast`, `anim`, `mixer`: cloth looks closely only at the limbs and folds it may touch, a stride works out once what a step decides, and the limiter hands on sound that stays under the ceiling. All with the same bits.
- `ui`: ready words are read once and not in every frame.
