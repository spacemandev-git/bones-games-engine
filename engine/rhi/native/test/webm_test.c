// Tests webm.c, the player of Linux games, without film.c, a screen or a game: tools/test-webm.sh.
//   webm_test FILM            says what is in it, and the sums over all pictures and all sound
//   webm_test FILM jumps      jumps to 40 places: each picture must be the one that plays there without a jump
//   webm_test FILM harm N K   damages the film in N ways, from the K-th on: no crash, and no end that never comes
#include "../film.h"
#include <math.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>
#define CHECK(x) do { if (!(x)) { fprintf(stderr, "line %d: not so: %s\n", __LINE__, #x); exit(1); } } while (0)
struct Film { char why[200]; int pictures, w, h; double at, sound_from, sound_to; uint64_t sum, sound_sum; long samples; int channels; float peak, first[8]; FILE *to, *to_sound; };
extern const FilmWay film_webm; static double *times; static uint64_t *sums; static int known, room;
static uint64_t mix(uint64_t h, const uint8_t *p, size_t n) { for (size_t i = 0; i < n; i++) h = (h ^ p[i]) * 1099511628211ull; return h; }
void film_picture(Film *f, const FilmPicture *p) {
  CHECK(p->form == FILM_I420 && p->w > 0 && p->h > 0); f->sum = 14695981039346656037ull; f->w = p->w; f->h = p->h; f->at = p->at; f->pictures++;
  for (int k = 0; k < 3; k++) for (int y = 0; y < (k ? (p->h + 1) / 2 : p->h); y++) { const uint8_t *q = p->plane[k] + (ptrdiff_t)y * p->pitch[k]; size_t n = (size_t)(k ? (p->w + 1) / 2 : p->w); f->sum = mix(f->sum, q, n); if (f->to) fwrite(q, 1, n, f->to); } }
void film_sound(Film *f, double at, const float *s, int n, int rate, int channels) {
  CHECK(rate == 48000 && n > 0 && (channels < 3 || channels == 6)); if (!f->samples) f->sound_from = at; f->samples += n; f->channels = channels; f->sound_to = at + n / 48000.; for (int i = 0; i < n * channels; i++) if (fabsf(s[i]) > f->peak) f->peak = fabsf(s[i]);
  f->sound_sum = mix(f->sound_sum, (const uint8_t *)s, sizeof *s * (size_t)(n * channels)); if (f->to_sound) fwrite(s, sizeof *s, (size_t)(n * channels), f->to_sound); }
void film_why(Film *f, const char *words, ...) { va_list v; va_start(v, words); vsnprintf(f->why, sizeof f->why, words, v); va_end(v); }
int film_left(Film *f) { return 0; }
static double cpu(void) { struct timespec t; clock_gettime(CLOCK_PROCESS_CPUTIME_ID, &t); return (double)t.tv_sec * 1e3 + (double)t.tv_nsec / 1e6; }
static void plays(const char *file) {
  Film f = { 0 }; FilmFacts o = { 0 }; if (getenv("PICTURES")) f.to = fopen(getenv("PICTURES"), "wb"); if (getenv("SOUND")) f.to_sound = fopen(getenv("SOUND"), "wb");
  double t = cpu(); void *d = film_webm.open(&f, file, 0, &o); if (!d) { printf("refused: %s\n", f.why); exit(2); } double opened = cpu() - t; int r; uint64_t all = 0; double last = -1; t = cpu();
  while ((r = film_webm.picture(d)) == FILM_MORE) { CHECK(f.at > last); last = f.at; all = mix(all, (const uint8_t *)&f.sum, 8); if (known == room) { room = room ? room * 2 : 256; times = realloc(times, sizeof *times * (size_t)room); sums = realloc(sums, 8 * (size_t)room); } times[known] = f.at; sums[known++] = f.sum; }
  t = cpu() - t; double ts = cpu(); int rs = FILM_END; if (o.sound) while ((rs = film_webm.sound(d)) == FILM_MORE) { } ts = cpu() - ts;
  printf("%dx%d, %.3f s, shape %.3f, %s; %d pictures to %.3f %s, sum %016llx; sound %.3f to %.3f, %d channels, peak %.3f %s, sum %016llx; opened in %.2f ms, %.2f ms a picture, %.2f ms a second of sound\n", o.w, o.h, o.length, o.shape, o.sound ? "sound" : "no sound", f.pictures, f.at, r ? "DAMAGED" : "to the end",
    (unsigned long long)all, f.sound_from, f.sound_to, f.channels, (double)f.peak, rs ? "DAMAGED" : "to the end", (unsigned long long)f.sound_sum, opened, known ? t / known : 0, f.samples ? ts / ((double)f.samples / 48000) : 0); film_webm.close(d); if (f.to) fclose(f.to); if (f.to_sound) fclose(f.to_sound); }
