// A release for Linux whose game names no video is linked with this in the place of film.c, webm.c and the player behind them, and holds nothing of the three: tools/pack.sh asks the linker to --wrap these six.
#include <stddef.h>
#include <stdint.h>
#include <string.h>
uint32_t __wrap_bones_gpu_video_open(const uint8_t *p, size_t n, uint32_t how) { (void)p; (void)n; (void)how; return 0; }
void __wrap_bones_gpu_video_do(uint32_t id, uint32_t what, float a, float b, float c) { (void)id; (void)what; (void)a; (void)b; (void)c; }
uint32_t __wrap_bones_gpu_video_facts(uint32_t id, float *o, size_t n) { (void)id; memset(o, 0, n * sizeof *o); return 5; } // it failed
uint32_t __wrap_bones_gpu_video_show(uint32_t id, uint32_t to, float at) { (void)id; (void)to; (void)at; return 0; }
uint32_t __wrap_bones_gpu_video_sound(uint32_t id, int32_t lead, float *o, size_t n) { (void)id; (void)lead; memset(o, 0, n * sizeof *o); return 0; }
uint32_t __wrap_bones_gpu_video_why(uint32_t id, uint8_t *o, size_t n) { static const char s[] = "no file of this game named a video when it was packed, so the player was left out"; (void)id; const size_t k = sizeof s - 1 < n ? sizeof s - 1 : n; memcpy(o, s, k); return (uint32_t)k; }
