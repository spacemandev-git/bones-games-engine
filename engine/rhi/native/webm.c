// Films on Linux: .webm with AV1 and Opus, by the small player that tools/build-player.sh builds (dav1d, and the decoder of Opus). The file format is Matroska (RFC 9559) as WebM narrows it.
// `intro.mp4` plays here too when `intro.webm` lies beside it: `tools/bones video add` makes both. The border to the rest is film.h.
// Pictures and sound each go through the file on their own, so neither ever waits for the other and nothing piles up between them.
// Every number in the file may lie: a length is cut to what is really there, and what makes no sense ends the film with its last good picture. tools/test-webm.sh feeds it damaged files.
#include "film.h"
#include <errno.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#if !__has_include(<dav1d/dav1d.h>)
static void *no_open(Film *f, const char *file, int mute, FilmFacts *o) { film_why(f, "this build has no player for films: run tools/fetch-native.sh, then build the game again"); return NULL; }
static int no(void *d) { return FILM_BAD; } static int no_jump(void *d, double at) { return 0; } static void no_close(void *d) { }
const FilmWay film_webm = { "webm", no_open, no, no, no_jump, no_close };
#else
#include <dav1d/dav1d.h>
#include <opus_multistream.h>

enum { WIDEST = 8192, LONGEST = 1 << 26 }; // the largest side of a picture, and the largest piece of a stream in bytes
enum { SPAN = 5760 };                      // the longest packet of Opus: 120 ms
static const int64_t PREROLL = 80000000;   // so long Opus takes to sound right after a jump, in nanoseconds

// ---- A file, read from any place
typedef struct { FILE *f; int64_t at, size, from; size_t have; uint8_t b[1 << 16]; } In;
static int fill(In *q) { if (q->at < 0 || q->at >= q->size || fseeko(q->f, q->at, SEEK_SET)) return 0; q->from = q->at; q->have = fread(q->b, 1, sizeof q->b, q->f); return q->have > 0; }
static int byte(In *q) { if ((q->at < q->from || q->at >= q->from + (int64_t)q->have) && !fill(q)) return -1; return q->b[q->at++ - q->from]; }
static int bytes(In *q, uint8_t *o, int64_t n) {
  while (n > 0) { if ((q->at < q->from || q->at >= q->from + (int64_t)q->have) && !fill(q)) return 0; int64_t k = q->from + (int64_t)q->have - q->at; if (k > n) k = n; memcpy(o, q->b + (q->at - q->from), (size_t)k); o += k; n -= k; q->at += k; }
  return 1; }
// A number whose first byte says how long it is. `mark`: with the bit that says so, as names have it. -1: it is not there, -2: it means "nobody knows", as live streams have it for lengths.
static int64_t number(In *q, int mark, int *length) {
  int c = byte(q), n = 1; if (c < 1) return -1; while (!(c & 0x80 >> (n - 1))) n++; if (length) *length = n; uint64_t v = (uint64_t)(mark ? c : c & (0xff >> n)); int ones = (c & (0xff >> n)) == 0xff >> n;
  for (int i = 1; i < n; i++) { if ((c = byte(q)) < 0) return -1; v = v << 8 | (uint64_t)c; ones &= c == 255; }
  return !mark && ones ? -2 : (int64_t)v; }

// ---- Elements: a name, a length and what is in it. The file is a tree of them.
typedef struct { uint32_t id; int64_t end; int open, torn; } Box; // open: its length is unknown. torn: it should be longer than what it lies in
// The next one before `end`; q->at then stands at its first byte. 0: there is none, -1: this is not Matroska.
static int next(In *q, int64_t end, Box *o) {
  if (q->at >= end) return 0; int n = 0; int64_t id = number(q, 1, &n), size = id < 0 || n > 4 ? -1 : number(q, 0, NULL); if (size == -1) return q->at >= q->size ? 0 : -1;
  o->id = (uint32_t)id; o->open = size == -2; o->torn = size > end - q->at; o->end = o->open || o->torn ? end : q->at + size; return 1; }
static uint64_t whole(In *q, const Box *b) { uint64_t v = 0; for (int i = 0; i < 8 && q->at < b->end; i++) v = v << 8 | (uint64_t)(byte(q) & 255); return v; }
static double real(In *q, const Box *b) { int64_t n = b->end - q->at; uint64_t v = whole(q, b); if (n == 4) { uint32_t u = (uint32_t)v; float x; memcpy(&x, &u, 4); return x; } double x; memcpy(&x, &v, 8); return n == 8 ? x : 0; }
// Everything in the element `in`, one after another: for (EACH(q, in, b)) switch (b.id)
#define EACH(q, in, b) Box b; next(q, (in).end, &b) > 0; (q)->at = b.end

