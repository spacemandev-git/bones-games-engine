### Added
- `kit.Kit.say`: a game plays a recorded sentence from a file of its own, `k.say("voices/hello.ogg", "Good evening!", "Mira")`: Ogg Vorbis, QOA or WAV, decoded only as it plays, with the music lower meanwhile. A new sentence breaks off what the same person was saying, or waits until everybody has finished (`waits`). The words are a text, the key of one, or a file of subtitles (`.srt`, `.vtt`); they stand in a bubble over the head while the player sees it, else at the lower edge, and "Voices" and "Subtitles" appear in the settings. `k.saying` and `k.hush` go with it.
- `kit.Kit.speaker`: gives the mouth of who speaks for their face, worked out from the sound itself, in any language: `a.face = anim.Face.of(.Happy).over(k.speaker("Mira", head))`. Nothing is asked of a service or the network. Jaw, wide and round lips follow well; of the closed lips of m, b and p about half are found.
- `kit.Actor.face`: what the face of a person of the kit shows.
- `mixer.lipped`: puts the lips of a recording behind its sound, about a hundred bytes for a second, so that a player's phone has nothing to work out. The file still plays everywhere.
- `mixer.Mixer.add_speech`, `say`, `line`, `tell`, `at`, `mouth`, `part`, `seconds` and `mixer.Line.tell`, `part`: the same without the kit.
- `theatre.Stage.recording`: a recording for a line of a film; `voice` speaks the lines that have none.
- `games/voices_demo`: two people and a voice from nowhere, with files that the engine's own voices speak. Put your recordings in their place.
