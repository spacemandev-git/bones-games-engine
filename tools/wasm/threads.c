// What a browser build with threads has beyond Blood's own code: a lock round the allocator, and the sharing of one job.
// Linked into a game for browsers by tools/wasm-ld-threads.sh as threads.o, which tools/test-threads.mjs makes anew and compares (clang 23):
//   clang --target=wasm32 -matomics -mbulk-memory -O2 -ffreestanding -fno-builtin -fno-ident -c threads.c -o threads.o
typedef unsigned u32; typedef unsigned long long u64;
#define NEW __ATOMIC_SEQ_CST
#define OUT(n) __attribute__((export_name(#n), noinline))
__attribute__((import_module("env"), import_name("bones_now"))) double bones_now(void); // milliseconds

static u32 owner, depth;    // whose lock it is, as the address of its `helper`, and how often it was taken again
static _Thread_local u32 helper; // 1 in a helper; the page's own thread has 0

// Blood's allocator for wasm expects one thread, so there is a lock round it, held for some tens of nanoseconds; only a large realloc copies inside it. Everybody spins: a page may not sleep.
static void lock(void) {
  u32 me = (u32)&helper, none = 0;
  if (__atomic_load_n(&owner, __ATOMIC_RELAXED) == me) { depth++; return; }
  while (!__atomic_compare_exchange_n(&owner, &none, me, 0, __ATOMIC_ACQUIRE, __ATOMIC_RELAXED)) { while (__atomic_load_n(&owner, __ATOMIC_RELAXED)) {} none = 0; }
}
static void unlock(void) { if (depth) depth--; else __atomic_store_n(&owner, 0, __ATOMIC_RELEASE); }
#define GIVES(type, name, params, args) type __real_##name params; type __wrap_##name params { lock(); type r = __real_##name args; unlock(); return r; }
#define DOES(name, params, args) void __real_##name params; void __wrap_##name params { lock(); __real_##name args; unlock(); }
// Lists made and dropped inside a job want that lock millions of times, and eight threads then did less than four. So each helper keeps small blocks that it frees, a list for each size, and asks
// itself first. The page's own thread does not: with it, `town` of games/same took 8 % longer. Before a block Blood has 8 bytes since 0.0.28 (16 before, with the size at the front): its size with
// them, a multiple of 16, and marks in the low bits (1: in use, 2: so is the block before it), and then the number OURS, which is taken away while a block is kept here, so that Blood still finds one
// that is freed twice. A block of 16 bytes so holds 8, one of 32 holds 24. After a new Blood look at `.L__blood_wasm_free`: a size read in the wrong place gives a game blocks that are too small.
#define OURS 1110589772u
#define KINDS 64  // of 16, 32, … 1024 bytes with those 8
#define KEEP(kind) (kind < 8 ? 64 : 512 / (kind + 1)) // of each kind at most, 8 kB of the larger ones, so that a thread never holds more than half a megabyte; when there are more, half of them go back
void *__real_malloc(u32 n); void __real_free(void *p);
static _Thread_local struct { u32 *first, n; } kept[KINDS];
static void keep(u32 kind, u32 *p) { p[-1] = 0; *p = (u32)kept[kind].first; kept[kind].first = p; kept[kind].n++; }
static u32 *fetch(u32 kind) { u32 *p = kept[kind].first; if (p) { kept[kind].first = (u32 *)*p; kept[kind].n--; p[-1] = OURS; } return p; }
void *__wrap_malloc(u32 n) {
  u32 kind = n < KINDS * 16 ? (n + 7) / 16 : KINDS; u32 *p = helper && kind < KINDS ? fetch(kind) : 0; if (p) return p;
  lock(); p = __real_malloc(n); unlock(); return p;
}
void __wrap_free(void *of) {
  u32 *p = of; if (!p) return;
  u32 tag = !helper || (u32)p & 15 || p[-1] != OURS ? 0 : __atomic_load_n(p - 2, __ATOMIC_RELAXED), kind = (tag & ~15u) / 16 - 1; // atomic: whoever frees the block before it changes a mark there
  if ((tag & 13) != 1 || kind >= KINDS) { lock(); __real_free(p); unlock(); return; }
  keep(kind, p);
  if (kept[kind].n > KEEP(kind)) { lock(); while (kept[kind].n > KEEP(kind) / 2) __real_free(fetch(kind)); unlock(); }
}
GIVES(void *, realloc, (void *p, u32 n), (p, n))
GIVES(u32, posix_memalign, (void **to, u32 align, u32 n), (to, align, n))
GIVES(void *, blood_alloc, (u32 n, u32 align), (n, align))
GIVES(void *, __blood_cell_alloc, (u64 n, u64 align, void *site), (n, align, site))
DOES(blood_free, (void *p, u32 n), (p, n))
DOES(__blood_cell_free, (void *p), (p))
// These three allocate or free inside, and may call back into the ones above.
DOES(__blood_schedule_drop, (void *cell, void *drop), (cell, drop))
DOES(__blood_schedule_clone, (void *slot, void *clone), (slot, clone))
DOES(__blood_arena_foreign_exit, (void), ())
void *__wrap_calloc(u32 n, u32 size) { // zeroes outside the lock
  u64 all = (u64)n * size; void *p = all >> 31 ? 0 : __wrap_malloc((u32)all); if (p) __builtin_memset(p, 0, (u32)all); return p;
}

