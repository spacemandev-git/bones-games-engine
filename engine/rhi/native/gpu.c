#include "bones_host.h"
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { void **p; uint32_t n, cap; uint32_t *fr; uint32_t nf, cf; } Tab;
static Tab T[9]; // 1 buffer 2 texture 3 view 4 sampler 5 shader 6 layout 7 group 8 pipeline(render|compute)
enum { BUF = 1, TEX, VIEW, SAMP, SHAD, LAY, GRP, PIPE };
typedef struct { WGPUTexture t; WGPUTextureView v; } TexRec;
typedef struct { WGPURenderPipeline r; WGPUComputePipeline c; } PipeRec;
typedef struct { WGPUBuffer b; uint64_t size; int done; } Read;
static WGPUInstance I; static WGPUAdapter A; static WGPUDevice D; static WGPUQueue Q; static WGPUSurface S;
static WGPUTextureFormat SF; static uint32_t W, H; static char err[4096]; static uint32_t errn, errcount;
static Read reads[256]; static WGPUQuerySet qs; static WGPUBuffer qres, qmap; static int qstate, has_ts, watch; static uint64_t qused, qpend; static float ms[64];
static void print_times(void);
// Slots 1 to 64 are the caller's. With BONES_TIMES=1 every other pass gets one of the next 64, and a table is printed at the end.
static uint32_t presents, extra, extrap; static uint64_t now_, nowp; static float *seen[129]; static uint32_t seenn[129], framesn;
static WGPULimits lim;

static uint32_t put(int k, void *v) { Tab *t = &T[k]; if (!v) return 0; if (t->nf) { uint32_t i = t->fr[--t->nf]; t->p[i] = v; return i; }
  if (!t->n) t->n = 1; if (t->n >= t->cap) { t->cap = t->cap ? t->cap * 2 : 64; t->p = realloc(t->p, t->cap * sizeof(void *)); } t->p[t->n] = v; return t->n++; }
static void *get(int k, uint32_t i) { Tab *t = &T[k]; if (!i || i >= t->n || !t->p[i]) { bones_fail("bad handle: kind %d id %u", k, i); return NULL; } return t->p[i]; }
void bones_fail(const char *fmt, ...) { char b[3000]; va_list a; va_start(a, fmt); int n = vsnprintf(b, sizeof b, fmt, a); va_end(a); if (n > (int)sizeof b - 1) n = sizeof b - 1;
  errcount++; fprintf(stderr, "[bones gpu] %s\n", b); if (errn + n + 1 < sizeof err) { memcpy(err + errn, b, n); errn += n; err[errn++] = '\n'; } }
static WGPUStringView sv(const char *s, size_t n) { return (WGPUStringView){ s, n }; }
static float F(uint32_t u) { float f; memcpy(&f, &u, 4); return f; }

static const WGPUTextureFormat FMT[] = { 0, WGPUTextureFormat_R8Unorm, WGPUTextureFormat_RG8Unorm, WGPUTextureFormat_RGBA8Unorm, WGPUTextureFormat_RGBA8UnormSrgb, WGPUTextureFormat_BGRA8Unorm, WGPUTextureFormat_BGRA8UnormSrgb,
  WGPUTextureFormat_R16Float, WGPUTextureFormat_RG16Float, WGPUTextureFormat_RGBA16Float, WGPUTextureFormat_R32Float, WGPUTextureFormat_RG32Float, WGPUTextureFormat_RGBA32Float, WGPUTextureFormat_R32Uint, WGPUTextureFormat_RG32Uint, WGPUTextureFormat_RGBA32Uint,
  WGPUTextureFormat_R8Uint, WGPUTextureFormat_RGBA8Uint, WGPUTextureFormat_RG11B10Ufloat, WGPUTextureFormat_RGB10A2Unorm, WGPUTextureFormat_Depth32Float, WGPUTextureFormat_Depth24Plus, WGPUTextureFormat_Depth16Unorm, WGPUTextureFormat_Depth24PlusStencil8,
  WGPUTextureFormat_R16Uint, WGPUTextureFormat_R32Sint, WGPUTextureFormat_RGBA8Snorm, WGPUTextureFormat_RG16Uint,
  [40] = WGPUTextureFormat_BC1RGBAUnorm, WGPUTextureFormat_BC1RGBAUnormSrgb, WGPUTextureFormat_BC3RGBAUnorm, WGPUTextureFormat_BC3RGBAUnormSrgb, WGPUTextureFormat_BC4RUnorm, WGPUTextureFormat_BC5RGUnorm, WGPUTextureFormat_BC7RGBAUnorm, WGPUTextureFormat_BC7RGBAUnormSrgb };
static const WGPUVertexFormat VF[] = { 0, WGPUVertexFormat_Float32, WGPUVertexFormat_Float32x2, WGPUVertexFormat_Float32x3, WGPUVertexFormat_Float32x4, WGPUVertexFormat_Uint32, WGPUVertexFormat_Uint32x2, WGPUVertexFormat_Uint32x3, WGPUVertexFormat_Uint32x4,
  WGPUVertexFormat_Unorm8x4, WGPUVertexFormat_Snorm8x4, WGPUVertexFormat_Uint8x4, WGPUVertexFormat_Uint16x2, WGPUVertexFormat_Uint16x4, WGPUVertexFormat_Unorm16x2, WGPUVertexFormat_Unorm16x4, WGPUVertexFormat_Snorm16x2, WGPUVertexFormat_Snorm16x4, WGPUVertexFormat_Float16x2, WGPUVertexFormat_Float16x4, WGPUVertexFormat_Sint32 };
