// Films outside of browsers, the half that is the same everywhere: see film.h. It answers `rhi.Host.video_*` as engine/rhi/web/video.js does in browsers.
// Every film has a thread that decodes ahead: a few pictures and half a second of sound. The game's thread only takes what is due, so a slow file never stops it. The sound is the clock: the game draws it from here for its
// mixer and says how long it takes until that is heard. A film without sound goes by the clock on the wall.
#include "film.h"
#include <math.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// Small before fast, but for what touches every pixel and every sample.
#if defined(__clang__)
#define SMALL _Pragma("clang attribute push(__attribute__((minsize)), apply_to = function)")
#define FAST _Pragma("clang attribute pop")
#else
#define SMALL
#define FAST
#endif
SMALL
// ---- Threads
#if defined(_WIN32)
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
typedef struct { SRWLOCK l; CONDITION_VARIABLE c; } Lock;
static void lock_make(Lock *k) { InitializeSRWLock(&k->l); InitializeConditionVariable(&k->c); }
static void lock_free(Lock *k) { (void)k; }
static void lock(Lock *k) { AcquireSRWLockExclusive(&k->l); }
static void unlock(Lock *k) { ReleaseSRWLockExclusive(&k->l); }
static void wake(Lock *k) { WakeAllConditionVariable(&k->c); }
static void rest(Lock *k, int ms) { SleepConditionVariableSRW(&k->c, &k->l, (DWORD)ms, 0); }
static DWORD WINAPI begin(void *f);
static int thread(void *f) { HANDLE t = CreateThread(NULL, 1 << 20, begin, f, STACK_SIZE_PARAM_IS_A_RESERVATION, NULL); if (t) CloseHandle(t); return t != NULL; }
#else
#include <pthread.h>
#include <time.h>
#include <unistd.h>
typedef struct { pthread_mutex_t l; pthread_cond_t c; } Lock;
static void lock_make(Lock *k) { pthread_mutex_init(&k->l, NULL); pthread_cond_init(&k->c, NULL); }
static void lock_free(Lock *k) { pthread_mutex_destroy(&k->l); pthread_cond_destroy(&k->c); }
static void lock(Lock *k) { pthread_mutex_lock(&k->l); }
static void unlock(Lock *k) { pthread_mutex_unlock(&k->l); }
static void wake(Lock *k) { pthread_cond_broadcast(&k->c); }
static void rest(Lock *k, int ms) { struct timespec t; clock_gettime(CLOCK_REALTIME, &t); t.tv_nsec += ms % 1000 * 1000000L; t.tv_sec += ms / 1000 + t.tv_nsec / 1000000000L; t.tv_nsec %= 1000000000L; pthread_cond_timedwait(&k->c, &k->l, &t); }
static void *begin(void *f);
static int thread(void *f) { pthread_t t; if (pthread_create(&t, NULL, begin, f)) return 0; pthread_detach(t); return 1; }
#endif

// ---- What platform.c and gpu.c answer.
double bones_plat_now_ms(void); int bones_plat_asset_at(const uint8_t *p, size_t n, char *out, size_t cap); uint32_t bones_plat_audio_late(void);
uint32_t bones_gpu_buffer(uint32_t size, uint32_t usage), bones_gpu_texture(const uint32_t *d, size_t n), bones_gpu_sampler(const uint32_t *d, size_t n), bones_gpu_shader(const uint8_t *p, size_t n), bones_gpu_layout(const uint32_t *e, size_t n);
uint32_t bones_gpu_group(uint32_t l, const uint32_t *e, size_t n), bones_gpu_render_pipeline(const uint32_t *d, size_t dn, const uint8_t *names, size_t nn); int32_t bones_gpu_submit(const uint32_t *c, size_t n);
void bones_gpu_write_buffer_f32(uint32_t id, uint32_t off, const float *p, size_t n), bones_gpu_write_texture(uint32_t t, const uint32_t *r, size_t rn, const uint8_t *p, size_t n), bones_gpu_destroy(uint32_t kind, uint32_t id);

// ---- A film
enum { AHEAD = 4 };                                              // pictures in store, with the one that is shown
enum { RATE = 48000, KEEP = RATE / 2, RING = RATE * 5 / 2 };     // samples a channel: so many are kept in store, and there is room for one long piece more
enum { HOP = 720, FIT = 480 };                                  // for other speeds: pieces of 15 ms, each laid where it fits best within 10 ms
enum { LOOPED = 1, MUTE = 2, EXACT = 8 };                        // `how` of rhi.Host.video_open. 4, to wait for a touch, is for browsers
static const double EVER = 1e18;

