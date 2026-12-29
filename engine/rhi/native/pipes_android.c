// What the driver of a phone has compiled for a game stays between two starts of the app. A Mac, an iPhone and the drivers of a PC keep that by themselves; on Android each start compiled every pipeline anew.
// Vulkan hands it out as one lump of bytes (VkPipelineCache) and takes it back. wgpu-native 29.0.1.1 has no word for that, but it looks for Vulkan with `dlsym`, so tools/android-cc.sh puts this file between
// (`--wrap=dlsym`): every pipeline goes to the driver with our cache. Once wgpu-native can name a cache, this file goes.
// The lump lies in the app's own `code_cache`, which Android empties with every update of the app and of the system. The driver itself refuses one that another driver or card made; the sum in front tells one that was cut short.
#if defined(__ANDROID__) || defined(BONES_PIPES)
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>
#define MOST (64u << 20) // more than this is old stuff of many programs: it begins anew
typedef void (*Any)(void); typedef void *Device; typedef uint64_t Cache;
typedef struct { int32_t type; const void *next; uint32_t flags; size_t size; const void *data; } CacheInfo; // VkPipelineCacheCreateInfo, whose type is 17
typedef int32_t (*Make)(Device, Cache, uint32_t, const void *, const void *, uint64_t *); // vkCreateGraphicsPipelines, vkCreateComputePipelines
typedef Any (*Find)(void *, const char *);
const char *SDL_GetAndroidInternalStoragePath(void); // …/files
void *__real_dlsym(void *lib, const char *name);

static pthread_mutex_t one = PTHREAD_MUTEX_INITIALIZER, writing = PTHREAD_MUTEX_INITIALIZER; // who takes both takes `writing` first
static Find of_instance, of_device; static Make graphics, compute; static void (*gone)(Device, const void *);
static Device owner; static Cache cache; static size_t began; static uint32_t made, kept; static double took;
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return (double)t.tv_sec + (double)t.tv_nsec / 1e9; }
static uint64_t sum(const uint8_t *p, size_t n) { uint64_t h = 14695981039346656037u; for (size_t i = 0; i < n; i++) h = (h ^ p[i]) * 1099511628211u; return h; }
static int path(char *o, size_t n, const char *end) { const char *d = SDL_GetAndroidInternalStoragePath(); if (!d) return 0; int k = snprintf(o, n, "%s/../code_cache", d); if (k < 0 || (size_t)k + 16 > n) return 0; mkdir(o, 0771); snprintf(o + k, n - (size_t)k, "/pipelines%s", end); return 1; }
// The lump of the last start. It is laid aside until the first picture stands (`bones_pipes_keep`): should a driver fall over it, the next start is without it.
static uint8_t *last_time(size_t *n) {
  char f[1024], aside[1024]; uint64_t head[2]; uint8_t *b = NULL; *n = 0; if (!path(f, sizeof f, "") || !path(aside, sizeof aside, ".tried") || rename(f, aside)) return NULL;
  FILE *h = fopen(aside, "rb"); if (h && fread(head, sizeof head, 1, h) == 1 && head[0] && head[0] <= MOST && (b = malloc(head[0])) && (fread(b, 1, head[0], h) != head[0] || sum(b, head[0]) != head[1])) { free(b); b = NULL; }
  if (h) fclose(h); if (b) *n = head[0]; return b; }
static Cache cache_of(Device d) { // `one` is held
  if (d == owner) return cache; owner = d; cache = 0; int32_t (*make)(Device, const CacheInfo *, const void *, Cache *) = (int32_t (*)(Device, const CacheInfo *, const void *, Cache *))of_device(d, "vkCreatePipelineCache"); if (!make) return 0;
  uint8_t *b = last_time(&began); CacheInfo i = { 17, NULL, 0, began, b }; if (make(d, &i, NULL, &cache) && began) { began = i.size = 0; i.data = NULL; if (make(d, &i, NULL, &cache)) cache = 0; } free(b); return cache; }