static WGPUTextureFormat fmt(uint32_t f) { if (f >= sizeof FMT / sizeof *FMT) { bones_fail("bad texture format %u", f); return 0; } return FMT[f]; }
static const WGPUTextureViewDimension VD[] = { 0, WGPUTextureViewDimension_1D, WGPUTextureViewDimension_2D, WGPUTextureViewDimension_2DArray, WGPUTextureViewDimension_Cube, WGPUTextureViewDimension_CubeArray, WGPUTextureViewDimension_3D };

static void on_adapter(WGPURequestAdapterStatus s, WGPUAdapter a, WGPUStringView m, void *u, void *v) { if (s == WGPURequestAdapterStatus_Success) A = a; else bones_fail("adapter: %.*s", (int)m.length, m.data); }
static void on_device(WGPURequestDeviceStatus s, WGPUDevice d, WGPUStringView m, void *u, void *v) { if (s == WGPURequestDeviceStatus_Success) D = d; else bones_fail("device: %.*s", (int)m.length, m.data); }
static char **smsg; static uint32_t smsgn; static char *trying; static int in_try; // compile messages of bones_gpu_try_shader
static void on_err(WGPUDevice const *d, WGPUErrorType t, WGPUStringView m, void *u, void *v) { if (in_try) { if (!trying) trying = strndup(m.data, m.length); return; } bones_fail("%.*s", (int)m.length, m.data); }

WGPUInstance bones_gpu_instance(void) { if (!I) I = wgpuCreateInstance(NULL); return I; }
static void make_target(void) { TexRec *r = T[TEX].n > 1 ? T[TEX].p[1] : calloc(1, sizeof *r); if (r->v) wgpuTextureViewRelease(r->v); if (r->t) wgpuTextureRelease(r->t);
  WGPUTextureDescriptor d = { .usage = WGPUTextureUsage_RenderAttachment | WGPUTextureUsage_CopySrc | WGPUTextureUsage_CopyDst | WGPUTextureUsage_TextureBinding, .dimension = WGPUTextureDimension_2D, .size = { W, H, 1 }, .format = WGPUTextureFormat_BGRA8Unorm, .mipLevelCount = 1, .sampleCount = 1 };
  r->t = wgpuDeviceCreateTexture(D, &d); r->v = wgpuTextureCreateView(r->t, NULL); if (T[TEX].n <= 1) put(TEX, r); }
static void config_surface(void) { if (!S) return; WGPUSurfaceConfiguration c = { .device = D, .format = SF, .usage = WGPUTextureUsage_RenderAttachment | WGPUTextureUsage_CopyDst, .width = W, .height = H, .alphaMode = WGPUCompositeAlphaMode_Auto, .presentMode = WGPUPresentMode_Fifo }; wgpuSurfaceConfigure(S, &c); }
int32_t bones_gpu_start(WGPUInstance inst, WGPUSurface surf, uint32_t w, uint32_t h) {
  if (D) return 0; I = inst; S = surf; W = w; H = h; SF = WGPUTextureFormat_BGRA8Unorm;
  WGPURequestAdapterOptions o = { .compatibleSurface = S, .powerPreference = WGPUPowerPreference_HighPerformance, .featureLevel = WGPUFeatureLevel_Core };
  wgpuInstanceRequestAdapter(I, &o, (WGPURequestAdapterCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_adapter }); if (!A) return -1;
  WGPUFeatureName want[] = { WGPUFeatureName_TimestampQuery, WGPUFeatureName_Float32Filterable, WGPUFeatureName_RG11B10UfloatRenderable, WGPUFeatureName_IndirectFirstInstance, WGPUFeatureName_TextureCompressionBC, WGPUFeatureName_BGRA8UnormStorage }, f[8]; size_t nf = 0;
  for (size_t i = 0; i < sizeof want / sizeof *want; i++) if (wgpuAdapterHasFeature(A, want[i])) f[nf++] = want[i];
  has_ts = wgpuAdapterHasFeature(A, WGPUFeatureName_TimestampQuery);
  wgpuAdapterGetLimits(A, &lim); lim.nextInChain = NULL;
  WGPUDeviceDescriptor d = { .requiredFeatureCount = nf, .requiredFeatures = f, .requiredLimits = &lim, .uncapturedErrorCallbackInfo = { .callback = on_err } };
  wgpuAdapterRequestDevice(A, &d, (WGPURequestDeviceCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_device }); if (!D) return -2;
  Q = wgpuDeviceGetQueue(D); config_surface(); make_target();
  const char *times = getenv("BONES_TIMES"); watch = has_ts && times && *times == '1'; if (watch) atexit(print_times);
  if (has_ts) { WGPUQuerySetDescriptor q = { .type = WGPUQueryType_Timestamp, .count = 256 }; qs = wgpuDeviceCreateQuerySet(D, &q);
    WGPUBufferDescriptor b = { .usage = WGPUBufferUsage_QueryResolve | WGPUBufferUsage_CopySrc, .size = 2048 }; qres = wgpuDeviceCreateBuffer(D, &b); b.usage = WGPUBufferUsage_MapRead | WGPUBufferUsage_CopyDst; qmap = wgpuDeviceCreateBuffer(D, &b); }
  return 0; }
