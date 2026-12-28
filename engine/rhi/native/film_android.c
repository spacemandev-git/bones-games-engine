// Films on Android, with what the system reads (AMediaExtractor) and decodes (AMediaCodec): .mp4 with H.264 and AAC and .webm with VP8 or VP9 on every phone. See film.h. tools/android-cc.sh compiles it.
#if defined(__ANDROID__)
#include <SDL3/SDL_iostream.h>
#include <media/NdkMediaCodec.h>
#include <media/NdkMediaDataSource.h>
#include <media/NdkMediaExtractor.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "film.h"
#pragma clang attribute push(__attribute__((minsize)), apply_to = function)
#include "film_due.h"

// The file, which lies inside the package of the app: SDL reads there as anywhere else. The system asks from threads of its own.
// It reads ahead, and beyond the end wants a 0: after the -1 of its own documents it throws away the whole last piece, and with it the last pictures, or a table of contents that stands at the end.
typedef struct { SDL_IOStream *io; int64_t size; pthread_mutex_t k; } File;
static ssize_t read_at(void *d, off64_t at, void *to, size_t n) { File *f = d; if (at < 0) return -1; if (!n || at >= f->size) return 0; pthread_mutex_lock(&f->k); size_t got = SDL_SeekIO(f->io, at, SDL_IO_SEEK_SET) == at ? SDL_ReadIO(f->io, to, n) : 0; pthread_mutex_unlock(&f->k); return got ? (ssize_t)got : -1; }
static ssize_t size_of(void *d) { return (ssize_t)((File *)d)->size; }
static void closed(void *d) { (void)d; }
static int fetch(void *d, int64_t at, void *to, int n) { char *o = to; while (n > 0) { ssize_t k = read_at(d, at, o, (size_t)n); if (k <= 0) return 0; at += k; o += k; n -= (int)k; } return 1; }

// One stream with a reader of its own, so that pictures and sound can go at their own pace.
typedef struct { AMediaDataSource *from; AMediaExtractor *x; AMediaCodec *c; double late; int fed, over; } Stream;
typedef struct { uint32_t at; int32_t step, line; uint32_t across, down; } Plane; // where a plane begins, and how many bytes on the next value and the next line are
typedef struct { Film *f; File file; Stream s[2]; int w, h, pitch, tall, left, top, form, colours, full, told, seen; Plane plane[3]; uint8_t *uv; size_t uv_cap; int rate, channels, floats; float *room; size_t cap; } Droid;

#define EARLY 1000000 // microseconds that all times inside a decoder are later, so that none is below 0
static int32_t number(AMediaFormat *m, const char *k, int32_t other) { int32_t v; return AMediaFormat_getInt32(m, k, &v) ? v : other; }
static void stream_close(Stream *s) { if (s->c) { AMediaCodec_stop(s->c); AMediaCodec_delete(s->c); } if (s->x) AMediaExtractor_delete(s->x); if (s->from) AMediaDataSource_delete(s->from); memset(s, 0, sizeof *s); }
static void film_close(void *d) { Droid *m = d; stream_close(&m->s[0]); stream_close(&m->s[1]); if (m->file.io) SDL_CloseIO(m->file.io); pthread_mutex_destroy(&m->file.k); free(m->room); free(m->uv); free(m); }
// What decoded pictures are like. We ask for any order of 4:2:0, and the system then says in `image-data` where each plane lies (`MediaImage2` in Android's own sources: kind, planes, width, height, bits, bits stored, then the planes).
// Where that is missing, the number of the form and the lengths have to do. Phones agree on little there: some leave out how many lines a plane has, some how long a line is.
static void shape(Droid *m, AMediaFormat *o) {
  m->w = number(o, "width", m->w); m->h = number(o, "height", m->h); m->pitch = number(o, "stride", m->w); m->tall = number(o, "slice-height", m->h); m->left = m->top = 0; const int form = number(o, "color-format", 21); m->form = form == 19 ? FILM_I420 : form == 54 ? FILM_P010 : FILM_NV12;
  if (m->pitch < m->w << (form == 54)) m->pitch = m->w << (form == 54); if (m->tall < m->h) m->tall = m->h;
  int32_t l, t, r, b; if ((AMediaFormat_getRect(o, "crop", &l, &t, &r, &b) || (AMediaFormat_getInt32(o, "crop-left", &l) && AMediaFormat_getInt32(o, "crop-top", &t) && AMediaFormat_getInt32(o, "crop-right", &r) && AMediaFormat_getInt32(o, "crop-bottom", &b))) && l >= 0 && t >= 0 && r >= l && b >= t && r < m->pitch && b < m->tall) { m->left = l & ~1; m->top = t & ~1; m->w = r - l + 1; m->h = b - t + 1; }
  const int c = number(o, "color-standard", 0); m->colours = c == 1 ? FILM_709 : c == 2 || c == 4 ? FILM_601 : c == 6 ? FILM_2020 : FILM_GUESS; m->full = number(o, "color-range", 0) == 1;
  void *b_ = NULL; size_t n = 0; uint32_t is[6]; m->told = 0; if (AMediaFormat_getBuffer(o, "image-data", &b_, &n) && b_ && n >= sizeof is + sizeof m->plane) { memcpy(is, b_, sizeof is); memcpy(m->plane, (uint8_t *)b_ + sizeof is, sizeof m->plane); const Plane *p = m->plane; const int deep = is[5] == 16;
    m->told = is[0] == 1 && is[1] == 3 && (is[5] == 8 || deep) && p[0].step == 1 << deep && p[1].step == p[2].step && p[1].line == p[2].line && (p[1].step == 1 << deep || p[1].step == 2 << deep) && p[1].across == 2 && p[1].down == 2 && p[0].line > 0 && p[1].line > 0;
    if (m->told) m->form = p[1].step == 1 << deep ? deep ? FILM_I420_10 : FILM_I420 : deep ? FILM_P010 : FILM_NV12; } }
