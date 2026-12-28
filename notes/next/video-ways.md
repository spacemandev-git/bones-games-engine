# Videos without a browser: the ways, compared (28 December 2026)

What decodes a film natively. In browsers the browser does, see [engine/video](../../engine/video/README.md). Links were read on 28 December 2026; this is no legal advice.

| | A. What the system has | B. A small free library | C. Our own in Blood |
| --- | --- | --- | --- |
| What | Media Foundation (Windows), AVFoundation (macOS, iOS), MediaCodec (Android), GStreamer where it is installed (Linux) | dav1d (AV1), BSD-2; or libvpx (VP8, VP9), BSD-3; or pl_mpeg (MPEG-1), MIT | MPEG-1, or VP8 with the Vorbis decoder that `mixer` has |
| Files | the same `.mp4` (H.264, AAC) as in every browser | AV1 `.webm` or `.mp4`: the same as in Chrome, Edge and Firefox, but older Apple devices need a second file. MPEG-1: no browser plays it | VP8 `.webm` as in browsers; MPEG-1 as in B |
| Bytes in a game | none but our glue, about 10 to 20 kB (estimate) | dav1d 1.8 MB as Arch builds it for x86-64, all bit depths; libvpx 3.3 MB, with its encoder; pl_mpeg 33 kB | about 30 to 60 kB (estimate) |
| Builds | nothing to build. Windows, macOS, iOS and Android have it; on Linux a player may lack it | six builds to keep and renew, with assembler (dav1d: Meson, NASM) | none: Blood builds for all |
| One core, 1080p, ms a picture | H.264 1.67 to 1.69 with FFmpeg's decoder; the systems mostly use the card and then nearly none | dav1d 1.24 to 1.37; VP9 4.95 to 5.01 (a file of 8 Mbit/s); MPEG-1 6.17 to 6.20 (22 Mbit/s) | not tried; pl_mpeg's 6.2 is what plain C does without vector instructions |
| Licences and patents | The maker of the system answers for the decoder. H.264: over nearly everywhere, but not in the USA (the last by May 2031) and Brazil (November 2030). The pool asks nothing for a title of up to 12 minutes, beyond that at most 0.02 dollars a copy | AV1 and VP9 were meant to be free, but Sisvel asks 0.24 to 0.32 euro a device, and Dolby has sued Snap over AV1 since March 2026. MPEG-1: none left. An H.264 decoder of our own would count: free up to 100,000 copies a year, then 0.20 dollars each | VP8: Google licensed the patents of 11 holders in 2013 for every user. MPEG-1: none left |
| What a maker converts | nothing if the film is H.264 | a second file for the web | every film to `.webm` VP8, two to three times as large as H.264 (estimate); or, for MPEG-1, to a file for native games only |
| Work | five small pieces of glue, each on its own system | one glue, six builds, reading of the file and its sound (Opus is not there) | one large piece, 2,000 to 4,000 lines |

**Measured** on SpaceTower, one core, three times each, on a busy machine, as processor time: our own test films, through `ffmpeg -threads 1` and a program of 10 lines round `pl_mpeg.h`. GStreamer read, unpacked and decoded the 600 pictures of the H.264 film in 1.3 to 1.5 s of processor time.

**Recommended: A.** One file serves all browsers and all systems, a game grows by nearly nothing, no decoder has to be kept up to date, and nobody hands out a decoder whose patents somebody claims. The price: Linux. There GStreamer is asked for while the game runs (its interface has been stable since 1.0); without it, or without an H.264 decoder in it, the film is left out and the log says which package is missing. If that is not enough, dav1d for Linux alone is the smallest addition: a second file of the film beside the first, `intro.webm`, and 1 to 2 MB.

Windows N has no decoders until the player adds the Media Feature Pack. Godot went another way: only Theora in its core, H.264 left out because of the patents, WebM taken out in 4.0 as buggy and hard to maintain.

## The question for the user
Windows, Mac, iPhone and Android bring a film player with them, only Linux does not always: is it enough that a film is left out on a Linux computer without one, with a line in the log that says why? Or shall Bones hand out a small free player (dav1d, 1 to 2 MB) with Linux games, for which makers put a second file of the film beside the first?

## Where it says so
- H.264, last patents by country: [Wikimedia](https://meta.wikimedia.org/wiki/Have_the_patents_for_H.264_MPEG-4_AVC_expired_yet%3F), last changed on 19 December 2026. Fees: [Via LA](https://www.via-la.com/licensing-2/avc-h-264/).
- AV1 and VP9: [Sisvel's rates](https://sisvel.com/licensing-programmes/audio-and-video-coding-decoding/video-coding-platform-av1), [Dolby against Snap](https://accessadvance.com/2026/03/24/access-advance-licensor-sues-snap-inc-for-av1-and-hevc-patent-infringement/), 24 March 2026.
- VP8: [Google and MPEG LA](https://hacks.mozilla.org/2013/03/google-and-mpeg-la-announce-agreement/), March 2013. MPEG-1: [Wikipedia](https://en.wikipedia.org/wiki/MPEG-1).
- What systems play: [Windows](https://learn.microsoft.com/en-us/windows/win32/medfound/supported-media-formats-in-media-foundation) (H.264 and AAC since Windows 7), [Windows N](https://support.microsoft.com/en-us/topic/78cfeea5-c7d9-4aa8-b38f-ee4df1392009), [Android](https://developer.android.com/media/platform/supported-formats) (H.264 Main required since 6, AV1 since 14), [AV1 on Apple devices](https://bitmovin.com/blog/apple-av1-support/) (only with a decoder in the chip: iPhone 15 Pro, M3 and newer).
- Libraries: [dav1d](https://jbkempf.com/blog/2026/dav1d-1.5.4/), [pl_mpeg](https://github.com/phoboslab/pl_mpeg). Readers for browsers: [Mediabunny's table](https://mediabunny.dev/). [Godot](https://docs.godotengine.org/en/stable/tutorials/animation/playing_videos.html).