static void jumps(const char *file) {
  Film f = { 0 }; FilmFacts o = { 0 }; void *d = film_webm.open(&f, file, 0, &o); CHECK(d); uint32_t x = 7; CHECK(known > 3);
  for (int i = 0; i < 40; i++) { x = x * 1103515245 + 12345; int k = i % 5 ? (int)(x >> 8) % known : i % 10 ? 0 : known - 1; double at = times[k]; CHECK(film_webm.jump(d, at)); int n = 0; do { CHECK(film_webm.picture(d) == FILM_MORE); if (!n++) CHECK(f.at <= at + 1e-6); } while (f.at < at - 1e-6); CHECK(fabs(f.at - at) < 1e-6 && f.sum == sums[k]);
    if (o.sound && at < o.length - .2) { f.samples = 0; CHECK(film_webm.sound(d) == FILM_MORE); CHECK(f.sound_from <= at + .001 && f.sound_from > at - .3); } }
  // After the end and round again, as loops go.
  while (film_webm.picture(d) == FILM_MORE) { } CHECK(film_webm.jump(d, 0)); int n = 0; while (film_webm.picture(d) == FILM_MORE) { CHECK(f.sum == sums[n]); n++; } CHECK(n == known); film_webm.close(d); puts("jumps are exact"); }
static void harm(const char *file, int n, int from) {
  FILE *h = fopen(file, "rb"); CHECK(h); fseek(h, 0, SEEK_END); long size = ftell(h); rewind(h); uint8_t *good = malloc((size_t)size), *bad = malloc((size_t)size * 2); CHECK(fread(good, 1, (size_t)size, h) == (size_t)size); fclose(h); char at[64]; snprintf(at, sizeof at, "/tmp/bones-webm-%d.webm", (int)getpid());
  long shown = 0, refused = 0; for (int i = from; i < from + n; i++) {
    uint64_t x = (uint64_t)i * 0x9e3779b97f4a7c15ull + 1; long len = size; memcpy(bad, good, (size_t)size);
#define R(k) ((long)((x = (x ^ x >> 27) * 0x3c79ac492ba7b653ull, x ^= x >> 33) % (uint64_t)(k)))
    // Half of the harm goes into the head, where the format is; then bits, bytes, holes, repeats and cuts.
    int count = 1 + (int)R(6); for (int j = 0; j < count; j++) { long k = R(2) ? R(len < 700 ? len : 700) : R(len); switch (R(7)) {
        case 0: bad[k] ^= (uint8_t)(1 << R(8)); break; case 1: bad[k] = (uint8_t)R(256); break; case 2: bad[k] = R(2) ? 255 : 0; break; case 3: for (long e = k + R(64); k < e && k < len; k++) bad[k] = (uint8_t)R(256); break;
        case 4: { long c = R(200); if (c > len - k) c = len - k; memmove(bad + k, bad + k + c, (size_t)(len - k - c)); len -= c; break; } case 5: { long c = R(200); if (c > len - k) c = len - k; if (len + c > size * 2) c = 0; memmove(bad + k + c, bad + k, (size_t)(len - k)); len += c; break; }
        default: if (!R(4)) len = 1 + R(len); } if (len < 1) len = 1; }
    h = fopen(at, "wb"); CHECK(h && fwrite(bad, 1, (size_t)len, h) == (size_t)len); fclose(h); alarm(20); // an end that never comes
    Film f = { 0 }; FilmFacts o = { 0 }; void *d = film_webm.open(&f, at, 0, &o); if (!d) { CHECK(*f.why); refused++; continue; } int r = FILM_MORE;
    for (int k = 0; k < 3; k++) { for (int j = 0; j < 400 && (r = film_webm.picture(d)) == FILM_MORE; j++) shown++; if (o.sound) for (int j = 0; j < 2000 && film_webm.sound(d) == FILM_MORE; j++) { } film_webm.jump(d, k ? 0 : .9); } film_webm.close(d); }
  free(good); free(bad); unlink(at); printf("%d damaged films: %ld refused, %ld pictures shown, no crash\n", n, refused, shown); }
int main(int c, char **v) { if (c < 2) return 1; if (c > 3 && !strcmp(v[2], "harm")) { harm(v[1], atoi(v[3]), c > 4 ? atoi(v[4]) : 0); return 0; } plays(v[1]); if (c > 2) jumps(v[1]); return 0; }
