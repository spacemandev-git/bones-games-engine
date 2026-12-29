// What a window shows while the `init` of a game runs: the drawing of engine/rhi/web/loading.js, by the processor into plain pixels. No pipeline, no file. Change both, and tools/test/loading.mjs compares them.
// `cone` and `ink` are all there is to draw with: a line with round ends and a thickness at each, and the colour for all lines since the last one.
#pragma once
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#define WAIT_WIDE 124.f
#define WAIT_HIGH 91.f
// `k`: pixels for a unit. `kept` has the letters and the bone, which never change, `out` the picture: both BGRA, w * h.
typedef struct { int w, h, lo[2], hi[2]; float k; uint8_t *mask, *kept, *out, *to; } Waiting;
static float w_sat(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
static float w_ease(float x) { x = w_sat(x); return x * x * (3 - 2 * x); }
static int w_edge(float v, int most) { return v < 0 ? 0 : v > (float)most ? most : (int)v; }
static void w_cone(Waiting *s, float x, float y, float r, float u, float v, float q) {
  if (r <= 0 && q <= 0) return; const float k = s->k, cx = (float)s->w / 2, cy = 53.5f * k; x = x * k + cx; u = u * k + cx; y = y * k + cy; v = v * k + cy; r *= k; q *= k; float dx = u - x, dy = v - y, d = sqrtf(dx * dx + dy * dy);
  if (d <= fabsf(r - q) + 1e-3f * k) { if (q > r) { x = u; y = v; r = q; } dx = 1; dy = d = 0; q = r; } else { dx /= d; dy /= d; }
  const float lean = d > 0 ? (r - q) / d : 0, tilt = lean / sqrtf(1 - lean * lean), ex = x + dx * d, ey = y + dy * d; const int x0 = w_edge(fminf(x - r, ex - q) - 1, s->w), x1 = w_edge(fmaxf(x + r, ex + q) + 2, s->w), y0 = w_edge(fminf(y - r, ey - q) - 1, s->h), y1 = w_edge(fmaxf(y + r, ey + q) + 2, s->h);
  if (x0 < s->lo[0]) s->lo[0] = x0; if (y0 < s->lo[1]) s->lo[1] = y0; if (x1 > s->hi[0]) s->hi[0] = x1; if (y1 > s->hi[1]) s->hi[1] = y1;
  // How much of a pixel is covered: from its distance to the nearest round of the line. The larger cover stays, so that all lines are one shape.
  for (int j = y0; j < y1; j++) { uint8_t *m = s->mask + (size_t)j * (size_t)s->w; for (int i = x0; i < x1; i++) { if (m[i] == 255) continue; const float a = (float)i + .5f - x, b = (float)j + .5f - y, along = a * dx + b * dy, away = fabsf(b * dx - a * dy); float t = along - away * tilt; t = t < 0 ? 0 : t > d ? d : t;
    const float e = along - t, n = r - lean * t + .5f - sqrtf(e * e + away * away); if (n <= 0) continue; const uint8_t c = n >= 1 ? 255 : (uint8_t)(n * 255 + .5f); if (c > m[i]) m[i] = c; } } }
static void w_dot(Waiting *s, float x, float y, float r) { w_cone(s, x, y, r, x, y, r); }
static void w_clear(Waiting *s) { s->lo[0] = s->w; s->lo[1] = s->h; s->hi[0] = s->hi[1] = 0; }
static void w_ink(Waiting *s, uint32_t rgb) {
  for (int j = s->lo[1]; j < s->hi[1]; j++) for (int i = s->lo[0]; i < s->hi[0]; i++) { uint8_t *m = s->mask + (size_t)j * (size_t)s->w + i, *o = s->to + 4 * ((size_t)j * (size_t)s->w + (size_t)i); const int n = *m; if (!n) continue; *m = 0;
    for (int c = 0; c < 3; c++) { const int to = rgb >> 8 * c & 255; o[c] = (uint8_t)((o[c] * (255 - n) + to * n + 127) / 255); } }
  w_clear(s); }
typedef struct { float x, y; } WaitAt;
static void w_line(Waiting *s, const WaitAt *l, int n, float r, float q) { for (int i = 1; i < n; i++) w_cone(s, l[i - 1].x, l[i - 1].y, r + (q - r) * (float)(i - 1) / (float)(n - 1), l[i].x, l[i].y, r + (q - r) * (float)i / (float)(n - 1)); }
static void w_vee(Waiting *s, float x, float y, float w, float h, float r) { w_line(s, (WaitAt[]){ { x - w, y }, { x, y + h }, { x + w, y } }, 3, r, r); }
enum { W_BONE = 0xfbefdb, W_LINE = 0x2b1019, W_RED = 0xc01c33, W_SHINE = 0xf27b84, W_GROUND = 0x0b0b10 };
// A stroke of a letter: its places, the knob at its beginning and at its end (`WaitKnob`), how far the blood runs along it and from which share of the loading on.
typedef struct { float x, y, r; } WaitKnob; typedef struct { WaitAt l[28]; int n; WaitKnob a, b; float far, from; int cap; } WaitStroke;
static WaitStroke w_letters[13];
static void w_to(WaitStroke *s, float x, float y) { s->l[s->n++] = (WaitAt){ x, y }; }
static void w_bow(WaitStroke *s, float x, float y, float a, float b, float from, float to, int n) { for (int i = 0; i <= n; i++) { const float w = (from + (to - from) * (float)i / (float)n) * 3.14159265f / 180; w_to(s, x + a * cosf(w), y + b * sinf(w)); } }
static void w_write(void) { static int done; if (done++) return; const float T = -47.4f, M = -38, B = -28.6f; const WaitKnob none = { 0, 0, 0 }, flat = { 1.9f, 0, 2.25f }, arm = { 0, 1.4f, 1.8f }, tip = { 1.41f, -.51f, 2 }; WaitStroke *s = w_letters;
#define STROKE(A, Z, FAR, FROM, CAP) s->a = A; s->b = Z; s->far = FAR; s->from = FROM; s->cap = CAP; s++;
#define PLAIN(X, Y, U, V) w_to(s, X, Y); w_to(s, U, V);
  PLAIN(-46, T, -46, B) STROKE(flat, flat, .62f, 0, 1)
  w_to(s, -46, T); w_bow(s, -39, -42.8f, 5.4f, 4.6f, -90, 90, 9); w_to(s, -46, M - .2f); STROKE(none, none, .5f, .04f, 0)
  w_to(s, -46, M - .2f); w_bow(s, -38.4f, -33.4f, 6.2f, 4.8f, -90, 90, 9); w_to(s, -46, B); STROKE(none, none, 0, 0, 0)
  w_bow(s, -17.5f, M, 8.6f, 9.8f, -90, -270, 14); STROKE(none, none, .28f, .2f, 0) w_bow(s, -17.5f, M, 8.6f, 9.8f, -90, 90, 14); STROKE(none, none, .46f, .17f, 0)
  PLAIN(1, T, 1, B) STROKE(flat, flat, .32f, .38f, 1) PLAIN(1, T + .5f, 12.5f, B - .5f) STROKE(none, none, .5f, .36f, 0) PLAIN(12.5f, T, 12.5f, B) STROKE(flat, flat, .44f, .46f, 1)
  PLAIN(24, T, 24, B) STROKE(flat, flat, .5f, .56f, 1) PLAIN(24, T, 33, T) STROKE(none, arm, .5f, .6f, 0) PLAIN(24, M, 31, M) STROKE(none, arm, 0, 0, 0) PLAIN(24, B, 33, B) STROKE(none, arm, 0, 0, 0)
  w_bow(s, 46, -42.8f, 5.4f, 4.7f, -20, -270, 13); w_bow(s, 46, -33.2f, 5.6f, 4.7f, -90, 160, 13); STROKE(tip, tip, .4f, .74f, 0)
#undef STROKE
#undef PLAIN
}
static void w_bar(Waiting *s, float e) { w_cone(s, -48, 15, 6 + e, 48, 15, 6 + e); for (int i = 0; i < 4; i++) w_dot(s, i & 1 ? 48 : -48, i & 2 ? 20.6f : 9.4f, 7.4f + e); }
static void w_knob(Waiting *s, WaitAt at, WaitKnob k, float e) { if (k.r > 0) for (int i = -1; i < 2; i += 2) w_dot(s, at.x + (float)i * k.x, at.y + (float)i * k.y, k.r + e); }
// Makes room for a picture whose word and bone are `wide` pixels. 0 when there is no memory.
static int waiting_open(Waiting *s, float wide) { memset(s, 0, sizeof *s); if (!(wide > 0 && wide < 1e5f)) return 0; s->k = wide / 118; s->w = (int)ceilf(s->k * WAIT_WIDE); s->h = (int)ceilf(s->k * WAIT_HIGH); if (s->w < 1 || s->h < 1 || s->w > 4096 || s->h > 4096) return 0; const size_t n = (size_t)s->w * (size_t)s->h; s->mask = calloc(n, 1); s->kept = malloc(n * 4); s->out = malloc(n * 4); if (!s->mask || !s->kept || !s->out) return 0;
  w_write(); w_clear(s); s->to = s->kept; for (size_t i = 0; i < n; i++) { s->kept[4 * i] = W_GROUND & 255; s->kept[4 * i + 1] = W_GROUND >> 8 & 255; s->kept[4 * i + 2] = W_GROUND >> 16; s->kept[4 * i + 3] = 255; }
  for (int p = 0; p < 2; p++) { const float e = p ? 0 : 1.1f; for (int i = 0; i < 13; i++) { const WaitStroke *l = &w_letters[i]; w_line(s, l->l, l->n, 1.75f + e, 1.75f + e); w_knob(s, l->l[0], l->a, e); w_knob(s, l->l[l->n - 1], l->b, e); } w_ink(s, p ? W_BONE : W_LINE); }
  w_bar(s, 1.5f); w_ink(s, W_LINE); w_bar(s, 0); w_ink(s, W_BONE); w_cone(s, -34, 18.6f, 1.2f, 34, 18.6f, 1.2f); w_ink(s, 0xe6d2b8); s->to = s->out; return 1; }
static void waiting_close(Waiting *s) { free(s->mask); free(s->kept); free(s->out); memset(s, 0, sizeof *s); }
// A drop that swells at (x, y), lets go, falls and goes plop: `a` from 0 to 1.
static void w_drip(Waiting *s, float x, float y, float a, float far) {
  if (a < .6f) { const float e = w_ease(a / .6f); w_cone(s, x, y - 1.5f, 1.7f, x, y + 2 * e, 2.3f * e); return; } const float g = (a - .6f) / .22f, f = g * g, b = (a - .82f) / .18f, z = y + 2 + far; if (f < 1) { w_cone(s, x, y - 2.6f + f * far, .4f, x, y + 2 + f * far, 2.3f); return; }
  const float q = 1.27f * (1 - b), w = (7 * b + 2.4f) * (1 - b); if (q < .25f) return; w_cone(s, x - w, z, q * 1.3f, x + w, z, q * 1.3f); w_dot(s, x - (3 + 6 * b), z - sinf(b * 3.1f) * 6, q); w_dot(s, x + .8f * (3 + 6 * b), z - sinf(b * 3.1f) * 4.8f, q); }
// The figure, `q` tall, with its outline `e`.
static void w_body(Waiting *s, float x, float y, float q, float lean, float e) { const float r = 9.6f / sqrtf(q) + e; w_cone(s, x - .8f, y + 1.6f, r, x + .8f, y + 1.6f, r); w_cone(s, x, y, 8.9f + e, x + lean, y - 12.6f * q, 1.1f + e); }
// t: seconds, p: the share shown, v: how fast it grows, idle: seconds since it last grew.
static void waiting_paint(Waiting *s, float t, float p, float v, float idle) { const float L = 48, at = 2 * L * p - L; memcpy(s->out, s->kept, (size_t)s->w * (size_t)s->h * 4);
  for (int i = 0; i < 13; i++) { const WaitStroke *l = &w_letters[i]; const float h = l->far > 0 ? w_sat((p - l->from) / .26f) : 0; if (h <= 0) continue; if (l->cap) { const float e = w_ease(h * 3); w_dot(s, l->l[0].x - 1.9f * e, l->l[0].y, 2.3f * e); w_dot(s, l->l[0].x + 1.9f * e, l->l[0].y, 2.3f * e); }
    const float n = l->far * h * (float)(l->n - 1), e = w_ease(h * 8); int j = (int)n; if (j > l->n - 2) j = l->n - 2; const float f = n - (float)j; WaitAt way[29]; memcpy(way, l->l, sizeof(WaitAt) * (size_t)(j + 1)); const WaitAt end = { l->l[j].x + (l->l[j + 1].x - l->l[j].x) * f, l->l[j].y + (l->l[j + 1].y - l->l[j].y) * f }; way[j + 1] = end; w_line(s, way, j + 2, 1.8f * e, e); w_dot(s, end.x, end.y, 1.35f * e); }
  w_dot(s, -L, 9.4f, 7.6f); if (at > -40) w_cone(s, -L, 12.6f, 3.8f, fminf(at, L - 3), 12.6f, 3.8f); if (p > .93f) w_cone(s, L - 3, 12.6f, 3.8f, L, 9.4f, 7.6f * w_ease((p - .93f) * 14));
  static const float drips[9][2] = { { -46, 13 }, { -35, 7 }, { -27, 12 }, { -16, 5 }, { -7, 10.5f }, { 3, 6 }, { 12, 12 }, { 23, 5 }, { 32, 9 } };
  for (int i = 0; i < 9; i++) { const float x = drips[i][0], h = drips[i][1], e = w_ease((at - x) / 26); if (e > 0) w_cone(s, x, 13, 3 * e, x, 13 + h * e + .5f * sinf(t * 2 + (float)i * 2), 1.7f + .5f * e); if (h > 11 && at > x + 26) w_drip(s, x, 14 + h, fmodf(t / 3.1f + (float)i * .185f, 1), 17 - h); }
  w_ink(s, W_RED); w_cone(s, -L - 3, 5.6f, 1.1f, -L, 4.4f, 1.1f); w_ink(s, W_SHINE);
  const int there = p > .985f; const float x = at, step = w_sat(v * 5), near = w_sat((fabsf(x) - 34) / 8), hop = fabsf(sinf(p * 34)) * step, doze = there ? 0 : w_ease((idle - 1.6f) * 1.2f), q = 1 + .1f * hop - .05f * step + sinf(t * (doze > 0 ? 1.7f : 2.6f)) * .0175f - doze * .06f;
  const float g = (fabsf(x) - L) / 8.4f, d = 1 - g * g, y = fminf(9.2f, d > 0 ? 9.6f - 8 * sqrtf(d) : 9) - 9.6f * q + 1.6f - hop * 6 * (1 - near), a = x + step, lean = doze * 2 - step * 2.4f;
  w_body(s, x, y, q, lean, 1.5f); w_ink(s, W_LINE); w_body(s, x, y, q, lean, 0); w_ink(s, 0xd3263d); w_cone(s, x - 5.4f, y - 3, 1.5f, x - 3.6f, y - 6, 1); w_ink(s, W_SHINE);
  const float b = fmodf(t, 3.7f), o = fminf(b < .16f ? fabsf(b / .08f - 1) : 1, 1 - doze), eyes[2] = { -3.4f, 4.6f };
  for (int i = 0; i < 2; i++) { const float e = eyes[i]; if (there) w_vee(s, x + e, y + .8f, 1.8f, -2, .85f); else if (o < .3f) w_vee(s, x + e, y + .2f, 1.9f, 1, .75f); else w_cone(s, a + e, y - .9f * o, .7f + 1.2f * o, a + e, y + .9f * o, .7f + 1.2f * o); }
  w_vee(s, a + .6f, y + 4, 1.5f, .9f, .7f); w_ink(s, W_LINE); if (o > .5f && !there) for (int i = 0; i < 2; i++) w_dot(s, a + eyes[i] + .5f, y - 1.2f, .7f); w_ink(s, 0xffffff); w_dot(s, x - 6.6f, y + 3, 1.3f); w_dot(s, x + 7.8f, y + 3, 1.3f); w_ink(s, 0xf0808a);
  if (doze > .5f) for (int i = 0; i < 2; i++) { const float f = fmodf(t * .45f + (float)i * .5f, 1), z = 1.1f + 1.2f * f, u = x + (x > 25 ? -1 : 1) * (12 + f * 9), w = y - 4 - f * 7, r = .75f * sinf(f * 3.14159265f); w_line(s, (WaitAt[]){ { u - z, w - z }, { u + z, w - z }, { u - z, w + z }, { u + z, w + z } }, 4, r, r); }
  w_ink(s, W_BONE); }
// The share that is shown follows the one that is done, comes in over a fifth of a second and never goes back. `now` in seconds.
typedef struct { float t, shown, v, idle; double last; } WaitClock;
static void waiting_step(Waiting *s, WaitClock *c, double now, float done) { const float real = c->last > 0 ? (float)(now - c->last) : 0, dt = fminf(real, .15f), was = c->shown; c->last = now; c->t += dt; if (done > c->shown) c->shown += (done - c->shown) * (1 - expf(-dt * 5));
  c->v += ((dt > 0 ? (c->shown - was) / dt : 0) - c->v) * fminf(1, dt * 8); c->idle = c->v > .004f ? 0 : c->idle + real; waiting_paint(s, c->t, c->shown, c->v, c->idle); if (c->t >= .2f) return;
  const int a = (int)(256 * w_ease(c->t / .2f)); for (size_t i = 0, n = (size_t)s->w * (size_t)s->h * 4; i < n; i += 4) for (int j = 0; j < 3; j++) { const int g = W_GROUND >> 8 * j & 255; s->out[i + (size_t)j] = (uint8_t)(g + ((s->out[i + (size_t)j] - g) * a >> 8)); } }
// A picture of the game's own (RGBA) made smaller to w * h, on the ground of the window.
static void waiting_own(uint8_t *out, int w, int h, const uint8_t *in, int iw, int ih) { for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { const int x0 = (int)((int64_t)x * iw / w), y0 = (int)((int64_t)y * ih / h); int x1 = (int)((int64_t)(x + 1) * iw / w), y1 = (int)((int64_t)(y + 1) * ih / h); if (x1 <= x0) x1 = x0 + 1; if (y1 <= y0) y1 = y0 + 1;
    uint64_t sum[4] = { 0 }, n = (uint64_t)(x1 - x0) * (uint64_t)(y1 - y0); for (int j = y0; j < y1; j++) for (int i = x0; i < x1; i++) { const uint8_t *p = in + 4 * ((size_t)j * (size_t)iw + (size_t)i); for (int c = 0; c < 3; c++) sum[c] += (uint64_t)p[c] * p[3]; sum[3] += p[3]; }
    uint8_t *o = out + 4 * ((size_t)y * (size_t)w + (size_t)x); for (int c = 0; c < 3; c++) o[2 - c] = (uint8_t)((sum[c] + (uint64_t)(W_GROUND >> (16 - 8 * c) & 255) * (255 * n - sum[3])) / (255 * n)); o[3] = 255; } }
