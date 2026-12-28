// Tests film.c, the half of films that is the same everywhere, with a film that is made here: no file, no screen, no sound device, and a clock that stands until the test moves it. tools/test-films.sh builds and runs it.
#include "../film.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#if defined(_WIN32)
#include <windows.h>
#pragma comment(lib, "winmm")
static void nap(void) { static int fine; if (!fine++) timeBeginPeriod(1); Sleep(1); }
#else
#include <unistd.h>
static void nap(void) { usleep(1000); }
#endif
static float fact[6], out[4800 * 2];
#define CHECK(x) do { if (!(x)) { fprintf(stderr, "line %d: not so: %s (at %g, sound %g)\n", __LINE__, #x, fact[3], out[0] * 100); exit(1); } } while (0)

// ---- What the platform and the card answer
static double ms = 1000; static int late, refuse; double bones_plat_now_ms(void) { return ms; } uint32_t bones_plat_audio_late(void) { return (uint32_t)late; }
int bones_plat_asset_at(const uint8_t *p, size_t n, char *o, size_t cap) { snprintf(o, cap, "%.*s", (int)n, p); return refuse ? refuse - 2 : 1; }
static int made[11]; static uint8_t plane[4][64]; static float numbers[24]; static uint32_t texw[4096], texh[4096], texf[4096], ids;
uint32_t bones_gpu_buffer(uint32_t s, uint32_t u) { CHECK(s == 96 && u == 72); made[1]++; return ++ids; }
uint32_t bones_gpu_texture(const uint32_t *d, size_t n) { CHECK(n == 8 && d[1] && d[2]); made[2]++; ids++; texw[ids % 4096] = d[1]; texh[ids % 4096] = d[2]; texf[ids % 4096] = d[6]; return ids; }
uint32_t bones_gpu_sampler(const uint32_t *d, size_t n) { return ++ids; } uint32_t bones_gpu_shader(const uint8_t *p, size_t n) { return ++ids; } uint32_t bones_gpu_layout(const uint32_t *e, size_t n) { CHECK(n % 6 == 0); return ++ids; }
uint32_t bones_gpu_group(uint32_t l, const uint32_t *e, size_t n) { CHECK(n == 25); made[7]++; return ++ids; } uint32_t bones_gpu_render_pipeline(const uint32_t *d, size_t dn, const uint8_t *q, size_t nn) { return ++ids; }
int32_t bones_gpu_submit(const uint32_t *c, size_t n) { return 0; } void bones_gpu_write_buffer_f32(uint32_t id, uint32_t off, const float *p, size_t n) { CHECK(n == 24); memcpy(numbers, p, 96); }
void bones_gpu_write_texture(uint32_t t, const uint32_t *r, size_t rn, const uint8_t *p, size_t n) { t %= 4096; CHECK(rn == 9 && r[4] == texw[t] && r[5] == texh[t] && n >= (size_t)r[7] * r[8]); int k = texf[t] == 2 ? 1 : 0; memcpy(plane[k], p, n < 64 ? n : 64); }
void bones_gpu_destroy(uint32_t kind, uint32_t id) { made[kind]--; }
uint32_t bones_gpu_video_open(const uint8_t *, size_t, uint32_t), bones_gpu_video_facts(uint32_t, float *, size_t), bones_gpu_video_show(uint32_t, uint32_t, float), bones_gpu_video_sound(uint32_t, int32_t, float *, size_t), bones_gpu_video_why(uint32_t, uint8_t *, size_t); void bones_gpu_video_do(uint32_t, uint32_t, float, float, float);

