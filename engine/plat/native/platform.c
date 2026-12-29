#include "bones_plat.h"
#include <SDL3/SDL.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#if defined(_WIN32)
#include <windows.h>
#include <psapi.h>
#else
#include <limits.h>
#include <unistd.h>
#endif
#if defined(__APPLE__)
#include <SDL3/SDL_metal.h>
#include <mach/mach.h>
#endif
#if defined(SDL_PLATFORM_MACOS)
#include <objc/message.h>
#endif
#if defined(__ANDROID__)
int bones_asset_stat(const char *f, struct stat *st); // android.c
#define stat(f, st) bones_asset_stat(f, st)
#endif
// A phone or tablet: its keyboard lies on the screen, the system takes the screen away and gives it back, and a finger is the first thing to expect.
#if defined(SDL_PLATFORM_IOS) || defined(SDL_PLATFORM_ANDROID)
enum { PHONE = 1 };
#elif defined(BONES_HOST_TEST)
int bones_plat_phone; // the tests of a desktop play one
#define PHONE bones_plat_phone
#else
enum { PHONE = 0 };
#endif
// The start picture over the window, see `uncover`: android.c and ios.m have it.
#if defined(SDL_PLATFORM_ANDROID) || defined(SDL_PLATFORM_IOS)
void bones_cover(int on);
#else
static void bones_cover(int on) { (void)on; }
#endif

int bones_quit; // engine/hotload stops on it
static SDL_Window *win; static int headless, opened, covered; static SDL_AudioStream *au; static char title_[256];
// n: bytes, -1 while a thread reads, -2 when there is no such file, -3 when nobody wants it any more.
static struct { uint8_t *p; int64_t n; int used, go; char path[2048]; } files[256];
static char *drops[16]; static int dropped;
static void drop_add(const char *f) { if (f && dropped < 16 && (drops[dropped] = strdup(f))) dropped++; } // files somebody dropped on the window
#define PUT(x, v) __atomic_store_n(&(x), v, __ATOMIC_RELEASE)
#define GET(x) __atomic_load_n(&(x), __ATOMIC_ACQUIRE)

// The graphics card, when the program has one: `rhi` hands it over before anything opens. A second one comes with a game that was loaded anew, and is not wanted.
static struct { int32_t (*open)(uint32_t, void *, void *, uint32_t, uint32_t); void (*resize)(uint32_t, uint32_t); void (*size)(uint32_t *, uint32_t *); int (*lost)(void); void (*present)(uint32_t beats); } card;
void bones_plat_card(int32_t (*open)(uint32_t, void *, void *, uint32_t, uint32_t), void (*resize)(uint32_t, uint32_t), void (*size)(uint32_t *, uint32_t *), int (*lost)(void), void (*present)(uint32_t beats)) {
  if (card.open) return; card.open = open; card.resize = resize; card.size = size; card.lost = lost; card.present = present; }
// Its picture leaves a window that goes (`window` NULL) and moves into the one that comes: Android makes a new one whenever a game comes back.
static int32_t (*card_move)(uint32_t kind, void *display, void *window);
void bones_plat_card_move(int32_t (*move)(uint32_t kind, void *display, void *window)) { if (!card_move) card_move = move; }
static uint32_t bare_w = 1, bare_h = 1; // the size of a window that nobody draws into
static void card_resize(uint32_t w, uint32_t h) { if (card.resize) card.resize(w, h); else if (w && h) { bare_w = w; bare_h = h; } }
static void card_size(uint32_t *w, uint32_t *h) { if (card.size) card.size(w, h); else { *w = bare_w; *h = bare_h; } }
static int32_t card_open(uint32_t kind, void *display, void *window, uint32_t w, uint32_t h) { if (card.open) return card.open(kind, display, window, w, h); card_resize(w, h); return 0; }

// Tells the player why there is no picture, in a window when there can be one: a game started from a menu has no terminal.
static void no_gpu(int32_t r) {
#if defined(SDL_PLATFORM_ANDROID)
  const char *m = r == -1 ? "This game needs Vulkan, which this device does not have. A newer version of its system may help."
#elif defined(SDL_PLATFORM_IOS)
  const char *m = r == -1 ? "This game cannot draw on this device. A newer version of its system may help."
#elif defined(__linux__)
  const char *m = r == -1 ? "This game needs a graphics driver with Vulkan, and none was found.\n\nUbuntu, Debian: sudo apt install mesa-vulkan-drivers\nFedora: sudo dnf install mesa-vulkan-drivers\nArch: sudo pacman -S vulkan-radeon (AMD) or vulkan-intel (Intel)\nNVIDIA: the driver from NVIDIA, or your distribution's package of it\n\nThe command vulkaninfo --summary lists what is there."
#elif defined(_WIN32)
  const char *m = r == -1 ? "This game needs a graphics driver with Vulkan, and none was found.\n\nThe newest driver from NVIDIA, AMD or Intel brings it."
#else
  const char *m = r == -1 ? "This game found no graphics card it can use. A newer graphics driver may help."
#endif
    : "The graphics driver could not start this game. A newer driver may help.";
  fprintf(stderr, "[bones] %s\n", m); if (!headless && !getenv("BONES_FRAMES") && !getenv("BONES_GPU")) SDL_ShowSimpleMessageBox(SDL_MESSAGEBOX_ERROR, title_, m, win); }

// The window as the card needs it. NULL while there is none, as on Android behind another app.
static void *surface(uint32_t *kind, void **display) {
  SDL_PropertiesID P = SDL_GetWindowProperties(win); *display = NULL; (void)P; (void)kind;
#if defined(__APPLE__)
  static SDL_MetalView view; if (!view) view = SDL_Metal_CreateView(win); *kind = 1; return view ? SDL_Metal_GetLayer(view) : NULL;
#elif defined(_WIN32)
  *kind = 2; *display = SDL_GetPointerProperty(P, SDL_PROP_WINDOW_WIN32_INSTANCE_POINTER, NULL); return SDL_GetPointerProperty(P, SDL_PROP_WINDOW_WIN32_HWND_POINTER, NULL);
#elif defined(SDL_PLATFORM_ANDROID)
  *kind = 5; return SDL_GetPointerProperty(P, SDL_PROP_WINDOW_ANDROID_WINDOW_POINTER, NULL);
#else
  *kind = 3; *display = SDL_GetPointerProperty(P, SDL_PROP_WINDOW_WAYLAND_DISPLAY_POINTER, NULL); void *w = SDL_GetPointerProperty(P, SDL_PROP_WINDOW_WAYLAND_SURFACE_POINTER, NULL); if (w) return w;
  *kind = 4; *display = SDL_GetPointerProperty(P, SDL_PROP_WINDOW_X11_DISPLAY_POINTER, NULL); return (void *)(uintptr_t)SDL_GetNumberProperty(P, SDL_PROP_WINDOW_X11_WINDOW_NUMBER, 0);
#endif
}
// A call, the home button, another app. SDL tells it here at once; an event would be read too late, for the system may stop the game right after.
// `away`: the screen belongs to somebody else and nothing may be drawn. `told`: the game has heard of it (event 10) and had a frame to save in.
static int away, told, moved; static uint32_t drawn_in; // the number of the window the card draws into
#if !defined(SDL_PLATFORM_ANDROID)
uint32_t bones_window_hold(void) { return 1; } // elsewhere a window stays as long as the game
void bones_window_let(void) {}
#endif
static bool SDLCALL on_life(void *u, SDL_Event *e) { (void)u;
  if (e->type == SDL_EVENT_WILL_ENTER_BACKGROUND) { if (GET(au)) SDL_PauseAudioStreamDevice(au); }
  else if (e->type == SDL_EVENT_DID_ENTER_BACKGROUND) { PUT(away, 1); }
  else if (e->type == SDL_EVENT_WILL_ENTER_FOREGROUND) PUT(away, 0);
  else if (e->type == SDL_EVENT_DID_ENTER_FOREGROUND) { PUT(away, 0); if (GET(au)) SDL_ResumeAudioStreamDevice(au); }
  return true; }
