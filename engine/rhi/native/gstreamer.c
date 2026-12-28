// Films on Linux that have no .webm: GStreamer, if the player's machine has it, for whatever kinds of files its plug-ins know. It is looked for when such a film is opened and never asked for by a game.
// Pictures and sound have a pipeline each, so that neither waits for the other. What is used of it is named here, for nobody needs its headers to build a game. The border to the rest is film.h.
#include "film.h"
#include <dlfcn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// What GStreamer 1.x promises to keep: GstMapInfo, and where GstBuffer has its time and GstMessage its kind, both behind the 64 bytes of a GstMiniObject.
typedef struct { void *memory; int flags; uint8_t *data; size_t size, room; void *user[4], *more[4]; } Map;
enum { PLAYING = 4, NOTHING = 1, TIME = 3, FLUSH = 1, KEY = 4, BEFORE = 32, EOS = 1, FAILED = 2, READY = 1 << 21 }; static const uint64_t SECOND = 1000000000;
#define FUNCTIONS(X) \
  X(int, gst_init_check, (int *, char ***, void **)) X(void *, gst_parse_launch_full, (const char *, void *, int, void **)) X(void *, gst_bin_get_by_name, (void *, const char *)) X(int, gst_element_set_state, (void *, int)) \
  X(int, gst_element_query_duration, (void *, int, int64_t *)) X(int, gst_element_seek_simple, (void *, int, int, int64_t)) X(void *, gst_element_get_bus, (void *)) X(void *, gst_bus_timed_pop_filtered, (void *, uint64_t, int)) \
  X(void, gst_object_unref, (void *)) X(void, gst_mini_object_unref, (void *)) X(void *, gst_sample_get_buffer, (void *)) X(void *, gst_sample_get_caps, (void *)) X(void *, gst_sample_get_segment, (void *)) X(void *, gst_caps_get_structure, (void *, unsigned)) \
  X(int, gst_structure_get_int, (void *, const char *, int *)) X(int, gst_structure_get_fraction, (void *, const char *, int *, int *)) X(const char *, gst_structure_get_string, (void *, const char *)) X(int, gst_buffer_map, (void *, Map *, int)) \
  X(void, gst_buffer_unmap, (void *, Map *)) X(uint64_t, gst_segment_to_stream_time, (void *, int, uint64_t)) X(void *, gst_app_sink_try_pull_sample, (void *, uint64_t)) X(int, gst_app_sink_is_eos, (void *)) X(void, g_object_set, (void *, const char *, ...))
#define X(r, name, args) static r (*name) args;
FUNCTIONS(X)
#undef X
#include <pthread.h>
static pthread_once_t once = PTHREAD_ONCE_INIT; static int there;
static void look(void) {
  // The last of them needs the others, and brings them along.
  void *l = dlopen("libgstapp-1.0.so.0", RTLD_NOW | RTLD_GLOBAL); if (!l) return;
#define X(r, name, args) if (!(*(void **)&name = dlsym(l, #name))) return;
  FUNCTIONS(X)
#undef X
  there = gst_init_check(NULL, NULL, NULL); }

typedef struct { void *pipe, *out, *bus; } Line;
typedef struct { Film *f; Line v, s; void *first; } Gst;
static void line_close(Line *l) { if (l->pipe) { gst_element_set_state(l->pipe, NOTHING); gst_object_unref(l->pipe); } if (l->out) gst_object_unref(l->out); if (l->bus) gst_object_unref(l->bus); memset(l, 0, sizeof *l); }
// The next sample, NULL at the end. `*bad`: it does not get there.
static void *sample(Gst *g, Line *l, int *bad) {
  *bad = 0; for (int i = 0; i < 200 && !film_left(g->f); i++) {
    void *s = gst_app_sink_try_pull_sample(l->out, SECOND / 10), *m; if (s) return s; if (gst_app_sink_is_eos(l->out)) return NULL;
    if ((m = gst_bus_timed_pop_filtered(l->bus, 0, FAILED))) { gst_mini_object_unref(m); break; } }
  *bad = 1; return NULL; }
static int line_open(Line *l, const char *file, const char *rest) {
  // The decoders of the graphics card take seconds to begin on a busy machine, and the pictures are wanted in plain memory. GStreamer before 1.18 does not know the word.
  char t[400]; for (int i = 0; i < 2 && !l->pipe; i++) { snprintf(t, sizeof t, "filesrc name=in ! decodebin%s ! %s ! appsink name=out sync=false max-buffers=3", i ? "" : " force-sw-decoders=true", rest); l->pipe = gst_parse_launch_full(t, NULL, 1, NULL); } if (!l->pipe) return 0;
  void *in = gst_bin_get_by_name(l->pipe, "in"); if (in) { g_object_set(in, "location", file, (void *)NULL); gst_object_unref(in); } l->out = gst_bin_get_by_name(l->pipe, "out"); l->bus = gst_element_get_bus(l->pipe); if (!in || !l->out || !l->bus) return 0;
  gst_element_set_state(l->pipe, PLAYING); void *m = gst_bus_timed_pop_filtered(l->bus, 10 * SECOND, EOS | FAILED | READY); if (!m) return 0; int kind; memcpy(&kind, (char *)m + 64, 4); gst_mini_object_unref(m); return kind != FAILED; }
