### Added
- `net.Path` and `net.MyPath`: walking with clicks where a server decides. Both sides find the way with a function of yours and take the same steps; one's own figure sets out with the click, what the server corrects fades instead of jumping, and a wish of before a lost line is forgotten.
- `bones new NAME --kind world --walk click`: an empty shared world walked with clicks and taps through a small town. The server stands up the same scene as every player and keeps where they were; a key kept by the machine or the browser makes whoever comes back the same person, without a password. `REALM_AS=2` is another person on the same machine.
- `click thing 12` among the steps of `bones play`, natively and with `--web`: it waits for what the game calls spot 12 (`g.k.spot`), turns the camera until the pointer is on it, clicks, and says where; when something else is under the pointer it says what, and does not click. Games of your own without `kit` tell tools the same with `Agent.pointing`.
- `node tools/net-walk.mjs`: two people in two browsers walk through a town on a bad line, over both kinds of line and across a restart of the server.
- `net.Client.settled()`: whether the server has answered every input that was sent.

### Changed
- `bones play` keeps to the clock in a world on a server, for the others there do not wait; and with `--web` it plays in the browser that `bones run --web` has open, instead of starting another. `--fresh` still does.