// Nothing runs while the game is away: no ticks, no pictures, hardly any current. Where the system calls each frame, as on iOS, `main` of the app asks this and makes none; elsewhere `poll` waits.
// A phone may stop the game right after the first word of it, so that one counts.
// Bytes of this program that are in memory now, or 0.
static uint64_t resident(void) {
#if defined(_WIN32)
  PROCESS_MEMORY_COUNTERS m = { .cb = sizeof m }; return K32GetProcessMemoryInfo(GetCurrentProcess(), &m, sizeof m) ? m.WorkingSetSize : 0; // the name in kernel32, which needs no other library
#elif defined(__APPLE__)
  mach_task_basic_info_data_t m; mach_msg_type_number_t n = MACH_TASK_BASIC_INFO_COUNT; return task_info(mach_task_self(), MACH_TASK_BASIC_INFO, (task_info_t)&m, &n) == KERN_SUCCESS ? m.resident_size : 0;
#else
  FILE *f = fopen("/proc/self/statm", "r"); unsigned long long n = 0; const long page = sysconf(_SC_PAGESIZE); if (!f) return 0;
  if (fscanf(f, "%*s %llu", &n) != 1 || page < 1) n = 0;
  fclose(f); return n * (uint64_t)page;
#endif
}
// Rounded up, for 0 says that nobody knows.
uint32_t bones_plat_memory(uint32_t what) { const int all = what == 1 ? SDL_GetSystemRAM() : 0; return !what ? (uint32_t)((resident() + 1048575) >> 20) : all > 0 ? (uint32_t)all : 0; }
uint32_t bones_plat_away(void) { return bones_quit ? 2 : PHONE && (told || GET(away)); }
int bones_plat_rests(void) { return GET(away) && told; }
static void wait_back(void) {
#if defined(SDL_PLATFORM_IOS)
  return; // the news of coming back would wait for us in turn
#endif
  while (GET(away) && !SDL_HasEvent(SDL_EVENT_QUIT) && !SDL_HasEvent(SDL_EVENT_TERMINATING)) { SDL_PumpEvents(); SDL_DelayNS(20000000); } }
// Lets go of a window that the system is about to take, and draws into the one it gave instead.
static void follow_window(void) {
#if defined(SDL_PLATFORM_ANDROID)
  const int comes_new = 1;
#else
  const int comes_new = 0; // the layer of an iPhone stays the same
#endif
  if (!win || !comes_new || !card_move) return; uint32_t kind; void *display, *w;
  if (GET(away)) { if (!moved) { moved = 1; card_move(0, NULL, NULL); } return; }
  const uint32_t now = bones_window_hold();
  if (now && (moved || now != drawn_in) && (w = surface(&kind, &display))) { if (!moved) card_move(0, NULL, NULL); moved = 1; if (!card_move(kind, display, w)) { moved = 0; drawn_in = now; } }
  bones_window_let(); }

// The key or gesture "back" of Android is the way out of a menu, which every game has on Escape.
static uint32_t key_of(const SDL_Event *e) { return e->key.scancode == SDL_SCANCODE_AC_BACK && PHONE ? SDL_SCANCODE_ESCAPE : (uint32_t)e->key.scancode; }

#if defined(SDL_PLATFORM_MACOS)
// One notch of a wheel is 1, a hundred points of a trackpad too, as in browsers. SDL makes 1 of ten points, and of one notch as many as macOS lets a quick wheel run on. Which of the two it was only the event of the system says.
static bool SDLCALL even_wheel(void *p, SDL_Event *e) { (void)p; if (e->type != SDL_EVENT_MOUSE_WHEEL) return true;
  id now = ((id (*)(id, SEL))objc_msgSend)(((id (*)(Class, SEL))objc_msgSend)(objc_getClass("NSApplication"), sel_registerName("sharedApplication")), sel_registerName("currentEvent"));
  if (!now || ((unsigned long (*)(id, SEL))objc_msgSend)(now, sel_registerName("type")) != 22 /* NSEventTypeScrollWheel */) return true;
  float *v[] = { &e->wheel.x, &e->wheel.y }; const bool pad = ((BOOL (*)(id, SEL))objc_msgSend)(now, sel_registerName("hasPreciseScrollingDeltas"));
  for (int i = 0; i < 2; i++) *v[i] = pad ? *v[i] * 0.1f : (float)((*v[i] > 0) - (*v[i] < 0)); return true; }
#endif

static int32_t open_all(const uint8_t *t, size_t tn, uint32_t w, uint32_t h, uint32_t flags) {
  if (opened) return 0; opened = 1; // a hot-reloaded game that starts over keeps its window and GPU
  bones_quit = 1; // until all is open: without a window nobody could close the game that engine/hotload runs
  uint32_t W = w, H = h; const char *hl = getenv("BONES_HEADLESS"); headless = (flags & 1) || (hl && *hl == '1');
  const char *sz = getenv("BONES_SIZE"); if (sz) { unsigned a, b; if (sscanf(sz, "%5ux%5u", &a, &b) == 2 && a && b) { W = a; H = b; } else fprintf(stderr, "[bones] BONES_SIZE should look like 1280x720, not %s\n", sz); }
  if (headless) { SDL_Init(SDL_INIT_EVENTS); if (getenv("BONES_PADS")) SDL_InitSubSystem(SDL_INIT_GAMEPAD); /* real pads would make a run differ from the next */ int32_t r = card_open(0, NULL, NULL, W, H); if (r) no_gpu(r); else bones_quit = 0; return r; }
  SDL_InitSubSystem(SDL_INIT_GAMEPAD); // a game plays on without gamepads, or without sound (see audio_open)
  SDL_SetHint(SDL_HINT_TOUCH_MOUSE_EVENTS, "0"); // a finger is a finger, as in browsers: sent as a mouse too, it would click twice and hide the buttons for fingers
  SDL_SetHint(SDL_HINT_MAC_CTRL_CLICK_EMULATE_RIGHT_CLICK, "1"); // see bones_plat_capture_mouse
#if defined(SDL_PLATFORM_MACOS)
  SDL_AddEventWatch(even_wheel, NULL);
#endif
  if (!SDL_InitSubSystem(SDL_INIT_VIDEO)) { fprintf(stderr, "[bones] This game needs a screen to open its window on, and none was found (%s).\n", SDL_GetError()); return -10; }
  size_t k = tn < 255 ? tn : 255; memcpy(title_, t, k); title_[k] = 0;
  if (PHONE) { SDL_SetHint(SDL_HINT_ANDROID_BLOCK_ON_PAUSE, "0"); // SDL would stand still at once, before the game can save and let go of its window; `wait_back` does it after that
    SDL_SetHint(SDL_HINT_AUDIO_CATEGORY, "ambient"); // the switch on the side of an iPhone silences a game, and music that plays goes on
    SDL_AddEventWatch(on_life, NULL); }
  win = SDL_CreateWindow(title_, (int)W, (int)H, SDL_WINDOW_RESIZABLE | SDL_WINDOW_HIGH_PIXEL_DENSITY | (PHONE ? SDL_WINDOW_FULLSCREEN : 0)); if (!win) { fprintf(stderr, "[bones] window: %s\n", SDL_GetError()); return -11; }
  int pw = 0, ph = 0; if (SDL_GetWindowSizeInPixels(win, &pw, &ph) && pw > 0 && ph > 0) { W = (uint32_t)pw; H = (uint32_t)ph; }
  if (!PHONE) SDL_StartTextInput(win); // where it would raise the keyboard over the game, it waits until a field asks (bones_plat_keyboard)
  if (PHONE) { covered = 1; bones_cover(1); }
  // Whoever leaves a phone's game while it opens takes the window along: then it opens when they are back.
  while (!(drawn_in = bones_window_hold()) && !SDL_HasEvent(SDL_EVENT_QUIT) && !SDL_HasEvent(SDL_EVENT_TERMINATING)) { bones_window_let(); SDL_PumpEvents(); SDL_DelayNS(20000000); }
  uint32_t kind = 0; void *display = NULL, *window = drawn_in ? surface(&kind, &display) : NULL; if (!window) { bones_window_let(); fprintf(stderr, "[bones] window: the system gave none to draw into (%s)\n", SDL_GetError()); return -12; } // wgpu would end the program
  int32_t r = card_open(kind, display, window, W, H); bones_window_let(); if (r) no_gpu(r); else bones_quit = 0; return r; }