typedef struct { uint64_t number; int64_t delay; char codec[24]; uint8_t *head; size_t head_n; int w, h, dw, dh, unit, packed; } Track;
typedef struct { int64_t time, at; } Cue;
typedef struct { In in; int64_t cluster, wait; uint64_t track; int key; } Place;    // where a stream is read. Passed over is what is earlier than `wait`, and with `key` all until a picture that needs no other
typedef struct { int64_t start, time, at, end, cut; int lace, key; } Block;         // a piece of a stream: its element, its time, its bytes, what is to be left out at its end; times in nanoseconds
typedef struct {
  Film *f; Place v, s; int64_t begin, end, scale; double length; Track video, sound; Cue *cue; size_t cues;
  Dav1dContext *dec; Dav1dData data; int ended; uint8_t grey[WIDEST];
  OpusMSDecoder *opus; int channels, lace, laces; int64_t laced[256], lace_time, lace_cut; uint8_t *packet; size_t room; float *out;
} Webm;

static void read_track(In *q, const Box *in, Webm *m) {
  Track t = { 0 }; uint64_t kind = 0;
  for (EACH(q, *in, b)) switch (b.id) {
    case 0xd7: t.number = whole(q, &b); break; case 0x83: kind = whole(q, &b); break; case 0x56aa: t.delay = (int64_t)(whole(q, &b) & INT64_MAX >> 1); break; case 0x6d80: t.packed = 1; break;
    case 0x86: { int64_t n = b.end - q->at; if (n > (int64_t)sizeof t.codec - 1) n = sizeof t.codec - 1; memset(t.codec, 0, sizeof t.codec); if (!bytes(q, (uint8_t *)t.codec, n)) *t.codec = 0;
      for (char *c = t.codec; *c; c++) if (*c < 32 || *c > 126) *c = '?'; break; } // it is said in the log
    case 0x63a2: { int64_t n = b.end - q->at; if (n > 1 << 16 || t.head) break; t.head = malloc((size_t)n + 1); if (t.head && bytes(q, t.head, n)) t.head_n = (size_t)n; break; }
    case 0xe0: for (EACH(q, b, c)) { int n = c.id == 0xb0 || c.id == 0xba || c.id == 0x54b0 || c.id == 0x54ba || c.id == 0x54b2 ? (int)(whole(q, &c) & 0xffffff) : 0;
      if (c.id == 0xb0) t.w = n; else if (c.id == 0xba) t.h = n; else if (c.id == 0x54b0) t.dw = n; else if (c.id == 0x54ba) t.dh = n; else if (c.id == 0x54b2) t.unit = n; } break; }
  // The first of each kind counts, as in browsers.
  Track *to = kind == 1 ? &m->video : kind == 2 ? &m->sound : NULL; if (to && !to->number && t.number) *to = t; else free(t.head); }
// Where pictures lie that need no other. Room for them grows as they are read, so a length that lies takes nothing.
static void read_cues(In *q, const Box *in, Webm *m) {
  size_t room = 0;
  for (EACH(q, *in, b)) if (b.id == 0xbb) {
    int64_t time = -1, at = -1; for (EACH(q, b, c)) if (c.id == 0xb3) time = (int64_t)(whole(q, &c) & INT64_MAX); else if (c.id == 0xb7) { uint64_t of = 0; int64_t x = -1; for (EACH(q, c, d)) if (d.id == 0xf7) of = whole(q, &d); else if (d.id == 0xf1) x = (int64_t)(whole(q, &d) & INT64_MAX);
      if (of == m->video.number) at = x; }
    if (time < 0 || at < 0 || time > INT64_MAX / m->scale || at >= m->end - m->begin || (m->cues && time * m->scale <= m->cue[m->cues - 1].time)) continue;
    if (m->cues == room) { Cue *c = realloc(m->cue, (room = room ? room * 2 : 64) * sizeof *c); if (!c) return; m->cue = c; }
    m->cue[m->cues++] = (Cue){ time * m->scale, m->begin + at }; } }

