// The way into a game on iPhone and iPad. SDL_main.h turns `main` into what UIKit starts; the game's two entry points come from its static library, as Blood builds it for
// `ios-arm64` and `ios-sim-arm64`. tools/agent/ios.mjs compiles this together with the C of engine/plat and engine/rhi.
#include <SDL3/SDL.h>
#include <SDL3/SDL_main.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <TargetConditionals.h>
#include <unistd.h>

extern int bones_quit; // platform.c: the window is gone, or there never was one
uint64_t bones_start(void); void bones_frame(uint64_t game);
int32_t blood_last_trap_code(void); const char *blood_last_trap_msg(void);

// After a trap a library only answers 0 and would go on with half a frame behind it. An app ends there, so that the system writes a report and a tool reads why.
static void whole(void) { if (!blood_last_trap_code()) return; const char *m = blood_last_trap_msg(); fprintf(stderr, "blood trap: %s\n", m ? m : "?"); fflush(NULL); abort(); }

int bones_plat_rests(void); // platform.c: another app is in front, and the game has had its frame to save in
static uint64_t game; static long most, k;
static void SDLCALL frame(void *u) { (void)u; if (bones_quit || bones_plat_rests()) return; bones_frame(game); whole(); if (most && ++k >= most) { fflush(NULL); exit(0); } }
// A simulator always has the keyboard of its Mac, a phone in the hand has none, and SDL treats the two apart. So the simulator plays the phone; BONES_KEYS=1 leaves it its keyboard.
static void bare_hands(void) {
#if TARGET_OS_SIMULATOR
  void SDL_RemoveKeyboard(SDL_KeyboardID id); const char *keep = getenv("BONES_KEYS"); if (keep && *keep == '1') return;
  int n = 0; SDL_KeyboardID *all = SDL_GetKeyboards(&n); for (int i = 0; i < n; i++) SDL_RemoveKeyboard(all[i]); SDL_free(all);
#endif
}
// The system may stop the game right after this: when no picture came since it was told, it gets its frame now.
static bool SDLCALL leaving(void *u, SDL_Event *e) { if (e->type == SDL_EVENT_DID_ENTER_BACKGROUND) frame(u); if (e->type == SDL_EVENT_KEYBOARD_ADDED) bare_hands();
#ifdef BONES_CABLE
  void bones_link_again(void); static int away; // link.c. The front is told at the first start, too, when somebody may be connected already
  if (e->type == SDL_EVENT_DID_ENTER_BACKGROUND) away = 1; if (e->type == SDL_EVENT_DID_ENTER_FOREGROUND && away) { away = 0; bones_link_again(); }
#endif
  return true; }

// The screen calls for each picture, and `main` ends at once: a loop of ours would keep UIKit from its own work, such as the keyboard, and from everything that waits until the app is idle.
int main(int argc, char **argv) {
  (void)argc; (void)argv; setvbuf(stderr, NULL, _IOLBF, 0);
#ifdef BONES_CABLE
  chdir(getenv("TMPDIR") ?: "/"); // a Mac on the cable names a picture without knowing where this app lives, and fetches it from there
#endif
  const char *n = getenv("BONES_FRAMES"); most = n ? atol(n) : 0; // for tools: so many pictures, then the end
  game = bones_start(); whole(); bare_hands(); int count = 0; SDL_Window **w = SDL_GetWindows(&count);
  if (count) { SDL_AddEventWatch(leaving, NULL); SDL_SetiOSAnimationCallback(w[0], 1, frame, NULL); } SDL_free(w); fflush(NULL);
  return 0; // an app does not end itself: the system closes it
}