void bones_gpu_resize(uint32_t w, uint32_t h) { if (!w || !h || (w == W && h == H)) return; W = w; H = h; config_surface(); make_target(); }
static void read_timers(void);
void bones_gpu_present(void) { presents++; read_timers(); if (S) { WGPUSurfaceTexture st = { 0 }; wgpuSurfaceGetCurrentTexture(S, &st);
    if (st.status == WGPUSurfaceGetCurrentTextureStatus_SuccessOptimal || st.status == WGPUSurfaceGetCurrentTextureStatus_SuccessSuboptimal) {
      WGPUCommandEncoder e = wgpuDeviceCreateCommandEncoder(D, NULL); WGPUTexelCopyTextureInfo a = { .texture = ((TexRec *)T[TEX].p[1])->t }, b = { .texture = st.texture }; WGPUExtent3D x = { W, H, 1 };
      wgpuCommandEncoderCopyTextureToTexture(e, &a, &b, &x); WGPUCommandBuffer c = wgpuCommandEncoderFinish(e, NULL); wgpuQueueSubmit(Q, 1, &c); wgpuCommandBufferRelease(c); wgpuCommandEncoderRelease(e); wgpuSurfacePresent(S); } else config_surface();
    if (st.texture) wgpuTextureRelease(st.texture); }
  // Without a window nothing paces the game: wait now and then, or a gigabyte of unfinished frames piles up.
  static unsigned k; wgpuDevicePoll(D, !S && (watch || ++k % 4 == 0), NULL); } // while timing, each frame has the GPU to itself

uint32_t bones_gpu_caps(uint32_t *o, size_t n) { uint32_t v[] = { 0, has_ts, lim.maxTextureDimension2D, lim.maxStorageBuffersPerShaderStage, (uint32_t)(lim.maxStorageBufferBindingSize > 0xffffffffu ? 0xffffffffu : lim.maxStorageBufferBindingSize), lim.minUniformBufferOffsetAlignment, lim.maxComputeInvocationsPerWorkgroup, wgpuDeviceHasFeature(D, WGPUFeatureName_Float32Filterable), wgpuDeviceHasFeature(D, WGPUFeatureName_TextureCompressionBC), lim.maxStorageTexturesPerShaderStage, lim.maxSampledTexturesPerShaderStage, lim.maxColorAttachments };
  uint32_t k = sizeof v / 4; for (uint32_t i = 0; i < k && i < n; i++) o[i] = v[i]; return k; }
uint32_t bones_gpu_error(uint8_t *o, size_t n) { uint32_t k = errn < n ? errn : (uint32_t)n; memcpy(o, err, k); errn = 0; return k; }
uint32_t bones_gpu_error_count(void) { return errcount; }
uint32_t bones_gpu_buffer(uint32_t size, uint32_t usage) { WGPUBufferDescriptor d = { .usage = usage, .size = (size + 3u) & ~3u }; return put(BUF, wgpuDeviceCreateBuffer(D, &d)); }
void bones_gpu_write_buffer(uint32_t b, uint32_t off, const uint8_t *p, size_t n) { WGPUBuffer x = get(BUF, b); if (!x || !n) return; size_t k = n & ~(size_t)3; if (k) wgpuQueueWriteBuffer(Q, x, off, p, k); if (n - k) { uint8_t t[4] = { 0 }; memcpy(t, p + k, n - k); wgpuQueueWriteBuffer(Q, x, off + k, t, 4); } }
uint32_t bones_gpu_texture(const uint32_t *d, size_t n) { TexRec *r = calloc(1, sizeof *r);
  WGPUTextureDescriptor t = { .usage = d[7], .dimension = d[0] == 1 ? WGPUTextureDimension_1D : d[0] == 3 ? WGPUTextureDimension_3D : WGPUTextureDimension_2D, .size = { d[1], d[2], d[3] }, .mipLevelCount = d[4], .sampleCount = d[5], .format = fmt(d[6]) };
  r->t = wgpuDeviceCreateTexture(D, &t); return put(TEX, r); }
void bones_gpu_write_texture(uint32_t t, const uint32_t *r, size_t rn, const uint8_t *p, size_t n) { TexRec *x = get(TEX, t); if (!x) return; // mip,x,y,z,w,h,d,bytes_per_row,rows
  WGPUTexelCopyTextureInfo i = { .texture = x->t, .mipLevel = r[0], .origin = { r[1], r[2], r[3] } }; WGPUTexelCopyBufferLayout l = { .bytesPerRow = r[7], .rowsPerImage = r[8] }; WGPUExtent3D e = { r[4], r[5], r[6] }; wgpuQueueWriteTexture(Q, &i, p, n, &l, &e); }
uint32_t bones_gpu_view(const uint32_t *d, size_t n) { TexRec *x = get(TEX, d[0]); if (!x) return 0; // tex,dim,base_mip,mips,base_layer,layers,aspect,format
  WGPUTextureViewDescriptor v = { .dimension = VD[d[1]], .baseMipLevel = d[2], .mipLevelCount = d[3] ? d[3] : WGPU_MIP_LEVEL_COUNT_UNDEFINED, .baseArrayLayer = d[4], .arrayLayerCount = d[5] ? d[5] : WGPU_ARRAY_LAYER_COUNT_UNDEFINED, .aspect = d[6] == 1 ? WGPUTextureAspect_StencilOnly : d[6] == 2 ? WGPUTextureAspect_DepthOnly : WGPUTextureAspect_All, .format = fmt(d[7]) };
  return put(VIEW, wgpuTextureCreateView(x->t, &v)); }