// ---- A film of 25 pictures a second. The brightness of each is its number, and the sound of second t is t / 100, so that every sample tells where it belongs. Every tenth picture can be jumped to.
typedef struct { Film *f; int next, all, rate, bad, w, h, form, hole, deaf; long at; } Made;
static int opened, closed, decoded, turned; static double shape;
static void *made_open(Film *f, const char *file, int mute, FilmFacts *o) {
  if (strstr(file, "gone")) { film_why(f, "it is not there"); return NULL; } if (strstr(file, "beside") && !strstr(file, ".webm")) { film_why(f, "it holds H.265"); return NULL; }
  Made *m = calloc(1, sizeof *m); m->f = f; m->all = 50; m->rate = strstr(file, "44") ? 44100 : 48000; m->w = strstr(file, "odd") ? 7 : 6; m->h = strstr(file, "odd") ? 5 : 4; m->form = strstr(file, "i420") ? strstr(file, "10") ? FILM_I420_10 : FILM_I420 : strstr(file, "p010") ? FILM_P010 : FILM_NV12; if (strstr(file, "bad")) m->bad = strstr(file, "bad0") ? 1 : 21; m->hole = strstr(file, "hole") != NULL; m->deaf = mute || strstr(file, "still") != NULL;
  o->w = m->w; o->h = m->h; o->turn = turned; o->shape = shape; o->length = strstr(file, "endless") ? 0 : 2; o->sound = !strstr(file, "still"); __atomic_add_fetch(&opened, 1, __ATOMIC_ACQ_REL); return m; }
static int made_picture(void *d) {
  Made *m = d; __atomic_add_fetch(&decoded, 1, __ATOMIC_ACQ_REL); if (m->bad && m->next >= m->bad - 1) return FILM_BAD; if (m->next >= m->all) return FILM_END; uint8_t y[16 * 16 * 2], u[512], v[512]; memset(u, 90, sizeof u); memset(v, 200, sizeof v); int wide = m->form == FILM_P010 || m->form == FILM_I420_10; uint8_t k = (uint8_t)(m->next + 1);
  if (!wide) { memset(y, 255, sizeof y); for (int j = 0; j < m->h; j++) memset(y + j * 16, k, (size_t)m->w); if (m->form == FILM_NV12) for (int i = 0; i < 512; i += 2) { u[i] = 90; u[i + 1] = 200; } } else { uint16_t *q = (uint16_t *)y, *a = (uint16_t *)u, *b = (uint16_t *)v; int s = m->form == FILM_P010 ? 8 : 2; for (int i = 0; i < 256; i++) { q[i] = (uint16_t)(k << s); a[i] = (uint16_t)((m->form == FILM_P010 && i & 1 ? 200 : 90) << s); b[i] = (uint16_t)(200 << s); } }
  FilmPicture p = { .at = m->next / 25., .w = m->w, .h = m->h, .form = m->form, .plane = { y, u, v }, .pitch = { 16 << wide, 16 << wide, 16 << wide } }; m->next++; film_picture(m->f, &p); return FILM_MORE; }
static int made_sound(void *d) { Made *m = d; CHECK(!m->deaf); float s[1024 * 2]; long end = 2L * m->rate; if (m->at >= end) return FILM_END; if (m->hole && m->at >= m->rate / 2 && m->at < m->rate) m->at = m->rate; int n = end - m->at < 1024 ? (int)(end - m->at) : 1024; for (int i = 0; i < n; i++) s[i * 2] = s[i * 2 + 1] = (float)((double)(m->at + i) / m->rate / 100); film_sound(m->f, (double)m->at / m->rate, s, n, m->rate, 2); m->at += n; return FILM_MORE; }
static int made_jump(void *d, double at) { Made *m = d; m->next = (int)(at * 25 + 1e-6) / 10 * 10; if (m->next >= m->all) m->next = m->all - 10; m->at = (long)(at * m->rate) / 1024 * 1024; return 1; }
static void made_close(void *d) { free(d); __atomic_add_fetch(&closed, 1, __ATOMIC_ACQ_REL); }
static const FilmWay way = { "made", made_open, made_picture, made_sound, made_jump, made_close }; const FilmWay *const ways[] = { &way, NULL };