typedef struct { double at; int w, h, form, colours, full, clear; uint32_t number; uint8_t *p; size_t cap; } Shot; // the planes lie behind one another, without gaps
struct Film {
  Lock k; char file[2048], why[200]; const FilmWay *way; void *d; FilmFacts is; int how, hears;
  // Orders to the thread, and how far it is. `asked` counts the jumps, `gone` those that are done.
  int leave, holders, opened, failed, dead; uint32_t asked, gone; double to;
  // Pictures: `n` from `first` on, the first of them is shown. `held`: one behind them that came before the moment jumped to, and counts only when nothing nearer comes.
  Shot shot[AHEAD]; int first, n, held, no_more; uint32_t numbers, shown; double skip, start, lap, last, gap, told;
  // Sound: `sn` pairs from `s0` on, whose first is of second `sound_at`. `sn1`: what the last piece left for turning its rate into ours.
  float *s; size_t s0, sn; double sound_at, turn_at; float past[4][2]; int no_more_sound, fresh, rate; double part;
  // The clock, for the game: second `at` of the film was at `when`.
  int want, runs, over, heard; double at, when, speed; float ear[3], was[3]; float tail[HOP][2], out[HOP][2]; int tails, left; double slip;
  struct { double given, at, speed; } mark[64]; uint32_t marks; double given; // which moment of the film was handed out as which sample: what lies in the queue may have another speed
  // On the card.
  uint32_t y, uv, a, numbers_of, group, early, seen_w, seen_h, seen_form, seen_clear;
};
static Film *films[256]; static uint16_t uses[256];
static Film *film(uint32_t id) { uint32_t i = id & 255; return id && films[i] && uses[i] == id >> 8 ? films[i] : NULL; }
static double now(void) { return bones_plat_now_ms() / 1000; }
int film_left(Film *f) { return __atomic_load_n(&f->leave, __ATOMIC_ACQUIRE) || __atomic_load_n(&f->asked, __ATOMIC_ACQUIRE) != f->gone; }
void film_why(Film *f, const char *words, ...) { char t[sizeof f->why]; va_list v; va_start(v, words); vsnprintf(t, sizeof t, words, v); va_end(v); lock(&f->k); memcpy(f->why, t, sizeof t); unlock(&f->k); }

FAST
// ---- Pictures come in, on the film's thread
static int chroma(int n) { return (n + 1) / 2; }
static void rows(uint8_t *to, const uint8_t *from, int pitch, int bytes, int lines) { for (int i = 0; i < lines; i++) memcpy(to + (size_t)i * bytes, from + (ptrdiff_t)i * pitch, (size_t)bytes); }
// Values of 16 bits become 8 by leaving out the `down` lowest.
static void fine(uint8_t *to, const uint8_t *from, int pitch, int n, int lines, int down) { for (int i = 0; i < lines; i++, to += n) { const uint16_t *q = (const uint16_t *)(from + (ptrdiff_t)i * pitch); for (int j = 0; j < n; j++) { uint32_t v = q[j] >> down; to[j] = (uint8_t)(v > 255 ? 255 : v); } } }
void film_picture(Film *f, const FilmPicture *p) {
  if (p->w < 1 || p->h < 1 || p->w > 16384 || p->h > 16384) return;
  const double at = f->lap + p->at; lock(&f->k); const int early = at <= f->skip; int i = (f->first + f->n + (f->held && !early)) % AHEAD; unlock(&f->k); // nobody else touches a place behind those in store
  Shot *s = &f->shot[i]; const int rgb = p->form >= FILM_BGRA, cw = chroma(p->w), ch = chroma(p->h); const size_t y = (size_t)p->w * p->h * (rgb ? 4 : 1), uv = rgb ? 0 : (size_t)cw * ch * 2, a = p->clear ? (size_t)p->w * p->h : 0;
  if (s->cap < y + uv + a) { free(s->p); s->p = malloc(y + uv + a); s->cap = s->p ? y + uv + a : 0; if (!s->p) return; }
  switch (p->form) {
    case FILM_NV12: rows(s->p, p->plane[0], p->pitch[0], p->w, p->h); rows(s->p + y, p->plane[1], p->pitch[1], cw * 2, ch); break;
    case FILM_P010: fine(s->p, p->plane[0], p->pitch[0], p->w, p->h, 8); fine(s->p + y, p->plane[1], p->pitch[1], cw * 2, ch, 8); break;
    case FILM_I420: rows(s->p, p->plane[0], p->pitch[0], p->w, p->h); for (int j = 0; j < ch; j++) { const uint8_t *u = p->plane[1] + (ptrdiff_t)j * p->pitch[1], *v = p->plane[2] + (ptrdiff_t)j * p->pitch[2]; uint8_t *o = s->p + y + (size_t)j * cw * 2; for (int x = 0; x < cw; x++) { o[x * 2] = u[x]; o[x * 2 + 1] = v[x]; } } break;
    case FILM_I420_10: fine(s->p, p->plane[0], p->pitch[0], p->w, p->h, 2); for (int j = 0; j < ch; j++) { const uint16_t *u = (const uint16_t *)(p->plane[1] + (ptrdiff_t)j * p->pitch[1]), *v = (const uint16_t *)(p->plane[2] + (ptrdiff_t)j * p->pitch[2]); uint8_t *o = s->p + y + (size_t)j * cw * 2; for (int x = 0; x < cw; x++) { o[x * 2] = (uint8_t)(u[x] >> 2); o[x * 2 + 1] = (uint8_t)(v[x] >> 2); } } break;
    default: rows(s->p, p->plane[0], p->pitch[0], p->w * 4, p->h); }
  if (a) rows(s->p + y + uv, p->clear, p->clear_pitch, p->w, p->h);
  s->at = at; s->w = p->w; s->h = p->h; s->form = p->form; s->colours = p->colours; s->full = p->full; s->clear = a != 0;
  lock(&f->k);
  if (f->asked == f->gone) {
    if (early) f->held = 1; else { f->n += f->held + 1; f->held = 0; f->skip = -EVER; if (at > f->last && f->last > -EVER) f->gap = at - f->last; }
    f->last = at; s->number = ++f->numbers; wake(&f->k); }
  unlock(&f->k); }

