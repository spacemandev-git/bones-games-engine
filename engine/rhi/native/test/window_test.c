// The window of an Android game goes on one thread while the game draws into it on another (window_android.h). Here a made-up window goes and comes 300 times while a made-up game touches it all the time: never while it
// is gone, and never one for the other. tools/test-host.sh builds and runs it on Linux.
#include "../../../plat/native/window_android.h"
#include <assert.h>
#include <stdio.h>
#include <unistd.h>
static int real, over, touches; static uint32_t number; // the window as the system knows it: whether it is there, and which
static void *game(void *u) { (void)u; uint32_t mine = 0; while (!__atomic_load_n(&over, __ATOMIC_ACQUIRE)) {
    uint32_t now = window_hold(); if (now) { uint32_t again = window_hold(); assert(again == now || !again); window_let(); mine = now; } // one hold inside the other, as when a picture is shown and the window set up anew: 0 once the system waits for it
    for (int i = 0; now && i < 5; i++) { assert(__atomic_load_n(&real, __ATOMIC_ACQUIRE) && mine == __atomic_load_n(&number, __ATOMIC_ACQUIRE)); touches++; usleep(50); }
    window_let(); usleep(20); } return NULL; }
static void *stuck(void *u) { (void)u; window_hold(); usleep(1500000); window_let(); return NULL; }
int main(void) { pthread_t t; assert(!window_hold()); window_let(); assert(!pthread_create(&t, NULL, game, NULL));
  for (uint32_t i = 1; i <= 300; i++) { __atomic_store_n(&number, i, __ATOMIC_RELEASE); __atomic_store_n(&real, 1, __ATOMIC_RELEASE); window_comes(); usleep(i * 7 % 900); assert(window_goes(3)); __atomic_store_n(&real, 0, __ATOMIC_RELEASE); usleep(i % 50); }
  __atomic_store_n(&over, 1, __ATOMIC_RELEASE); pthread_join(t, NULL); assert(touches > 100); window_comes(); assert(!pthread_create(&t, NULL, stuck, NULL)); usleep(100000); assert(!window_goes(1)); pthread_join(t, NULL); // a driver that hangs does not hold the system for ever
  assert(window_goes(1)); puts("nobody touches a window that is gone"); return 0; }
