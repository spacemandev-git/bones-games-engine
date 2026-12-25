### Fixed
- Browsers: a game that was there before its relay comes into the room within seconds of it. Firefox holds back every WebSocket to an address that failed, for up to a minute, and the game hung up on each of them after ten seconds. A network that is lost in the middle of a round, or a relay that starts anew, is not healed yet: whoever loses it for more than three seconds plays on in a room of their own, and has to join again.
- In Firefox a game file that breaks off halfway gets the same plain sentence as in other browsers, and no "The operation was aborted."

### Added
- `Online.waits`: what a room is waiting for, as a sentence for the player: the relay does not answer yet, turned us away, or the line broke. The pages of `lobby` and `start_coop` show it.