// A game that found no screen or graphics card ends by itself. Its status says so, for scripts and tools: 69 is "unavailable" of sysexits.h.
static void unopened(void) { fflush(NULL); _Exit(69); }
int32_t bones_plat_open(const uint8_t *t, size_t tn, uint32_t w, uint32_t h, uint32_t flags) { int32_t r = open_all(t, tn, w, h, flags); if (r) atexit(unopened); return r; }
// BONES_RESIZE=30:400x300,60:1x1 plays a window without a display that changes its size: at the 30th frame, then at the 60th.
static int resized(void) { static const char *p; static uint32_t frame; if (!frame++) p = headless ? getenv("BONES_RESIZE") : NULL; unsigned at, w, h; if (!p || sscanf(p, "%9u:%5ux%5u", &at, &w, &h) != 3 || at != frame) return 0; card_resize(w, h); p = strchr(p, ','); if (p) p++; return 1; }
static uint32_t U(float f) { uint32_t u; memcpy(&u, &f, 4); return u; }
static void typing_waits(void), line_ends(const SDL_Event *e);
// Each event is 6 words: kind, code, x bits, y bits, extra, milliseconds.
void bones_pads_poll(void), bones_pads_still(void), bones_pads_event(const SDL_Event *e); // pads.c
uint32_t bones_plat_poll(uint32_t *o, size_t n) { bones_pads_poll(); const int knew = told; uint32_t k = 0; SDL_Event e; float dpi = win ? SDL_GetWindowPixelDensity(win) : 1; uint32_t W, H; card_size(&W, &H);
#define EV(a, b, x, y, z) do { uint32_t *q = o + k * 6; q[0] = a; q[1] = b; q[2] = x; q[3] = y; q[4] = z; q[5] = (uint32_t)(e.common.timestamp / 1000000u); k++; } while (0)
  if (card.lost && card.lost() && n >= 6) { e.common.timestamp = SDL_GetTicksNS(); bones_quit = 1; EV(9, 0, 0, 0, 0); return k; } // nothing can be drawn again: the game may save and close
  if (n >= 12 && resized()) { e.common.timestamp = SDL_GetTicksNS(); card_size(&W, &H); EV(8, 0, W, H, 0); }
  static int first = 1; if (first && PHONE && win && n >= 12) { first = 0; e.common.timestamp = SDL_GetTicksNS(); EV(13, 0, 0, 0, 0); } // a finger lifted before any came down says that this is a phone, as in browsers
more:
  while ((size_t)(k + 2) * 6 <= n && SDL_PollEvent(&e)) switch (e.type) {
      // A keyboard on the screen counts signs, not letters: it sends five Backspaces for an emoji of five. x is 1 then.
      case SDL_EVENT_KEY_DOWN: if (!e.key.repeat) EV(1, key_of(&e), PHONE && e.key.scancode == SDL_SCANCODE_BACKSPACE && !e.key.which ? U(1) : 0, 0, e.key.mod); line_ends(&e); break; case SDL_EVENT_KEY_UP: EV(2, key_of(&e), 0, 0, e.key.mod); break;
      case SDL_EVENT_MOUSE_MOTION: EV(3, 0, U(e.motion.x * dpi), U(e.motion.y * dpi), 0); EV(4, 0, U(e.motion.xrel), U(e.motion.yrel), 0); break;
      case SDL_EVENT_MOUSE_BUTTON_DOWN: EV(5, e.button.button, U(e.button.x * dpi), U(e.button.y * dpi), 0); break; case SDL_EVENT_MOUSE_BUTTON_UP: EV(6, e.button.button, U(e.button.x * dpi), U(e.button.y * dpi), 0); break;
#if defined(SDL_PLATFORM_MACOS)
      case SDL_EVENT_PINCH_UPDATE: if (e.pinch.scale > 0) EV(7, 1, 0, U(SDL_logf(e.pinch.scale) * 10), 0); break; // two fingers spread on a trackpad turn the wheel, as in browsers
#endif
      case SDL_EVENT_MOUSE_WHEEL: EV(7, 0, U(e.wheel.x), U(e.wheel.y), 0); break; case SDL_EVENT_WINDOW_PIXEL_SIZE_CHANGED: card_resize(e.window.data1 > 0 ? (uint32_t)e.window.data1 : 0, e.window.data2 > 0 ? (uint32_t)e.window.data2 : 0); card_size(&W, &H); EV(8, 0, W, H, 0); break;
      case SDL_EVENT_QUIT: bones_quit = 1; bones_pads_still(); EV(9, 0, 0, 0, 0); break; case SDL_EVENT_WINDOW_FOCUS_LOST: told = 1; bones_pads_still(); EV(10, 0, 0, 0, 0); break; case SDL_EVENT_WINDOW_FOCUS_GAINED: told = 0; break;
      case SDL_EVENT_FINGER_DOWN: EV(11, (uint32_t)e.tfinger.fingerID, U(e.tfinger.x * W), U(e.tfinger.y * H), 0); break; case SDL_EVENT_FINGER_MOTION: EV(12, (uint32_t)e.tfinger.fingerID, U(e.tfinger.x * W), U(e.tfinger.y * H), 0); break; case SDL_EVENT_FINGER_UP: case SDL_EVENT_FINGER_CANCELED: EV(13, (uint32_t)e.tfinger.fingerID, U(e.tfinger.x * W), U(e.tfinger.y * H), 0); break;
      case SDL_EVENT_DROP_FILE: drop_add(e.drop.data); break;
      case SDL_EVENT_TEXT_INPUT: { const char *s = e.text.text; size_t l = strlen(s); while (l && (size_t)(k + 2) * 6 <= n) { uint32_t cp = SDL_StepUTF8(&s, &l); if (cp) EV(14, cp, 0, 0, 0); else break; } break; }
      case SDL_EVENT_TEXT_EDITING: { const char *s = e.edit.text; size_t l = strlen(s); uint32_t m = 0, head = k; EV(17, 0, U((float)(e.edit.start < 0 ? 0 : e.edit.start)), U((float)(e.edit.length < 0 ? 0 : e.edit.length)), 0); // an input method at work: the text it has so far
        while (l && (size_t)(k + 2) * 6 <= n) { uint32_t cp = SDL_StepUTF8(&s, &l); if (!cp) break; EV(18, cp, 0, 0, 0); m++; } o[head * 6 + 1] = m; break; }
      default: bones_pads_event(&e); }
  if (PHONE && GET(away) && knew && !bones_quit && (size_t)(k + 2) * 6 <= n) { follow_window(); wait_back(); if (!GET(away)) { told = 0; goto more; } }
  if (PHONE) { follow_window(); typing_waits(); }
  return k; }
// What the notch, the round corners and the home bar cover, from the left, the top, the right and the bottom, in pixels. 0 where nobody can say.
uint32_t bones_plat_edges(uint32_t *o, size_t n) { if (n < 4) return 0; memset(o, 0, 16); SDL_Rect r; int w, h; if (!PHONE || !win || !SDL_GetWindowSafeArea(win, &r) || !SDL_GetWindowSize(win, &w, &h)) return 0; float d = SDL_GetWindowPixelDensity(win); int e[] = { r.x, r.y, w - r.x - r.w, h - r.y - r.h }; for (int i = 0; i < 4; i++) o[i] = e[i] > 0 ? (uint32_t)((float)e[i] * d + 0.5f) : 0; return 1; }
void bones_plat_size(uint32_t *o, size_t n) { if (n >= 2) card_size(o, o + 1); }
double bones_plat_now_ms(void) { return (double)SDL_GetTicksNS() / 1e6; }
double bones_plat_clock(uint32_t here) { SDL_Time t = 0; SDL_DateTime d; if (!SDL_GetCurrentTime(&t)) return 0; double ms = (double)t / 1e6; return here && SDL_TimeToDateTime(t, &d, true) ? ms + d.utc_offset * 1000.0 : ms; }
double bones_plat_frame_ms(void) { return bones_plat_now_ms(); }
void bones_plat_mark(uint32_t kind, float a, float b, const uint8_t *p, size_t n) { (void)kind; (void)a; (void)b; (void)p; (void)n; }
static int built;
// The start picture of a phone. The first start compiles every shader, ten seconds and more on a slow phone, and until then the window is black. So something of the system stands over
// it from the first moment, which moves when it takes long: `bones_cover(1)` puts it there, `bones_cover(0)` takes it away (android.c, ios.m). It goes with the first picture that is
// whole: none that the game calls unseen (`loading` 2), none that made a pipeline, for the next would stand still for more of them, but the eighth at the latest; and
// only when the card has finished it, for some drivers compile when they draw. Until then `built` says 2, as in a browser, and `kit` holds the game back.
static int unseen, fresh; static void (*card_idle)(void);
void bones_plat_card_idle(void (*idle)(void)) { card_idle = idle; }
static void uncover(void) { static int k; if (!covered) return; const int wait = unseen || (fresh && ++k < 8); unseen = fresh = 0; if (wait) return; if (card_idle) card_idle(); covered = 0; bones_cover(0); fprintf(stderr, "[bones] first picture after %.1f s\n", bones_plat_now_ms() / 1000); }
// Until the first picture nobody reads events, for the `init` of a game runs in one go, for seconds. The window is there already (`greet` in engine/rhi/native/gpu.c), so somebody has to answer
// the desktop, or it calls the game "not responding"; and who closes the window means it. So whatever `init` asks for on its way, pipelines and files, looks at the events, 20 times a second at most.
// They stay in their row for `poll`, but for the wish to leave: then the game ends at once. It has not begun, so there is nothing to save.
static int begun; // the game has shown a picture of its own
// Meanwhile a drop walks along a bone (engine/rhi/native/waiting.h), 12 pictures a second at most and never for more than a twenty-fifth of the time, so that no start gets longer for it. How much there is to make nobody
// knows here: the share comes from how much was made. A start of a third of a second shows none of it.
static size_t asset_path(char *o, size_t cap, const uint8_t *p, size_t n, int local);
static int (*card_wait)(float share, float density, const uint8_t *own, int w, int h); static char waits_for[256] = "bones"; static int makings;
void bones_plat_card_wait(int (*wait)(float, float, const uint8_t *, int, int)) { card_wait = wait; }
void bones_plat_waiting(const uint8_t *p, size_t n) { if (n < sizeof waits_for) { memcpy(waits_for, p, n); waits_for[n] = 0; } }
static void wait_on(uint64_t now) { static uint64_t since, due; if (!since) since = now; if (!card_wait || now - since < 350 || now < due) return; const uint64_t t = SDL_GetTicksNS(); int on = 0;
  if (!strcmp(waits_for, "bones")) on = card_wait(.95f * (1 - SDL_expf(-(float)makings / 70)), SDL_GetWindowPixelDensity(win), NULL, 0, 0);
  else if (*waits_for && strcmp(waits_for, "none")) { char f[2048]; asset_path(f, sizeof f, (const uint8_t *)waits_for, strlen(waits_for), 0); SDL_Surface *a = SDL_LoadPNG(f), *b = a ? SDL_ConvertSurface(a, SDL_PIXELFORMAT_RGBA32) : NULL; SDL_DestroySurface(a);
    if (b && b->pitch == b->w * 4) card_wait(0, SDL_GetWindowPixelDensity(win), b->pixels, b->w, b->h); else fprintf(stderr, "[bones] App.loading: %s is no PNG that can be read\n", f); SDL_DestroySurface(b); }
  const uint64_t took = (SDL_GetTicksNS() - t) / 1000000; if (!on) card_wait = NULL; due = now + (took > 3 ? took * 25 : 80); }