static double at_of(void *s, void *b) { uint64_t t; memcpy(&t, (char *)b + 72, 8); if (t == UINT64_MAX) return -1; void *g = gst_sample_get_segment(s); uint64_t u = g ? gst_segment_to_stream_time(g, TIME, t) : t; return (double)(u == UINT64_MAX ? t : u) / 1e9; }
static void gst_close(void *d) { Gst *g = d; if (g->first) gst_mini_object_unref(g->first); line_close(&g->v); line_close(&g->s); free(g); }
static void *gst_open(Film *f, const char *file, int mute, FilmFacts *o) {
  FILE *h = fopen(file, "rb"); if (!h) return NULL; fclose(h); // why it does not play was said before by webm.c, and those words stay
  pthread_once(&once, look); if (!there) return NULL; Gst *g = calloc(1, sizeof *g); if (!g) return NULL; g->f = f; int bad;
  if (!line_open(&g->v, file, "videoconvert ! video/x-raw,format=I420") || !(g->first = sample(g, &g->v, &bad))) { gst_close(g); return NULL; }
  void *c = gst_sample_get_caps(g->first), *q = c ? gst_caps_get_structure(c, 0) : NULL; int a = 1, b = 1; int64_t n = 0; if (!q) { gst_close(g); return NULL; }
  gst_structure_get_int(q, "width", &o->w); gst_structure_get_int(q, "height", &o->h); if (gst_structure_get_fraction(q, "pixel-aspect-ratio", &a, &b) && a > 0 && b > 0) o->shape = (double)a / b;
  if (gst_element_query_duration(g->v.pipe, TIME, &n) && n > 0) o->length = (double)n / 1e9;
  if (!mute) { o->sound = line_open(&g->s, file, "audioconvert ! audioresample ! audio/x-raw,format=F32LE,layout=interleaved,channels=(int)[1,2]"); if (!o->sound) line_close(&g->s); }
  fprintf(stderr, "[bones] %s plays by the GStreamer of this machine; others may have none, and `tools/bones video add` makes a .webm that plays everywhere\n", file); return g; }
static int gst_picture(void *d) {
  Gst *g = d; int bad = 0; void *s = g->first ? g->first : sample(g, &g->v, &bad); g->first = NULL; if (!s) return film_left(g->f) ? FILM_MORE : bad ? FILM_BAD : FILM_END;
  void *b = gst_sample_get_buffer(s), *c = gst_sample_get_caps(s), *q = c ? gst_caps_get_structure(c, 0) : NULL; Map m; int w = 0, h = 0, r = FILM_BAD;
  if (b && q && gst_structure_get_int(q, "width", &w) && gst_structure_get_int(q, "height", &h) && w > 0 && h > 0 && w <= 16384 && h <= 16384 && gst_buffer_map(b, &m, 1)) {
    // I420 as gst_video_info_set_format lays it out: lines of whole words, and an even number of them.
    const int y = (w + 3) & ~3, u = ((w + 1) / 2 + 3) & ~3, ch = (h + 1) / 2; const size_t ny = (size_t)y * (size_t)(ch * 2), nu = (size_t)u * (size_t)ch; const char *colours = gst_structure_get_string(q, "colorimetry"); if (!colours) colours = "";
    if (m.size >= ny + nu * 2) { FilmPicture p = { .at = at_of(s, b), .w = w, .h = h, .form = FILM_I420, .full = colours[0] == '1' && colours[1] == ':', .colours = strstr(colours, "bt709") ? FILM_709 : strstr(colours, "bt601") ? FILM_601 : strstr(colours, "bt2020") ? FILM_2020 : FILM_GUESS,
        .plane = { m.data, m.data + ny, m.data + ny + nu }, .pitch = { y, u, u } }; film_picture(g->f, &p); r = FILM_MORE; }
    gst_buffer_unmap(b, &m); }
  gst_mini_object_unref(s); return r; }
static int gst_sound(void *d) {
  Gst *g = d; int bad; void *s = sample(g, &g->s, &bad); if (!s) return film_left(g->f) ? FILM_MORE : bad ? FILM_BAD : FILM_END;
  void *b = gst_sample_get_buffer(s), *c = gst_sample_get_caps(s), *q = c ? gst_caps_get_structure(c, 0) : NULL; Map m; int rate = 0, n = 0;
  if (b && q && gst_structure_get_int(q, "rate", &rate) && gst_structure_get_int(q, "channels", &n) && n > 0 && rate > 0 && gst_buffer_map(b, &m, 1)) { const double at = at_of(s, b); const size_t all = m.size / 4 / (size_t)n;
    for (size_t k = 0; k < all; k += 4096) film_sound(g->f, at + (double)k / rate, (const float *)m.data + k * (size_t)n, (int)(all - k < 4096 ? all - k : 4096), rate, n); gst_buffer_unmap(b, &m); }
  gst_mini_object_unref(s); return FILM_MORE; }
static int gst_jump(void *d, double at) {
  Gst *g = d; const int64_t t = at > 0 && at < 9e9 ? (int64_t)(at * 1e9) : 0; if (g->first) { gst_mini_object_unref(g->first); g->first = NULL; }
  return gst_element_seek_simple(g->v.pipe, TIME, FLUSH | KEY | BEFORE, t) && (!g->s.pipe || gst_element_seek_simple(g->s.pipe, TIME, FLUSH, t)); }
const FilmWay film_gstreamer = { "GStreamer", gst_open, gst_picture, gst_sound, gst_jump, gst_close };
