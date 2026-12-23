# lantern_demo

Ten thousand people with lanterns come down a snowy valley at dusk. Each is an agent of `nav.Crowd` with goals of its own:
they walk round stones, trees and ruins, keep apart from each other, and change between three ways where these meet. Those
near the camera are actors of `cast`; the others are drawn as many copies of a few walking figures.

    tools/shot.sh lantern_demo build/lanterns.png        natively: 10,000 people
    tools/build-web.sh lantern_demo                      in a browser: 2,000

| Setting | Natively | In a browser | |
| --- | --- | --- | --- |
| `COUNT` | 10000 | 2000 | people |
| `WARM` | 600 | 200 | ticks they walk before the first picture |
| `ACTORS` | 24 | 24 | people near the camera with a body of their own |

A browser has at most four threads, so it starts with fewer people: on an M4 Max in Chromium 2,000 of them take 0.4 s to
find their places, and their walkable ground 0.3 s. `?COUNT=10000` shows them all there too, but the page then stands
still for a long while before the first picture.