// ---- Sound comes in, on the film's thread
static float curve(const float *a, const float *b, const float *c, const float *d, int k, float t) { float p = c[k] - a[k], q = 2 * a[k] - 5 * b[k] + 4 * c[k] - d[k], r = 3 * (b[k] - c[k]) + d[k] - a[k]; return b[k] + .5f * t * (p + t * (q + t * r)); }
static void sound_put(Film *f, float l, float r) { if (f->sn < RING) { size_t i = (f->s0 + f->sn++) % RING; f->s[i * 2] = l; f->s[i * 2 + 1] = r; } }
void film_sound(Film *f, double at, const float *q, int n, int rate, int channels) {
  if (n < 1 || rate < 1000 || channels < 1 || !f->s) return; at += f->lap; lock(&f->k); if (f->asked != f->gone) { unlock(&f->k); return; }
  // Where it goes on is known from what lies there. A hole in the file is filled with silence, and what came before already is left out.
  double end = f->sound_at + (double)f->sn / RATE; if (f->fresh || f->rate != rate) { memset(f->past, 0, sizeof f->past); f->part = 0; f->rate = rate; } if (f->fresh) { f->fresh = 0; f->sound_at = end = at > f->start ? at : f->start; f->turn_at = at; }
  if (at - f->turn_at > .02) { for (int k = (int)((at - f->turn_at) * RATE); k > 0 && f->sn < RING; k--) sound_put(f, 0, 0); f->turn_at = at; } else if (at - f->turn_at < -.02) { int k = (int)((f->turn_at - at) * rate); if (k > n) k = n; q += (size_t)k * channels; n -= k; at = f->turn_at; }
  double first = f->turn_at; const double step = (double)rate / RATE; int k = 0; f->turn_at += (double)n / rate;
  for (int i = 0; i < n; i++, q += channels) {
    memmove(f->past, f->past + 1, sizeof *f->past * 3); float *o = f->past[3]; if (channels == 1) o[0] = o[1] = q[0]; else if (channels < 6) { o[0] = q[0]; o[1] = q[1]; } else { float m = q[2] * .7071f; o[0] = (q[0] + m + q[4] * .7071f) * .7f; o[1] = (q[1] + m + q[5] * .7071f) * .7f; }
    for (; f->part < 1; f->part += step, k++) if (first + (double)k / RATE >= end - .5 / RATE) sound_put(f, curve(f->past[0], f->past[1], f->past[2], f->past[3], 0, (float)f->part), curve(f->past[0], f->past[1], f->past[2], f->past[3], 1, (float)f->part));
    f->part -= 1; }
  wake(&f->k); unlock(&f->k); }

SMALL
// ---- The thread
#if defined(BONES_FILM_WAYS)
extern const FilmWay *const ways[]; // the tests bring their own
#else
extern const FilmWay film_windows, film_apple, film_android, film_webm, film_gstreamer;
static const FilmWay *const ways[] = {
#if defined(_WIN32)
  &film_windows,
#elif defined(__APPLE__)
  &film_apple,
#elif defined(__ANDROID__)
  &film_android,
#elif defined(__linux__)
  &film_webm, &film_gstreamer,
#endif
  NULL };
#endif
static void open_film(Film *f) {
  // A film that this machine cannot play may lie beside in another form, under the same name: `intro.webm` beside `intro.mp4`.
  static const char *const ends[] = { "", ".mp4", ".webm", ".mov", ".m4v" }; char file[sizeof f->file + 8], first[sizeof f->why] = ""; const char *dot = strrchr(f->file, '.'); size_t stem = dot && !strpbrk(dot, "/\\") ? (size_t)(dot - f->file) : strlen(f->file);
  for (size_t e = 0; e < sizeof ends / sizeof *ends && !f->d && !film_left(f); e++) { if (e && !strcmp(ends[e], f->file + stem)) continue; snprintf(file, sizeof file, "%.*s%s", (int)(e ? stem : strlen(f->file)), f->file, ends[e]);
    for (const FilmWay *const *w = ways; *w && !f->d; w++) { memset(&f->is, 0, sizeof f->is); f->way = *w; f->d = (*w)->open(f, file, f->how & (MUTE | EXACT), &f->is); }
    if (!e) memcpy(first, f->why, sizeof first); }
  lock(&f->k); if (!f->d) { snprintf(f->why, sizeof f->why, "%s", *first ? first : "this system has nothing that plays films"); f->failed = 1; } else { *f->why = 0; f->hears = f->is.sound && !(f->how & (MUTE | EXACT)); f->no_more_sound = !f->hears; if (f->hears && !(f->s = malloc(RING * 2 * sizeof(float)))) f->hears = 0; }
  f->opened = 1; wake(&f->k); unlock(&f->k); }