// The picture in a piece of `n` bytes, by what the system said of its planes. 0: it does not fit.
static int by_planes(Droid *m, const uint8_t *p, size_t n, FilmPicture *q) {
  const Plane *k = m->plane; const int two = k[1].step > k[0].step, w = (m->w + 1) / 2, h = (m->h + 1) / 2; const uint8_t *at[3];
  for (int i = 0; i < 3; i++) { const size_t x = (size_t)(i ? m->left / 2 : m->left) * (size_t)k[i].step, y = (size_t)(i ? m->top / 2 : m->top), from = k[i].at + y * (size_t)k[i].line + x; if (from + (size_t)((i ? h : m->h) - 1) * (size_t)k[i].line + (size_t)((i ? w : m->w) - 1) * (size_t)k[i].step + (size_t)k[0].step > n) return 0; at[i] = p + from; q->pitch[i] = k[i].line; }
  q->plane[0] = at[0]; q->plane[1] = at[1]; q->plane[2] = at[2]; if (!two || at[2] == at[1] + k[0].step) return 1;
  // V before U: turned round here.
  const size_t line = (size_t)w * (size_t)k[1].step, all = line * (size_t)h; if (m->uv_cap < all) { free(m->uv); m->uv = malloc(all); m->uv_cap = m->uv ? all : 0; } if (!m->uv) return 0; const int b = k[0].step;
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { uint8_t *o = m->uv + (size_t)y * line + (size_t)(x * 2 * b); memcpy(o, at[1] + y * k[1].line + x * k[1].step, (size_t)b); memcpy(o + b, at[2] + y * k[2].line + x * k[2].step, (size_t)b); }
  q->plane[1] = m->uv; q->pitch[1] = (int)line; return 1; }
static void noise(Droid *m, AMediaFormat *o) { m->rate = number(o, "sample-rate", m->rate); m->channels = number(o, "channel-count", m->channels); m->floats = number(o, "pcm-encoding", 2) == 4; }
// Opens the first stream of a kind, "video/" or "audio/". 0: there is none, or nothing decodes it; `what` then says which it was.
static int stream_open(Droid *m, int i, FilmFacts *is, char *what, size_t cap) {
  Stream *s = &m->s[i]; *what = 0; if (!(s->from = AMediaDataSource_new())) return 0; AMediaDataSource_setUserdata(s->from, &m->file); AMediaDataSource_setReadAt(s->from, read_at); AMediaDataSource_setGetSize(s->from, size_of); AMediaDataSource_setClose(s->from, closed);
  if (!(s->x = AMediaExtractor_new()) || AMediaExtractor_setDataSourceCustom(s->x, s->from) != AMEDIA_OK) { snprintf(what, cap, "?"); return 0; }
  for (size_t k = 0, n = AMediaExtractor_getTrackCount(s->x); k < n; k++) {
    AMediaFormat *t = AMediaExtractor_getTrackFormat(s->x, k); const char *mime = NULL; if (!t) continue; if (!AMediaFormat_getString(t, "mime", &mime) || strncmp(mime, i ? "audio/" : "video/", 6)) { AMediaFormat_delete(t); continue; }
    snprintf(what, cap, "%s", mime); int64_t us = 0; if (!i) { is->w = m->w = number(t, "width", 0); is->h = m->h = number(t, "height", 0); is->turn = number(t, "rotation-degrees", 0) / 90 & 3; const int a = number(t, "sar-width", 1), b = number(t, "sar-height", 1); if (a > 0 && b > 0) is->shape = (double)a / b; if (AMediaFormat_getInt64(t, "durationUs", &us)) is->length = (double)us / 1e6; AMediaFormat_setInt32(t, "color-format", 0x7f420888); } // any order of 4:2:0
    AMediaExtractor_selectTrack(s->x, k); const double due = film_due(&(FilmFile){ fetch, &m->file }, i); const int64_t first = AMediaExtractor_getSampleTime(s->x);
    // Times count from the first sample as the file means it, also for the silence that AAC begins with: so nobody else may cut that off.
    if (!isnan(due) && first >= 0) { const double late = (double)first / 1e6 - due; if (late > -5 && late < 5) s->late = late; if (i) { AMediaFormat_setInt32(t, "encoder-delay", 0); AMediaFormat_setInt32(t, "encoder-padding", 0); } }
    if (i) noise(m, t); s->c = AMediaCodec_createDecoderByType(mime); int ok = s->c && AMediaCodec_configure(s->c, t, NULL, NULL, 0) == AMEDIA_OK && AMediaCodec_start(s->c) == AMEDIA_OK; AMediaFormat_delete(t); if (!ok && s->c) { AMediaCodec_delete(s->c); s->c = NULL; } return ok; }
  return 0; }