// ---- The tests
enum { STOP, PLAY, PAUSE, SEEK, SPEED, EARS };
static uint32_t open_(const char *name, uint32_t how) { return bones_gpu_video_open((const uint8_t *)name, strlen(name), how); }
static uint32_t facts(uint32_t id) { return bones_gpu_video_facts(id, fact, 6); }
// Waits, without moving the clock, until the thread has done what it can.
static void settle(uint32_t id) { int same = 0, was = -1; for (int i = 0; i < 4000 && same < 12; i++) { nap(); int n = __atomic_load_n(&decoded, __ATOMIC_ACQUIRE); same = n == was && facts(id) != 0 ? same + 1 : 0; was = n; } }
static int number(void) { return plane[0][0] - 1; }
// A game of 60 pictures a second for `n` of them, whose sound is heard 2,880 samples after it was mixed. Checks that the picture and the sound belong together.
static double worst; static void play(uint32_t id, int n, int sound) {
  for (int i = 0; i < n; i++) { ms += 1000. / 60; uint32_t s = facts(id); if (bones_gpu_video_show(id, 5, -1)) { int k = number(); if (s == 3 && fabs(k / 25. - fact[3]) > worst && k) worst = fabs(k / 25. - fact[3]); } if (sound) bones_gpu_video_sound(id, 2080 + 800, out, 1600); nap(); } }
static void end(uint32_t id) { bones_gpu_video_do(id, STOP, 0, 0, 0); CHECK(facts(id) == 5); }

static void begins(void) {
  uint32_t id = open_("a.mp4", 0); settle(id); CHECK(facts(id) == 1 && fact[0] == 6 && fact[1] == 4 && fact[2] == 2 && fact[3] == 0); CHECK(bones_gpu_video_show(id, 5, -1) == 1 && number() == 0 && plane[1][0] == 90 && plane[1][1] == 200); CHECK(bones_gpu_video_show(id, 5, -1) == 0);
  ms += 500; facts(id); CHECK(bones_gpu_video_show(id, 5, -1) == 0); // it stands still until it is told to play
  bones_gpu_video_do(id, PLAY, 0, 0, 0); CHECK(facts(id) == 3); worst = 0; play(id, 60, 1); CHECK(fact[3] > .8 && fact[3] < 1.01 && worst < .041);
  // What is heard now was handed over 60 ms ago: the clock goes by that.
  facts(id); double at = fact[3], given = out[0] * 100; CHECK(fabs(given - at - .06) < .03);
  bones_gpu_video_do(id, PAUSE, 0, 0, 0); CHECK(facts(id) == 1); double still = fact[3]; ms += 3000; facts(id); CHECK(fact[3] == still && bones_gpu_video_sound(id, 2880, out, 1600) == 0 && out[0] == 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); play(id, 6, 1); CHECK(fabs(fact[3] - still - .1) < .03);
  play(id, 90, 1); CHECK(facts(id) == 4 && fact[3] == 2 && number() == 49); end(id); }
static void jumps(void) {
  uint32_t id = open_("a.mp4", 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); play(id, 12, 1); bones_gpu_video_do(id, SEEK, 1.5f, 0, 0); facts(id); CHECK(fact[3] == 1.5f); settle(id); CHECK(bones_gpu_video_show(id, 5, -1) == 1 && number() == 37); play(id, 1, 1); CHECK(fabs(out[0] * 100 - 1.5) < .002);
  for (int i = 0; i < 9; i++) { double was = fact[3]; play(id, 1, 1); CHECK(fact[3] >= was); } CHECK(fact[3] > 1.55 && fact[3] < 1.67); bones_gpu_video_do(id, SEEK, .1f, 0, 0); settle(id); bones_gpu_video_show(id, 5, -1); CHECK(number() == 2); bones_gpu_video_do(id, SEEK, 99, 0, 0); settle(id); play(id, 10, 1); CHECK(facts(id) == 4 && number() == 49);
  bones_gpu_video_do(id, SEEK, 0, 0, 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); play(id, 12, 1); CHECK(facts(id) == 3 && fact[3] < .25); end(id); }