static void jump(Film *f) { double to = f->to; const uint32_t asked = f->asked; f->n = f->held = f->no_more = 0; f->first = 0; f->sn = 0; f->no_more_sound = !f->hears; f->fresh = 1; f->lap = 0; f->last = -EVER; f->skip = f->start = to; f->tails = f->left = 0; f->shown = 0;
  unlock(&f->k); int ok = f->way->jump(f->d, to); lock(&f->k); f->gone = asked; if (!ok) { f->no_more = f->no_more_sound = 1; } wake(&f->k); }
// The game and the thread let go of a film one after the other, and the last one takes it away.
static void let_go(Film *f) { if (__atomic_sub_fetch(&f->holders, 1, __ATOMIC_ACQ_REL)) return; for (int i = 0; i < AHEAD; i++) free(f->shot[i].p); free(f->s); lock_free(&f->k); free(f); }
static void work(Film *f) {
  open_film(f); lock(&f->k);
  while (!f->leave) {
    if (f->failed) { rest(&f->k, 1000); continue; }
    if (f->asked != f->gone) { f->dead = 0; jump(f); continue; }
    int picture = !f->no_more && f->n + f->held < AHEAD, sound = !f->no_more_sound && f->sn < KEEP;
    if (!picture && !sound) {
      // Loops go on without a gap: the times of the next round begin where this one ends.
      if (f->no_more && f->no_more_sound && f->how & LOOPED && !(f->how & EXACT) && !f->dead && f->last > -EVER) { double end = f->last + f->gap, heard = f->hears ? f->turn_at : 0; f->lap = f->is.length > 0 ? f->lap + f->is.length : end > heard ? end : heard; if (f->lap < end - f->gap * .5) f->lap = end;
        unlock(&f->k); int ok = f->way->jump(f->d, 0); lock(&f->k); f->dead = !ok; if (ok) { f->no_more = 0; f->no_more_sound = !f->hears; } continue; }
      rest(&f->k, 1000); continue; }
    // Whichever of the two is needed sooner.
    if (picture && sound && f->n > 1 && f->sound_at + (double)f->sn / RATE < f->last) picture = 0;
    unlock(&f->k); int r = picture ? f->way->picture(f->d) : f->way->sound(f->d); lock(&f->k); if (f->asked != f->gone || r == FILM_MORE) continue;
    if (picture) { f->no_more = 1; f->dead |= r == FILM_BAD; if (f->held) { f->n++; f->held = 0; } if (!f->n && !f->numbers) { f->failed = 1; if (!*f->why) snprintf(f->why, sizeof f->why, "the file is damaged, or it holds no picture"); } } else f->no_more_sound = 1;
    wake(&f->k); }
  unlock(&f->k); if (f->d) f->way->close(f->d); let_go(f); }
#if defined(_WIN32)
static DWORD WINAPI begin(void *f) { work(f); return 0; }
#else
static void *begin(void *f) { work(f); return NULL; }
#endif

static int ready(void);
// ---- The clock, on the game's thread with the lock held
static double at_now(Film *f, double t) { if (!f->runs) return f->at; double x = f->at + (t - f->when) * f->speed; return f->heard && x > f->sound_at && f->sound_at >= f->at ? f->sound_at : x; } // what was not handed out yet cannot be heard
static void set_clock(Film *f, double at, double t) { f->at = at; f->when = t; }
static double film_end(Film *f) { double e = f->last > -EVER ? f->last + (f->gap > 0 ? f->gap : 1. / 30) : 0; if (f->hears && !f->fresh && f->turn_at > e) e = f->turn_at; return e; }
// Begins when there is something to begin with, and ends after the last picture and the last sound.
static void tick(Film *f) {
  double t = now(); if (!f->opened || f->failed || f->asked != f->gone) return;
  if (f->want && !f->runs && !f->over && f->n && (f->n > 1 || f->no_more) && (f->no_more_sound || f->sn > RATE / 20)) { f->runs = 1; f->when = t; }
  if (!f->runs) return; double x = at_now(f, t);
  // Without sound nobody waits for a machine that is too slow or was away: then the film does.
  if (!f->heard && !f->no_more && f->n && x > f->last + .25) { x = f->last; set_clock(f, x, t); }
  if (f->no_more && f->no_more_sound && (f->dead || !(f->how & LOOPED)) && x >= film_end(f) - 1e-4) { f->runs = f->want = 0; f->over = 1; f->at = film_end(f); } }
