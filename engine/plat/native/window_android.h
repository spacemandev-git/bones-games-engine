// The window of a game on Android belongs to the system, which takes it away on a thread of its own the moment a player leaves, and tells the game only then. wgpu ends the program when it is to
// set up a window that is gone, and asking first is no help: setting up waits for the card, and meanwhile the window goes. So whoever touches it holds it: Android waits in `surfaceDestroyed`
// (GameActivity.java) until it is let go, and from then on `window_hold` says 0. That is what Android asks of a game that draws on a thread of its own.
#include <pthread.h>
#include <stdint.h>
#include <time.h>
static pthread_mutex_t window_touched; static pthread_once_t window_once = PTHREAD_ONCE_INIT; static int window_is_here; static uint32_t windows;
static void window_lock(void) { pthread_mutexattr_t a; pthread_mutexattr_init(&a); pthread_mutexattr_settype(&a, PTHREAD_MUTEX_RECURSIVE); pthread_mutex_init(&window_touched, &a); }
// The number of the window that is there now, 0 for none. Each has its own, for a new one may lie where the old one lay. `window_let` follows in any case.
static uint32_t window_hold(void) { pthread_once(&window_once, window_lock); pthread_mutex_lock(&window_touched); return __atomic_load_n(&window_is_here, __ATOMIC_ACQUIRE) ? windows : 0; }
static void window_let(void) { pthread_mutex_unlock(&window_touched); }
static void window_comes(void) { window_hold(); windows++; __atomic_store_n(&window_is_here, 1, __ATOMIC_RELEASE); window_let(); }
// Returns once nobody touches it. A driver that hangs is waited for `seconds`: after five the system would call the app dead. 0 then.
static int window_goes(int seconds) { pthread_once(&window_once, window_lock); __atomic_store_n(&window_is_here, 0, __ATOMIC_RELEASE); struct timespec t; clock_gettime(CLOCK_REALTIME, &t); t.tv_sec += seconds; if (pthread_mutex_timedlock(&window_touched, &t)) return 0; window_let(); return 1; }
