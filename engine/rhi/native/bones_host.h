// The host ABI: implemented by native/*.c (wgpu-native + SDL3) and web/host.js (WebGPU + DOM). Keep both in step.
#pragma once
#include <stdint.h>
#include <stddef.h>
#include <webgpu/webgpu.h>
#include <webgpu/wgpu.h>
void bones_fail(const char *fmt, ...);
int32_t bones_gpu_start(WGPUInstance inst, WGPUSurface surf, uint32_t w, uint32_t h);
void bones_gpu_resize(uint32_t w, uint32_t h);
void bones_gpu_present(void);
WGPUInstance bones_gpu_instance(void);