uint32_t bones_gpu_video_open(const uint8_t *p, size_t n, uint32_t how) {
  uint32_t i = 0; while (i < 256 && films[i]) i++; Film *f = i < 256 ? calloc(1, sizeof *f) : NULL; if (!f) return 0; ready(); lock_make(&f->k); f->how = (int)how; f->speed = 1; f->ear[0] = f->ear[1] = f->was[0] = f->was[1] = 1; f->last = -EVER; f->fresh = f->holders = 1;
  films[i] = f; uses[i] = (uint16_t)(uses[i] % 65535 + 1);
  int at = bones_plat_asset_at(p, n, f->file, sizeof f->file); if (at < 1) { f->opened = f->failed = 1; snprintf(f->why, sizeof f->why, at ? "a film cannot come from a mod" : "it does not lie in the game's folder"); }
  f->holders = 2; if (f->failed || !thread(f)) { f->holders = 1; if (!f->failed) snprintf(f->why, sizeof f->why, "this machine starts no more threads"); f->opened = f->failed = 1; }
  return (uint32_t)uses[i] << 8 | i; }
static void drop_card(Film *f) { if (f->group) bones_gpu_destroy(7, f->group); if (f->y) bones_gpu_destroy(2, f->y); if (f->uv) bones_gpu_destroy(2, f->uv); if (f->a) bones_gpu_destroy(2, f->a); if (f->numbers_of) bones_gpu_destroy(1, f->numbers_of); f->group = f->y = f->uv = f->a = f->numbers_of = f->early = 0; }
void bones_gpu_video_do(uint32_t id, uint32_t what, float a, float b, float c) {
  Film *f = film(id); if (!f) return; double t = now(); lock(&f->k);
  switch (what) {
    case 0: drop_card(f); films[id & 255] = NULL; __atomic_store_n(&f->leave, 1, __ATOMIC_RELEASE); wake(&f->k); unlock(&f->k); let_go(f); return;
    case 1: f->want = 1; f->over = 0; break;
    case 2: f->at = at_now(f, t); f->runs = f->want = 0; break;
    case 3: f->to = a > 0 ? a : 0; if (f->is.length > 0 && f->to > f->is.length) f->to = f->is.length; f->runs = f->over = f->heard = 0; f->at = f->told = f->to; __atomic_add_fetch(&f->asked, 1, __ATOMIC_RELEASE); break;
    case 4: set_clock(f, at_now(f, t), t); f->speed = a < .25f ? .25 : a > 4 ? 4 : a; break;
    default: f->ear[0] = a; f->ear[1] = b; f->ear[2] = c; }
  wake(&f->k); unlock(&f->k); }
// Whole pixels as a player sees them: upright, and as wide as they are meant.
static void seen(const Film *f, int w, int h, uint32_t *sw, uint32_t *sh) { double s = f->is.shape > .1 && f->is.shape < 10 ? f->is.shape : 1; int x = s > 1 ? (int)(w * s + .5) : w, y = s < 1 ? (int)(h / s + .5) : h; *sw = (uint32_t)(f->is.turn & 1 ? y : x); *sh = (uint32_t)(f->is.turn & 1 ? x : y); }
uint32_t bones_gpu_video_facts(uint32_t id, float *o, size_t n) {
  Film *f = film(id); memset(o, 0, n * sizeof *o); if (!f) return 5; lock(&f->k); if (f->how & EXACT) while (!f->failed && !(f->opened && f->asked == f->gone && f->n)) { if (f->no_more && f->opened) break; rest(&f->k, 100); } // the same frame of a game shows the same moment
  tick(f); uint32_t w = 0, h = 0; if (f->n) { Shot *s = &f->shot[f->first]; seen(f, s->w, s->h, &w, &h); } else if (f->opened && !f->failed && f->is.w > 0) seen(f, f->is.w, f->is.h, &w, &h);
  double at = at_now(f, now()); if (at < f->told) at = f->told; f->told = at; // the first sound after a jump is heard a moment later, and no picture goes back meanwhile
  double len = f->is.length > 0 ? f->is.length : f->no_more && f->no_more_sound ? film_end(f) : 0; if (len > 0) at = f->how & LOOPED ? fmod(at, len) : at > len ? len : at; if (at < 0) at = 0;
  const float v[] = { (float)w, (float)h, (float)len, (float)at, (float)f->shown }; for (size_t i = 0; i < 5 && i < n; i++) o[i] = v[i];
  uint32_t r = f->failed ? 5 : !f->opened || (!f->n && !f->numbers) ? 0 : f->over ? 4 : f->want ? 3 : 1; unlock(&f->k); return r; }
uint32_t bones_gpu_video_why(uint32_t id, uint8_t *o, size_t n) { Film *f = film(id); if (!f) { static const char s[] = "256 films are open already"; size_t k = sizeof s - 1 < n ? sizeof s - 1 : n; memcpy(o, s, k); return (uint32_t)k; } lock(&f->k); size_t k = strlen(f->why); if (k > n) k = n; memcpy(o, f->why, k); unlock(&f->k); return (uint32_t)k; }

