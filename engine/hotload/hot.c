// Loads $BONES_HOT/N.dylib, where N stands in $BONES_HOT/now, and swaps when N changes. Images are never unloaded:
// the state may still point at their constants.
#include <dlfcn.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#ifdef __APPLE__
#define EXT "dylib"
#else
#define EXT "so"
#endif
extern int bones_quit;
enum { START, FRAME, KEEP, RESTORE };
// A game has either `bones_dev(what, game)`, or the two exports of every web build.
typedef struct { uint64_t (*dev)(uint32_t, uint64_t); uint64_t (*start)(void); void (*frame)(uint64_t); char layout[256]; } Image;
static const char *dir;
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
static size_t text(const char *name, char *o, size_t cap) { char p[1200]; snprintf(p, sizeof p, "%s/%s", dir, name); FILE *f = fopen(p, "rb"); size_t n = f ? fread(o, 1, cap - 1, f) : 0; if (f) fclose(f); o[n] = 0; return n; }
static void *sym(int n, const char *part, const char *name) { char p[1200]; snprintf(p, sizeof p, "%s/%d%s." EXT, dir, n, part); void *l = dlopen(p, RTLD_NOW | RTLD_LOCAL); if (!l) { fprintf(stderr, "hot: %s\n", dlerror()); return NULL; } return dlsym(l, name); }
static int load(int n, Image *i) {
  char f[64]; snprintf(f, sizeof f, "%d.layout", n); text(f, i->layout, sizeof i->layout); snprintf(f, sizeof f, "%d.parts", n); char two[4]; memset(i, 0, offsetof(Image, layout));
  if (text(f, two, sizeof two)) { i->start = sym(n, "-start", "bones_start"); i->frame = sym(n, "", "bones_frame"); return i->start && i->frame; }
  i->dev = sym(n, "", "bones_dev"); return i->dev != NULL; }
static uint64_t call(Image *i, uint32_t what, uint64_t game) { if (i->dev) return i->dev(what, game); if (what == START) return i->start(); if (what == FRAME) i->frame(game); return 0; }

int32_t bones_hot_run(void) {
  dir = getenv("BONES_HOT"); if (!dir) { fprintf(stderr, "hot: start me with tools/dev.sh GAME\n"); return 2; }
  char t[32]; Image cur, next; text("now", t, sizeof t); int n = atoi(t); if (!load(n, &cur)) return 2;
  const char *lim = getenv("BONES_FRAMES"); long frames = 0, limit = lim ? atol(lim) : 0;
  uint64_t game = call(&cur, START, 0); if (bones_quit) return 0; fprintf(stderr, "hot: the game has started\n"); if (getenv("BONES_HOT_RESTORE")) { call(&cur, RESTORE, game); fprintf(stderr, cur.dev ? "hot: back where it was\n" : "hot: started over; its state was lost\n"); }
  while (!bones_quit && (!limit || frames < limit)) {
    call(&cur, FRAME, game); frames++;
    if (cur.dev && frames % 120 == 0) call(&cur, KEEP, game); // for tools/dev.sh, should the game trap
    text("now", t, sizeof t); int m = atoi(t); if (m == n || !m) continue;
    double t0 = now(); n = m; if (!load(n, &next)) continue;
    const char *how = "state kept";
    if (strcmp(cur.layout, next.layout)) { // the state's own struct changed: carry it over by field names, or start again
      if (cur.dev && next.dev) { call(&cur, KEEP, game); game = call(&next, START, 0); call(&next, RESTORE, game); how = "types changed, state carried over by name"; }
      else { game = call(&next, START, 0); how = "types changed, started over"; } }
    cur = next; fprintf(stderr, "hot: version %d in %.0f ms, %s\n", n, (now() - t0) * 1e3, how); }
  return 0; }
