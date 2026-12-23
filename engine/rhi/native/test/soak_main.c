// Plays a game made with `blood build --emit staticlib` for BONES_FRAMES frames, so tools/soak.sh can link it with a sanitized host.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
void __blood_rt_init(void);
uint64_t bones_start(void);
void bones_frame(uint64_t game);
int main(void) {
  const char *n = getenv("BONES_FRAMES"); __blood_rt_init(); uint64_t g = bones_start();
  for (int i = n ? atoi(n) : 600; i--;) bones_frame(g);
  // Not `exit`: a driver may still compile shaders on its own thread, and its exit handlers free what that thread reads.
  fflush(NULL); _exit(0);
}
