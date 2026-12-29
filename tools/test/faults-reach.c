// Which functions does a test run? Loaded before a test program of Blood (LD_PRELOAD, Linux on x86-64, a --dev build, where every function is still there), it sets a
// breakpoint at the start of every function of ours. The first to fall into one takes it out and writes the name into $FAULTS_REACH/NUMBER.PID, so it costs next to nothing.
// One process runs several tests: where one of them begins (its function is named in $FAULTS_REACH/tests, a line each), all breakpoints are set again.
// $FAULTS_REACH/names gets all of them. tools/test/faults.mjs --reach builds and uses this.
#define _GNU_SOURCE
#include <dlfcn.h>
#include <elf.h>
#include <fcntl.h>
#include <link.h>
#include <signal.h>
#include <spawn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <ucontext.h>
#include <unistd.h>

typedef struct { uintptr_t at; const char *name; unsigned char was, test; } Stop;
static Stop *stops; static size_t count; static int out = -1;
static int by_place(const void *a, const void *b) { uintptr_t x = ((const Stop *)a)->at, y = ((const Stop *)b)->at; return x < y ? -1 : x > y; }
static void set(void) { for (size_t i = 0; i < count; i++) __atomic_store_n((unsigned char *)stops[i].at, 0xCC, __ATOMIC_SEQ_CST); }
/// Blood sets a handler of its own for this signal once its program begins: ours stays.
int sigaction(int sig, const struct sigaction *a, struct sigaction *old) {
  static int (*real)(int, const struct sigaction *, struct sigaction *); if (!real) *(void **)&real = dlsym(RTLD_NEXT, "sigaction");
  return real(sig, count && sig == SIGTRAP ? 0 : a, old);
}
/// Tests that need no service are started without an environment: whoever starts one (Blood itself, where this library is loaded too) hands on what is needed here.
static char **with(const char *path, char *const env[]) {
  static __thread char *more[4096], lib[4096], dir[4096]; if (!strstr(path, "/.k2-") || !getenv("FAULTS_REACH")) return (char **)env;
  size_t n = 0; for (; env && env[n] && n < 4000; n++) more[n] = env[n];
  snprintf(lib, sizeof lib, "LD_PRELOAD=%s", getenv("LD_PRELOAD")); snprintf(dir, sizeof dir, "FAULTS_REACH=%s", getenv("FAULTS_REACH")); more[n] = lib; more[n + 1] = dir; more[n + 2] = 0; return more;
}
#define NEXT(name, ...) static int (*real)(__VA_ARGS__); if (!real) *(void **)&real = dlsym(RTLD_NEXT, name)
int posix_spawnp(pid_t *pid, const char *path, const posix_spawn_file_actions_t *a, const posix_spawnattr_t *b, char *const argv[], char *const env[]) {
  NEXT("posix_spawnp", pid_t *, const char *, const posix_spawn_file_actions_t *, const posix_spawnattr_t *, char *const[], char *const[]); return real(pid, path, a, b, argv, with(path, env));
}
int execve(const char *path, char *const argv[], char *const env[]) { NEXT("execve", const char *, char *const[], char *const[]); return real(path, argv, with(path, env)); }
static void hit(int sig, siginfo_t *i, void *c) {
  (void)sig; (void)i; greg_t *ip = &((ucontext_t *)c)->uc_mcontext.gregs[REG_RIP]; uintptr_t at = (uintptr_t)*ip - 1; size_t lo = 0, hi = count;
  while (lo < hi) { size_t m = (lo + hi) / 2; if (stops[m].at < at) lo = m + 1; else hi = m; }
  if (lo >= count || stops[lo].at != at) _exit(99); // Not one of ours.
  if (stops[lo].test) set();
  // Two threads may both have fallen in: then the name stands there twice, which does no harm.
  __atomic_store_n((unsigned char *)at, stops[lo].was, __ATOMIC_SEQ_CST); *ip = (greg_t)at;
  char line[512]; size_t n = strnlen(stops[lo].name, sizeof line - 1); memcpy(line, stops[lo].name, n); line[n++] = '\n'; if (write(out, line, n) < 0) return;
}
static int base(struct dl_phdr_info *i, size_t n, void *to) { (void)n; *(uintptr_t *)to = i->dlpi_addr; return 1; }
__attribute__((constructor)) static void begin(int argc, char **argv) {
  char self[4096]; ssize_t n = readlink("/proc/self/exe", self, sizeof self - 1); const char *dir = getenv("FAULTS_REACH"); if (n <= 0 || !dir) return;
  self[n] = 0; if (!strstr(self, "/.k2-")) return;
  int f = open(self, O_RDONLY); struct stat s; if (f < 0 || fstat(f, &s)) return;
  const char *p = mmap(0, (size_t)s.st_size, PROT_READ, MAP_PRIVATE, f, 0); close(f); if (p == MAP_FAILED) return;
  const Elf64_Ehdr *e = (const void *)p; const Elf64_Shdr *h = (const void *)(p + e->e_shoff); uintptr_t from; dl_iterate_phdr(base, &from);
  for (int k = 0; k < e->e_shnum; k++) if (h[k].sh_type == SHT_SYMTAB) {
    const Elf64_Sym *y = (const void *)(p + h[k].sh_offset); const char *names = p + h[h[k].sh_link].sh_offset; size_t all = h[k].sh_size / sizeof *y; stops = calloc(all, sizeof *stops);
    for (size_t i = 0; i < all; i++) if (ELF64_ST_TYPE(y[i].st_info) == STT_FUNC && y[i].st_value && !strncmp(names + y[i].st_name, "blood$", 6) && strncmp(names + y[i].st_name, "blood$std.", 10)) stops[count++] = (Stop){ from + y[i].st_value, names + y[i].st_name, 0, 0 };
  }
  if (!count) return;
  qsort(stops, count, sizeof *stops, by_place); size_t u = 0; for (size_t i = 0; i < count; i++) if (!u || stops[i].at != stops[u - 1].at) stops[u++] = stops[i]; count = u;
  char name[4200]; snprintf(name, sizeof name, "%s/names", dir); int all = open(name, O_WRONLY | O_CREAT | O_EXCL | O_CLOEXEC, 0644);
  if (all >= 0) { FILE *w = fdopen(all, "w"); for (size_t i = 0; w && i < count; i++) fprintf(w, "%s\n", stops[i].name); if (w) fclose(w); }
  snprintf(name, sizeof name, "%s/%s.%d", dir, argc > 1 ? argv[1] : "0", (int)getpid()); out = open(name, O_WRONLY | O_CREAT | O_APPEND | O_CLOEXEC, 0644); if (out < 0) return;
  // The tests: what stands in the symbol between `NAMESPACE.` and `$`, cut as Blood cuts long ones.
  snprintf(name, sizeof name, "%s/tests", dir); FILE *t = fopen(name, "r"); static char line[512]; while (t && fgets(line, sizeof line, t)) { size_t n = strcspn(line, "\n"); for (size_t i = 0; n && i < count; i++) { const char *q = strchr(stops[i].name + 6, '.'); if (q && !strncmp(q + 1, line, n)) stops[i].test = 1; } }
  if (t) fclose(t);
  struct sigaction a = { 0 }; a.sa_sigaction = hit; a.sa_flags = SA_SIGINFO | SA_ONSTACK | SA_NODEFER | SA_RESTART; size_t c = count; count = 0; sigaction(SIGTRAP, &a, 0); count = c;
  uintptr_t page = (uintptr_t)sysconf(_SC_PAGESIZE), lo = stops[0].at & ~(page - 1), hi = (stops[count - 1].at + page) & ~(page - 1);
  if (mprotect((void *)lo, hi - lo, PROT_READ | PROT_WRITE | PROT_EXEC)) return;
  for (size_t i = 0; i < count; i++) stops[i].was = *(unsigned char *)stops[i].at;
  set();
}