static void *film_open(Film *f, const char *file, int mute, FilmFacts *is) {
  Droid *m = calloc(1, sizeof *m); if (!m) return NULL; m->f = f; pthread_mutex_init(&m->file.k, NULL); if (!(m->file.io = SDL_IOFromFile(file, "rb"))) { film_why(f, "it is not there"); film_close(m); return NULL; } m->file.size = SDL_GetIOSize(m->file.io);
  char what[64]; if (!stream_open(m, 0, is, what, sizeof what)) { if (*what == '?') film_why(f, "Android does not know this kind of file, or it is damaged"); else if (*what) film_why(f, "this phone has no decoder for its pictures (%s)", what); else film_why(f, "there is no film in it"); film_close(m); return NULL; }
  if (!mute) { is->sound = stream_open(m, 1, is, what, sizeof what); if (!is->sound) stream_close(&m->s[1]); }
  return m; }

// Decodes on until a piece of a stream is there: its number, or less than 0 for FILM_END (-1) and FILM_BAD (-2).
static ssize_t next(Droid *m, int i, AMediaCodecBufferInfo *o) {
  Stream *s = &m->s[i]; if (s->over) return -1;
  for (int idle = 0; idle < 500 && !film_left(m->f); idle++) { // five seconds without anything: it hangs
    while (!s->fed) { ssize_t k = AMediaCodec_dequeueInputBuffer(s->c, 0); if (k < 0) break; size_t cap; uint8_t *p = AMediaCodec_getInputBuffer(s->c, (size_t)k, &cap); ssize_t n = p ? AMediaExtractor_readSampleData(s->x, p, cap) : -1; const int64_t t = AMediaExtractor_getSampleTime(s->x) + EARLY; // AAC begins before 0, so a time below 0 is not the end
      if (n < 0) { s->fed = 1; n = 0; } if (AMediaCodec_queueInputBuffer(s->c, (size_t)k, 0, (size_t)n, s->fed ? 0 : (uint64_t)t, s->fed ? AMEDIACODEC_BUFFER_FLAG_END_OF_STREAM : 0) != AMEDIA_OK) return -2; if (!s->fed) AMediaExtractor_advance(s->x); }
    ssize_t k = AMediaCodec_dequeueOutputBuffer(s->c, o, 10000);
    if (k == AMEDIACODEC_INFO_OUTPUT_FORMAT_CHANGED) { AMediaFormat *t = AMediaCodec_getOutputFormat(s->c); if (t) { if (i) noise(m, t); else shape(m, t); AMediaFormat_delete(t); } idle = 0; continue; }
    if (k == AMEDIACODEC_INFO_TRY_AGAIN_LATER || k == AMEDIACODEC_INFO_OUTPUT_BUFFERS_CHANGED) continue; if (k < 0) return -2; if (o->flags & AMEDIACODEC_BUFFER_FLAG_END_OF_STREAM) s->over = 1;
    if (o->size > 0) return k; AMediaCodec_releaseOutputBuffer(s->c, (size_t)k, false); if (s->over) return -1; idle = 0; }
  return film_left(m->f) ? -1 : -2; }