// ---- Sound goes out
static void sound_drop(Film *f, size_t k) { if (k > f->sn) k = f->sn; f->s0 = (f->s0 + k) % RING; f->sn -= k; f->sound_at += (double)k / RATE; }
static const float *pair(const Film *f, size_t i) { return f->s + (f->s0 + i) % RING * 2; }
// Faster or slower at the same pitch: pieces of 15 ms are taken from places further apart or nearer together, and each begins where it goes on most like the one before (WSOLA: Verhelst and Hermans, 1993).
FAST static int stretch(Film *f) {
  if (f->sn < HOP * 2 + FIT) { if (!f->no_more_sound || f->sn < HOP) return 0; for (int i = 0; i < HOP; i++) { const float *q = pair(f, (size_t)i); float w = f->tails ? (float)i / HOP : 1; for (int c = 0; c < 2; c++) f->out[i][c] = q[c] * w + (f->tails ? f->tail[i][c] * (1 - w) : 0); } f->tails = 0; sound_drop(f, HOP); f->left = HOP; return 1; }
  int best = 0; if (f->tails) { float most = -1e30f; for (int d = 0; d < FIT; d += 3) { float sum = 0, own = 1e-6f; for (int i = 0; i < HOP; i += 4) { const float *q = pair(f, (size_t)(d + i)); float a = q[0] + q[1]; sum += a * (f->tail[i][0] + f->tail[i][1]); own += a * a; } sum /= sqrtf(own); if (sum > most) { most = sum; best = d; } } }
  for (int i = 0; i < HOP; i++) { const float *q = pair(f, (size_t)(best + i)); float w = f->tails ? (float)i / HOP : 1; for (int c = 0; c < 2; c++) f->out[i][c] = q[c] * w + (f->tails ? f->tail[i][c] * (1 - w) : 0); }
  for (int i = 0; i < HOP; i++) { const float *q = pair(f, (size_t)(best + HOP + i)); f->tail[i][0] = q[0]; f->tail[i][1] = q[1]; } f->tails = f->speed != 1;
  f->slip += HOP * f->speed; size_t k = f->speed == 1 ? (size_t)(best + HOP) : (size_t)f->slip; if (f->speed == 1) f->slip = 0; else f->slip -= (double)k; sound_drop(f, k); f->left = HOP; return 1; }
// The next `n / 2` pairs of the film's sound. The first of them is heard `lead` samples from now; less than 0: nobody hears anything, and the clock on the wall counts. Answers how many pairs are not silence.
uint32_t bones_gpu_video_sound(uint32_t id, int32_t lead, float *o, size_t n) {
  Film *f = film(id); memset(o, 0, n * sizeof *o); if (!f) return 0; double t = now(); lock(&f->k); tick(f); n /= 2; size_t k = 0;
  if (!f->hears || !f->runs || f->asked != f->gone) { unlock(&f->k); return 0; }
  if (lead < 0 || !f->heard) { double x = at_now(f, t) - f->sound_at; if (x > .05) sound_drop(f, (size_t)(x * RATE)); if (lead < 0) { f->heard = 0; wake(&f->k); unlock(&f->k); return 0; } }
  if (!f->heard) f->marks = 0; f->mark[f->marks % 64].given = f->given; f->mark[f->marks % 64].speed = f->speed; f->mark[f->marks++ % 64].at = f->sound_at - f->left * f->speed / RATE; const double due = f->given - lead - (double)bones_plat_audio_late(); f->given += (double)n; int any = f->sn || f->left;
  uint32_t m = f->marks - 1; while (m && f->marks - m < 64 && f->mark[m % 64].given > due) m--; double target = f->mark[m % 64].at + (due - f->mark[m % 64].given) / RATE * f->mark[m % 64].speed;
  while (k < n) {
    if (f->speed != 1 || f->tails || f->left) { if (!f->left && !stretch(f)) break; for (; k < n && f->left; k++, f->left--) { o[k * 2] = f->out[HOP - f->left][0]; o[k * 2 + 1] = f->out[HOP - f->left][1]; } if (f->speed == 1 && !f->tails && !f->left) continue; }
    else { size_t m = n - k < f->sn ? n - k : f->sn; if (!m) break; for (size_t i = 0; i < m; i++, k++) { const float *q = pair(f, i); o[k * 2] = q[0]; o[k * 2 + 1] = q[1]; } sound_drop(f, m); } }
  const float r = 1.f / (float)(n ? n : 1); for (size_t i = 0; i < k; i++) { float w = (float)(i + 1) * r, l = f->was[0] + (f->ear[0] - f->was[0]) * w, q = f->was[1] + (f->ear[1] - f->was[1]) * w, a = o[i * 2], b = o[i * 2 + 1]; if (f->ear[2] > 0) a = b = (a + b) * .5f; o[i * 2] = a * l; o[i * 2 + 1] = b * q; } memcpy(f->was, f->ear, sizeof f->was);
  // The clock follows what is heard, gently: the queue of a sound device empties in steps.
  if (any) { double x = at_now(f, t), off = target - x; if (!f->heard) { f->heard = 1; if (target > f->at - .5) set_clock(f, target, t); } else set_clock(f, off > .08 || off < -.08 ? target : x + off * .08, t); } else if (f->no_more_sound) f->heard = 0;
  wake(&f->k); unlock(&f->k); return (uint32_t)k; }