static WGPUTextureView view(uint32_t id) { if (id & 0x80000000u) { TexRec *x = get(TEX, id & 0x7fffffffu); if (!x) return NULL; if (!x->v) x->v = wgpuTextureCreateView(x->t, NULL); return x->v; } return id ? get(VIEW, id) : NULL; }
uint32_t bones_gpu_sampler(const uint32_t *d, size_t n) { static const WGPUAddressMode am[] = { WGPUAddressMode_ClampToEdge, WGPUAddressMode_Repeat, WGPUAddressMode_MirrorRepeat };
  WGPUSamplerDescriptor s = { .addressModeU = am[d[0]], .addressModeV = am[d[1]], .addressModeW = am[d[2]], .magFilter = d[3] ? WGPUFilterMode_Linear : WGPUFilterMode_Nearest, .minFilter = d[4] ? WGPUFilterMode_Linear : WGPUFilterMode_Nearest, .mipmapFilter = d[5] ? WGPUMipmapFilterMode_Linear : WGPUMipmapFilterMode_Nearest, .compare = d[6], .maxAnisotropy = d[7] ? d[7] : 1, .lodMinClamp = F(d[8]), .lodMaxClamp = F(d[9]) };
  return put(SAMP, wgpuDeviceCreateSampler(D, &s)); }
uint32_t bones_gpu_shader(const uint8_t *p, size_t n) { WGPUShaderSourceWGSL w = { .chain = { .sType = WGPUSType_ShaderSourceWGSL }, .code = sv((const char *)p, n) }; WGPUShaderModuleDescriptor d = { .nextInChain = &w.chain }; return put(SHAD, wgpuDeviceCreateShaderModule(D, &d)); }
uint32_t bones_gpu_try_shader(const uint8_t *p, size_t n) { trying = NULL; in_try = 1; uint32_t id = bones_gpu_shader(p, n); in_try = 0; if (!id) { free(trying); return 0; }
  if (id >= smsgn) { smsg = realloc(smsg, (id + 64) * sizeof *smsg); memset(smsg + smsgn, 0, (id + 64 - smsgn) * sizeof *smsg); smsgn = id + 64; } free(smsg[id]); smsg[id] = trying; return id; }
int32_t bones_gpu_shader_state(uint32_t id, uint8_t *o, size_t n) { if (id >= smsgn || !smsg[id]) return 0; size_t k = strlen(smsg[id]); if (k > n) k = n; memcpy(o, smsg[id], k); return (int32_t)k; }
uint32_t bones_gpu_layout(const uint32_t *e, size_t n) { WGPUBindGroupLayoutEntry b[32] = { 0 }; size_t k = n / 6; if (k > 32) { bones_fail("layout: more than 32 entries"); return 0; }
  for (size_t i = 0; i < k; i++, e += 6) { b[i].binding = e[0]; b[i].visibility = e[1]; switch (e[2]) {
      case 0: b[i].buffer.type = WGPUBufferBindingType_Uniform; b[i].buffer.hasDynamicOffset = e[3]; break;
      case 1: b[i].buffer.type = WGPUBufferBindingType_Storage; b[i].buffer.hasDynamicOffset = e[3]; break;
      case 2: b[i].buffer.type = WGPUBufferBindingType_ReadOnlyStorage; b[i].buffer.hasDynamicOffset = e[3]; break;
      case 3: { static const WGPUTextureSampleType st[] = { WGPUTextureSampleType_Float, WGPUTextureSampleType_UnfilterableFloat, WGPUTextureSampleType_Depth, WGPUTextureSampleType_Uint, WGPUTextureSampleType_Sint }; b[i].texture.sampleType = st[e[3]]; b[i].texture.viewDimension = VD[e[4]]; b[i].texture.multisampled = e[5]; break; }
      case 4: b[i].sampler.type = e[3] == 2 ? WGPUSamplerBindingType_Comparison : e[3] ? WGPUSamplerBindingType_NonFiltering : WGPUSamplerBindingType_Filtering; break;
      case 5: b[i].storageTexture.access = e[3] == 1 ? WGPUStorageTextureAccess_ReadOnly : e[3] == 2 ? WGPUStorageTextureAccess_ReadWrite : WGPUStorageTextureAccess_WriteOnly; b[i].storageTexture.viewDimension = VD[e[4]]; b[i].storageTexture.format = fmt(e[5]); break;
      default: bones_fail("layout: bad binding kind %u", e[2]); return 0; } }
  WGPUBindGroupLayoutDescriptor d = { .entryCount = k, .entries = b }; return put(LAY, wgpuDeviceCreateBindGroupLayout(D, &d)); }
uint32_t bones_gpu_pipeline_layout(uint32_t p, uint32_t i) { PipeRec *r = get(PIPE, p); if (!r) return 0; return put(LAY, r->r ? wgpuRenderPipelineGetBindGroupLayout(r->r, i) : wgpuComputePipelineGetBindGroupLayout(r->c, i)); }
uint32_t bones_gpu_group(uint32_t l, const uint32_t *e, size_t n) { WGPUBindGroupEntry b[32] = { 0 }; size_t k = n / 5; WGPUBindGroupLayout L = get(LAY, l); if (!L || k > 32) return 0;
  for (size_t i = 0; i < k; i++, e += 5) { b[i].binding = e[0]; if (e[1] == 0) { b[i].buffer = get(BUF, e[2]); b[i].offset = e[3]; b[i].size = e[4] ? e[4] : WGPU_WHOLE_SIZE; if (!b[i].buffer) return 0; } else if (e[1] == 1) { if (!(b[i].sampler = get(SAMP, e[2]))) return 0; } else if (!(b[i].textureView = view(e[2]))) return 0; }
  WGPUBindGroupDescriptor d = { .layout = L, .entryCount = k, .entries = b }; return put(GRP, wgpuDeviceCreateBindGroup(D, &d)); }