static void stir(void) { static uint64_t last; if (begun || !win || headless || PHONE || !SDL_IsMainThread()) return; makings++; uint64_t now = SDL_GetTicks(); if (now - last < 50) return; last = now; wait_on(now);
  SDL_PumpEvents(); if (SDL_HasEvent(SDL_EVENT_QUIT)) { fflush(NULL); _Exit(0); } }
void bones_plat_making(void) { built = fresh = 1; stir(); }
uint32_t bones_plat_loading(uint32_t first) { unseen = first == 2; stir(); return 0; } // pipelines are made at once here
uint32_t bones_plat_built(void) { int b = built | covered << 1; built = 0; return (uint32_t)b; }
// So many beats of the screen each picture stands: as many as fit in the ms a game asked for. The picture is shown again on each of them, for only the row of
// waiting pictures keeps to the screen's own clock; one that came at the right time by ours would now and then be a beat early or late.
static float paced; uint32_t bones_plat_stands(float ms, float beat) { return ms > 0 && beat > 3 && ms < 1000 ? ms / beat < 2 ? 1 : (uint32_t)(ms / beat) : 1; }
static float beat_ms(void) { if (!win) return 0; const SDL_DisplayMode *m = SDL_GetCurrentDisplayMode(SDL_GetDisplayForWindow(win)); return m && m->refresh_rate > 0 ? 1000 / m->refresh_rate : 0; }
// The rate that the system names may be more than what the window gets, as with two screens under X11: shown twice, a picture would then stand twice too long. When beats
// come at two thirds of that rate or less for half a second, the game is too slow for this to matter or the rate is wrong: every picture is shown once, for ever longer.
uint32_t bones_plat_guard(uint32_t n, double now, float beat) { static double from, until, rest = 5000; static uint32_t shown; if (n < 2 || now < until) { from = 0; return 1; }
  if (!from) { from = now; shown = 0; } else if (now - from > 500) { double each = (now - from) / shown; from = 0; if (each > beat * 1.6) { until = now + rest; rest = rest < 300000 ? rest * 4 : rest; return 1; } from = now; shown = 0; } shown += n; return n; }
static uint32_t stood = 1; float bones_plat_pace(float ms) { paced = ms; return stood > 1 ? -beat_ms() : beat_ms(); }
void bones_plat_present(void) { begun = 1; float beat = paced > 0 ? beat_ms() : 0; stood = bones_plat_guard(bones_plat_stands(paced, beat), bones_plat_now_ms(), beat); if (card.present && !(PHONE && GET(away))) { card.present(stood); uncover(); } }
// Puts the game behind the others, as the home gesture does. Only Android has a key for that.
void bones_plat_leave(void) {
#if defined(SDL_PLATFORM_ANDROID)
  if (win) SDL_MinimizeWindow(win);
#endif
}
void bones_plat_rest(uint32_t us) { SDL_DelayNS(us * 1000ull); }
// Control and click is the right button of a Mac. Not where the game holds the mouse: there control may be the key to crouch, and who shoots shoots.
void bones_plat_capture_mouse(uint32_t on) { SDL_SetHint(SDL_HINT_MAC_CTRL_CLICK_EMULATE_RIGHT_CLICK, on ? "0" : "1"); if (win) SDL_SetWindowRelativeMouseMode(win, on); }
#if defined(SDL_PLATFORM_ANDROID)
// SDL puts the unseen field, which Android keeps above the keyboard, where the last `typing_at` said, and only when typing begins. So that waits for the place, which comes with
// the picture, or for the second look at the events without one; and it begins again when the place is another, as in the next field of a form.
static SDL_Rect typed; static int typing; // 0 no, 1 wanted, 2 wanted and once waited for, 3 begun
static void type_there(void) { SDL_SetTextInputArea(win, &typed, 0); SDL_StartTextInput(win); typing = 3; }
// Return on the keyboard of the screen puts it away, as in browsers. A finger on the field brings it back.
static void line_ends(const SDL_Event *e) { if (typing == 3 && e->key.scancode == SDL_SCANCODE_RETURN && SDL_ScreenKeyboardShown(win)) SDL_StopTextInput(win); }
static void typing_waits(void) { if (typing == 1) typing = 2; else if (typing == 2) type_there(); }
void bones_plat_keyboard(uint32_t on) { if (!win) return; if (!on) { if (typing) SDL_StopTextInput(win); typing = 0; typed = (SDL_Rect){ 0 }; } else if (typing != 3) typing = typing ? typing : 1; else if (!SDL_ScreenKeyboardShown(win)) type_there(); }
void bones_plat_typing_at(float x, float y, float w, float h) { SDL_Rect r = { (int)x, (int)y, (int)w, (int)h }; if (!win || !typing) return; int other = SDL_abs(r.y - typed.y) > r.h / 2; typed = r;
  if (typing != 3) type_there(); else if (other && SDL_ScreenKeyboardShown(win)) { SDL_StopTextInput(win); type_there(); } }
#else
static void typing_waits(void) {}
static void line_ends(const SDL_Event *e) { (void)e; }
// With a real keyboard at the phone SDL leaves the deletions to its keys, and a word that iOS corrects would come behind the wrong one: nothing is corrected then.
// Return ends a line of the one kind of field there is, and the keyboard goes, as in browsers; a finger on the field brings it back.
static void typing_on(void) {
#if defined(SDL_PLATFORM_IOS)
  SDL_SetHint(SDL_HINT_RETURN_KEY_HIDES_IME, SDL_HasKeyboard() ? "0" : "1");
#endif
  SDL_PropertiesID p = SDL_CreateProperties(); SDL_SetBooleanProperty(p, SDL_PROP_TEXTINPUT_AUTOCORRECT_BOOLEAN, !SDL_HasKeyboard()); SDL_StartTextInputWithProperties(win, p); SDL_DestroyProperties(p); }
