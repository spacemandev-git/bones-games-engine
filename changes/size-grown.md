### Fixed
- Browser games are smaller again: `start_tiles` 1668 kB instead of 1761, `start_third` 8220 instead of 8510, before the server packs them. What reads the lips from recorded speech and decodes long sounds, 167 kB, was in every game with sound, and is now only in those that use `add_stream`, `add_speech`, `Kit.say` or `Kit.speaker`.
- Two new parts that a game without them leaves out: what reads tunes written as text (84 kB), and roofs and walls that open round the hero (`Kit.reveal`, 15 kB). Nothing has to be said for it: the code, the scenes and the names of the files tell.