// ---- Blocks
// The next piece of the stream of `p`, whose bytes begin at o->at. 0: the end, -1: damaged. Clusters are walked into, for they may have no length.
static int block(Webm *m, Place *p, Block *o) {
  In *q = &p->in;
  for (unsigned n = 1;; n++) {
    if (!(n & 1023) && film_left(m->f)) return 0;
    Box b, c; const int64_t start = q->at; int r = next(q, m->end, &b); if (r < 1) return r;
    if (b.id == 0x1f43b675) continue; if (b.open) return -1; if (b.torn) return 0; // a film that was cut off ends before the piece that is not whole
    if (b.id == 0xe7) p->cluster = (int64_t)(whole(q, &b) & INT64_MAX);
    int64_t cut = 0; int key = 0, simple = b.id == 0xa3, found = simple; Box inner = b; int64_t body = q->at;
    if (b.id == 0xa0) { key = 1; while (next(q, b.end, &c) > 0) { if (c.id == 0xa1) { found = 1; inner = c; body = q->at; } else if (c.id == 0xfb) key = 0; else if (c.id == 0x75a2 && c.end - q->at <= 8) { const int bits = (int)(c.end - q->at) * 8; uint64_t v = whole(q, &c); if (bits) cut = (int64_t)(v << (64 - bits)) >> (64 - bits); } q->at = c.end; } }
    if (!found) { q->at = b.end; continue; }
    q->at = body; int64_t of = number(q, 0, NULL); int hi = byte(q), lo = byte(q), flags = byte(q); if (flags < 0 || q->at > inner.end || inner.torn) return -1;
    const int64_t ticks = p->cluster + (int16_t)(hi << 8 | lo), time = ticks > INT64_MAX / 2 / m->scale || ticks < -65536 ? INT64_MAX / 2 : ticks * m->scale; if (simple) key = flags >> 7;
    if (of != (int64_t)p->track || time < p->wait || (p->key && !key) || inner.end <= q->at) { q->at = b.end; continue; }
    if (inner.end - q->at > LONGEST) return -1; p->wait = INT64_MIN; p->key = 0;
    *o = (Block){ start, time, q->at, inner.end, cut, flags >> 1 & 3, key }; q->at = b.end; return 1; } }
// To the last picture at or before `t` that needs no other; the stream goes on from there.
static int go(Webm *m, Place *p, int64_t t) {
  p->cluster = 0; p->wait = INT64_MIN; p->key = 1; p->in.at = m->begin; if (t <= 0) return 1;
  if (m->cues) { size_t lo = 0, hi = m->cues; while (lo < hi) { size_t i = (lo + hi) / 2; if (m->cue[i].time <= t) lo = i + 1; else hi = i; } if (lo) { p->in.at = m->cue[lo - 1].at; p->wait = m->cue[lo - 1].time; } return 1; }
  // Without a list the whole way there is walked, which reads only the heads of the pieces.
  Block b; int64_t at = m->begin, cluster = 0; int r; while (p->key = 1, (r = block(m, p, &b)) > 0 && b.time <= t) { at = b.start; cluster = p->cluster; } p->in.at = at; p->cluster = cluster; p->key = 1; p->wait = INT64_MIN; return r >= 0; }

// ---- The five functions of film.h
static void webm_close(void *d) {
  Webm *m = d; if (m->data.sz) dav1d_data_unref(&m->data); if (m->dec) dav1d_close(&m->dec); if (m->opus) opus_multistream_decoder_destroy(m->opus); if (m->v.in.f) fclose(m->v.in.f); if (m->s.in.f) fclose(m->s.in.f);
  free(m->video.head); free(m->sound.head); free(m->cue); free(m->packet); free(m->out); free(m); }
// dav1d forgets the head of the stream with every jump, and files may have it only here.
static int start(Webm *m) {
  if (m->data.sz) dav1d_data_unref(&m->data); dav1d_flush(m->dec); m->ended = 0; if (m->video.head_n <= 4) return 1;
  uint8_t *to = dav1d_data_create(&m->data, m->video.head_n - 4); if (!to) return 0; memcpy(to, m->video.head + 4, m->video.head_n - 4); return 1; }