void bones_plat_keyboard(uint32_t on) { if (win && !(PHONE && on && SDL_TextInputActive(win) && SDL_ScreenKeyboardShown(win))) { if (on && PHONE) typing_on(); else if (on) SDL_StartTextInput(win); else SDL_StopTextInput(win); } }
#endif
#if defined(BONES_HOST_TEST)
int bones_plat_slow_sound; // ms that the sound device of the tests takes to answer
#endif
static SDL_AudioStream *sound(void) { SDL_AudioSpec s = { SDL_AUDIO_F32, 2, 48000 };
#if defined(BONES_HOST_TEST)
  if (bones_plat_slow_sound) SDL_Delay((Uint32)bones_plat_slow_sound);
#endif
  return SDL_OpenAudioDeviceStream(SDL_AUDIO_DEVICE_DEFAULT_PLAYBACK, &s, NULL, NULL); }
// The sound opens beside the game, for some devices never answer: that of a remote desktop without its visitor, for one. A desktop waits a second for it, far longer than a healthy one takes, so that
// no first sound loses its beginning; a phone shows its picture at once. As long as it is `opening` nobody hears, and `queued` says so with a number that the mixer knows (engine/mixer). 2: it came to nothing.
static int opening, late; static SDL_Semaphore *answered; enum { PATIENT = 1000 };
static int SDLCALL sound_beside(void *u) { (void)u; double t = bones_plat_now_ms(); SDL_AudioStream *a = sound();
  if (a) { if (!GET(away)) SDL_ResumeAudioStreamDevice(a); PUT(au, a); if (GET(late)) fprintf(stderr, "[bones] the sound device answered after %.0f s: there is sound now\n", (bones_plat_now_ms() - t) / 1000); }
  else if (PHONE || GET(late)) fprintf(stderr, "[bones] no sound: %s\n", SDL_GetError());
  PUT(opening, !a && (PHONE || GET(late)) ? 2 : 0); SDL_SignalSemaphore(answered); return 0; }
uint32_t bones_plat_audio_open(void) { if (headless || GET(au) || GET(opening) == 1) return 48000; if (!SDL_InitSubSystem(SDL_INIT_AUDIO) || !(answered = SDL_CreateSemaphore(0))) return 0;
  PUT(opening, 1); SDL_Thread *t = SDL_CreateThread(sound_beside, "bones sound", NULL); if (!t) { PUT(opening, 0); return 0; } SDL_DetachThread(t); if (PHONE) return 48000;
  if (SDL_WaitSemaphoreTimeout(answered, PATIENT)) return GET(au) ? 48000 : 0;
  PUT(late, 1); fprintf(stderr, "[bones] the sound device of this machine does not answer: the game goes on in silence until it does\n"); return 48000; }
uint32_t bones_plat_audio_queued(void) { SDL_AudioStream *a = GET(au); return a ? (uint32_t)(SDL_GetAudioStreamQueued(a) / 8) : GET(opening) ? 48000 : 0; }
// Samples that lie in the device itself, behind those of `queued`: one piece plays while the next waits.
uint32_t bones_plat_audio_late(void) { SDL_AudioStream *a = GET(au); static int n; if (a && !n) { SDL_AudioSpec s; int k = 0; n = SDL_GetAudioDeviceFormat(SDL_GetAudioStreamDevice(a), &s, &k) && s.freq > 0 && k > 0 ? (int)((int64_t)k * 2 * 48000 / s.freq) : 960; if (n > 9600) n = 9600; } return a ? (uint32_t)n : 0; }
// BONES_SOUND=out.f32 keeps what a game without a window plays: 48000 pairs of floats per second.
void bones_plat_audio_push(const float *p, size_t n) { static FILE *f; static int asked; if (!asked++ && headless && getenv("BONES_SOUND")) f = fopen(getenv("BONES_SOUND"), "wb"); if (f) fwrite(p, 4, n, f); if (GET(au)) SDL_PutAudioStreamData(au, p, (int)(n * 4)); }
// What the interface says to a screen reader (engine/ui/reader.blood). `app.App.tell` calls it only in browsers yet: a bridge to the reader of a system begins here, and what the reader does goes
// into `bones_plat_poll` as event 19.
void bones_plat_tell(const uint8_t *p, size_t n) { (void)p; (void)n; }
void bones_plat_log(const uint8_t *p, size_t n) { fprintf(stderr, "%.*s\n", (int)n, p); }
// Windows also starts a full path with a drive or a backslash.
static int full_path(const uint8_t *p, size_t n) {
#if defined(_WIN32)
  if (n && (p[0] == '\\' || (n > 1 && p[1] == ':'))) return 1;
#endif
  return n && p[0] == '/'; }
static void path_of(char *o, size_t cap, const char *root, const uint8_t *p, size_t n) { snprintf(o, cap, "%s%.*s", full_path(p, n) ? "" : root, (int)n, p); }
// A fence for names that stand in files of strangers: see file_fence in plat.blood. The web host has the same rules.
static struct { int on; size_t n; uint8_t *root; } fence;
void bones_plat_file_fence(const uint8_t *p, size_t n, uint32_t on) { free(fence.root); fence.root = malloc(n + 1); fence.on = on != 0; fence.n = n; if (fence.root) memcpy(fence.root, p, n); }
// Names of devices on Windows, in any folder and with any ending: `aux`, `Con.txt`. Refused everywhere, so that no game works on one system only.
static int device(const uint8_t *p, size_t n) {
  static const char *w[] = { "con", "prn", "aux", "nul", "conin$", "conout$" }; char s[8]; size_t k = 0; while (k < n && p[k] != '.') k++; while (k && p[k - 1] == ' ') k--; if (k > 7) return 0;
  for (size_t i = 0; i < k; i++) s[i] = (char)(p[i] >= 'A' && p[i] <= 'Z' ? p[i] + 32 : p[i]); s[k] = 0; for (size_t i = 0; i < sizeof w / sizeof *w; i++) if (!strcmp(s, w[i])) return 1;
  if (strncmp(s, "com", 3) && strncmp(s, "lpt", 3)) return 0; const char *d = s + 3; return (d[0] >= '0' && d[0] <= '9' && !d[1]) || !strcmp(d, "\xc2\xb9") || !strcmp(d, "\xc2\xb2") || !strcmp(d, "\xc2\xb3"); }
static int bad_name(const uint8_t *p, size_t n) {
  int bad = !n || p[0] == '/' || p[0] == ' ';
  for (size_t i = 0; i < n && !bad; i++) { int c = p[i], d = i + 1 < n ? p[i + 1] : 0; bad = c < 32 || c == 127 || strchr("\\:%?#", c) || (c == '.' && d == '.') || (c == '/' && d == '/'); }
  for (size_t i = 0, k; i < n && !bad; i = k + 1) { k = i; while (k < n && p[k] != '/') k++; bad = device(p + i, k - i); }
  return bad; }
static int outside(const uint8_t *p, size_t n) {
  return fence.on && (!fence.root || n < fence.n || memcmp(p, fence.root, fence.n) || bad_name(p + fence.n, n - fence.n)); }
// Where a file really is, with every link followed; 0 when it is not there.
static int really(const char *f, char *o, size_t cap) {
#if defined(_WIN32)
  HANDLE h = CreateFileA(f, 0, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, NULL, OPEN_EXISTING, FILE_FLAG_BACKUP_SEMANTICS, NULL); if (h == INVALID_HANDLE_VALUE) return 0;
  DWORD k = GetFinalPathNameByHandleA(h, o, (DWORD)cap, 0); CloseHandle(h); return k && k < cap; }
#else
  char *r = realpath(f, NULL); int ok = r && strlen(r) < cap; if (ok) strcpy(o, r); free(r); return ok; }
#endif
// A link inside the folder may lead out of it: `f` ends in the `rest` letters that stand behind the root.
static int strays(const char *f, size_t rest) {
#if defined(__ANDROID__)
  if (*f != '/') return 0; // a package holds no links
#endif
  char root[2048], a[4096], b[4096]; size_t n = strlen(f); if (n < rest || n - rest >= sizeof root - 2) return 1; memcpy(root, f, n - rest); root[n - rest] = 0; if (!really(f, b, sizeof b)) { struct stat st; return !stat(f, &st); }
  if (!really(*root ? root : ".", a, sizeof a)) return 1; n = strlen(a); while (n && (a[n - 1] == '/' || a[n - 1] == '\\')) n--; return strncmp(a, b, n) || (b[n] != '/' && b[n] != '\\'); }