static int32_t with_cache(Make f, Device d, Cache c, uint32_t n, const void *info, const void *how, uint64_t *out) {
  if (!c) { pthread_mutex_lock(&one); c = cache_of(d); pthread_mutex_unlock(&one); }
  double t = now(); int32_t r = f(d, c, n, info, how, out); t = now() - t; pthread_mutex_lock(&one); made += n; took += t; pthread_mutex_unlock(&one); return r; }
static int32_t my_graphics(Device d, Cache c, uint32_t n, const void *i, const void *h, uint64_t *o) { return with_cache(graphics, d, c, n, i, h, o); }
static int32_t my_compute(Device d, Cache c, uint32_t n, const void *i, const void *h, uint64_t *o) { return with_cache(compute, d, c, n, i, h, o); }
static void my_gone(Device d, const void *how) {
  pthread_mutex_lock(&writing); pthread_mutex_lock(&one); if (d && d == owner) { void (*end)(Device, Cache, const void *) = (void (*)(Device, Cache, const void *))of_device(d, "vkDestroyPipelineCache"); if (end && cache) end(d, cache, NULL); owner = NULL; cache = 0; } pthread_mutex_unlock(&one); gone(d, how); pthread_mutex_unlock(&writing); }
static Any my_of_device(void *d, const char *n) { Any p = of_device(d, n); if (!p) return p;
  if (!strcmp(n, "vkCreateGraphicsPipelines")) { graphics = (Make)p; return (Any)my_graphics; } if (!strcmp(n, "vkCreateComputePipelines")) { compute = (Make)p; return (Any)my_compute; }
  if (!strcmp(n, "vkDestroyDevice")) { gone = (void (*)(Device, const void *))p; return (Any)my_gone; } return p; }
static Any my_of_instance(void *i, const char *n) { Any p = of_instance(i, n); if (p && !strcmp(n, "vkGetDeviceProcAddr")) { of_device = (Find)p; return (Any)my_of_device; } return p; }
void *__wrap_dlsym(void *lib, const char *name) { void *p = __real_dlsym(lib, name); if (!p || strcmp(name, "vkGetInstanceProcAddr")) return p; of_instance = (Find)p; return (void *)my_of_instance; }

// Writes it down, beside the old one and then in its place. Megabytes from a driver take their time, so a thread does it; Vulkan lets others make pipelines meanwhile, only the device must stay.
static void *write_down(void *u) {
  (void)u; pthread_mutex_lock(&writing); pthread_mutex_lock(&one); Device d = owner; Cache c = cache; pthread_mutex_unlock(&one);
  int32_t (*get)(Device, Cache, size_t *, void *) = c ? (int32_t (*)(Device, Cache, size_t *, void *))of_device(d, "vkGetPipelineCacheData") : NULL; size_t n = 0; uint8_t *b = NULL; char f[1024], part[1024];
  for (int i = 0, r = 5; get && r == 5 && i < 9; i++) { free(b); b = NULL; if (get(d, c, &n, NULL) || !n || (n += n / 4) > MOST || !(b = malloc(n))) break; if ((r = get(d, c, &n, b))) { free(b); b = NULL; } } // others may add to it meanwhile
  if (b && path(f, sizeof f, "") && path(part, sizeof part, ".part")) {
    uint64_t head[2] = { n, sum(b, n) }; FILE *h = fopen(part, "wb"); int well = h && fwrite(head, sizeof head, 1, h) == 1 && fwrite(b, 1, n, h) == n; if (h && fclose(h)) well = 0; if (!well || rename(part, f)) unlink(part); }
  if (path(f, sizeof f, ".tried")) unlink(f);
  free(b); pthread_mutex_unlock(&writing); return NULL; }
// Called when the first whole picture stands, and when the game leaves the screen: levels and weather bring pipelines later.
void bones_pipes_keep(void) {
  static int told; pthread_mutex_lock(&one); int more = cache && made != kept; kept = made; if (!told && made) { told = 1; fprintf(stderr, "[bones] %u pipelines took the driver %.1f s; %zu KB of them were kept from the last start\n", made, took, began >> 10); } pthread_mutex_unlock(&one);
  pthread_t t; if (more && !pthread_create(&t, NULL, write_down, NULL)) pthread_detach(t); }
#endif