static int sound_open(Webm *m) {
  // The head as RFC 7845 has it: how many channels, how many streams they are packed in, and which channel comes from where.
  const uint8_t *h = m->sound.head; const size_t n = m->sound.head_n; if (strcmp(m->sound.codec, "A_OPUS") || m->sound.packed || n < 19 || memcmp(h, "OpusHead", 8)) return 0;
  // From the order of Vorbis into that of film.h, for 1 to 8 channels; 255 is silence.
  static const uint8_t as[9][6] = { { 0 }, { 0 }, { 0, 1 }, { 0, 2, 1, 255, 255, 255 }, { 0, 1, 255, 255, 2, 3 }, { 0, 2, 1, 255, 3, 4 }, { 0, 2, 1, 5, 3, 4 }, { 0, 2, 1, 6, 3, 4 }, { 0, 2, 1, 7, 5, 6 } };
  const int c = h[9]; int streams = 1, pairs = c - 1, bad = 0; uint8_t map[6]; if (c < 1 || c > 8) return 0; m->channels = c < 3 ? c : 6;
  if (h[18]) { if (n < 21 + (size_t)c) return 0; streams = h[19]; pairs = h[20]; } else if (c > 2) return 0;
  for (int i = 0; i < m->channels; i++) map[i] = as[c][i] == 255 ? 255 : h[18] ? h[21 + as[c][i]] : as[c][i];
  if (streams < 1 || pairs > streams || streams + pairs > 255) return 0;
  m->opus = opus_multistream_decoder_create(48000, m->channels, streams, pairs, map, &bad); m->out = malloc(sizeof(float) * SPAN * (size_t)m->channels); if (bad || !m->opus || !m->out) return 0;
  opus_multistream_decoder_ctl(m->opus, OPUS_SET_GAIN((int16_t)(h[16] | h[17] << 8))); if (!m->sound.delay) m->sound.delay = (h[10] | h[11] << 8) * 1000000000LL / 48000; return 1; }
static int is_matroska(FILE *f) { uint8_t b[4]; return fread(b, 1, 4, f) == 4 && !memcmp(b, "\x1a\x45\xdf\xa3", 4); }
static void *webm_open(Film *f, const char *file, int mute, FilmFacts *o) {
  char other[2100]; const char *name = file, *dot = strrchr(file, '.'); FILE *h = fopen(file, "rb"); const int there = h != NULL;
  if ((!h || !is_matroska(h)) && dot && !strchr(dot, '/') && strcmp(dot, ".webm")) { if (h) fclose(h); snprintf(other, sizeof other, "%.*s.webm", (int)(dot - file), file); h = fopen(name = other, "rb"); if (h && !is_matroska(h)) { fclose(h); h = NULL; }
    if (!h) { film_why(f, there ? "Linux games play .webm, and there is none beside it: `tools/bones video add` makes one" : "it does not lie in the game's folder"); return NULL; } }
  if (!h) { film_why(f, "it does not lie in the game's folder"); return NULL; }
  Webm *m = calloc(1, sizeof *m); if (!m) { fclose(h); return NULL; } m->f = f; m->scale = 1000000; In *q = &m->v.in; q->f = h; fseeko(h, 0, SEEK_END); m->s.in.size = q->size = ftello(h);
  // The head: which streams there are, how long it is, and where the list of places to jump to lies.
  Box b; int64_t cues = -1; int found = 0; const char *why = NULL; double length = 0; if (next(q, q->size, &b) > 0) q->at = b.end;
  while (next(q, q->size, &b) > 0) { if (b.id == 0x18538067) { found = 1; break; } q->at = b.end; }
  if (!found) { film_why(f, "it is no .webm, or it is damaged"); webm_close(m); return NULL; }
  m->begin = q->at; m->end = b.end; const Box all = b; int64_t first = m->end; Box list = { 0 }; int64_t list_at = -1;
  for (EACH(q, all, c)) { if (c.id == 0x1f43b675) { first = 0; break; }
    if (c.id == 0x1549a966) { for (EACH(q, c, e)) if (e.id == 0x2ad7b1) { uint64_t v = whole(q, &e); if (v && v <= 1000000000) m->scale = (int64_t)v; } else if (e.id == 0x4489) length = real(q, &e); }
    else if (c.id == 0x1654ae6b) { for (EACH(q, c, e)) if (e.id == 0xae) read_track(q, &e, m); }
    else if (c.id == 0x114d9b74) { for (EACH(q, c, e)) if (e.id == 0x4dbb) { uint64_t id = 0, at = 0; for (EACH(q, e, g)) if (g.id == 0x53ab) id = whole(q, &g); else if (g.id == 0x53ac) at = whole(q, &g); if (id == 0x1c53bb6b && at < (uint64_t)(m->end - m->begin)) cues = m->begin + (int64_t)at; } }
    else if (c.id == 0x1c53bb6b) { list = c; list_at = q->at; } }
  const Track *v = &m->video; const uint8_t *a = v->head; char words[120];
  if (first || !v->number) why = "it is damaged, or holds no pictures"; else if (v->packed) why = "its pictures are packed or locked in a way that .webm does not know";
  else if (strcmp(v->codec, "V_AV1")) { snprintf(words, sizeof words, "it holds %s, and Linux games play AV1: `tools/bones video add` makes it", v->codec); why = words; }
  else if (v->head_n >= 4 && a[2] & 0x40) why = "its pictures have more than 8 bits a colour, and Linux games play 8: `tools/bones video add` makes it"; else if (v->head_n >= 4 && !(a[2] & 0x10) && (a[2] & 0x0c) != 0x0c) why = "its pictures are 4:4:4 or 4:2:2, and Linux games play 4:2:0: `tools/bones video add` makes it";
  if (why) { film_why(f, "%s", why); webm_close(m); return NULL; }
  if (list_at < 0 && cues >= 0) { q->at = cues; if (next(q, m->end, &b) > 0 && b.id == 0x1c53bb6b) { list = b; list_at = q->at; } } if (list_at >= 0) { q->at = list_at; read_cues(q, &list, m); }
  // One thread for each film, which is this one: 1080p at 30 pictures a second takes a fifth of a core at most. What asks for pictures larger than 8K by 4K is damaged.
  Dav1dSettings s; dav1d_default_settings(&s); s.n_threads = 1; s.max_frame_delay = 1; s.all_layers = 0; s.strict_std_compliance = 1; s.frame_size_limit = WIDEST * 4352; s.logger.callback = NULL;
  if (dav1d_open(&m->dec, &s) || !start(m)) { film_why(f, "there is no memory left for it"); webm_close(m); return NULL; }
  memset(m->grey, 128, sizeof m->grey); m->v.track = v->number; m->s.track = m->sound.number; go(m, &m->v, 0); go(m, &m->s, 0); m->s.key = 0;
  if (!mute && m->sound.number) { if (sound_open(m) && (m->s.in.f = fopen(name, "rb"))) o->sound = 1; else fprintf(stderr, "[bones] %s plays without its sound: %s\n", name, !strcmp(m->sound.codec, "A_OPUS") ? "it is damaged" : strcmp(m->sound.codec, "A_VORBIS") ? "it is not Opus: `tools/bones video add` makes it" : "it is Vorbis, and Linux games play Opus: `tools/bones video add` makes it"); }
  o->w = v->w; o->h = v->h; o->length = length > 0 && length < 1e15 ? length * (double)m->scale / 1e9 : 0;
  // How wide a picture is meant is given in whole pixels, so one more or less means nothing.
  if (v->w && v->h && v->dw && v->dh && (v->unit == 0 || v->unit == 3)) { double x = (double)v->dw / v->dh * v->h / v->w; if (fabs(x - 1) * v->w > 1.01) o->shape = x; }
  return m; }