static void refused(const uint8_t *p, size_t n) { static int told; if (told < 20 && ++told) { fprintf(stderr, "[bones] not opened, because it does not lie in the game's folder: "); for (size_t i = 0; i < n && i < 200; i++) fputc(p[i] < 32 || p[i] == 127 ? '?' : p[i], stderr); fputc('\n', stderr); } }
// How much of `p` is the folder that a game's assets have in the repository, `games/NAME/assets/`; 0 when it does not begin so.
static size_t in_games(const uint8_t *p, size_t n) { if (n < 6 || memcmp(p, "games/", 6)) return 0; size_t k = 6; while (k < n && p[k] != '/') k++; if (k == 6 || n - k < 7 || memcmp(p + k, "/assets", 7)) return 0; k += 7; return k == n ? k : p[k] == '/' ? k + 1 : 0; }
// Assets come from $BONES_ASSETS, or the working folder, or beside the program (Contents/Resources in an app folder). A release holds them there
// without the folder they have in the repository, while a game goes on asking for `games/NAME/assets/FILE`. Gives how many letters of `p` were left out so.
static size_t asset_path(char *o, size_t cap, const uint8_t *p, size_t n, int local) {
  const char *r = getenv("BONES_ASSETS"), *base, *fresh = getenv("BONES_FRESH"); char root[1024]; struct stat st; size_t k = r ? 0 : in_games(p, n);
  // An app that is being made is not installed again for a changed file: it lies in a folder beside it (tools/agent/phone.mjs). Names of folders are not looked for there, for it holds only a few of their files.
  if (fresh && !r && k < n && !full_path(p, n)) { snprintf(root, sizeof root, "%s/", fresh); path_of(o, cap, root, p + k, n - k); if (!stat(o, &st) && (st.st_mode & S_IFMT) == S_IFREG) return k; }
  static int release; if (release && k && k < n && (base = SDL_GetBasePath())) { path_of(o, cap, base, p + k, n - k); if (!stat(o, &st)) return k; } // found so before: files are looked at many times a second
  snprintf(root, sizeof root, "%s/", r ? r : "."); path_of(o, cap, root, p, n);
  const char *s = getenv("BONES_SCRIPT"); if (!local && r && s && strlen(s) == n && !memcmp(s, p, n) && !stat(s, &st)) { snprintf(o, cap, "%s", s); return 0; } // named by whoever starts the game, from where they are
  if (r || !n || full_path(p, n) || !stat(o, &st) || !(base = SDL_GetBasePath())) return 0;
  path_of(o, cap, base, p, n); if (!k || !stat(o, &st)) return 0; if (k == n) { snprintf(o, cap, "%s", base); return k; }
  path_of(o, cap, base, p + k, n - k); if (!stat(o, &st)) { release = 1; return k; } path_of(o, cap, base, p, n); return 0; }
// How many letters of a name behind the fence must stay below the folder that is asked.
static size_t fenced(size_t n, size_t left_out) { size_t k = fence.on ? fence.n : 0; return n - (left_out > k ? left_out : k); }
static int64_t slurp(int i) { struct stat st; if (stat(files[i].path, &st) || (st.st_mode & S_IFMT) != S_IFREG || st.st_size > INT32_MAX) return -2;
#if defined(__ANDROID__)
  size_t all; void *in = *files[i].path == '/' ? NULL : SDL_LoadFile(files[i].path, &all); if (in) { if ((files[i].p = malloc(all ? all : 1))) memcpy(files[i].p, in, all); SDL_free(in); return files[i].p ? (int64_t)all : -2; }
#endif
  FILE *h = fopen(files[i].path, "rb"); if (!h) return -2;
  size_t m = (size_t)st.st_size, got = 0; if ((files[i].p = malloc(m ? m : 1))) got = fread(files[i].p, 1, m, h); int ok = files[i].p && !ferror(h); fclose(h); if (!ok) { free(files[i].p); files[i].p = NULL; } return ok ? (int64_t)got : -2; }
static void drop(uint32_t t) { free(files[t].p); files[t].p = NULL; PUT(files[t].used, 0); }
static int SDLCALL file_fill(void *arg) { uint32_t i = (uint32_t)(uintptr_t)arg; int64_t got = slurp((int)i), was = -1; if (!__atomic_compare_exchange_n(&files[i].n, &was, got, 0, __ATOMIC_ACQ_REL, __ATOMIC_ACQUIRE)) drop(i); return 0; }
// SDL frees a detached thread as it ends, and SDL_DetachThread still reads it then: so the thread waits until it has been let go.
static int SDLCALL file_thread(void *arg) { while (!GET(files[(uintptr_t)arg].go)) SDL_DelayNS(20000); return file_fill(arg); }
// Files that a graft put in the place of others, newest first. Main thread only: readers get a copy.
static struct over { struct over *next; uint8_t *v; size_t n, vn; double stamp; uint8_t path[]; } *overs; static double stamps = 1e15;
static struct over *over_of(const uint8_t *p, size_t n) { for (struct over *o = overs; o; o = o->next) if (o->n == n && !memcmp(o->path, p, n)) return o; return NULL; }
void bones_plat_file_put(const uint8_t *p, size_t n, const uint8_t *v, size_t vn) {
  for (struct over **at = &overs; *at; at = &(*at)->next) if ((*at)->n == n && !memcmp((*at)->path, p, n)) { struct over *o = *at; *at = o->next; free(o->v); free(o); break; }
  if (!vn || vn > INT32_MAX) return; struct over *o = malloc(sizeof *o + n); uint8_t *c = malloc(vn); if (!o || !c) { free(o); free(c); return; }
  memcpy(o->path, p, n); memcpy(c, v, vn); o->n = n; o->v = c; o->vn = vn; o->stamp = ++stamps; o->next = overs; overs = o; }
// 1 when the ticket was answered from there.
static int over_fill(uint32_t i, const uint8_t *p, size_t n) { struct over *o = over_of(p, n); if (!o || !(files[i].p = malloc(o->vn))) return 0; memcpy(files[i].p, o->v, o->vn); PUT(files[i].n, (int64_t)o->vn); return 1; }
static SDL_EnumerationResult SDLCALL dir_name(void *to, const char *dir, const char *name) { SDL_IOStream *o = to; char f[2300]; SDL_PathInfo q; snprintf(f, sizeof f, "%s%s", dir, name);
  if (*name != '.' && !strchr(name, '\n') && SDL_GetPathInfo(f, &q)) SDL_IOprintf(o, "%s%s\n", name, q.type == SDL_PATHTYPE_DIRECTORY ? "/" : ""); return SDL_ENUM_CONTINUE; }
int32_t bones_plat_dir_list(const uint8_t *p, size_t n, uint8_t *o, size_t cap) { char f[2048]; size_t k0 = asset_path(f, sizeof f, p, n, 0); if (fence.on && !(n == fence.n && !memcmp(p, fence.root, n)) && (outside(p, n) || strays(f, fenced(n, k0)))) return -1; SDL_IOStream *t = SDL_IOFromDynamicMem(); if (!t) return -1; int32_t m = -1;
  if (SDL_EnumerateDirectory(f, dir_name, t)) { int64_t k = SDL_TellIO(t); void *d = SDL_GetPointerProperty(SDL_GetIOProperties(t), SDL_PROP_IOSTREAM_DYNAMIC_MEMORY_POINTER, NULL); m = k > INT32_MAX ? -1 : (int32_t)k; if (m > 0 && d && cap >= (size_t)m) memcpy(o, d, (size_t)m); }
  SDL_CloseIO(t); return m; }
int32_t bones_plat_dropped(uint8_t *o, size_t cap) { if (!dropped) return -1; size_t m = strlen(drops[0]); if (m > cap) m = 0; memcpy(o, drops[0], m); free(drops[0]); memmove(drops, drops + 1, (size_t)--dropped * sizeof *drops); return (int32_t)m; }
// A store can opt into local reads without ever relaxing another store's fence.
static int file_path(char *path, size_t cap, const uint8_t *p, size_t n, int local) {
  if (outside(p, n) || (local && bad_name(p, n))) return 0;
  size_t k = asset_path(path, cap, p, n, local);
  if (over_of(p, n)) return 1;
  if (local || fence.on) {
    size_t len = strlen(path);
    if (len < n - k || memcmp(path + len - (n - k), p + k, n - k) || strays(path, fenced(n, k))) return 0;
  }
  return 1; }