// ---- A picture goes onto the card
SMALL
static const char WGSL[] =
"struct U { r: vec4f, g: vec4f, b: vec4f, turn: vec4f, place: vec4f, kind: vec4f }\n"
"@group(0) @binding(0) var<uniform> u: U; @group(0) @binding(1) var s: sampler; @group(0) @binding(2) var ty: texture_2d<f32>; @group(0) @binding(3) var tc: texture_2d<f32>; @group(0) @binding(4) var ta: texture_2d<f32>;\n"
"struct V { @builtin(position) p: vec4f, @location(0) uv: vec2f }\n"
"@vertex fn film_vs(@builtin(vertex_index) i: u32) -> V { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); var v: V; v.p = vec4f(q.x * 2 - 1, 1 - q.y * 2, 0, 1); v.uv = vec2f(dot(vec3f(q, 1), vec3f(u.turn.xy, u.place.x)), dot(vec3f(q, 1), vec3f(u.turn.zw, u.place.y))); return v; }\n"
"@fragment fn film_fs(v: V) -> @location(0) vec4f { let y = textureSampleLevel(ty, s, v.uv, 0); let c = textureSampleLevel(tc, s, v.uv * u.place.zw + vec2f(u.kind.z, 0), 0).xy; let k = textureSampleLevel(ta, s, v.uv, 0).x;\n"
"  if (u.kind.x > 0) { let q = select(y.rgb, y.bgr, u.kind.x > 1); return vec4f(q * y.a, y.a); }\n"
"  let e = vec4f(y.x, c, 1); let a = select(1.0, k, u.kind.y > 0); return vec4f(clamp(vec3f(dot(u.r, e), dot(u.g, e), dot(u.b, e)), vec3f(0), vec3f(1)) * a, a); }\n";
static uint32_t bits(float x) { uint32_t u; memcpy(&u, &x, 4); return u; }
// Numbers of a YUV picture into red, green and blue: rows of (Y, U, V, 1), from the weights of red and blue in the brightness (ITU-R BT.601, 709 and 2020).
static void colours(const Shot *s, float m[12]) {
  static const float W[][2] = { { .299f, .114f }, { .2126f, .0722f }, { .2627f, .0593f } }; int c = s->colours == FILM_GUESS ? s->h > 576 || s->w > 1024 ? FILM_709 : FILM_601 : s->colours; if (c < FILM_601 || c > FILM_2020) c = FILM_709; const float r = W[c - 1][0], b = W[c - 1][1], g = 1 - r - b;
  const float y = s->full ? 1 : 255.f / 219, k = s->full ? 1 : 255.f / 224, low = s->full ? 0 : 16.f / 255, mid = 128.f / 255, rv = 2 * (1 - r) * k, bu = 2 * (1 - b) * k, gu = -bu * b / g, gv = -rv * r / g;
  const float o[12] = { y, 0, rv, -y * low - rv * mid, y, gu, gv, -y * low - (gu + gv) * mid, y, bu, 0, -y * low - bu * mid }; memcpy(m, o, sizeof o); }
// Made when the first film opens, which is mostly while the game loads, for the card's driver may take a while over it.
static uint32_t lay, pipeline, samp;
static int ready(void) {
  if (!pipeline) { uint32_t sh = bones_gpu_shader((const uint8_t *)WGSL, sizeof WGSL - 1); const uint32_t e[] = { 0, 3, 0, 0, 0, 0, 1, 2, 4, 0, 0, 0, 2, 2, 3, 0, 2, 0, 3, 2, 3, 0, 2, 0, 4, 2, 3, 0, 2, 0 }, q[] = { 0, 0, 0, 1, 1, 0, 0, 1, 0, 0 }; lay = bones_gpu_layout(e, 30); samp = bones_gpu_sampler(q, 10);
    const uint32_t d[] = { sh, sh, 1, lay, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 3, 0, 15, 0 }; pipeline = bones_gpu_render_pipeline(d, 19, (const uint8_t *)"film_vs film_fs", 15); }
  return pipeline != 0; }