static void loops(void) {
  uint32_t id = open_("a.mp4", 1); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); worst = 0; float last = -1; int back = 0;
  for (int i = 0; i < 300; i++) { ms += 1000. / 60; CHECK(facts(id) == 3); bones_gpu_video_show(id, 5, -1); if (bones_gpu_video_sound(id, 2880, out, 1600)) for (int k = 0; k < 800; k++) { float d = out[k * 2] - last; if (last >= 0 && d < 0) { back++; CHECK(last > .0199f && out[k * 2] < .0001f); } else if (last >= 0) CHECK(d < .00001f); last = out[k * 2]; } nap(); }
  CHECK(back == 2); end(id); id = open_("still.mp4", 1); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); play(id, 150, 0); facts(id); CHECK(facts(id) == 3 && fact[3] > .4 && fact[3] < .51); end(id); }
static void speeds(void) {
  uint32_t id = open_("a.mp4", 0); bones_gpu_video_do(id, SPEED, 2, 0, 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); play(id, 30, 1); CHECK(fact[3] > .75 && fact[3] < 1.02); bones_gpu_video_do(id, SPEED, .5f, 0, 0); facts(id); double at = fact[3]; play(id, 30, 1); CHECK(fabs(fact[3] - at - .12 - .22) < .05); // the 60 ms that were on their way are still the fast ones
  bones_gpu_video_do(id, SPEED, 1, 0, 0); play(id, 12, 1); facts(id); CHECK(fabs(out[0] * 100 - fact[3] - .06) < .03); end(id); }
static void ears(void) {
  uint32_t id = open_("a.mp4", 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); bones_gpu_video_do(id, EARS, .5f, 0, 1); settle(id); play(id, 20, 1); CHECK(out[1] == 0 && out[0] > 0 && fabs(out[0] * 200 - fact[3] - .06) < .03);
  // Nobody hears it: the clock on the wall counts, and the sound comes back where the picture is by then.
  for (int i = 0; i < 20; i++) { ms += 1000. / 60; facts(id); bones_gpu_video_show(id, 5, -1); CHECK(bones_gpu_video_sound(id, -1, out, 1600) == 0); nap(); } facts(id); double at = fact[3]; CHECK(at > .55); play(id, 2, 1); CHECK(fabs(out[0] * 200 - at) < .15); end(id);
  id = open_("44.mp4", 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); float last = 0; for (int i = 0; i < 60; i++) { ms += 1000. / 60; facts(id); bones_gpu_video_show(id, 5, -1); if (bones_gpu_video_sound(id, 2880, out, 1600)) for (int k = 0; k < 800; k++) { float d = out[k * 2] - last; CHECK(d > -.000001f && d < .000001f); last = out[k * 2]; } nap(); } CHECK(fabs(last - .00985) < .0006); end(id);
  id = open_("hole.mp4", 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); play(id, 40, 1); CHECK(out[0] == 0); play(id, 26, 1); facts(id); CHECK(fabs(out[0] * 100 - fact[3] - .06) < .03); end(id); }
static void waits(void) {
  // The game was away for 2 s, with a film that sounds: nothing was heard, so the film stood. One without sound goes on, a little behind.
  uint32_t id = open_("a.mp4", 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); play(id, 12, 1); facts(id); double at = fact[3]; ms += 2000; facts(id); CHECK(fact[3] - at < .08); end(id);
  id = open_("still.mp4", 0); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); play(id, 12, 0); ms += 1000; facts(id); bones_gpu_video_show(id, 5, -1); settle(id); CHECK(facts(id) == 3 && fact[3] < 1.3); play(id, 120, 0); CHECK(facts(id) == 4 && number() == 49); end(id); }
static void exact(void) {
  static const float at[] = { 0, .04f, .5f, .52f, 1.9f, .2f, .16f, 1.99f }; for (int turn = 0; turn < 2; turn++) { uint32_t id = open_("a.mp4", 8); CHECK(facts(id) == 1 && fact[0] == 6); for (size_t i = 0; i < sizeof at / sizeof *at; i++) { bones_gpu_video_show(id, 5, at[i]); CHECK(number() == (int)(at[i] * 25 + .001)); } CHECK(!bones_gpu_video_show(id, 5, 1.99f)); CHECK(bones_gpu_video_sound(id, 0, out, 1600) == 0); end(id); }
  uint32_t id = open_("gone.mp4", 8); CHECK(facts(id) == 5); end(id); }
