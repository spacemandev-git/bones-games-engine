// The way into a game on iPhone and iPad. SDL_main.h turns `main` into what UIKit starts; the game's two entry points come from its static library, as Blood builds it for
// `ios-arm64` and `ios-sim-arm64`. tools/agent/ios.mjs compiles this together with the C of engine/plat and engine/rhi.
#include <SDL3/SDL.h>
#include <SDL3/SDL_main.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

extern int bones_quit; // platform.c: the window is gone, or there never was one
uint64_t bones_start(void); void bones_frame(uint64_t game);
int32_t blood_last_trap_code(void); const char *blood_last_trap_msg(void);

// After a trap a library only answers 0 and would go on with half a frame behind it. An app ends there, so that the system writes a report and a tool reads why.
static void whole(void) { if (!blood_last_trap_code()) return; const char *m = blood_last_trap_msg(); fprintf(stderr, "blood trap: %s\n", m ? m : "?"); fflush(NULL); abort(); }

int main(int argc, char **argv) {
  (void)argc; (void)argv; setvbuf(stderr, NULL, _IOLBF, 0);
  const char *n = getenv("BONES_FRAMES"); long most = n ? atol(n) : 0, k = 0; // for tools: so many pictures, then the end
  uint64_t game = bones_start(); whole();
  while (!bones_quit && (!most || k < most)) { bones_frame(game); whole(); k++; }
  fflush(NULL); if (most) exit(0);
  return 0; // an app does not end itself: SDL leaves it standing, and the system closes it
}
