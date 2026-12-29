// What the driver has compiled stays between two starts of an Android app (pipes_android.c). The driver here is made up: its cache is a list of numbers, one for each pipeline. tools/test-host.sh builds and runs it.
#include "../pipes_android.c"
#include <assert.h>
static char home[] = "/tmp/bones-pipes-XXXXXX", files[64], file[96], aside[96];
static struct { uint64_t of[64]; size_t n; } caches[16]; static int made_caches, ended, found, refuses;
const char *SDL_GetAndroidInternalStoragePath(void) { return files; }
static int32_t fake_cache(Device d, const CacheInfo *i, const void *h, Cache *o) { (void)d; (void)h; assert(i->type == 17); if (i->size && refuses) return -1; int k = ++made_caches; assert(k < 16); memcpy(caches[k].of, i->data ? i->data : "", i->size); caches[k].n = i->size / 8; *o = (Cache)k; return 0; }
static int32_t fake_pipe(Device d, Cache c, uint32_t n, const void *info, const void *h, uint64_t *o) { (void)d; (void)h; assert(c); for (uint32_t i = 0; i < n; i++) { uint64_t w = o[i] = ((const uint64_t *)info)[i]; size_t k = 0; while (k < caches[c].n && caches[c].of[k] != w) k++; if (k < caches[c].n) found++; else caches[c].of[caches[c].n++] = w; } return 0; }
static int32_t fake_data(Device d, Cache c, size_t *n, void *p) { (void)d; *n = caches[c].n * 8; if (p) memcpy(p, caches[c].of, *n); return 0; }
static void fake_end(Device d, Cache c, const void *h) { (void)d; (void)h; assert(c); ended++; } static void fake_gone(Device d, const void *h) { (void)d; (void)h; }
static Any fake_of_device(void *d, const char *n) { (void)d; return !strcmp(n, "vkCreatePipelineCache") ? (Any)fake_cache : !strcmp(n, "vkGetPipelineCacheData") ? (Any)fake_data : !strcmp(n, "vkDestroyPipelineCache") ? (Any)fake_end : !strcmp(n, "vkDestroyDevice") ? (Any)fake_gone : !strncmp(n, "vkCreate", 8) ? (Any)fake_pipe : NULL; }
static Any fake_of_instance(void *i, const char *n) { (void)i; return !strcmp(n, "vkGetDeviceProcAddr") ? (Any)fake_of_device : NULL; }
void *__real_dlsym(void *lib, const char *name) { (void)lib; return !strcmp(name, "vkGetInstanceProcAddr") ? (void *)fake_of_instance : NULL; }
// One start of an app with `n` pipelines. Gives how many of them the driver knew. `falls`: it ends before a picture stands.
static int start(uint64_t n, int falls) {
  found = 0; int before = ended; Device d = &found; Find of = (Find)((Find)__wrap_dlsym(NULL, "vkGetInstanceProcAddr"))(NULL, "vkGetDeviceProcAddr"); Make g = (Make)of(d, "vkCreateGraphicsPipelines"), c = (Make)of(d, "vkCreateComputePipelines");
  for (uint64_t i = 1; i <= n; i++) { uint64_t o = 0; assert(!(i & 1 ? g : c)(d, 0, 1, &i, NULL, &o) && o == i); } if (!falls) { bones_pipes_keep(); for (int i = 0; i < 500 && (access(file, F_OK) || !access(aside, F_OK)); i++) usleep(10000); }
  ((void (*)(Device, const void *))of(d, "vkDestroyDevice"))(d, NULL); assert(ended == before + 1); return found; }
int main(void) {
  assert(!__wrap_dlsym(NULL, "anything")); assert(mkdtemp(home)); snprintf(files, sizeof files, "%s/files", home); mkdir(files, 0700); snprintf(file, sizeof file, "%s/code_cache/pipelines", home); snprintf(aside, sizeof aside, "%s.tried", file);
  assert(start(8, 0) == 0); assert(start(8, 0) == 8); assert(start(12, 0) == 8); assert(start(12, 0) == 12);
  assert(!truncate(file, 40)); assert(start(8, 0) == 0); FILE *f = fopen(file, "r+b"); assert(f && !fseek(f, 20, SEEK_SET) && fputc(77, f) == 77 && !fclose(f)); assert(start(8, 0) == 0); // cut short, and changed
  refuses = 1; assert(start(8, 0) == 0); refuses = 0; assert(start(8, 0) == 8); // another driver
  assert(start(8, 1) == 8); assert(start(8, 0) == 0); assert(start(8, 0) == 8); // it fell before the first picture: the next start does without
  unlink(file); unlink(aside); char p[96]; snprintf(p, sizeof p, "%s/code_cache", home); rmdir(p); rmdir(files); rmdir(home); puts("pipelines stay between starts"); return 0; }