static WGPUPipelineLayout players(const uint32_t *l, uint32_t n) { if (!n) return NULL; WGPUBindGroupLayout b[4]; for (uint32_t i = 0; i < n && i < 4; i++) if (!(b[i] = get(LAY, l[i]))) return NULL; WGPUPipelineLayoutDescriptor d = { .bindGroupLayoutCount = n, .bindGroupLayouts = b }; return wgpuDeviceCreatePipelineLayout(D, &d); }
static const WGPUBlendState BL[] = { { { 0 } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_SrcAlpha, WGPUBlendFactor_OneMinusSrcAlpha }, { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_OneMinusSrcAlpha } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_OneMinusSrcAlpha }, { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_OneMinusSrcAlpha } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_One }, { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_One } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_Dst, WGPUBlendFactor_Zero }, { WGPUBlendOperation_Add, WGPUBlendFactor_DstAlpha, WGPUBlendFactor_Zero } },
  { { WGPUBlendOperation_Min, WGPUBlendFactor_One, WGPUBlendFactor_One }, { WGPUBlendOperation_Min, WGPUBlendFactor_One, WGPUBlendFactor_One } },
  { { WGPUBlendOperation_Max, WGPUBlendFactor_One, WGPUBlendFactor_One }, { WGPUBlendOperation_Max, WGPUBlendFactor_One, WGPUBlendFactor_One } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_Zero, WGPUBlendFactor_OneMinusSrc }, { WGPUBlendOperation_Add, WGPUBlendFactor_Zero, WGPUBlendFactor_OneMinusSrcAlpha } } };
uint32_t bones_gpu_render_pipeline(const uint32_t *d, size_t dn, const uint8_t *names, size_t nn) { const uint32_t *p = d; uint32_t vs = *p++, fs = *p++, nl = *p++; const uint32_t *ls = p; p += nl;
  uint32_t topo = *p++, cull = *p++, front = *p++, df = *p++, dw = *p++, dc = *p++; int32_t bias = (int32_t)*p++; float slope = F(*p++); uint32_t samples = *p++, a2c = *p++, nc = *p++;
  WGPUColorTargetState ct[8] = { 0 }; for (uint32_t i = 0; i < nc && i < 8; i++) { ct[i].format = fmt(*p++); uint32_t b = *p++; if (b >= 8) b = 0; ct[i].blend = b ? &BL[b] : NULL; ct[i].writeMask = *p++; }
  uint32_t nv = *p++; WGPUVertexBufferLayout vb[8] = { 0 }; WGPUVertexAttribute at[32] = { 0 }; uint32_t ai = 0;
  for (uint32_t i = 0; i < nv && i < 8; i++) { vb[i].arrayStride = *p++; vb[i].stepMode = *p++ ? WGPUVertexStepMode_Instance : WGPUVertexStepMode_Vertex; uint32_t na = *p++; vb[i].attributeCount = na; vb[i].attributes = at + ai; for (uint32_t j = 0; j < na && ai < 32; j++, ai++) { at[ai].format = VF[*p++]; at[ai].offset = *p++; at[ai].shaderLocation = *p++; } }
  const uint8_t *sp = memchr(names, ' ', nn); size_t vn = sp ? (size_t)(sp - names) : nn; WGPUShaderModule v = get(SHAD, vs), f = fs ? get(SHAD, fs) : NULL; if (!v || (fs && !f)) return 0;
  WGPUFragmentState fr = { .module = f, .entryPoint = sp ? sv((const char *)sp + 1, nn - vn - 1) : sv(NULL, 0), .targetCount = nc, .targets = ct };
  WGPUStencilFaceState sf = { .compare = WGPUCompareFunction_Always, .failOp = WGPUStencilOperation_Keep, .depthFailOp = WGPUStencilOperation_Keep, .passOp = WGPUStencilOperation_Keep };
  WGPUDepthStencilState ds = { .format = fmt(df), .depthWriteEnabled = dw ? WGPUOptionalBool_True : WGPUOptionalBool_False, .depthCompare = dc ? dc : WGPUCompareFunction_Always, .stencilFront = sf, .stencilBack = sf, .depthBias = bias, .depthBiasSlopeScale = slope };
  static const WGPUPrimitiveTopology TP[] = { WGPUPrimitiveTopology_TriangleList, WGPUPrimitiveTopology_TriangleStrip, WGPUPrimitiveTopology_LineList, WGPUPrimitiveTopology_LineStrip, WGPUPrimitiveTopology_PointList };
  WGPUPipelineLayout L = players(ls, nl); if (nl && !L) return 0;
  WGPURenderPipelineDescriptor r = { .layout = L, .vertex = { .module = v, .entryPoint = sv((const char *)names, vn), .bufferCount = nv, .buffers = vb }, .primitive = { .topology = TP[topo], .cullMode = cull == 1 ? WGPUCullMode_Back : cull == 2 ? WGPUCullMode_Front : WGPUCullMode_None, .frontFace = front ? WGPUFrontFace_CW : WGPUFrontFace_CCW }, .depthStencil = df ? &ds : NULL, .multisample = { .count = samples, .mask = ~0u, .alphaToCoverageEnabled = a2c }, .fragment = fs ? &fr : NULL };
  uint32_t before = errcount; WGPURenderPipeline x = wgpuDeviceCreateRenderPipeline(D, &r); if (L) wgpuPipelineLayoutRelease(L); if (!x || errcount != before) return 0; PipeRec *pr = calloc(1, sizeof *pr); pr->r = x; return put(PIPE, pr); }