// One job at a time. `gate`: bit 0 says that helpers may come in, the rest counts those inside. `turn` counts jobs; helpers
// without work sleep on it. `job` says where the page's own call of par.team left its arguments, good until that call returns, and which par.team it was.
static u32 gate, turn, helpers, broken, theirs, job[2]; // `theirs`: chunks done by helpers
// threads.mjs puts the calls of Blood's par.team here, one for each type of items: 2 did a chunk and there are more, 1 did the last, 0 found none. The empty assembly hides the result from the
// compiler: with a plain `return 0` it knows the answer in every caller, and only the first chunk of a job is done.
OUT(bones_step) u32 bones_step(u32 a, u32 b) { u32 more; __asm__ volatile("local.get %1\n local.set %0" : "=r"(more) : "r"(a), "r"(b)); return more; }
// Takes turns until nothing is left; how many chunks that were.
static u32 take(u32 a, u32 b) { for (u32 n = 0;;) { u32 r = bones_step(a, b); n += r > 0; if (r < 2) return n; } }

// Waking a sleeping helper takes longer than many a job, and the jobs of one tick of physics follow within a tenth of a millisecond. So each site of work remembers whether another job came within
// SOON ms after it the last time: then helpers wait for that awake, and for no other. The last job of a tick or a frame, after which nothing comes for long, lets them sleep at once.
#define SOON 1.0
#define AWAKE 0.05
#define CREW 1024 // the place of par.crew among the sites
static struct { float took; /* ms of work the last time, 0 for a single chunk */ unsigned char lost, alone, soon; } sites[1025]; // more than any game has functions that are called by address: `same`, with all scenarios, has 338
static u32 last, stay; static double ended = -SOON; // the site of the last job and when it ended; whether helpers wait awake after this one
static void invite(u32 a, u32 b, u32 site, double now) {
  sites[last].soon = now - ended < SOON; last = site; __atomic_store_n(&stay, sites[site].soon, __ATOMIC_RELAXED);
  job[0] = a; job[1] = b; theirs = 0; __atomic_store_n(&gate, 1, NEW); __atomic_fetch_add(&turn, 1, NEW); __builtin_wasm_memory_atomic_notify((int *)&turn, helpers);
}
// No chunk is left to begin: helpers still inside are at their last one, and the page waits awake. If one trapped, this thread traps, as it would have without helpers.
static void gather(void) { __atomic_fetch_and(&gate, ~1u, NEW); while (__atomic_load_n(&gate, NEW)) {} if (__atomic_load_n(&broken, NEW)) __builtin_trap(); }
static double end(void) { gather(); return ended = bones_now(); }
static u32 busy(void) { return helper || !__atomic_load_n(&helpers, NEW) || __atomic_load_n(&gate, NEW); }
/// What par.hands says: how many threads would share a job that begins now.
OUT(bones_hands) u32 bones_hands(void) { return busy() ? 1 : 1 + __atomic_load_n(&helpers, NEW); }
/// Every par.crew calls this. The first hand may do the whole job, so nothing can be learnt from it before helpers are asked: they are asked at once. Who calls it knows that the job is worth it.
OUT(bones_crew) u32 bones_crew(u32 a, u32 b) { if (busy()) { take(a, b); return 0; } invite(a, b, CREW, bones_now()); take(a, b); end(); return 0; }
// Waking a helper costs some microseconds, and on a busy machine a helper may hold a chunk while it waits for a core. So a
// site of work that was done within SMALL ms the last time is begun alone, and helpers are asked when it takes longer after
// all; so is one that had a single chunk, for which helpers would come in vain. One where the page was slower with them several times running goes on alone for a while, unless it takes LONG ms.
// Sites are told apart by the address of their code; a mix-up only costs time, never changes a result.
// SMALL is for helpers that sleep. Those that wait awake for the next job (`stay`) come within a microsecond: with them a job is shared from QUICK ms on.
#define SMALL 0.03
#define QUICK 0.01
#define LONG 4.0
// Every par.team calls this. All chunks are done when it returns, so there is never a next turn.
OUT(bones_team) u32 bones_team(u32 a, u32 b, u32 code) {
  if (busy()) { take(a, b); return 0; }
  u32 site = code & 1023; __typeof__(&sites[0]) s = &sites[site]; double began = bones_now(), asked = -1, least = __atomic_load_n(&stay, __ATOMIC_RELAXED) && began - ended < SOON / 2 ? QUICK : SMALL, after = s->alone ? LONG : least; u32 mine = 0, n = 0, r;
  if (s->alone) s->alone--;
  else if (s->took >= least) { asked = began; invite(a, b, site, began); }
  do { r = bones_step(a, b); n += r > 0; if (asked >= 0) mine += r > 0; else if (r > 1) { double t = bones_now(); if (t - began > after) { asked = t; invite(a, b, site, t); } } } while (r > 1);
  double done = bones_now(), more = 0;
  if (asked >= 0) {
    double all = end(); n += theirs;
    // Alone, the page would have needed its own time for their chunks too. Did it wait for longer than that?
    more = (done - asked) * theirs / (mine ? mine : 1);
    if (all - done <= more) s->lost = 0; else if (++s->lost == 4) { s->lost = 0; s->alone = 100; }
  }
  s->took = n == 1 ? 0 : done - began + more; // by one thread
  return 0;
}