static void faults(void) {
  uint8_t t[200]; uint32_t id = open_("gone.mp4", 0); settle(id); CHECK(facts(id) == 5 && bones_gpu_video_why(id, t, 200) == 15 && !memcmp(t, "it is not there", 15) && !bones_gpu_video_show(id, 5, -1)); bones_gpu_video_do(id, PLAY, 0, 0, 0); CHECK(facts(id) == 5); end(id);
  id = open_("beside.mp4", 0); settle(id); CHECK(facts(id) == 1); end(id); // beside.webm plays instead
  id = open_("bad0.mp4", 0); settle(id); CHECK(facts(id) == 5 && bones_gpu_video_why(id, t, 200) > 10); end(id); id = open_("bad.mp4", 1); bones_gpu_video_do(id, PLAY, 0, 0, 0); settle(id); play(id, 140, 1); CHECK(facts(id) == 4 && number() == 19); end(id);
  refuse = 2; id = open_("a.mp4", 0); CHECK(facts(id) == 5 && bones_gpu_video_why(id, t, 200) > 10); end(id); refuse = 1; id = open_("a.mp4", 0); CHECK(facts(id) == 5); end(id); refuse = 0; CHECK(facts(0) == 5 && !bones_gpu_video_show(77, 5, 0) && bones_gpu_video_sound(0, 0, out, 2) == 0); bones_gpu_video_do(0, STOP, 0, 0, 0); }
static void forms(void) {
  static const char *const f[] = { "i420.mp4", "p010.mp4", "i420-10.mp4", "odd.mp4", "odd i420.mp4" }; for (size_t i = 0; i < sizeof f / sizeof *f; i++) { uint32_t id = open_(f[i], 8); facts(id); CHECK(fact[0] == (strstr(f[i], "odd") ? 7 : 6)); bones_gpu_video_show(id, 5, .4f); CHECK(number() == 10 && plane[0][13] == 11 && plane[1][0] == 90 && plane[1][1] == 200); end(id); }
  // White and black of an ordinary film of small size, which is BT.601.
  float w = 235.f / 255, b = 16.f / 255, g = 128.f / 255; for (int c = 0; c < 3; c++) { const float *r = numbers + c * 4; CHECK(fabsf(r[0] * w + (r[1] + r[2]) * g + r[3] - 1) < .001f && fabsf(r[0] * b + (r[1] + r[2]) * g + r[3]) < .001f); } CHECK(fabsf(numbers[2] - 1.596f) < .001f);
  turned = 1; shape = 2; uint32_t id = open_("a.mp4", 8); facts(id); CHECK(fact[0] == 4 && fact[1] == 12); end(id); turned = 0; shape = 0; }
static void many(void) {
  for (int i = 0; i < 50; i++) { uint32_t id = open_("a.mp4", 1); bones_gpu_video_do(id, PLAY, 0, 0, 0); if (i % 2) { settle(id); play(id, 3, 1); } end(id); } uint32_t id[300]; for (int i = 0; i < 300; i++) id[i] = open_("a.mp4", 0); CHECK(id[255] && !id[256] && facts(id[299]) == 5); for (int i = 0; i < 300; i++) bones_gpu_video_do(id[i], STOP, 0, 0, 0);
  for (int i = 0; i < 5000 && __atomic_load_n(&closed, __ATOMIC_ACQUIRE) < __atomic_load_n(&opened, __ATOMIC_ACQUIRE); i++) nap(); CHECK(closed == opened && !made[1] && !made[2] && !made[7]); }
int main(int argc, char **argv) {
#define T(f) { #f, f }
  static const struct { const char *name; void (*f)(void); } t[] = { T(begins), T(jumps), T(loops), T(speeds), T(ears), T(waits), T(exact), T(faults), T(forms), T(many) }; int n = 0;
  for (size_t i = 0; i < sizeof t / sizeof *t; i++) if (argc < 2 || !strcmp(argv[1], t[i].name)) { t[i].f(); printf("films: %s passed\n", t[i].name); fflush(stdout); n++; } return n ? 0 : 2; }