uint32_t bones_gpu_compute_pipeline(uint32_t sh, const uint32_t *l, size_t nl, const uint8_t *e, size_t n) { WGPUShaderModule m = get(SHAD, sh); if (!m) return 0; WGPUPipelineLayout L = players(l, (uint32_t)nl); if (nl && !L) return 0;
  WGPUComputePipelineDescriptor d = { .layout = L, .compute = { .module = m, .entryPoint = sv((const char *)e, n) } }; uint32_t before = errcount; WGPUComputePipeline x = wgpuDeviceCreateComputePipeline(D, &d); if (L) wgpuPipelineLayoutRelease(L); if (!x || errcount != before) return 0; PipeRec *pr = calloc(1, sizeof *pr); pr->c = x; return put(PIPE, pr); }
void bones_gpu_destroy(uint32_t k, uint32_t id) { if (k < 1 || k > 8 || (k == TEX && id == 1)) return; void *p = get(k, id); if (!p) return; switch (k) {
    case BUF: wgpuBufferDestroy(p); wgpuBufferRelease(p); break; case TEX: { TexRec *r = p; if (r->v) wgpuTextureViewRelease(r->v); wgpuTextureDestroy(r->t); wgpuTextureRelease(r->t); free(r); break; }
    case VIEW: wgpuTextureViewRelease(p); break; case SAMP: wgpuSamplerRelease(p); break; case SHAD: wgpuShaderModuleRelease(p); break; case LAY: wgpuBindGroupLayoutRelease(p); break; case GRP: wgpuBindGroupRelease(p); break;
    case PIPE: { PipeRec *r = p; if (r->r) wgpuRenderPipelineRelease(r->r); if (r->c) wgpuComputePipelineRelease(r->c); free(r); break; } }
  Tab *t = &T[k]; t->p[id] = NULL; if (t->nf >= t->cf) { t->cf = t->cf ? t->cf * 2 : 64; t->fr = realloc(t->fr, t->cf * 4); } t->fr[t->nf++] = id; }

static int by_size(const void *a, const void *b) { float x = *(const float *)a, y = *(const float *)b; return (x > y) - (x < y); }
static void keep_time(int k, float x) { if (seenn[k] % 1024 == 0) seen[k] = realloc(seen[k], (seenn[k] + 1024) * 4); seen[k][seenn[k]++] = x; }
// The time in which any pass ran: passes overlap, so their sum would count some of it twice.
static void keep_times(const uint64_t *t, double ns) { double lo[128], hi[128], all = 0; int n = 0; for (int i = 0; i < 128; i++) { if (!(i < 64 ? nowp >> i & 1 : (uint32_t)(i - 64) < extrap) || t[i * 2 + 1] <= t[i * 2]) continue; double a = t[i * 2] * ns, b = t[i * 2 + 1] * ns; keep_time(i, (float)((b - a) / 1e6)); int k = n++; for (; k && lo[k - 1] > a; k--) { lo[k] = lo[k - 1]; hi[k] = hi[k - 1]; } lo[k] = a; hi[k] = b; }
  double end = 0; for (int k = 0; k < n; k++) { double a = lo[k] > end ? lo[k] : end; if (hi[k] > a) { all += hi[k] - a; end = hi[k]; } } if (n) { keep_time(128, (float)(all / 1e6)); framesn++; } }
static void print_times(void) { double sum = 0; int rare = 0; fprintf(stderr, "gpu ms   least  middle   share of frames\n"); for (int k = 0; k <= 128; k++) { uint32_t n = seenn[k]; if (!n) continue; qsort(seen[k], n, 4, by_size); double least = seen[k][n / 50], part = (double)n / framesn; if (k < 128 && part < 0.1) { rare++; continue; } if (k < 128) sum += least * part;
    if (k < 64) fprintf(stderr, "slot %2d ", k + 1); else if (k < 128) fprintf(stderr, "other %d ", k - 63); else fprintf(stderr, "any pass "); fprintf(stderr, "%6.2f  %6.2f  %.2f\n", least, seen[k][n / 2], part); } fprintf(stderr, "sum of least times share %.2f; %d passes ran in fewer than a tenth of the frames\n", sum, rare); }
static void on_q(WGPUMapAsyncStatus s, WGPUStringView m, void *u, void *v) { if (s == WGPUMapAsyncStatus_Success) { const uint64_t *t = wgpuBufferGetConstMappedRange(qmap, 0, 2048); if (watch) keep_times(t, wgpuQueueGetTimestampPeriod(Q)); for (int i = 0; i < 64; i++) if (qpend >> i & 1 && t[i * 2 + 1] >= t[i * 2]) ms[i] = (float)((double)(t[i * 2 + 1] - t[i * 2]) * wgpuQueueGetTimestampPeriod(Q) / 1e6); wgpuBufferUnmap(qmap); } qstate = 0; }
// Timers of every submit since the last present are read together. Resolve offsets must be 256-aligned, so the whole set goes in one call.
static void read_timers(void) { uint64_t was = now_; uint32_t more = extra; if (presents) now_ = extra = 0; if (!(qused || more) || qstate) return; nowp = was; extrap = more; WGPUCommandEncoder e = wgpuDeviceCreateCommandEncoder(D, NULL); wgpuCommandEncoderResolveQuerySet(e, qs, 0, 256, qres, 0); wgpuCommandEncoderCopyBufferToBuffer(e, qres, 0, qmap, 0, 2048);
  WGPUCommandBuffer b = wgpuCommandEncoderFinish(e, NULL); wgpuCommandEncoderRelease(e); wgpuQueueSubmit(Q, 1, &b); wgpuCommandBufferRelease(b); qstate = 1; qpend = qused; qused = 0;
  wgpuBufferMapAsync(qmap, WGPUMapMode_Read, 0, 2048, (WGPUBufferMapCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_q }); }