// A forked job in Blood puts the thread's scratch memory back when it ends; so do these.
void blood_rt_run_job(u64 code, u64 env);
static unsigned char turns(void *none) { __atomic_fetch_add(&theirs, take(job[0], job[1]), NEW); return 0; }
/// A helper's whole life. It counts only once it is here, so nobody waits for one that never starts.
OUT(bones_help) void bones_help(void) {
  helper = 1; u32 seen = __atomic_load_n(&turn, NEW); __atomic_fetch_add(&helpers, 1, NEW);
  for (;;) {
    u32 g = __atomic_load_n(&gate, NEW);
    while (g & 1) if (__atomic_compare_exchange_n(&gate, &g, g + 2, 0, NEW, NEW)) {
      seen = __atomic_load_n(&turn, NEW); blood_rt_run_job((u32)&turns, 0); __atomic_fetch_sub(&gate, 2, NEW); break;
    }
    // Awake for a moment, or longer where the next job came soon the last time; then asleep.
    double wait = __atomic_load_n(&stay, __ATOMIC_RELAXED) ? SOON : AWAKE;
    for (double t = bones_now(); __atomic_load_n(&turn, NEW) == seen && bones_now() - t < wait;) for (int i = 0; i < 100 && __atomic_load_n(&turn, NEW) == seen; i++) {}
    __builtin_wasm_memory_atomic_wait32((int *)&turn, seen, -1); seen = __atomic_load_n(&turn, NEW);
  }
}
/// A helper trapped: the page's thread stops too, instead of waiting.
OUT(bones_broken) void bones_broken(void) {
  __atomic_store_n(&broken, 1, NEW); if (__atomic_load_n(&owner, NEW) == (u32)&helper) { depth = 0; __atomic_store_n(&owner, 0, NEW); }
  __atomic_fetch_sub(&helpers, 1, NEW); __atomic_fetch_sub(&gate, 2, NEW);
}
/// How many helpers are there.
OUT(bones_helpers) u32 bones_helpers(void) { return __atomic_load_n(&helpers, NEW); }
