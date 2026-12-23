# heroes

The five low-poly fighters of [`engine/cast`](../../engine/cast/README.md) to look at and to film: fighter with a longsword, archer,
mender with a staff, veteran with axe and shield, smith with a hammer.

```sh
tools/shot.sh heroes build/heroes.png 60 1920x1080      # three views on a dark ground
VIEW=court tools/shot.sh heroes build/court.png 200 1920x1080
WHO=archer VIEW=strip MOVE=shoot tools/shot.sh heroes build/shoot.png 12 2400x560
```

| setting | does |
| --- | --- |
| `WHO=veteran` | who is shown |
| `VIEW=turn`, `one`, `strip`, `court` | three views; one figure; eight moments of a move side by side; all five by a fire at dusk, each at practice |
| `MOVE=cut` | the move made again and again: sword: `draw sheathe cut sweep leap block`, bow: `draw sheathe shoot`, staff: `cast raise`, axe and hammer: `draw sheathe chop swing slam block` |
| `TURN=30` `AT=face` `GO=1.4` `ARMED=1` | degrees turned; closer to `face`, `chest`, `hands` or `feet`; walking on the spot; weapon in hand |
| `LOOK=4` | holds the camera of the court at that second |

`court.blood` builds the scene from planes with a colour each: walls stone by stone, pines, flags, a fire of tongues that sway.