static uint32_t slot_for(uint32_t ts) { if (!has_ts || ts > 64) return 0; if (ts) { qused |= 1ull << (ts - 1); now_ |= 1ull << (ts - 1); return ts; } return watch && extra < 64 ? 65 + extra++ : 0; }
int32_t bones_gpu_submit(const uint32_t *c, size_t n) { const uint32_t *end = c + n; uint32_t e0 = errcount; WGPUCommandEncoder E = wgpuDeviceCreateCommandEncoder(D, NULL); WGPURenderPassEncoder R = NULL; WGPUComputePassEncoder C = NULL;
#define NEED(x) if (!(x)) goto bad
  while (c < end) { uint32_t op = *c++; switch (op) {
      case 1: { NEED(!R && !C); uint32_t nc = *c++; WGPURenderPassColorAttachment a[8] = { 0 }; NEED(nc <= 8); for (uint32_t i = 0; i < nc; i++, c += 8) { a[i] = (WGPURenderPassColorAttachment){ .view = view(c[0]), .resolveTarget = view(c[1]), .depthSlice = WGPU_DEPTH_SLICE_UNDEFINED, .loadOp = c[2] ? WGPULoadOp_Clear : WGPULoadOp_Load, .storeOp = c[3] ? WGPUStoreOp_Store : WGPUStoreOp_Discard, .clearValue = { F(c[4]), F(c[5]), F(c[6]), F(c[7]) } }; NEED(a[i].view); }
        WGPURenderPassDepthStencilAttachment d = { .view = view(c[0]), .depthLoadOp = c[1] ? WGPULoadOp_Clear : WGPULoadOp_Load, .depthStoreOp = c[2] ? WGPUStoreOp_Store : WGPUStoreOp_Discard, .depthClearValue = F(c[3]), .depthReadOnly = c[4] }; if (c[4]) { d.depthLoadOp = 0; d.depthStoreOp = 0; }
        uint32_t ts = slot_for(c[5]); WGPUPassTimestampWrites tw = { .querySet = qs, .beginningOfPassWriteIndex = (ts - 1) * 2, .endOfPassWriteIndex = (ts - 1) * 2 + 1 }; int t = ts != 0;
        WGPURenderPassDescriptor r = { .colorAttachmentCount = nc, .colorAttachments = a, .depthStencilAttachment = c[0] ? &d : NULL, .timestampWrites = t ? &tw : NULL }; c += 6; R = wgpuCommandEncoderBeginRenderPass(E, &r); break; }
      case 2: { PipeRec *p = get(PIPE, *c++); NEED(p); if (R) { NEED(p->r); wgpuRenderPassEncoderSetPipeline(R, p->r); } else { NEED(C && p->c); wgpuComputePassEncoderSetPipeline(C, p->c); } break; }
      case 3: { uint32_t i = *c++; WGPUBindGroup g = get(GRP, *c++); uint32_t k = *c++; NEED(g && (R || C)); if (R) wgpuRenderPassEncoderSetBindGroup(R, i, g, k, c); else wgpuComputePassEncoderSetBindGroup(C, i, g, k, c); c += k; break; }
      case 4: { WGPUBuffer b = get(BUF, c[1]); NEED(b && R); wgpuRenderPassEncoderSetVertexBuffer(R, c[0], b, c[2], c[3] ? c[3] : WGPU_WHOLE_SIZE); c += 4; break; }
      case 5: { WGPUBuffer b = get(BUF, c[0]); NEED(b && R); wgpuRenderPassEncoderSetIndexBuffer(R, b, c[1] ? WGPUIndexFormat_Uint32 : WGPUIndexFormat_Uint16, c[2], WGPU_WHOLE_SIZE); c += 3; break; }
      case 6: NEED(R); wgpuRenderPassEncoderSetViewport(R, F(c[0]), F(c[1]), F(c[2]), F(c[3]), F(c[4]), F(c[5])); c += 6; break;
      case 7: NEED(R); wgpuRenderPassEncoderSetScissorRect(R, c[0], c[1], c[2], c[3]); c += 4; break;
      case 8: NEED(R); wgpuRenderPassEncoderDraw(R, c[0], c[1], c[2], c[3]); c += 4; break;
      case 9: NEED(R); wgpuRenderPassEncoderDrawIndexed(R, c[0], c[1], c[2], (int32_t)c[3], c[4]); c += 5; break;
      case 10: case 11: { WGPUBuffer b = get(BUF, c[0]); NEED(R && b); if (op == 10) wgpuRenderPassEncoderDrawIndirect(R, b, c[1]); else wgpuRenderPassEncoderDrawIndexedIndirect(R, b, c[1]); c += 2; break; }
      case 12: NEED(R || C); if (R) { wgpuRenderPassEncoderEnd(R); wgpuRenderPassEncoderRelease(R); R = NULL; } else { wgpuComputePassEncoderEnd(C); wgpuComputePassEncoderRelease(C); C = NULL; } break;
      case 13: { NEED(!R && !C); uint32_t ts = slot_for(*c++); WGPUPassTimestampWrites tw = { .querySet = qs, .beginningOfPassWriteIndex = (ts - 1) * 2, .endOfPassWriteIndex = (ts - 1) * 2 + 1 }; int t = ts != 0; WGPUComputePassDescriptor d = { .timestampWrites = t ? &tw : NULL }; C = wgpuCommandEncoderBeginComputePass(E, &d); break; }
      case 14: NEED(C); wgpuComputePassEncoderDispatchWorkgroups(C, c[0], c[1], c[2]); c += 3; break;
      case 15: { WGPUBuffer b = get(BUF, c[0]); NEED(C && b); wgpuComputePassEncoderDispatchWorkgroupsIndirect(C, b, c[1]); c += 2; break; }
      case 16: { WGPUBuffer a = get(BUF, c[0]), b = get(BUF, c[2]); NEED(a && b); wgpuCommandEncoderCopyBufferToBuffer(E, a, c[1], b, c[3], c[4]); c += 5; break; }
      case 17: { WGPUBuffer b = get(BUF, c[0]); TexRec *t = get(TEX, c[4]); NEED(b && t); WGPUTexelCopyBufferInfo s = { { c[1], c[2], c[3] }, b }; WGPUTexelCopyTextureInfo d = { t->t, c[5], { c[6], c[7], c[8] }, 0 }; WGPUExtent3D x = { c[9], c[10], c[11] }; wgpuCommandEncoderCopyBufferToTexture(E, &s, &d, &x); c += 12; break; }
      case 18: { TexRec *t = get(TEX, c[0]); WGPUBuffer b = get(BUF, c[5]); NEED(b && t); WGPUTexelCopyTextureInfo s = { t->t, c[1], { c[2], c[3], c[4] }, 0 }; WGPUTexelCopyBufferInfo d = { { c[6], c[7], c[8] }, b }; WGPUExtent3D x = { c[9], c[10], c[11] }; wgpuCommandEncoderCopyTextureToBuffer(E, &s, &d, &x); c += 12; break; }
      case 19: { TexRec *a = get(TEX, c[0]), *b = get(TEX, c[5]); NEED(a && b); WGPUTexelCopyTextureInfo s = { a->t, c[1], { c[2], c[3], c[4] }, 0 }, d = { b->t, c[6], { c[7], c[8], c[9] }, 0 }; WGPUExtent3D x = { c[10], c[11], c[12] }; wgpuCommandEncoderCopyTextureToTexture(E, &s, &d, &x); c += 13; break; }
      case 20: { WGPUBuffer b = get(BUF, c[0]); NEED(b); wgpuCommandEncoderClearBuffer(E, b, c[1], c[2] ? c[2] : WGPU_WHOLE_SIZE); c += 3; break; }
      default: bones_fail("submit: bad opcode %u", op); goto bad; } }
  NEED(!R && !C);
  WGPUCommandBuffer b = wgpuCommandEncoderFinish(E, NULL); wgpuCommandEncoderRelease(E); if (!b) return -1; wgpuQueueSubmit(Q, 1, &b); wgpuCommandBufferRelease(b);
  return errcount == e0 ? 0 : -1;
bad: bones_fail("submit: bad command stream near opcode"); if (R) { wgpuRenderPassEncoderEnd(R); wgpuRenderPassEncoderRelease(R); } if (C) { wgpuComputePassEncoderEnd(C); wgpuComputePassEncoderRelease(C); } wgpuCommandEncoderRelease(E); return -1; }
uint32_t bones_gpu_timings(float *o, size_t n) { if (!presents) { read_timers(); wgpuDevicePoll(D, 0, NULL); } for (size_t i = 0; i < n && i < 64; i++) o[i] = ms[i]; return has_ts; }

