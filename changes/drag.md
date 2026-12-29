### Added
- Move things in the running game. In a build for trying, F2 (or two fingers held beside each other) stops the round and frees the camera; what the pointer is on is outlined and named with its line of the scene file. Drag it over the ground, over tables or along a wall; turn, height and size by wheel or by handles for a finger; X snaps to 0.25 m and 15 degrees. Copy, delete, add by name, undo, redo. Lamps show how far they reach; starting points, goals, cameras, sounds and paths show as signs.
- What is moved so changes its own lines of the scene file and no others. What a rule places (`place row of 3 …`) says which line it is; "Set free" gives each copy a line of its own. In a browser the tool that opened the page writes the file; without one the text can be copied. With several players the editing stays shut, and builds for players do not hold it.

### Fixed
- `scene`: an edit of a scene keeps the spaces, the order, the comments and the kind of line end of the line that it changes, and of added lines. A comment with an empty line below it stays when the thing under it is removed.
