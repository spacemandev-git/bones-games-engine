// The host ABI: implemented by native/*.c (wgpu-native + SDL3) and web/host.js (WebGPU + DOM). Keep both in step.
#pragma once
#include <stdint.h>
#include <stddef.h>
#include <webgpu/webgpu.h>
#include <webgpu/wgpu.h>
void bones_fail(const char *fmt, ...);
int32_t bones_gpu_start(WGPUInstance inst, WGPUSurface surf, uint32_t w, uint32_t h);
void bones_gpu_resize(uint32_t w, uint32_t h);
// What the picture measures now: never 0, never more than the GPU takes.
void bones_gpu_size(uint32_t *w, uint32_t *h);
// The GPU was reset or removed; nothing will be drawn any more.
int bones_gpu_lost(void);
void bones_gpu_present(void);
// Set where a pipeline is made or a file read; bones_plat_built clears it.
extern int bones_built;
// Tells a tool that waits for the link how far the start has come.
void bones_link_start(uint32_t pipelines, int drawn);
WGPUInstance bones_gpu_instance(void);