static int film_next_picture(void *d) {
  Droid *m = d; AMediaCodecBufferInfo o; ssize_t k = next(m, 0, &o); if (k < 0) { if (k == -2 && !m->seen) film_why(m->f, "it is damaged, or it is of a kind that this phone's decoder does not know, such as 10 bits a colour"); return k == -1 ? FILM_END : FILM_BAD; } m->seen = 1; size_t cap; const uint8_t *p = AMediaCodec_getOutputBuffer(m->s[0].c, (size_t)k, &cap); int r = FILM_BAD;
  if (p && m->told) { FilmPicture q = { .at = (double)(o.presentationTimeUs - EARLY) / 1e6 - m->s[0].late, .w = m->w, .h = m->h, .form = m->form, .colours = m->colours, .full = m->full }; if (by_planes(m, p + o.offset, (size_t)o.size, &q)) { film_picture(m->f, &q); r = FILM_MORE; } else film_why(m->f, "this phone hands over less than a picture: %d x %d, %d bytes", m->w, m->h, (int)o.size); }
  else if (p) { p += o.offset; const int deep = m->form == FILM_P010, i420 = m->form == FILM_I420; int tall = m->tall; const size_t n = (size_t)o.size; while (tall > m->top + m->h && (size_t)m->pitch * (size_t)tall * 3 / 2 > n) tall--; // more lines are said than there are
    const size_t half = (size_t)m->pitch / 2, lines = (size_t)(tall + 1) / 2, y = (size_t)m->pitch * (size_t)tall, last = i420 ? y + half * (lines + (size_t)(m->top + m->h) / 2) : y + (size_t)m->pitch * ((size_t)(m->top + m->h) / 2);
    if (last <= n) { FilmPicture q = { .at = (double)(o.presentationTimeUs - EARLY) / 1e6 - m->s[0].late, .w = m->w, .h = m->h, .form = m->form, .colours = m->colours, .full = m->full }; const size_t up = (size_t)m->top / 2; q.plane[0] = p + (size_t)m->top * (size_t)m->pitch + ((size_t)m->left << deep); q.pitch[0] = m->pitch;
      if (i420) { q.plane[1] = p + y + up * half + m->left / 2; q.plane[2] = q.plane[1] + half * lines; q.pitch[1] = q.pitch[2] = (int)half; } else { q.plane[1] = p + y + up * (size_t)m->pitch + ((size_t)m->left << deep); q.pitch[1] = m->pitch; }
      film_picture(m->f, &q); r = FILM_MORE; } else film_why(m->f, "this phone hands over pictures of a form nobody knows: %d x %d, line %d, lines %d, bytes %d", m->w, m->h, m->pitch, m->tall, (int)n); }
  AMediaCodec_releaseOutputBuffer(m->s[0].c, (size_t)k, false); return r; }
static int film_next_sound(void *d) {
  Droid *m = d; AMediaCodecBufferInfo o; ssize_t k = next(m, 1, &o); if (k < 0) return k == -1 ? FILM_END : FILM_BAD; size_t cap; const uint8_t *p = AMediaCodec_getOutputBuffer(m->s[1].c, (size_t)k, &cap); int r = FILM_BAD;
  if (p && m->rate > 0 && m->channels > 0) { p += o.offset; const double at = (double)(o.presentationTimeUs - EARLY) / 1e6 - m->s[1].late; const size_t n = (size_t)o.size / (m->floats ? 4 : 2); r = FILM_MORE;
    if (m->floats) film_sound(m->f, at, (const float *)p, (int)n / m->channels, m->rate, m->channels); else { if (m->cap < n) { free(m->room); m->room = malloc(n * 4); m->cap = m->room ? n : 0; } if (m->cap >= n) { for (size_t i = 0; i < n; i++) m->room[i] = (float)((const int16_t *)p)[i] / 32768; film_sound(m->f, at, m->room, (int)n / m->channels, m->rate, m->channels); } } }
  AMediaCodec_releaseOutputBuffer(m->s[1].c, (size_t)k, false); return r; }
static int film_jump(void *d, double at) {
  Droid *m = d; int ok = 1; for (int i = 0; i < 2; i++) { Stream *s = &m->s[i]; if (!s->c) continue; const double t = at + s->late; const int r = AMediaExtractor_seekTo(s->x, t > 0 ? (int64_t)(t * 1e6) : 0, AMEDIAEXTRACTOR_SEEK_PREVIOUS_SYNC) == AMEDIA_OK && AMediaCodec_flush(s->c) == AMEDIA_OK; s->fed = s->over = 0; if (!i) ok = r; } return ok; }
const FilmWay film_android = { "MediaCodec", film_open, film_next_picture, film_next_sound, film_jump, film_close };
#pragma clang attribute pop
#endif