static void on_read(WGPUMapAsyncStatus s, WGPUStringView m, void *u, void *v) { ((Read *)u)->done = s == WGPUMapAsyncStatus_Success ? 1 : -1; }
uint32_t bones_gpu_read(uint32_t buf, uint32_t off, uint32_t size) { WGPUBuffer s = get(BUF, buf); if (!s) return 0; int i = 1; while (i < 256 && reads[i].b) i++; if (i == 256) { bones_fail("read: 255 reads in flight"); return 0; }
  size = (size + 3u) & ~3u; WGPUBufferDescriptor d = { .usage = WGPUBufferUsage_MapRead | WGPUBufferUsage_CopyDst, .size = size }; Read *r = &reads[i]; r->b = wgpuDeviceCreateBuffer(D, &d); r->size = size; r->done = 0;
  WGPUCommandEncoder e = wgpuDeviceCreateCommandEncoder(D, NULL); wgpuCommandEncoderCopyBufferToBuffer(e, s, off, r->b, 0, size); WGPUCommandBuffer c = wgpuCommandEncoderFinish(e, NULL); wgpuQueueSubmit(Q, 1, &c); wgpuCommandBufferRelease(c); wgpuCommandEncoderRelease(e);
  wgpuBufferMapAsync(r->b, WGPUMapMode_Read, 0, size, (WGPUBufferMapCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_read, .userdata1 = r }); return i; }
int32_t bones_gpu_read_poll(uint32_t t, uint32_t wait, uint8_t *o, size_t n) { if (!t || t > 255 || !reads[t].b) return -1; Read *r = &reads[t]; wgpuDevicePoll(D, wait, NULL); if (!r->done) return 0; int k = r->done; if (k == 1) { size_t m = n < r->size ? n : r->size; memcpy(o, wgpuBufferGetConstMappedRange(r->b, 0, r->size), m); wgpuBufferUnmap(r->b); } wgpuBufferRelease(r->b); r->b = NULL; return k; }
void bones_gpu_write_buffer_f32(uint32_t b, uint32_t off, const float *p, size_t n) { bones_gpu_write_buffer(b, off, (const uint8_t *)p, n * 4); }
void bones_gpu_write_buffer_u32(uint32_t b, uint32_t off, const uint32_t *p, size_t n) { bones_gpu_write_buffer(b, off, (const uint8_t *)p, n * 4); }
void bones_gpu_write_texture_f32(uint32_t t, const uint32_t *r, size_t rn, const float *p, size_t n) { bones_gpu_write_texture(t, r, rn, (const uint8_t *)p, n * 4); }