static int same_card(const Film *f, const Shot *s) { return f->group && f->seen_w == (uint32_t)s->w && f->seen_h == (uint32_t)s->h && (f->seen_form >= FILM_BGRA) == (s->form >= FILM_BGRA) && (int)f->seen_clear == s->clear; }
// The first plane of a picture, by far the most of it.
static void put_first(Film *f, const Shot *s) { const uint32_t w = (uint32_t)s->w, h = (uint32_t)s->h, k = s->form >= FILM_BGRA ? 4 : 1, r[] = { 0, 0, 0, 0, w, h, 1, w * k, h }; bones_gpu_write_texture(f->y, r, 9, s->p, (size_t)w * h * k); }
static void draw(Film *f, const Shot *s, uint32_t to) {
  const int rgb = s->form >= FILM_BGRA; const uint32_t w = (uint32_t)s->w, h = (uint32_t)s->h, cw = rgb ? 1 : (uint32_t)chroma(s->w), ch = rgb ? 1 : (uint32_t)chroma(s->h); static const uint8_t none[4];
  if (!ready()) return;
  if (!same_card(f, s)) { drop_card(f); f->seen_w = w; f->seen_h = h; f->seen_form = (uint32_t)s->form; f->seen_clear = (uint32_t)s->clear;
    const uint32_t y[] = { 2, w, h, 1, 1, 1, rgb ? 3 : 1, 6 }, c[] = { 2, cw, ch, 1, 1, 1, 2, 6 }, a[] = { 2, s->clear ? w : 1, s->clear ? h : 1, 1, 1, 1, 1, 6 }; f->y = bones_gpu_texture(y, 8); f->uv = bones_gpu_texture(c, 8); f->a = bones_gpu_texture(a, 8); f->numbers_of = bones_gpu_buffer(96, 72);
    const uint32_t one[] = { 0, 0, 0, 0, 1, 1, 1, 4, 1 }; if (rgb) bones_gpu_write_texture(f->uv, one, 9, none, 4); if (!s->clear) bones_gpu_write_texture(f->a, one, 9, none, 4);
    const uint32_t g[] = { 0, 0, f->numbers_of, 0, 0, 1, 1, samp, 0, 0, 2, 2, f->y | 0x80000000u, 0, 0, 3, 2, f->uv | 0x80000000u, 0, 0, 4, 2, f->a | 0x80000000u, 0, 0 }; f->group = bones_gpu_group(lay, g, 25); if (!f->group) return; }
  const size_t ny = (size_t)w * h * (rgb ? 4 : 1), nc = rgb ? 0 : (size_t)cw * ch * 2; const uint32_t rc[] = { 0, 0, 0, 0, cw, ch, 1, cw * 2, ch }, ra[] = { 0, 0, 0, 0, w, h, 1, w, h };
  if (f->early != s->number) put_first(f, s); if (!rgb) bones_gpu_write_texture(f->uv, rc, 9, s->p + ny, nc); if (s->clear) bones_gpu_write_texture(f->a, ra, 9, s->p + ny + nc, (size_t)w * h);
  // How far across and down the stored picture each step across and down the upright one goes.
  static const float T[4][6] = { { 1, 0, 0, 1, 0, 0 }, { 0, 1, -1, 0, 0, 1 }, { -1, 0, 0, -1, 1, 1 }, { 0, -1, 1, 0, 1, 0 } }; const float *t = T[f->is.turn & 3]; float u[24]; colours(s, u);
  // Two pixels share a colour, whose place is that of the left one and between the upper and the lower.
  const float more[12] = { t[0], t[1], t[2], t[3], t[4], t[5], (float)w / (float)(cw * 2), (float)h / (float)(ch * 2), rgb ? s->form == FILM_BGRA ? 2 : 1 : 0, (float)s->clear, .25f / (float)cw, 0 }; memcpy(u + 12, more, sizeof more); bones_gpu_write_buffer_f32(f->numbers_of, 0, u, 24);
  const uint32_t c[] = { 1, 1, to | 0x80000000u, 0, 1, 1, 0, 0, 0, bits(1), 0, 0, 0, 0, 0, 0, 2, pipeline, 3, 0, f->group, 0, 8, 3, 1, 0, 0, 12 }; bones_gpu_submit(c, sizeof c / sizeof *c); }
// The picture of this moment. With `at` 0 or more that of second `at`, for which the game waits: tools and films want the same picture every time.
uint32_t bones_gpu_video_show(uint32_t id, uint32_t to, float at) {
  Film *f = film(id); if (!f) return 0; lock(&f->k); tick(f); double x = at_now(f, now()) + 1e-6;
  if (at >= 0) { x = at + .0005; int turned = 0; for (double end = now() + 20; !f->failed && now() < end;) {
      if (f->asked != f->gone || !f->n) { if (f->asked == f->gone && f->no_more) break; rest(&f->k, 100); continue; }
      if (!turned && (f->shot[f->first].at > x || (!f->no_more && f->shot[(f->first + f->n - 1) % AHEAD].at < x - 2))) { if (f->shot[f->first].at > x && x < .1 && f->numbers <= AHEAD) break; turned = 1; f->to = at; __atomic_add_fetch(&f->asked, 1, __ATOMIC_RELEASE); wake(&f->k); continue; }
      while (f->n > 1 && f->shot[(f->first + 1) % AHEAD].at <= x) { f->first = (f->first + 1) % AHEAD; f->n--; wake(&f->k); }
      if (f->n > 1 || f->no_more) break; rest(&f->k, 100); } }
  else while (f->n > 1 && f->shot[(f->first + 1) % AHEAD].at <= x) { f->first = (f->first + 1) % AHEAD; f->n--; wake(&f->k); }
  Shot *s = f->n ? &f->shot[f->first] : NULL; if (!s || s->number == f->shown || f->asked != f->gone) {
    // A film has fewer pictures than the game: what lies ready goes up in a frame that needs none, so that no frame carries a whole one.
    s = s && at < 0 && f->n > 1 && f->asked == f->gone ? &f->shot[(f->first + 1) % AHEAD] : NULL; unlock(&f->k); if (s && f->early != s->number && same_card(f, s)) { put_first(f, s); f->early = s->number; } return 0; }
  f->shown = s->number; unlock(&f->k); draw(f, s, to); return 1; } // only this thread moves `first`, so the picture stays while it is read
FAST