static int hand(Webm *m, Dav1dPicture *p) {
  const Dav1dSequenceHeader *q = p->seq_hdr; const int grey = p->p.layout == DAV1D_PIXEL_LAYOUT_I400; if (p->p.bpc != 8 || p->p.w > WIDEST || (!grey && p->p.layout != DAV1D_PIXEL_LAYOUT_I420)) { film_why(m->f, "its pictures are of a kind that Linux games do not play"); return 0; }
  FilmPicture o = { .at = (double)(p->m.timestamp - m->video.delay) / 1e9, .w = p->p.w, .h = p->p.h, .form = FILM_I420, .full = q->color_range, .plane = { p->data[0], grey ? m->grey : p->data[1], grey ? m->grey : p->data[2] }, .pitch = { (int)p->stride[0], grey ? 0 : (int)p->stride[1], grey ? 0 : (int)p->stride[1] } };
  o.colours = q->mtrx == DAV1D_MC_BT709 ? FILM_709 : q->mtrx == DAV1D_MC_BT470BG || q->mtrx == DAV1D_MC_BT601 ? FILM_601 : q->mtrx == DAV1D_MC_BT2020_NCL ? FILM_2020 : FILM_GUESS; film_picture(m->f, &o); return 1; }
static int webm_picture(void *d) {
  Webm *m = d; Block b;
  for (;;) {
    Dav1dPicture p = { 0 }; int r = dav1d_get_picture(m->dec, &p); if (!r) { r = hand(m, &p); dav1d_picture_unref(&p); return r ? FILM_MORE : FILM_BAD; }
    if (r != DAV1D_ERR(EAGAIN)) return FILM_BAD; if (film_left(m->f)) return FILM_MORE;
    if (!m->data.sz) {
      if (m->ended) return FILM_END; r = block(m, &m->v, &b); if (r < 0) return FILM_BAD; if (!r) { m->ended = 1; continue; }
      uint8_t *to = dav1d_data_create(&m->data, (size_t)(b.end - b.at)); if (!to) return FILM_BAD; const int64_t back = m->v.in.at; m->v.in.at = b.at; r = bytes(&m->v.in, to, b.end - b.at); m->v.in.at = back; if (!r) return FILM_BAD; m->data.m.timestamp = b.time; }
    r = dav1d_send_data(m->dec, &m->data); if (r < 0 && r != DAV1D_ERR(EAGAIN)) { if (m->data.sz) dav1d_data_unref(&m->data); return FILM_BAD; } } }
