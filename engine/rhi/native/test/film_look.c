// Looks at a film with this system's way alone, without a game: what it says of the file, when each picture and each stretch of sound is due, and how long reading took. `tools/film-look.sh FILE [JUMP]`.
// The bar on top of the films of games/video_demo counts sixtieths of a second in 14 bits; it is read back here, so that a picture with a wrong time shows.
#include <math.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include "../film.h"
struct Film { int unused; };
#if defined(_WIN32)
extern const FilmWay film_windows;
#define WAY film_windows
#elif defined(__APPLE__)
extern const FilmWay film_apple;
#define WAY film_apple
#elif defined(__linux__) && !defined(__ANDROID__)
extern const FilmWay film_webm, film_gstreamer;
static const FilmWay *way = &film_webm; // WITH=gstreamer: the other
#define WAY (*way)
#else
extern const FilmWay film_android;
#define WAY film_android
#endif
static int pictures, loud; static double last = -1, heard; static int full, wrong, sounds;
#if defined(__ANDROID__) // it has the other only since version 10
#define timespec_get(t, u) clock_gettime(CLOCK_REALTIME, t)
#endif
static double now(void) { struct timespec t; timespec_get(&t, TIME_UTC); return (double)t.tv_sec + (double)t.tv_nsec / 1e9; }
void film_why(Film *f, const char *form, ...) { (void)f; va_list a; va_start(a, form); printf("why: "); vprintf(form, a); printf("\n"); va_end(a); }
int film_left(Film *f) { (void)f; return 0; }
void film_picture(Film *f, const FilmPicture *p) {
  (void)f; int bar = -1; const int deep = p->form == FILM_P010 || p->form == FILM_I420_10;
  if (p->w >= 640 && p->h >= 80 && p->form <= FILM_I420_10) { bar = 0; for (int i = 0; i < 14; i++) { if (((const unsigned char *)p->plane[0])[p->pitch[0] * 50 + ((40 + i * 40 + 38) << deep) + deep] > 90) { bar = -1; break; } const unsigned char *q = (const unsigned char *)p->plane[0] + p->pitch[0] * 50 + ((40 + i * 40 + 17) << deep) + deep; bar = bar * 2 + (*q > 128); } }
  if (p->at < last) wrong++; if (bar >= 0 && fabs(bar / 60.0 - p->at) > .02) wrong++;
  if (full || pictures < 6) printf("picture %d at %.4f %dx%d form %d colours %d full %d pitch %d%s bar %.4f\n", pictures, p->at, p->w, p->h, p->form, p->colours, p->full, p->pitch[0], p->clear ? " see-through" : "", bar / 60.0); last = p->at; pictures++; }
void film_sound(Film *f, double at, const float *s, int n, int rate, int channels) {
  (void)f; if (!sounds++) printf("sound from %.4f, %d a second, %d channels\n", at, rate, channels); heard = at + (double)n / rate;
  for (int i = 0; i < n; i++) { int l = fabsf(s[i * channels]) > .02f; static double quiet = -1; double t = at + (double)i / rate; if (l) { if (!loud && t - quiet > .05) printf("  a sound begins at %.4f\n", t); loud = 1; quiet = t; } else if (loud && t - quiet > .05) { loud = 0; printf("  and ends at %.4f\n", quiet); } } }
int main(int n, char **v) {
  setvbuf(stdout, NULL, _IOLBF, 1024); if (n < 2) return 2;
#if defined(__linux__) && !defined(__ANDROID__)
  if (getenv("WITH")) way = &film_gstreamer;
#endif
  full = getenv("ALL") != NULL; Film f = { 0 }; FilmFacts o = { 0 }; o.shape = 1; double t = now(); void *d = WAY.open(&f, v[1], 0, &o); if (!d) return 1;
  printf("%s: %dx%d turn %d shape %.3f length %.3f sound %d, open after %.0f ms\n", WAY.name, o.w, o.h, o.turn * 90, o.shape, o.length, o.sound, (now() - t) * 1e3);
  if (n > 2) printf("jump to %s: %d\n", v[2], WAY.jump(d, atof(v[2]))); int a = FILM_MORE, b = o.sound ? FILM_MORE : FILM_END; double first = 0;
  while (a == FILM_MORE || b == FILM_MORE) { if (a == FILM_MORE && (b != FILM_MORE || last <= heard)) { a = WAY.picture(d); if (!first) { first = 1; printf("first picture after %.0f ms\n", (now() - t) * 1e3); } } else b = WAY.sound(d); }
  printf("%d pictures until %.4f (%s), %d wrong; sound until %.4f (%s); %.0f ms in all\n", pictures, last, a == FILM_END ? "end" : "broken", wrong, heard, b == FILM_END ? "end" : "broken", (now() - t) * 1e3); WAY.close(d); return a == FILM_END && b == FILM_END ? 0 : 1; }