// For whoever hands a file to the system by its path, as films are: 1 when it may be opened, 0 when it lies outside of the fence, -1 when a mod has put another in its place, which has no path.
// A release holds only the one of `intro.mp4` and `intro.webm` that its system plays: where the file is not there, the other is taken.
int bones_plat_asset_at(const uint8_t *p, size_t n, char *o, size_t cap) {
  if (!file_path(o, cap, p, n, 0)) { refused(p, n); return 0; } if (over_of(p, n)) return -1; struct stat st; if (!stat(o, &st)) return 1;
  static const char *const ends[] = { ".webm", ".mp4", ".mov", ".m4v" }; size_t k = n; while (k && p[k - 1] != '.' && p[k - 1] != '/') k--; char name[2048], f[2048]; if (!k || p[k - 1] != '.' || k > sizeof name - 8) return 1; memcpy(name, p, --k);
  for (size_t e = 0; e < sizeof ends / sizeof *ends; e++) { const size_t m = strlen(ends[e]); memcpy(name + k, ends[e], m + 1); if (file_path(f, sizeof f, (const uint8_t *)name, k + m, 0) && !stat(f, &st) && strlen(f) < cap) { memcpy(o, f, strlen(f) + 1); break; } }
  return 1; }
static uint32_t file_slot(const uint8_t *p, size_t n, int local) { uint32_t i = 1; while (i < 256 && GET(files[i].used)) i++; if (i == 256) { fprintf(stderr, "[bones] 255 files are being read at once; the next one is refused\n"); return 0; } files[i].p = NULL; files[i].n = -1; files[i].go = 0; files[i].used = 1; if (!file_path(files[i].path, sizeof files[i].path, p, n, local)) { *files[i].path = 0; files[i].n = -2; refused(p, n); } return i; }
uint32_t bones_plat_file_open(const uint8_t *p, size_t n) { stir(); uint32_t i = file_slot(p, n, 0); if (i && *files[i].path && !over_fill(i, p, n)) file_fill((void *)(uintptr_t)i); return i; }
static uint32_t file_start(const uint8_t *p, size_t n, int local) { uint32_t i = file_slot(p, n, local); if (i && *files[i].path && !over_fill(i, p, n)) { SDL_Thread *t = SDL_CreateThread(file_thread, "bones file", (void *)(uintptr_t)i); if (t) { SDL_DetachThread(t); PUT(files[i].go, 1); } else file_fill((void *)(uintptr_t)i); } return i; }
uint32_t bones_plat_file_start(const uint8_t *p, size_t n) { stir(); return file_start(p, n, 0); }
uint32_t bones_plat_asset_start(const uint8_t *p, size_t n) { return file_start(p, n, 1); }
static double file_time(const uint8_t *p, size_t n, int local) {
  char f[2048]; struct stat st; if (!file_path(f, sizeof f, p, n, local)) return -1;
  struct over *o = over_of(p, n); if (o) return o->stamp; if (stat(f, &st)) return -1;
#if defined(_WIN32)
  SDL_PathInfo s; return SDL_GetPathInfo(f, &s) ? s.modify_time / 1e6 : -1; } // stat knows whole seconds only here
#elif defined(__APPLE__)
  return st.st_mtimespec.tv_sec * 1e3 + st.st_mtimespec.tv_nsec / 1e6; }
#else
  return st.st_mtim.tv_sec * 1e3 + st.st_mtim.tv_nsec / 1e6; }
#endif
double bones_plat_file_time(const uint8_t *p, size_t n) { return file_time(p, n, 0); }
double bones_plat_asset_time(const uint8_t *p, size_t n) { return file_time(p, n, 1); }
int32_t bones_plat_file_size(uint32_t t) { return t && t < 256 && files[t].used ? (int32_t)GET(files[t].n) : -2; } // -1 pending, -2 failed
// Gives the ticket up, also while the file is still being read.
uint32_t bones_plat_file_read(uint32_t t, uint8_t *o, size_t n) { if (!t || t > 255 || !files[t].used) return 0; int64_t k = -1; if (__atomic_compare_exchange_n(&files[t].n, &k, -3, 0, __ATOMIC_ACQ_REL, __ATOMIC_ACQUIRE)) return 0; if (k == -3) return 0;
  k = k < 0 ? 0 : (size_t)k > n ? (int64_t)n : k; if (k) { memcpy(o, files[t].p, (size_t)k); built = 1; } drop(t); return (uint32_t)k; }
// Letters, digits, - and _ stay in a file name, the rest becomes %XX: two keys never share a file. Very long keys end in a hash.
static void save_path(char *o, size_t cap, const uint8_t *p, size_t n, int make) { const char *d = getenv("BONES_SAVE"); char *own = NULL; if (!d) d = own = SDL_GetPrefPath("bones", title_[0] ? title_ : "game"); if (d && make && !own) SDL_CreateDirectory(d);
  char k[256]; size_t m = 0, i = 0; uint64_t h = 14695981039346656037ull; for (size_t j = 0; j < n; j++) h = (h ^ p[j]) * 1099511628211ull;
  for (; i < n && m < 200; i++) { uint8_t c = p[i]; if ((c | 32) >= 'a' && (c | 32) <= 'z') k[m++] = (char)c; else if ((c >= '0' && c <= '9') || c == '-' || c == '_') k[m++] = (char)c; else m += (size_t)snprintf(k + m, 4, "%%%02X", c); }
  if (i < n) m += (size_t)snprintf(k + m, sizeof k - m, "~%016llx", (unsigned long long)h); k[m] = 0; snprintf(o, cap, "%s/%s.sav", d ? d : ".", k); SDL_free(own); }
static int32_t put_file(const char *f, const uint8_t *v, size_t vn) { FILE *h = fopen(f, "wb"); if (!h) return -1; size_t w = fwrite(v, 1, vn, h); return fclose(h) || w != vn ? -1 : 0; }
// Written beside the old save and then put in its place, so that a crash or a full disk never costs both.
int32_t bones_plat_store_set(const uint8_t *k, size_t kn, const uint8_t *v, size_t vn) { char f[2048], t[2056]; save_path(f, sizeof f, k, kn, 1); snprintf(t, sizeof t, "%s.new", f); if (put_file(t, v, vn) || !SDL_RenamePath(t, f)) { remove(t); return -1; } return 0; }
int32_t bones_plat_store_get(const uint8_t *k, size_t kn, uint8_t *o, size_t n) { char f[2048]; save_path(f, sizeof f, k, kn, 0); FILE *h = fopen(f, "rb"); if (!h) return -1; fseek(h, 0, SEEK_END); long m = ftell(h); fseek(h, 0, SEEK_SET); if (m > INT32_MAX) m = -1; if (m >= 0 && n >= (size_t)m && fread(o, 1, m, h) != (size_t)m) m = -1; fclose(h); return (int32_t)m; }
int32_t bones_plat_kept_get(const uint8_t *k, size_t kn, uint8_t *o, size_t n) { (void)k; (void)kn; (void)o; (void)n; return -2; }
void bones_plat_kept_put(const uint8_t *k, size_t kn, const uint8_t *v, size_t vn) { (void)k; (void)kn; (void)v; (void)vn; }
uint32_t bones_plat_is_web(void) { return 0; }
void bones_plat_clip_set(const uint8_t *p, size_t n) { char *s = win ? malloc(n + 1) : NULL; if (!s) return; memcpy(s, p, n); s[n] = 0; SDL_SetClipboardText(s); free(s); }
int32_t bones_plat_clip_get(uint8_t *o, size_t n) { if (!win || !SDL_HasClipboardText()) return -1; char *s = SDL_GetClipboardText(); if (!s) return -1; size_t m = strlen(s); if (m && m <= n) memcpy(o, s, m); SDL_free(s); return m > INT32_MAX ? -1 : (int32_t)m; }
void bones_plat_canvas(uint32_t lines) { (void)lines; }
#if !defined(SDL_PLATFORM_ANDROID)
void bones_plat_typing_at(float x, float y, float w, float h) { if (!win) return; float d = SDL_GetWindowPixelDensity(win); if (!(d > 0)) d = 1; SDL_Rect r = { (int)(x / d), (int)(y / d), (int)(w / d), (int)(h / d) }; SDL_SetTextInputArea(win, &r, 0); }
#endif
int32_t bones_plat_languages(uint8_t *o, size_t n) { int k = 0; SDL_Locale **l = SDL_GetPreferredLocales(&k); if (!l) return -1; char t[512]; size_t m = 0;
  for (int i = 0; i < k && m < sizeof t - 32; i++) { int w = snprintf(t + m, sizeof t - m, "%s%.8s%s%.8s", i ? "," : "", l[i]->language, l[i]->country ? "-" : "", l[i]->country ? l[i]->country : ""); if (w > 0) m += (size_t)w; }
  SDL_free(l); if (m && m <= n) memcpy(o, t, m); return m ? (int32_t)m : -1; }
