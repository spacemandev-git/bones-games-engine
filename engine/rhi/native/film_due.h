// When the first sample of an .mp4 is due, for ways whose system gets that wrong.
// Systems do not agree on what the edit list of an .mp4 does to its times: Media Foundation adds what it should take away, and pictures and sound of nearly every film made with ffmpeg come late, each by another amount.
// This reads from the file when the first sample of its film or of its sound is due, often before 0. The difference to what the system says of that sample is what to take from all its times. NAN: there is nothing to put right.
// `read` fetches `n` bytes from place `at` of the file, 1 when it could.
#pragma once
#include <math.h>
#include <stdint.h>
typedef struct { int (*read)(void *from, int64_t at, void *to, int n); void *from; } FilmFile;
typedef struct { double all, own, empty, from, late; int64_t samples; uint32_t kind; int listed; } Track;
static uint32_t u32(const uint8_t *b) { return (uint32_t)b[0] << 24 | (uint32_t)b[1] << 16 | (uint32_t)b[2] << 8 | b[3]; }
static double u64(const uint8_t *b) { return u32(b) * 4294967296. + u32(b + 4); }
#define BOX(a, b, c, d) ((uint32_t)a << 24 | b << 16 | c << 8 | d)
static double boxes(const FilmFile *f, int64_t at, int64_t end, Track *t, uint32_t kind, int deep) {
  for (int many = 0; at + 8 <= end && many < 4096; many++) {
    uint8_t b[48] = { 0 }; if (!f->read(f->from, at, b, 8)) break; int64_t size = u32(b), head = 8; const uint32_t name = u32(b + 4); if (size == 1) { if (!f->read(f->from, at + 8, b, 8)) break; size = (int64_t)u64(b); head = 16; } else if (!size) size = end - at;
    if (size < head || size > end - at) break; const int64_t in = at + head, left = size - head; at += size; const int n = left > 48 ? 48 : (int)left;
    if (name == BOX('m', 'o', 'o', 'v') || name == BOX('t', 'r', 'a', 'k') || name == BOX('e', 'd', 't', 's') || name == BOX('m', 'd', 'i', 'a') || name == BOX('m', 'i', 'n', 'f') || name == BOX('s', 't', 'b', 'l')) {
      const int track = name == BOX('t', 'r', 'a', 'k'); if (track) *t = (Track){ .all = t->all }; if (deep < 8) { double x = boxes(f, in, in + left, t, kind, deep + 1); if (!isnan(x)) return x; }
      if (track && t->kind == kind) return t->listed && t->samples > 0 && t->own > 0 ? (t->late - t->from) / t->own + (t->all > 0 ? t->empty / t->all : 0) : INFINITY;
      if (name == BOX('m', 'o', 'o', 'v')) return INFINITY; continue; }
    const int wanted = name == BOX('m', 'v', 'h', 'd') || name == BOX('m', 'd', 'h', 'd') || name == BOX('h', 'd', 'l', 'r') || name == BOX('e', 'l', 's', 't') || name == BOX('c', 't', 't', 's') || name == BOX('s', 't', 't', 's'); if (!wanted || n < 16 || !f->read(f->from, in, b, n)) continue;
    const int wide = b[0] == 1; const double scale = wide ? u32(b + 20) : u32(b + 12);
    if (name == BOX('m', 'v', 'h', 'd')) t->all = scale; else if (name == BOX('m', 'd', 'h', 'd')) t->own = scale; else if (name == BOX('h', 'd', 'l', 'r')) t->kind = t->kind ? t->kind : u32(b + 8); else if (name == BOX('s', 't', 't', 's')) t->samples = u32(b + 4) ? u32(b + 8) : 0; else if (name == BOX('c', 't', 't', 's')) t->late = u32(b + 4) ? (int32_t)u32(b + 12) : 0;
    else for (uint32_t i = 0, step = wide ? 20 : 12; i < u32(b + 4) && 8 + (i + 1) * step <= (uint32_t)n; i++) { const uint8_t *e = b + 8 + i * step; const int none = u32(wide ? e + 8 : e + 4) == 0xffffffffu; if (none) t->empty += wide ? u64(e) : u32(e); else { t->from = wide ? u64(e + 8) : u32(e + 4); t->listed = 1; break; } } }
  return NAN; }
static double film_due(const FilmFile *f, int sound) { Track t = { 0 }; const double x = boxes(f, 0, INT64_MAX, &t, sound ? BOX('s', 'o', 'u', 'n') : BOX('v', 'i', 'd', 'e'), 0); return isfinite(x) ? x : NAN; }
