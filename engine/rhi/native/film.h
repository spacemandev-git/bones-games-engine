// Films outside of browsers. One half is the same everywhere, film.c: the thread, what is in store, the clock, the sound, loops, jumps and speed, and the way of a picture onto the card with its colours.
// The other half is a `FilmWay`: whoever takes a file apart and decodes it, such as windows.c with Media Foundation. A new one is five functions and a line in `ways` of film.c.
// Browsers have both halves themselves: ../web/video.js.
#pragma once
#include <stddef.h>
#include <stdint.h>

typedef struct Film Film; // a film that is open, for the calls below; what is in it is film.c's own

// What a file holds. `open` fills it in.
typedef struct {
  int w, h;       // pixels of the picture as it is stored, without the rim that decoders add to reach a multiple of 16
  int turn;       // quarter turns clockwise until it stands upright: phones store films lying down
  double shape;   // how many times as wide as high a pixel is; 0 counts as 1
  double length;  // seconds, 0 when nobody knows
  int sound;      // 1 when `sound` will give some
} FilmFacts;

// How the pixels of a picture lie. The 10-bit kinds hold 16 bits a value: FILM_I420_10 in the lower ten (dav1d), FILM_P010 in the upper ten (the systems).
enum { FILM_NV12, FILM_I420, FILM_P010, FILM_I420_10, FILM_BGRA, FILM_RGBA };
// Which colours the numbers of a YUV picture mean. FILM_GUESS: the file does not say, and film.c goes by the height, as everybody does.
enum { FILM_GUESS, FILM_601, FILM_709, FILM_2020 };
typedef struct {
  double at;                  // when it is shown, in seconds from the beginning of the film
  int w, h, form, colours;
  int full;                   // 1: black is 0 and white 255. 0: 16 and 235, as nearly every film has it
  const uint8_t *plane[3];    // Y, then UV together or U and V. FILM_BGRA and FILM_RGBA have one
  int pitch[3];               // bytes from line to line, less than 0 when the lowest line comes first
  const uint8_t *clear;       // how solid each pixel is, one byte for each, or NULL for a film without see-through parts
  int clear_pitch;
} FilmPicture;

// What `picture` and `sound` answer.
enum { FILM_BAD = -1, FILM_END = 0, FILM_MORE = 1 };

// Whoever decodes. All five run on the film's own thread, one after another, so none of them needs a lock, and each may take its time. Several films at once have a thread each.
typedef struct {
  const char *name; // for the log
  // Opens a file, whose full path is `file`. (On Android a path without a `/` before it lies in the package of the app.) Gives what the others get as `d`, or NULL after `film_why`: the next way is then asked,
  // and the last words count. `mute`: nobody will ask for sound.
  void *(*open)(Film *f, const char *file, int mute, FilmFacts *out);
  // Decodes on until ONE more picture was handed over with `film_picture`, in the order in which they are shown. FILM_BAD: from here on it is damaged; the film ends with the last good picture.
  int (*picture)(void *d);
  // Decodes on until some more sound was handed over with `film_sound`, any amount up to a second.
  int (*sound)(void *d);
  // Goes to second `at`, also after FILM_END. The next picture is one from which decoding can begin, at or before `at`; the next sound begins there or earlier, too. film.c leaves out what is too early. 0: it cannot.
  int (*jump)(void *d, double at);
  void (*close)(void *d);
} FilmWay;

// ---- What a way calls, only from within its five functions.
// Hands a picture over. It is copied before the call returns.
void film_picture(Film *f, const FilmPicture *p);
// Hands over `n` samples a channel that begin at second `at`: 32-bit floats, -1 to 1, one channel beside the other, at any `rate`. Mono, stereo and 5.1 (front left and right, middle, bass, behind left and right) are known.
void film_sound(Film *f, double at, const float *samples, int n, int rate, int channels);
// Why it does not play, in words for whoever makes the game: "it holds H.265, which this computer cannot decode". Written like printf.
void film_why(Film *f, const char *words, ...);
// Whether nobody wants the film any more: for whoever works longer than a tenth of a second at a time.
int film_left(Film *f);