// Fonts by their bare name: the game's own (fonts/NAME beside its assets), the engine's packs in a clone, then the system's; *NAME: the packs alone. No fence: only
// these folders are looked into, and only font files are read.
static int font_at(char *o, size_t cap, const char *dir, const char *sub, const char *name) { struct stat st; snprintf(o, cap, "%s%s%s", dir ? dir : "", sub, name); return dir && !stat(o, &st) && (st.st_mode & S_IFMT) == S_IFREG; }
static int font_path(char *o, size_t cap, const char *name) {
  const char *base = SDL_GetBasePath(), *r = getenv("BONES_ASSETS"); int packs = *name == '*'; name += packs; if (!packs && (font_at(o, cap, r ? r : ".", "/fonts/", name) || font_at(o, cap, base, "fonts/", name))) return 1;
  if (font_at(o, cap, ".", "/engine/ui/packs/", name) || font_at(o, cap, base, "../engine/ui/packs/", name)) return 1;
  if (packs) return 0;
#if defined(SDL_PLATFORM_IOS)
  // The same fonts as on a Mac lie in folders of their own there, without the spaces in their names, and some are called otherwise. Emoji and Chinese are missing here: ios.m has the system draw them.
  static const char *in[] = { "Core", "CoreAddition", "LanguageSupport", "AppFonts", "WebFonts", "CoreUI", "UnicodeSupport" }, *as[][2] = { { "\xe3\x83\x92\xe3\x83\xa9\xe3\x82\xae\xe3\x83\x8e\xe8\xa7\x92\xe3\x82\xb4\xe3\x82\xb7\xe3\x83\x83\xe3\x82\xaf W4.ttc", "HiraginoKakuGothic.ttc" }, { "Bangla Sangam MN.ttc", "KohinoorBangla.ttc" }, { "Gujarati Sangam MN.ttc", "KohinoorGujarati.ttc" },
    { "Telugu Sangam MN.ttc", "KohinoorTelugu.ttc" }, { "Tamil MN.ttc", "TamilSangamMN.ttc" }, { "Gurmukhi Sangam MN.ttc", "MuktaMahee.ttc" }, { "Kannada Sangam MN.ttc", "NotoSansKannada.ttc" }, { "Oriya Sangam MN.ttc", "NotoSansOriya.ttc" }, { "Kefa.ttc", "KefaIII.ttf" } };
  char close[256]; size_t k = 0; for (const char *c = name; *c && k < sizeof close - 1; c++) if (*c != ' ') close[k++] = *c; close[k] = 0; char dir[96];
  for (size_t i = 0; i < sizeof in / sizeof *in; i++) { snprintf(dir, sizeof dir, "/System/Library/Fonts/%s/", in[i]); if (font_at(o, cap, dir, "", close)) return 1; for (size_t j = 0; j < sizeof as / sizeof *as; j++) if (!strcmp(as[j][0], name) && font_at(o, cap, dir, "", as[j][1])) return 1; }
  return 0;
#elif defined(__APPLE__)
  const char *home = getenv("HOME"); return font_at(o, cap, "/System/Library/Fonts/", "", name) || font_at(o, cap, "/System/Library/Fonts/Supplemental/", "", name) || font_at(o, cap, "/Library/Fonts/", "", name) || font_at(o, cap, home, "/Library/Fonts/", name);
#elif defined(_WIN32)
  return font_at(o, cap, getenv("WINDIR"), "\\Fonts\\", name) || font_at(o, cap, getenv("LOCALAPPDATA"), "\\Microsoft\\Windows\\Fonts\\", name);
#elif defined(__ANDROID__)
  if (strstr(name, "ColorEmoji")) return 0; // layers of outlines since Android 13, which `ui` does not read: bones_plat_font_ink draws them
  return font_at(o, cap, "/system/fonts/", "", name) || font_at(o, cap, "/product/fonts/", "", name);
#else
  // Every distribution sorts its fonts into other folders.
  static char **all[4]; static int count[4], looked; const char *home = getenv("HOME"); char own[1024], old[1024]; snprintf(own, sizeof own, "%s/.local/share/fonts", home ? home : "/nowhere"); snprintf(old, sizeof old, "%s/.fonts", home ? home : "/nowhere");
  const char *dirs[4] = { "/usr/share/fonts", "/usr/local/share/fonts", own, old }; if (!looked) { looked = 1; for (int i = 0; i < 4; i++) all[i] = SDL_GlobDirectory(dirs[i], NULL, 0, &count[i]); }
  size_t n = strlen(name); for (int i = 0; i < 4; i++) for (int k = 0; all[i] && k < count[i]; k++) { size_t m = strlen(all[i][k]); if (m >= n && !strcmp(all[i][k] + m - n, name) && (m == n || all[i][k][m - n - 1] == '/')) { snprintf(o, cap, "%s/%s", dirs[i], all[i][k]); return 1; } }
  return 0;
#endif
}
static struct { SDL_IOStream *io; int64_t n; } faces[32];
uint32_t bones_plat_font_open(const uint8_t *p, size_t n) { char name[256], f[2048]; if (!n || n > 255 || memchr(p, '/', n) || memchr(p, '\\', n) || memchr(p, 0, n)) return 0; memcpy(name, p, n); name[n] = 0; if (!font_path(f, sizeof f, name)) return 0;
  uint32_t i = 1; while (i < 32 && faces[i].io) i++; if (i == 32) return 0; if (!(faces[i].io = SDL_IOFromFile(f, "rb"))) return 0; faces[i].n = SDL_GetIOSize(faces[i].io); return i; }
int32_t bones_plat_font_size(uint32_t t) { return t && t < 32 && faces[t].io && faces[t].n >= 0 && faces[t].n < INT32_MAX ? (int32_t)faces[t].n : -2; }
uint32_t bones_plat_font_part(uint32_t t, uint32_t at, uint8_t *o, size_t n) { if (!t || t >= 32 || !faces[t].io || SDL_SeekIO(faces[t].io, at, SDL_IO_SEEK_SET) < 0) return 0; return (uint32_t)SDL_ReadIO(faces[t].io, o, n); }
void bones_plat_font_close(uint32_t t) { if (t && t < 32 && faces[t].io) { SDL_CloseIO(faces[t].io); faces[t].io = NULL; } }
#if !defined(SDL_PLATFORM_ANDROID) && !defined(SDL_PLATFORM_IOS) // android.c, ios.m
int32_t bones_plat_font_ink(const uint8_t *p, size_t n, float em, uint32_t thick, float *f, size_t fn, uint8_t *o, size_t cap) { (void)p; (void)n; (void)em; (void)thick; (void)f; (void)fn; (void)o; (void)cap; return -1; } // see engine/ui/chain.blood: natively the system's font files do
#endif
int32_t bones_plat_font_png(const uint8_t *p, size_t n, uint32_t *wh, size_t k, uint8_t *o, size_t cap) { if (k < 2) return -1; SDL_IOStream *io = SDL_IOFromConstMem(p, n); SDL_Surface *a = io ? SDL_LoadPNG_IO(io, true) : NULL, *b = a ? SDL_ConvertSurface(a, SDL_PIXELFORMAT_RGBA32) : NULL; int32_t m = -1; SDL_DestroySurface(a);
  if (b && b->w > 0 && b->h > 0 && b->w < 1024 && b->h < 1024 && (size_t)(b->w * b->h * 4) <= cap) { wh[0] = (uint32_t)b->w; wh[1] = (uint32_t)b->h; m = b->w * b->h * 4; for (int y = 0; y < b->h; y++) memcpy(o + y * b->w * 4, (uint8_t *)b->pixels + y * b->pitch, (size_t)b->w * 4); }
  SDL_DestroySurface(b); return m; }
uint32_t bones_plat_headless(void) { return headless; }
// Makes the folders that are missing on the way.
int32_t bones_plat_file_write(const uint8_t *p, size_t n, const uint8_t *v, size_t vn) { char f[2048]; path_of(f, sizeof f, "", p, n); if (!put_file(f, v, vn)) return 0; char *s = strrchr(f, '/');
#if defined(_WIN32)
  char *b = strrchr(f, '\\'); if (b && (!s || b > s)) s = b;
#endif
  if (!s || s == f) return -1; char c = *s; *s = 0; SDL_CreateDirectory(f); *s = c; return put_file(f, v, vn); }
int32_t bones_plat_env(const uint8_t *k, size_t kn, uint8_t *o, size_t n) { char b[256]; if (kn > 255) return -1; memcpy(b, k, kn); b[kn] = 0; const char *v = getenv(b); if (!v) return -1; size_t m = strlen(v); if (m > n) m = n; memcpy(o, v, m); return (int32_t)m; }