// Several packets may share a block. Their lengths stand before them, in one of three ways.
static int lace(In *q, const Block *b, int64_t *size) {
  if (!b->lace) { size[0] = b->end - b->at; return 1; } int n = byte(q) + 1; if (n < 1) return 0; int64_t sum = 0;
  if (b->lace == 1) for (int i = 0; i < n - 1; i++) { int c; size[i] = 0; do { if ((c = byte(q)) < 0) return 0; size[i] += c; } while (c == 255); sum += size[i]; }
  else if (b->lace == 3) for (int i = 0; i < n - 1; i++) { int k = 0; int64_t x = number(q, 0, &k); if (x < 0) return 0; size[i] = i ? size[i - 1] + x - ((1LL << (7 * k - 1)) - 1) : x; if (size[i] < 0 || size[i] > LONGEST) return 0; sum += size[i]; }
  else { for (int i = 0; i < n; i++) size[i] = (b->end - q->at) / n; return n; }
  size[n - 1] = b->end - q->at - sum; return size[n - 1] < 0 ? 0 : n; }
static int webm_sound(void *d) {
  Webm *m = d; In *q = &m->s.in; Block b;
  for (;;) {
    if (m->lace >= m->laces) { int r = block(m, &m->s, &b); if (r < 1) return r < 0 ? FILM_BAD : FILM_END; const int64_t back = q->at; q->at = b.at; m->lace = 0; m->laces = lace(q, &b, m->laced); m->lace_time = b.time - m->sound.delay; m->lace_cut = b.cut;
      // The packets of a block are read at once, one behind another.
      int64_t all = 0; for (int i = 0; i < m->laces; i++) all += m->laced[i]; if (all > LONGEST || all > b.end - q->at) m->laces = 0; else { if ((size_t)all > m->room) { free(m->packet); m->packet = malloc((size_t)all); m->room = m->packet ? (size_t)all : 0; if (!m->packet) return FILM_BAD; } if (!bytes(q, m->packet, all)) m->laces = 0; }
      q->at = back; if (!m->laces) continue; }
    const uint8_t *from = m->packet; for (int i = 0; i < m->lace; i++) from += m->laced[i]; const int64_t size = m->laced[m->lace++]; if (size < 1) continue;
    // A packet that is damaged is a moment of silence, no more: film.c fills what is missing.
    int n = opus_multistream_decode_float(m->opus, from, (opus_int32)size, m->out, SPAN, 0); if (n < 0) { if (film_left(m->f)) return FILM_MORE; continue; }
    const double at = (double)m->lace_time / 1e9; m->lace_time += n * 1000000000LL / 48000; if (m->lace == m->laces && m->lace_cut > 0) { int64_t k = m->lace_cut * 48 / 1000000; n = k >= n ? 0 : n - (int)k; }
    if (n) film_sound(m->f, at, m->out, n, 48000, m->channels); return FILM_MORE; } }
static int webm_jump(void *d, double at) {
  Webm *m = d; const int64_t t = at > 0 && at < 9e9 ? (int64_t)(at * 1e9 + 500) : 0; if (!start(m) || !go(m, &m->v, t + m->video.delay)) return 0; if (!m->s.in.f) return 1;
  // Opus needs a little before the moment to be right in it. What lies between the place found and there is passed over.
  const int64_t s = t + m->sound.delay - PREROLL; m->lace = m->laces = 0; opus_multistream_decoder_ctl(m->opus, OPUS_RESET_STATE); if (!m->cues && s > 0) { m->s.in.at = m->begin; m->s.cluster = 0; } else go(m, &m->s, s); m->s.key = 0; m->s.wait = s > 0 ? s : INT64_MIN; return 1; }
const FilmWay film_webm = { "webm", webm_open, webm_picture, webm_sound, webm_jump, webm_close };
#endif
