// The graphics card behind `rhi.Host`, with wgpu-native. web/host.js does the same with WebGPU: a call added to one is added to both.
#include <webgpu/webgpu.h>
#include <webgpu/wgpu.h>
#include <stdarg.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#if defined(__GLIBC__) || defined(__ANDROID__)
#include <unistd.h>
#endif

// From the platform's side, see bones_plat.h there. The two know each other only by these.
void bones_plat_card(int32_t (*open)(uint32_t, void *, void *, uint32_t, uint32_t), void (*resize)(uint32_t, uint32_t), void (*size)(uint32_t *, uint32_t *), int (*lost)(void), void (*present)(uint32_t beats));
void bones_plat_card_move(int32_t (*move)(uint32_t kind, void *display, void *window)), bones_plat_card_idle(void (*idle)(void)), bones_plat_card_wait(int (*wait)(float share, float density, const uint8_t *own, int w, int h));
void bones_plat_rest(uint32_t us), bones_plat_making(void), bones_link_start(uint32_t pipelines, int drawn); double bones_plat_now_ms(void); uint32_t bones_window_hold(void); void bones_window_let(void);
void bones_fail(const char *fmt, ...);

// An id is a slot, and above it (bit 20 to 30) how often the slot was used before, so that a freed id does not reach what came after it.
// Bit 31 marks the default view of a texture.
typedef struct { void **p; uint16_t *g; uint32_t n, cap; uint32_t *fr; uint32_t nf, cf; } Tab;
enum { SLOT_BITS = 20, SLOTS = 1 << SLOT_BITS };
// BONES_GPU=webgl2: the engine then takes the ways that it takes in a browser without WebGPU, to look at them and test them here. The card still computes, for those ways are compute shaders that paint.
// The same by itself on a card that WebGPU would not take: the simulator of iOS and some old phones draw nothing whose count the card wrote, or give a shader four storage buffers where the engine counts on eight.
static int falls_short, small; // small: BONES_GPU=small, as little as such a card has, to try it on any other
static int without_compute(void) { const char *m = getenv("BONES_GPU"); return falls_short || (m && (!strcmp(m, "webgl2") || !strcmp(m, "software"))); }
// This machine has no graphics card: its driver draws with the processor (Mesa's lavapipe, SwiftShader, WARP). BONES_GPU=card draws in full all the same.
static int by_hand;
static int software(void) { const char *m = getenv("BONES_GPU"); return by_hand || (m && !strcmp(m, "software")); }
static Tab T[11]; // 1 buffer 2 texture 3 view 4 sampler 5 shader 6 layout 7 group 8 pipeline(render|compute) 9 mesh to trace 10 scene to trace
enum { BUF = 1, TEX, VIEW, SAMP, SHAD, LAY, GRP, PIPE, BLAS, TLAS };
// Hardware rays need a wgpu-native made by tools/build-wgpu-rays.sh, which brings this header. The released one cannot build structures.
#if __has_include(<webgpu/wgpu_rays.h>)
#include <webgpu/wgpu_rays.h>
#define RAYS 1
static int has_rays, has_marks;
#else
enum { has_rays = 0 };
#endif
typedef struct { WGPUTexture t; WGPUTextureView v; uint32_t heeded, samples; } TexRec;
// Views and groups remember what they are made of: sending a group whose buffer or texture is gone would end the program.
typedef struct { WGPUTextureView v; uint32_t tex; } ViewRec;
typedef struct { WGPUBindGroup g; uint32_t n, id[32]; uint8_t kind[32]; } GrpRec;
// With BONES_LAZY=1 a pipeline is compiled when it is first used: `d` and `names` then hold its description, `v`, `f` and `l` what it refers to.
// The parts of a shader between //#NAME and //#end are left out until bones_gpu_part asks for NAME: a branch that is never taken still slows a large shader.
// Until then `mv` and `mf` have the whole text, and a compiled pipeline is `kept` ready to be made again; `with` tells the parts it has. Every name has a bit.
// `wears`: the text has the light of the prelude, which bones_gpu_dress may put another in the place of. `cut` and `cut_now` tell which dress a module has, 0 for none.
typedef struct { uint32_t refs, cut, cut_now; int wears; uint64_t parts, first, with; WGPUShaderModule now; size_t n; char text[]; } Whole;
// `one`: the same for pictures of one sample, made when it is first drawn into such a one, or beside it once `bones_gpu_single` was called. It alone has the parts //#single, which are its `also`.
typedef struct PipeRec { WGPURenderPipeline r; WGPUComputePipeline c; uint32_t *d; uint8_t *names; size_t dn, nn; WGPUShaderModule v, f; WGPUPipelineLayout l; Whole *mv, *mf; int kept; uint32_t cut, until; uint64_t with, also; struct Job *job; struct PipeRec *one; } PipeRec;
static PipeRec *pipe_of(uint32_t p);
typedef struct { WGPUBuffer b; uint64_t size; int done; } Read;
static WGPUInstance I; static WGPUAdapter A; static WGPUDevice D; static WGPUQueue Q; static WGPUSurface S;
static WGPUTextureFormat SF; static uint32_t W, H; static char err[4096]; static uint32_t errn, errcount;
static Read reads[256]; static WGPUQuerySet qs; static WGPUBuffer qres, qmap; static int qstate, has_ts, watch; static uint32_t slots = 64; static uint64_t qused, qpend; static float ms[65]; // by slot; last, how long any pass ran
static void print_times(void);
#define ALL 384
// Slots 1 to 64 are the caller's. With BONES_TIMES=1 every other pass gets one of the next, up to ALL (four views and a few cameras need so many), and a table is printed at the end.
static uint32_t presents, extra, extrap; static uint64_t now_, nowp; static float *seen[ALL + 1]; static uint32_t seenn[ALL + 1], framesn;
static WGPULimits lim;

static uint32_t compiled; static int drawn;
static uint32_t put(int k, void *v) { Tab *t = &T[k]; if (!v) return 0;
  if (t->nf) { uint32_t i = t->fr[--t->nf]; t->p[i] = v; return i | (uint32_t)t->g[i] << SLOT_BITS; }
  if (!t->n) t->n = 1; if (t->n >= SLOTS) { bones_fail("more than %d objects of kind %d", SLOTS - 1, k); return 0; }
  if (t->n >= t->cap) { t->cap = t->cap ? t->cap * 2 : 64; t->p = realloc(t->p, t->cap * sizeof *t->p); t->g = realloc(t->g, t->cap * sizeof *t->g); } t->p[t->n] = v; t->g[t->n] = 0; return t->n++; }
static int alive(int k, uint32_t i) { uint32_t s = i & (SLOTS - 1); return s && s < T[k].n && T[k].p[s] && T[k].g[s] == i >> SLOT_BITS; }
// Without a device (no GPU, or none that will do) every call answers quietly with nothing, so that a game gets to where it can close.
static const char *KIND[] = { "", "buffer", "texture", "view", "sampler", "shader", "layout", "group", "pipeline", "traced mesh", "traced scene" };
static void *get(int k, uint32_t i) { if (!D) return NULL; if (!alive(k, i)) { bones_fail(i ? "bad handle: %s %u is gone, or never was" : "bad handle: %s 0, which stands for none: it was not made, or making it failed", KIND[k], i); return NULL; } return T[k].p[i & (SLOTS - 1)]; }
// The entry of a table for a code from outside; code 0 may be undefined.
#define PICK(table, i, what) ((i) < sizeof table / sizeof *table ? table[i] : (bones_fail("bad " what " %u", (uint32_t)(i)), 0))
// Reads `n` more words, or gives up.
#define SHORT(have, need, what) if ((have) < (size_t)(need)) { bones_fail(what ": %zu words, too few", (size_t)(have)); return 0; }
static _Thread_local char **aside; // where a thread of `maker` puts what is wrong, for only the game's own thread may tell it
void bones_fail(const char *fmt, ...) { char b[3000]; va_list a; va_start(a, fmt); int n = vsnprintf(b, sizeof b, fmt, a); va_end(a); if (n > (int)sizeof b - 1) n = sizeof b - 1; if (aside) { if (!*aside) *aside = strdup(b); return; }
  errcount++; fprintf(stderr, "[bones gpu] %s\n", b); if (errn + n + 1 < sizeof err) { memcpy(err + errn, b, n); errn += n; err[errn++] = '\n'; } }
static WGPUStringView sv(const char *s, size_t n) { return (WGPUStringView){ s, n }; }
static float F(uint32_t u) { float f; memcpy(&f, &u, 4); return f; }

static const WGPUTextureFormat FMT[] = { 0, WGPUTextureFormat_R8Unorm, WGPUTextureFormat_RG8Unorm, WGPUTextureFormat_RGBA8Unorm, WGPUTextureFormat_RGBA8UnormSrgb, WGPUTextureFormat_BGRA8Unorm, WGPUTextureFormat_BGRA8UnormSrgb,
  WGPUTextureFormat_R16Float, WGPUTextureFormat_RG16Float, WGPUTextureFormat_RGBA16Float, WGPUTextureFormat_R32Float, WGPUTextureFormat_RG32Float, WGPUTextureFormat_RGBA32Float, WGPUTextureFormat_R32Uint, WGPUTextureFormat_RG32Uint, WGPUTextureFormat_RGBA32Uint,
  WGPUTextureFormat_R8Uint, WGPUTextureFormat_RGBA8Uint, WGPUTextureFormat_RG11B10Ufloat, WGPUTextureFormat_RGB10A2Unorm, WGPUTextureFormat_Depth32Float, WGPUTextureFormat_Depth24Plus, WGPUTextureFormat_Depth16Unorm, WGPUTextureFormat_Depth24PlusStencil8,
  WGPUTextureFormat_R16Uint, WGPUTextureFormat_R32Sint, WGPUTextureFormat_RGBA8Snorm, WGPUTextureFormat_RG16Uint,
  [40] = WGPUTextureFormat_BC1RGBAUnorm, WGPUTextureFormat_BC1RGBAUnormSrgb, WGPUTextureFormat_BC3RGBAUnorm, WGPUTextureFormat_BC3RGBAUnormSrgb, WGPUTextureFormat_BC4RUnorm, WGPUTextureFormat_BC5RGUnorm, WGPUTextureFormat_BC7RGBAUnorm, WGPUTextureFormat_BC7RGBAUnormSrgb,
  WGPUTextureFormat_BC6HRGBUfloat, WGPUTextureFormat_ASTC4x4Unorm, WGPUTextureFormat_ASTC4x4UnormSrgb, WGPUTextureFormat_ASTC6x6Unorm, WGPUTextureFormat_ASTC6x6UnormSrgb, WGPUTextureFormat_ASTC8x8Unorm, WGPUTextureFormat_ASTC8x8UnormSrgb,
  WGPUTextureFormat_ETC2RGB8Unorm, WGPUTextureFormat_ETC2RGB8UnormSrgb, WGPUTextureFormat_ETC2RGBA8Unorm, WGPUTextureFormat_ETC2RGBA8UnormSrgb, WGPUTextureFormat_EACR11Unorm, WGPUTextureFormat_EACRG11Unorm };
static const WGPUVertexFormat VF[] = { 0, WGPUVertexFormat_Float32, WGPUVertexFormat_Float32x2, WGPUVertexFormat_Float32x3, WGPUVertexFormat_Float32x4, WGPUVertexFormat_Uint32, WGPUVertexFormat_Uint32x2, WGPUVertexFormat_Uint32x3, WGPUVertexFormat_Uint32x4,
  WGPUVertexFormat_Unorm8x4, WGPUVertexFormat_Snorm8x4, WGPUVertexFormat_Uint8x4, WGPUVertexFormat_Uint16x2, WGPUVertexFormat_Uint16x4, WGPUVertexFormat_Unorm16x2, WGPUVertexFormat_Unorm16x4, WGPUVertexFormat_Snorm16x2, WGPUVertexFormat_Snorm16x4, WGPUVertexFormat_Float16x2, WGPUVertexFormat_Float16x4, WGPUVertexFormat_Sint32 };
static WGPUTextureFormat fmt(uint32_t f) { if (f >= sizeof FMT / sizeof *FMT || (f && !FMT[f])) { bones_fail("bad texture format %u", f); return 0; } return FMT[f]; }
static const WGPUTextureViewDimension VD[] = { 0, WGPUTextureViewDimension_1D, WGPUTextureViewDimension_2D, WGPUTextureViewDimension_2DArray, WGPUTextureViewDimension_Cube, WGPUTextureViewDimension_CubeArray, WGPUTextureViewDimension_3D };

static void on_adapter(WGPURequestAdapterStatus s, WGPUAdapter a, WGPUStringView m, void *u, void *v) { if (s == WGPURequestAdapterStatus_Success) A = a; else bones_fail("adapter: %.*s", (int)m.length, m.data); }
static void on_device(WGPURequestDeviceStatus s, WGPUDevice d, WGPUStringView m, void *u, void *v) { if (s == WGPURequestDeviceStatus_Success) D = d; else bones_fail("device: %.*s", (int)m.length, m.data); }
static char **smsg; static uint32_t smsgn; static char *trying; static int in_try; // compile messages of bones_gpu_try_shader
static int lost;
static void on_lost(WGPUDevice const *d, WGPUDeviceLostReason r, WGPUStringView m, void *u, void *v) { if (!lost) bones_fail("the GPU went away: %.*s", (int)m.length, m.data); lost = 1; }
int bones_gpu_lost(void) { return lost; }
#ifdef BONES_HOST_TEST
void bones_gpu_lose(void) { wgpuDeviceDestroy(D); wgpuDevicePoll(D, 0, NULL); }
#endif
// Calls between the loss and the word of it fail one by one; they say it first.
static int tells_loss(WGPUStringView m) { static const char w[] = "device is lost"; for (size_t i = 0; i + sizeof w - 1 <= m.length; i++) if (!memcmp(m.data + i, w, sizeof w - 1)) return 1; return 0; }
static uint32_t faults(void) { return aside ? *aside != NULL : errcount; } // of this thread
static void on_err(WGPUDevice const *d, WGPUErrorType t, WGPUStringView m, void *u, void *v) { if (aside) { if (!*aside && (*aside = calloc(1, m.length + 1))) memcpy(*aside, m.data, m.length); return; } if (!lost && tells_loss(m)) on_lost(d, 0, sv("device lost", 11), u, v); if (lost) { errcount++; return; } if (in_try) { if (!trying) { if ((trying = calloc(1, m.length + 1))) memcpy(trying, m.data, m.length); } return; } bones_fail("%.*s", (int)m.length, m.data); }

// On Linux only Vulkan will do: OpenGL cannot draw what the engine asks for, and offered in its place it would only hide what is missing.
#if defined(_WIN32)
static WGPUInstance instance_for(WGPUInstanceBackend b) { WGPUInstanceExtras x = { .chain = { .sType = (WGPUSType)WGPUSType_InstanceExtras }, .backends = b }; WGPUInstanceDescriptor d = { .nextInChain = &x.chain }; return wgpuCreateInstance(&d); }
static void give_adapter(WGPURequestAdapterStatus s, WGPUAdapter a, WGPUStringView m, void *u, void *v) { if (s == WGPURequestAdapterStatus_Success) *(WGPUAdapter *)u = a; }
static void give_device(WGPURequestDeviceStatus s, WGPUDevice d, WGPUStringView m, void *u, void *v) { if (s == WGPURequestDeviceStatus_Success) *(WGPUDevice *)u = d; }
static void refused(WGPUDevice const *d, WGPUErrorType t, WGPUStringView m, void *u, void *v) { *(int *)u = 1; }
// What shaders of the engine do and Direct3D 12 refuses with wgpu 29: write to one part of a vector in a loop (X3500, X3511, the old compiler of Windows), and ask a texture that is written to how many layers it has (X3013).
static const char *const HARD[] = { "@group(0) @binding(0) var<storage, read_write> o: array<vec4f>; @compute @workgroup_size(1) fn main() { var d = vec4f(9.0); for (var i = 0u; i < arrayLength(&o); i++) { let c = u32(o[i].y); d[c] = min(d[c], o[i].w); } o[0] = d; }",
  "@group(0) @binding(0) var t: texture_storage_2d_array<rgba8unorm, write>; @compute @workgroup_size(1) fn main() { textureStore(t, vec2u(0u), textureNumLayers(t) - 1u, vec4f(1.0)); }" };
/// Whether an instance has a card that makes them all.
static int makes_all(WGPUInstance i) { if (!i) return 0; WGPUAdapter a = NULL; WGPUDevice d = NULL; int no = 0; WGPURequestAdapterOptions o = { .powerPreference = WGPUPowerPreference_HighPerformance, .featureLevel = WGPUFeatureLevel_Core };
  wgpuInstanceRequestAdapter(i, &o, (WGPURequestAdapterCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = give_adapter, .userdata1 = &a }); if (!a) return 0;
  WGPUDeviceDescriptor e = { .uncapturedErrorCallbackInfo = { .callback = refused, .userdata1 = &no } }; wgpuAdapterRequestDevice(a, &e, (WGPURequestDeviceCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = give_device, .userdata1 = &d });
  for (size_t k = 0; d && !no && k < sizeof HARD / sizeof *HARD; k++) { WGPUShaderSourceWGSL w = { .chain = { .sType = WGPUSType_ShaderSourceWGSL }, .code = sv(HARD[k], strlen(HARD[k])) }; WGPUShaderModuleDescriptor m = { .nextInChain = &w.chain }; WGPUShaderModule s = wgpuDeviceCreateShaderModule(d, &m);
    WGPUComputePipelineDescriptor c = { .compute = { .module = s, .entryPoint = sv("main", 4) } }; WGPUComputePipeline p = s && !no ? wgpuDeviceCreateComputePipeline(d, &c) : NULL; if (p) wgpuComputePipelineRelease(p); if (s) wgpuShaderModuleRelease(s); }
  no |= !d; if (d) wgpuDeviceRelease(d); wgpuAdapterRelease(a); return !no; }
#endif
static WGPUInstance instance(void) { if (I) return I;
#if defined(__linux__)
  WGPUInstanceExtras x = { .chain = { .sType = (WGPUSType)WGPUSType_InstanceExtras }, .backends = WGPUInstanceBackend_Vulkan }; WGPUInstanceDescriptor d = { .nextInChain = &x.chain }; return I = wgpuCreateInstance(&d); }
#elif defined(_WIN32)
  // Direct3D 12 would only hide that Vulkan is missing: things would be missing in the picture. BONES_BACKEND=dx12 asks for it all the same, and gets it
  // where it makes the engine's shaders, or where there is no Vulkan. That setting, also as `vulkan`, names the card on stderr.
  const char *b = getenv("BONES_BACKEND"); if (!b || strcmp(b, "dx12")) return I = instance_for(WGPUInstanceBackend_Vulkan);
  WGPUInstance dx = instance_for(WGPUInstanceBackend_DX12); if (makes_all(dx)) return I = dx;
  WGPUInstance vk = instance_for(WGPUInstanceBackend_Vulkan); int have = vk && wgpuInstanceEnumerateAdapters(vk, NULL, NULL) > 0;
  fprintf(stderr, "[bones gpu] Direct3D 12 cannot make some of the engine's shaders here: %s\n", have ? "the game uses Vulkan instead" : "there is no Vulkan either, so parts of the picture will be missing. A newer graphics driver brings it");
  if (have) { if (dx) wgpuInstanceRelease(dx); return I = vk; } if (vk) wgpuInstanceRelease(vk); return I = dx; }
static void name_adapter(void) { WGPUAdapterInfo i = { 0 }; if (!getenv("BONES_BACKEND") || wgpuAdapterGetInfo(A, &i) != WGPUStatus_Success) return;
  fprintf(stderr, "[bones gpu] %.*s, %s, driver %.*s\n", (int)i.device.length, i.device.data, i.backendType == WGPUBackendType_D3D12 ? "Direct3D 12" : i.backendType == WGPUBackendType_Vulkan ? "Vulkan" : "another backend", (int)i.description.length, i.description.data); wgpuAdapterInfoFreeMembers(i); }
#else
  return I = wgpuCreateInstance(NULL); }
#endif
static void make_target(void) { TexRec *r = T[TEX].n > 1 ? T[TEX].p[1] : calloc(1, sizeof *r); if (r->v) wgpuTextureViewRelease(r->v); if (r->t) wgpuTextureRelease(r->t);
  WGPUTextureDescriptor d = { .usage = WGPUTextureUsage_RenderAttachment | WGPUTextureUsage_CopySrc | WGPUTextureUsage_CopyDst | WGPUTextureUsage_TextureBinding, .dimension = WGPUTextureDimension_2D, .size = { W, H, 1 }, .format = WGPUTextureFormat_BGRA8Unorm, .mipLevelCount = 1, .sampleCount = 1 };
  r->t = wgpuDeviceCreateTexture(D, &d); r->v = wgpuTextureCreateView(r->t, NULL); if (T[TEX].n <= 1) put(TEX, r); }
// Windows of phones take RGBA, and the engine's pictures are BGRA: there the last step paints the picture into the window, where elsewhere it is copied.
static int painted;
// Android takes a window away at any moment, and wgpu ends the program when it shall set up one that is gone. So `S` is touched only between `hold` and `let`: while it is held Android waits (bones_plat.h).
// A surface whose window has gone shows nothing until `bones_gpu_move` brings another.
static uint32_t of_window; static int set_up; // the number of the window that S was made for, and whether S may be asked for pictures
static int hold(void) { const uint32_t now = bones_window_hold(); if (S && now && now == of_window) return 1; bones_window_let(); return 0; }
static void let(void) { bones_window_let(); }
#if defined(__ANDROID__)
void bones_pipes_keep(void); static void pipes_keep(void) { bones_pipes_keep(); } // pipes_android.c
static int gone(void) { WGPUSurfaceCapabilities k = { 0 }; int none = wgpuSurfaceGetCapabilities(S, A, &k) != WGPUStatus_Success || !k.formatCount; wgpuSurfaceCapabilitiesFreeMembers(k); return none; }
#else
static void pipes_keep(void) {}
static int gone(void) { return 0; }
#endif
static void config_surface(void) { if (!S || gone()) return; WGPUSurfaceConfiguration c = { .device = D, .format = SF, .usage = WGPUTextureUsage_RenderAttachment | (painted ? 0 : WGPUTextureUsage_CopyDst), .width = W, .height = H, .alphaMode = WGPUCompositeAlphaMode_Auto, .presentMode = WGPUPresentMode_Fifo }; wgpuSurfaceConfigure(S, &c); set_up = 1; }
static uint32_t fit(uint32_t v) { return v < 1 ? 1 : v > lim.maxTextureDimension2D ? lim.maxTextureDimension2D : v; }
#ifdef __GLIBC__
// At exit the NVIDIA driver frees what its own compiler thread may still read, and now and then a game that had ended well died of it.
// This handler is newer than the driver's, so it comes first, and it ends the program there.
static void leave(int status, void *u) { (void)u; fflush(NULL); _exit(status); }
#endif
static int outright; // it does not: see `told`
// Whether the card takes the count of a draw from a buffer. No limit or feature says so: only the attempt does.
static int indirect(void) { static int is = -1; if (small) return 0; if (is >= 0) return is; char *said = NULL; aside = &said; WGPUBufferDescriptor b = { .usage = WGPUBufferUsage_Indirect, .size = 32 }; WGPUBuffer t = wgpuDeviceCreateBuffer(D, &b); wgpuDevicePoll(D, 0, NULL); aside = NULL; if (t) wgpuBufferRelease(t); is = !said; free(said); return is; }
static int32_t start(WGPUSurface surf, uint32_t w, uint32_t h) {
  if (D) return 0; S = surf; SF = WGPUTextureFormat_BGRA8Unorm;
  // A game that is only simulated needs no graphics card, nor a driver: every call then answers quietly with nothing.
  const char *draw = getenv("BONES_DRAW"); if (!S && draw && !strcmp(draw, "0")) { W = w; H = h; return 0; }
  WGPURequestAdapterOptions o = { .compatibleSurface = S, .powerPreference = WGPUPowerPreference_HighPerformance, .featureLevel = WGPUFeatureLevel_Core };
  wgpuInstanceRequestAdapter(I, &o, (WGPURequestAdapterCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_adapter }); if (!A || (getenv("BONES_GPU") && !strcmp(getenv("BONES_GPU"), "none"))) return -1;
#if defined(_WIN32)
  name_adapter();
#endif
  WGPUAdapterInfo about = { 0 }; if (wgpuAdapterGetInfo(A, &about) == WGPUStatus_Success) { const char *how = getenv("BONES_GPU"); by_hand = about.adapterType == WGPUAdapterType_CPU && !(how && !strcmp(how, "card"));
    if (by_hand) fprintf(stderr, "[bones] This machine has no graphics card: the processor draws (%.*s), and Bones makes the picture plainer by itself. BONES_GPU=card shows what players with a card see, only slowly\n", (int)about.device.length, about.device.data); wgpuAdapterInfoFreeMembers(about); }
  WGPUFeatureName want[] = { WGPUFeatureName_TimestampQuery, WGPUFeatureName_Float32Filterable, WGPUFeatureName_RG11B10UfloatRenderable, WGPUFeatureName_IndirectFirstInstance, WGPUFeatureName_TextureCompressionBC, WGPUFeatureName_BGRA8UnormStorage, WGPUFeatureName_TextureCompressionASTC, WGPUFeatureName_TextureCompressionETC2 }, f[10]; size_t nf = 0;
  for (size_t i = 0; i < sizeof want / sizeof *want; i++) if (wgpuAdapterHasFeature(A, want[i])) f[nf++] = want[i];
  has_ts = wgpuAdapterHasFeature(A, WGPUFeatureName_TimestampQuery);
  wgpuAdapterGetLimits(A, &lim); lim.nextInChain = NULL; const char *mode = getenv("BONES_GPU");
#ifdef RAYS
  const WGPUFeatureName rays = (WGPUFeatureName)WGPUNativeFeature_RayQuery, marks = (WGPUFeatureName)WGPUNativeFeature_TimestampQueryInsideEncoders; const char *no = getenv("BONES_RAYS");
  has_rays = wgpuAdapterHasFeature(A, rays) && !(no && !strcmp(no, "0")) && !(mode && (!strcmp(mode, "low") || without_compute())); has_marks = has_rays && has_ts && wgpuAdapterHasFeature(A, marks);
  if (has_rays) f[nf++] = rays; if (has_marks) f[nf++] = marks;
#endif
  small = mode && !strcmp(mode, "small");
  if (mode && (small || !strcmp(mode, "low") || without_compute())) { nf = 0; const char *t = getenv("BONES_TIMES"); if (!(t && *t == '1')) has_ts = 0; else if (has_ts) f[nf++] = WGPUFeatureName_TimestampQuery; if (without_compute() && wgpuAdapterHasFeature(A, WGPUFeatureName_IndirectFirstInstance)) f[nf++] = WGPUFeatureName_IndirectFirstInstance; lim = (WGPULimits)WGPU_LIMITS_INIT; if (small) lim.maxStorageBuffersPerShaderStage = 4; } // what every browser has, and nothing more, but for a clock to measure with
  WGPUDeviceDescriptor d = { .requiredFeatureCount = nf, .requiredFeatures = f, .requiredLimits = &lim, .uncapturedErrorCallbackInfo = { .callback = on_err }, .deviceLostCallbackInfo = { .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_lost } };
  wgpuAdapterRequestDevice(A, &d, (WGPURequestDeviceCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_device }); if (!D) return -2; wgpuDeviceGetLimits(D, &lim); lim.nextInChain = NULL;
  const int few = lim.maxStorageBuffersPerShaderStage < 8, none = outright = !indirect();
  if (few || none) { falls_short = 1; fprintf(stderr, "[bones] This device lacks what the full picture needs (%s%s%s): Bones draws as in a browser without WebGPU\n", none ? "indirect draws" : "", few && none ? ", " : "", few ? "eight storage buffers for a shader" : ""); }
#ifdef __GLIBC__
  static int once; if (!once++) on_exit(leave, NULL);
#endif
  if (S) { WGPUSurfaceCapabilities k = { 0 }; wgpuSurfaceGetCapabilities(S, A, &k); int ok = 0, rgba = 0; for (size_t i = 0; i < k.formatCount; i++) { ok |= k.formats[i] == SF; rgba |= k.formats[i] == WGPUTextureFormat_RGBA8Unorm; } if (!ok && rgba) { ok = painted = 1; SF = WGPUTextureFormat_RGBA8Unorm; } wgpuSurfaceCapabilitiesFreeMembers(k); // k.usages never names CopyDst, which wgpu-native 29.0.1.1 forgets
    if (!ok) { bones_fail("this window takes neither BGRA8 nor RGBA8 pictures"); wgpuDeviceRelease(D); D = NULL; return -3; } }
  Q = wgpuDeviceGetQueue(D); W = fit(w); H = fit(h); uint32_t e = errcount; config_surface(); if (errcount != e) { wgpuDeviceRelease(D); D = NULL; return -3; } make_target();
  // Registered after `leave`, so it runs before it.
  const char *times = getenv("BONES_TIMES"); static int told; watch = has_ts && times && *times == '1'; if (watch && !told++) atexit(print_times); slots = watch ? ALL : 64;
  if (has_ts) { WGPUQuerySetDescriptor q = { .type = WGPUQueryType_Timestamp, .count = slots * 2 }; qs = wgpuDeviceCreateQuerySet(D, &q);
    WGPUBufferDescriptor b = { .usage = WGPUBufferUsage_QueryResolve | WGPUBufferUsage_CopySrc, .size = slots * 256 }; qres = wgpuDeviceCreateBuffer(D, &b); b.usage = WGPUBufferUsage_MapRead | WGPUBufferUsage_CopyDst; qmap = wgpuDeviceCreateBuffer(D, &b); }
  return 0; }
// What the card draws into: 1 a Metal layer, 2 Windows (instance and window), 3 Wayland (display and surface), 4 X11 (display and the window's number), 5 Android (window).
static WGPUSurface surface_of(uint32_t kind, void *display, void *window) { of_window = bones_window_hold(); bones_window_let(); set_up = 0;
  WGPUSurfaceSourceMetalLayer me = { .chain = { .sType = WGPUSType_SurfaceSourceMetalLayer }, .layer = window };
  WGPUSurfaceSourceWindowsHWND hw = { .chain = { .sType = WGPUSType_SurfaceSourceWindowsHWND }, .hinstance = display, .hwnd = window };
  WGPUSurfaceSourceWaylandSurface wl = { .chain = { .sType = WGPUSType_SurfaceSourceWaylandSurface }, .display = display, .surface = window };
  WGPUSurfaceSourceXlibWindow xl = { .chain = { .sType = WGPUSType_SurfaceSourceXlibWindow }, .display = display, .window = (uint64_t)(uintptr_t)window };
  WGPUSurfaceSourceAndroidNativeWindow an = { .chain = { .sType = WGPUSType_SurfaceSourceAndroidNativeWindow }, .window = window };
  const WGPUChainedStruct *of[] = { &me.chain, &hw.chain, &wl.chain, &xl.chain, &an.chain }; if (!kind || kind > sizeof of / sizeof *of) return NULL;
  WGPUSurfaceDescriptor d = { .nextInChain = (void *)of[kind - 1] }; WGPUSurface s = wgpuInstanceCreateSurface(instance(), &d); if (!s) fprintf(stderr, "[bones] window: the GPU cannot draw into it\n"); return s; }
#include "waiting.h"
// Not on phones: there the system shows a start picture until the first whole one (bones_cover).
#if defined(__ANDROID__) || defined(__ENVIRONMENT_IPHONE_OS_VERSION_MIN_REQUIRED__)
static void greet(void) {}
static int await(float share, float density, const uint8_t *own, int w, int h) { (void)share; (void)density; (void)own; (void)w; (void)h; return 0; }
#else
static void greet(void);
static int await(float share, float density, const uint8_t *own, int w, int h);
#endif
// Opens the card for a window, or without one (kind 0).
static int32_t open_card(uint32_t kind, void *display, void *window, uint32_t w, uint32_t h) {
  WGPUInstance i = instance(); if (!kind) return start(NULL, w, h);
  if (!wgpuInstanceEnumerateAdapters(i, NULL, NULL)) return -1; // asked for a surface now, wgpu would end the program
  WGPUSurface s = surface_of(kind, display, window); int32_t r = s ? start(s, w, h) : -12; if (!r) greet(); return r; }
// The old window goes, or a new one comes: device, pipelines and pictures stay as they are.
int32_t bones_gpu_move(uint32_t kind, void *display, void *window) { if (S) { if (D) wgpuSurfaceUnconfigure(S); wgpuSurfaceRelease(S); S = NULL; } if (!window) { pipes_keep(); return 0; }
  if (!D || lost || !(S = surface_of(kind, display, window))) return -12; if (gone()) { wgpuSurfaceRelease(S); S = NULL; return -12; } config_surface(); return 0; }
// A size of nothing (a window rolled up) keeps the last one.
void bones_gpu_resize(uint32_t w, uint32_t h) { if (!D || !w || !h || (fit(w) == W && fit(h) == H)) return; W = fit(w); H = fit(h); if (hold()) { config_surface(); let(); } make_target(); }
void bones_gpu_size(uint32_t *w, uint32_t *h) { *w = W ? W : 1; *h = H ? H : 1; }
// A driver that has stopped would hold the game for ever inside wgpuDevicePoll, so waiting is done here, with an end.
// Each frame and each read leaves a mark behind its work; when none is reached for WAIT_MS the program ends.
// macOS compiles shaders inside that wait: over three minutes were seen for a healthy first start on a busy Mac.
#ifdef __APPLE__
enum { WAIT_MS = 900000 };
#else
enum { WAIT_MS = 120000 };
#endif
static uint64_t marks, reached;
static void on_mark(WGPUQueueWorkDoneStatus s, WGPUStringView m, void *u, void *v) { uint64_t k = (uint64_t)(uintptr_t)u; if (k > reached) reached = k; }
static void mark(void) { wgpuQueueOnSubmittedWorkDone(Q, (WGPUQueueWorkDoneCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_mark, .userdata1 = (void *)(uintptr_t)++marks }); }
static void poll_gpu(int wait) { static uint64_t seen, since; for (;;) { wgpuDevicePoll(D, 0, NULL); if (lost) return; uint64_t t = (uint64_t)bones_plat_now_ms();
    if (reached != seen || reached == marks) { seen = reached; since = t; }
    else if (t - since > WAIT_MS) { fprintf(stderr, "[bones gpu] the GPU has finished nothing for %d seconds: its driver has stopped. The game ends here. On Linux `journalctl -k` may say why.\n", WAIT_MS / 1000); fflush(NULL); _Exit(1); }
    if (!wait || reached == marks) return; bones_plat_rest(50); } }
static void read_timers(void);
// BONES_COUNT=600 writes every 600 frames how many objects of each kind are alive: numbers that keep growing are a leak.
static void count_objects(void) { static uint32_t every = ~0u; if (every == ~0u) { const char *e = getenv("BONES_COUNT"); every = e ? (uint32_t)atoi(e) : 0; } if (!every || presents % every) return; char o[200]; size_t k = 0; static const char *name[] = { "", "buffers", "textures", "views", "samplers", "shaders", "layouts", "groups", "pipelines", "traced meshes", "traced scenes" };
  for (int i = BUF; i <= TLAS; i++) k += (size_t)snprintf(o + k, sizeof o - k, " %s %u", name[i], T[i].n ? T[i].n - 1 - T[i].nf : 0); fprintf(stderr, "[bones] frame %u:%s\n", presents, o); }
// BONES_LOSE=60 takes the GPU away after the 60th frame, as a driver reset or a pulled cable does.
static int losing(void) { static uint32_t at = ~0u; if (at == ~0u) { const char *e = getenv("BONES_LOSE"); at = e ? (uint32_t)atoi(e) : 0; } if (!at || presents != at) return 0; wgpuDeviceDestroy(D); wgpuDevicePoll(D, 0, NULL); return 1; }
static void paint(WGPUCommandEncoder e, WGPUTexture to) {
  static const char t[] = "@group(0) @binding(0) var t: texture_2d<f32>; @vertex fn v(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }"
    " @fragment fn f(@builtin(position) p: vec4f) -> @location(0) vec4f { return vec4f(textureLoad(t, vec2i(p.xy), 0).rgb, 1.0); }";
  static WGPURenderPipeline p; static WGPUBindGroup g; static WGPUTextureView of; WGPUTextureView from = ((TexRec *)T[TEX].p[1])->v;
  if (!p) { WGPUShaderSourceWGSL w = { .chain = { .sType = WGPUSType_ShaderSourceWGSL }, .code = sv(t, sizeof t - 1) }; WGPUShaderModuleDescriptor m = { .nextInChain = &w.chain }; WGPUShaderModule s = wgpuDeviceCreateShaderModule(D, &m);
    WGPUColorTargetState c = { .format = SF, .writeMask = WGPUColorWriteMask_All }; WGPUFragmentState f = { .module = s, .entryPoint = sv("f", 1), .targetCount = 1, .targets = &c };
    WGPURenderPipelineDescriptor d = { .vertex = { .module = s, .entryPoint = sv("v", 1) }, .primitive = { .topology = WGPUPrimitiveTopology_TriangleList }, .multisample = { .count = 1, .mask = ~0u }, .fragment = &f }; p = wgpuDeviceCreateRenderPipeline(D, &d); wgpuShaderModuleRelease(s); }
  if (of != from) { if (g) wgpuBindGroupRelease(g); WGPUBindGroupLayout l = wgpuRenderPipelineGetBindGroupLayout(p, 0); WGPUBindGroupEntry b = { .binding = 0, .textureView = from }; WGPUBindGroupDescriptor d = { .layout = l, .entryCount = 1, .entries = &b }; g = wgpuDeviceCreateBindGroup(D, &d); wgpuBindGroupLayoutRelease(l); of = from; }
  WGPUTextureView v = wgpuTextureCreateView(to, NULL); WGPURenderPassColorAttachment c = { .view = v, .depthSlice = WGPU_DEPTH_SLICE_UNDEFINED, .loadOp = WGPULoadOp_Clear, .storeOp = WGPUStoreOp_Store }; WGPURenderPassDescriptor d = { .colorAttachmentCount = 1, .colorAttachments = &c };
  WGPURenderPassEncoder r = wgpuCommandEncoderBeginRenderPass(e, &d); wgpuRenderPassEncoderSetPipeline(r, p); wgpuRenderPassEncoderSetBindGroup(r, 0, g, 0, NULL); wgpuRenderPassEncoderDraw(r, 3, 1, 0, 0); wgpuRenderPassEncoderEnd(r); wgpuRenderPassEncoderRelease(r); wgpuTextureViewRelease(v); }
// Puts the finished picture into the window's row, which moves on by one with every beat of the screen. 0 when there is no place for it now.
static int show_held(void) { if (!set_up) { config_surface(); if (!set_up) return 0; } WGPUSurfaceTexture st = { 0 }; wgpuSurfaceGetCurrentTexture(S, &st);
    if (st.status == WGPUSurfaceGetCurrentTextureStatus_SuccessOptimal || st.status == WGPUSurfaceGetCurrentTextureStatus_SuccessSuboptimal) {
      WGPUCommandEncoder e = wgpuDeviceCreateCommandEncoder(D, NULL); WGPUTexelCopyTextureInfo a = { .texture = ((TexRec *)T[TEX].p[1])->t }, b = { .texture = st.texture }; WGPUExtent3D x = { W, H, 1 };
      if (painted) paint(e, st.texture); else wgpuCommandEncoderCopyTextureToTexture(e, &a, &b, &x); WGPUCommandBuffer c = wgpuCommandEncoderFinish(e, NULL); wgpuQueueSubmit(Q, 1, &c); wgpuCommandBufferRelease(c); wgpuCommandEncoderRelease(e); wgpuSurfacePresent(S); wgpuTextureRelease(st.texture); return 1; }
    if (st.texture) wgpuTextureRelease(st.texture);
    if (st.status != WGPUSurfaceGetCurrentTextureStatus_Timeout) config_surface();
    return 0; }
static int show(void) { if (!hold()) return 0; const int shown = show_held(); let(); return shown; }
// One plain dark picture as soon as the card is open. Under Wayland a window is there only once something is shown in it, and `init` of a game takes seconds before its first picture. It is no
// picture of the game: nothing counts it. Until the game shows one, `stir` in engine/plat/native/platform.c answers the desktop.
#if !defined(__ANDROID__) && !defined(__ENVIRONMENT_IPHONE_OS_VERSION_MIN_REQUIRED__)
static void greet(void) { if (!S || !D || lost) return; WGPUCommandEncoder e = wgpuDeviceCreateCommandEncoder(D, NULL);
  WGPURenderPassColorAttachment c = { .view = ((TexRec *)T[TEX].p[1])->v, .depthSlice = WGPU_DEPTH_SLICE_UNDEFINED, .loadOp = WGPULoadOp_Clear, .storeOp = WGPUStoreOp_Store, .clearValue = { 0.043, 0.043, 0.063, 1 } }; WGPURenderPassDescriptor d = { .colorAttachmentCount = 1, .colorAttachments = &c };
  WGPURenderPassEncoder r = wgpuCommandEncoderBeginRenderPass(e, &d); wgpuRenderPassEncoderEnd(r); wgpuRenderPassEncoderRelease(r); WGPUCommandBuffer b = wgpuCommandEncoderFinish(e, NULL); wgpuQueueSubmit(Q, 1, &b); wgpuCommandBufferRelease(b); wgpuCommandEncoderRelease(e); show(); }
// The pictures after it, while the game makes its world: the ground again, then plain pixels into its middle. Nothing is waited for: a window that gives no place for them, as one that nobody sees, gets no more.
static int await(float share, float density, const uint8_t *own, int w, int h) { static Waiting s; static WaitClock clock; static uint32_t for_w, for_h; if (!S || !D || lost) return 0; const double now = bones_plat_now_ms(); const float d = density > 0 ? density : 1, pw = (float)W / d, ph = (float)H / d; uint8_t *mine = NULL; const uint8_t *px;
  if (own) { const float f = fminf(1, fminf(.8f * (float)W / ((float)w * d), .6f * (float)H / ((float)h * d))) * d; const int nw = (int)((float)w * f), nh = (int)((float)h * f); if (nw < 1 || nh < 1 || (uint32_t)nw > W || (uint32_t)nh > H || !(mine = malloc((size_t)nw * (size_t)nh * 4))) return 0; waiting_own(mine, nw, nh, own, w, h); px = mine; w = nw; h = nh; }
  else { if (!s.out || for_w != W || for_h != H) { waiting_close(&s); for_w = W; for_h = H; if (!waiting_open(&s, d * fminf(.6f * pw, fminf(184 + .12f * pw, .75f * ph)))) return 0; } waiting_step(&s, &clock, now / 1000, share); px = s.out; w = s.w; h = s.h; if ((uint32_t)w > W || (uint32_t)h > H) return 0; }
  WGPUTexelCopyTextureInfo to = { .texture = ((TexRec *)T[TEX].p[1])->t, .origin = { (W - (uint32_t)w) / 2, (H - (uint32_t)h) / 2, 0 } }; WGPUTexelCopyBufferLayout l = { .bytesPerRow = (uint32_t)w * 4, .rowsPerImage = (uint32_t)h }; WGPUExtent3D x = { (uint32_t)w, (uint32_t)h, 1 };
  wgpuQueueWriteTexture(Q, &to, px, (size_t)w * (size_t)h * 4, &l, &x); free(mine); const int shown = show(); return shown && bones_plat_now_ms() - now < 60; }
#endif
// `beats`: so many beats of the screen it stands (see bones_plat_pace).
static void make_rest(void);
void bones_gpu_present(uint32_t beats) { if (!D || lost) return; make_rest(); if (!drawn) bones_link_start(compiled, drawn = 1); presents++; if (losing()) return; count_objects(); read_timers(); if (S) while (show() && beats-- > 1) { }
  // Without a window nothing paces the game: wait now and then, or a gigabyte of unfinished frames piles up.
  // BONES_SYNC=1 and BONES_TIMES=1 wait after every picture: one at a time, so that a timer slot holds nothing of its neighbours.
  static unsigned k; static int sync = -1; if (sync < 0) { const char *e = getenv("BONES_SYNC"); sync = watch || (e && *e == '1'); } mark(); poll_gpu(!S && (sync || ++k % 4 == 0)); }

// Some pipeline draws into a scene without weighing its light: the mask of its target has bit 256. Bit 512: it leaves its cover in alpha.
static uint32_t plain, covers;
// Somebody reads what a frame may leave out: a shader that says so, or a group, view or copy of a texture that a frame asked to be told of.
static uint32_t reads_scene;
static void heed(uint32_t tex) { if (alive(TEX, tex)) reads_scene |= ((TexRec *)T[TEX].p[tex & (SLOTS - 1)])->heeded; }
void bones_gpu_heed(uint32_t tex, uint32_t what) { if (!tex) reads_scene |= what; else if (alive(TEX, tex)) ((TexRec *)T[TEX].p[tex & (SLOTS - 1)])->heeded = what; }
static int short_light(void) { const char *e = getenv("BONES_SHORT"); return e && *e == '1'; }
uint32_t bones_gpu_caps(uint32_t *o, size_t n) { if (!D) lim = (WGPULimits){ .maxTextureDimension2D = 8192, .maxStorageBuffersPerShaderStage = 8, .maxStorageBufferBindingSize = 1 << 27, .minUniformBufferOffsetAlignment = 256, .maxComputeInvocationsPerWorkgroup = 256, .maxStorageTexturesPerShaderStage = 4, .maxSampledTexturesPerShaderStage = 16, .maxColorAttachments = 8 };
  uint32_t v[] = { 0, has_ts, lim.maxTextureDimension2D, lim.maxStorageBuffersPerShaderStage, (uint32_t)(lim.maxStorageBufferBindingSize > 0xffffffffu ? 0xffffffffu : lim.maxStorageBufferBindingSize), lim.minUniformBufferOffsetAlignment, lim.maxComputeInvocationsPerWorkgroup, D && wgpuDeviceHasFeature(D, WGPUFeatureName_Float32Filterable), D && wgpuDeviceHasFeature(D, WGPUFeatureName_TextureCompressionBC), lim.maxStorageTexturesPerShaderStage, lim.maxSampledTexturesPerShaderStage, lim.maxColorAttachments, D && has_rays, D && wgpuDeviceHasFeature(D, WGPUFeatureName_TextureCompressionASTC), D && wgpuDeviceHasFeature(D, WGPUFeatureName_TextureCompressionETC2), without_compute(), plain, covers, reads_scene, software(), short_light() };
  uint32_t k = sizeof v / 4; for (uint32_t i = 0; i < k && i < n; i++) o[i] = v[i]; return k; }
uint32_t bones_gpu_error(uint8_t *o, size_t n) { uint32_t k = errn < n ? errn : (uint32_t)n; memcpy(o, err, k); errn = 0; return k; }
uint32_t bones_gpu_error_count(void) { return errcount; }
uint32_t bones_gpu_card(uint8_t *o, size_t n) { WGPUAdapterInfo i = { 0 }; if (!A || wgpuAdapterGetInfo(A, &i) != WGPUStatus_Success) return 0;
  const size_t k = !i.device.data ? 0 : i.device.length < n ? i.device.length : n; if (k) memcpy(o, i.device.data, k); wgpuAdapterInfoFreeMembers(i); return (uint32_t)k; }
uint32_t bones_gpu_note(const uint8_t *p, size_t n) { if (n > 15 && (!memcmp(p, "without WebGPU ", 15) || !memcmp(p, "shader refused:", 15))) { static uint32_t said[64]; uint32_t h = 2166136261u, i = 0; for (size_t k = 0; k < n; k++) h = (h ^ p[k]) * 16777619u; h |= 1; while (i < 63 && said[i] && said[i] != h) i++; if (said[i] != h) { said[i] = h; fprintf(stderr, "[bones] %.*s\n", (int)n, (const char *)p); } return 0; }
  const char *e = getenv("BONES_MODELS"); if (!e || *e != '1') return 0; if (n) fprintf(stderr, "[model] %.*s\n", (int)(n > 4000 ? 4000 : n), (const char *)p); return 1; }
// Where the card takes no count from a buffer, what the program itself writes into one made for that is kept here too, by slot, and the draw is told outright, as webgl.js does it.
static struct { uint32_t *w; size_t size; } told[SLOTS];
static const uint32_t *count(uint32_t b, uint32_t off, uint32_t words) { uint32_t s = b & (SLOTS - 1); if (told[s].w && off % 4 == 0 && (size_t)off + words * 4 <= told[s].size) return told[s].w + off / 4; bones_fail("buffer %u holds no count of %u words at byte %u for a draw", b, words, off); return NULL; }
uint32_t bones_gpu_buffer(uint32_t size, uint32_t usage) { if (!D) return 0; if (size > 0xfffffffcu || !usage || usage >> 10) { bones_fail("buffer: %u bytes with usage %u make no sense", size, usage); return 0; } const int keep = outright && usage & WGPUBufferUsage_Indirect; if (keep && usage & WGPUBufferUsage_Storage) { bones_fail("buffer: this card draws nothing whose count it wrote itself: ask rhi.caps().compute before you make a buffer for that"); return 0; } WGPUBufferDescriptor d = { .usage = usage, .size = (size + 3u) & ~3u }; uint32_t e = errcount; if (keep) d.usage = (usage & ~(uint32_t)WGPUBufferUsage_Indirect) | WGPUBufferUsage_CopyDst;
#ifdef RAYS
  if (has_rays && usage & (WGPUBufferUsage_Vertex | WGPUBufferUsage_Index)) d.usage |= WGPUBufferUsage_BlasInput | WGPUBufferUsage_CopySrc; // any mesh may be traced
#endif
  WGPUBuffer b = wgpuDeviceCreateBuffer(D, &d); if (errcount != e) { wgpuBufferRelease(b); return 0; } uint32_t id = put(BUF, b); if (keep && id) { told[id & (SLOTS - 1)].w = calloc(d.size / 4 + 1, 4); told[id & (SLOTS - 1)].size = d.size; } return id; }
void bones_gpu_write_buffer(uint32_t b, uint32_t off, const uint8_t *p, size_t n) { WGPUBuffer x = get(BUF, b); if (!x || !n) return; uint32_t s = b & (SLOTS - 1); if (told[s].w && off <= told[s].size && n <= told[s].size - off) memcpy((uint8_t *)told[s].w + off, p, n); size_t k = n & ~(size_t)3; if (k) wgpuQueueWriteBuffer(Q, x, off, p, k); if (n - k) { uint8_t t[4] = { 0 }; memcpy(t, p + k, n - k); wgpuQueueWriteBuffer(Q, x, off + k, t, 4); } }
#ifdef RAYS
// 4,vertices,indices,short indices,built often: a mesh to trace. 5,instances: a scene of them.
static uint32_t structure(const uint32_t *d) { uint32_t e = errcount; if (!d[1] || (d[0] == 4 && (!d[2] || d[2] % 3))) { bones_fail("a traced %s of %u and %u makes no sense", d[0] == 4 ? "mesh" : "scene", d[1], d[2]); return 0; }
  if (d[0] == 5) { WGPUTlas t = wgpuDeviceCreateTlas(D, d[1]); if (errcount != e) { wgpuTlasRelease(t); return 0; } return put(TLAS, (void *)t); }
  WGPUBlasDescriptor b = { d[1], d[2], d[3], 1, d[4] }; WGPUBlas m = wgpuDeviceCreateBlas(D, &b); if (errcount != e) { wgpuBlasRelease(m); return 0; } return put(BLAS, (void *)m); }
#endif
uint32_t bones_gpu_texture(const uint32_t *d, size_t n) { if (!D) return 0; SHORT(n, 8, "texture");
#ifdef RAYS
  if (has_rays && (d[0] == 4 || d[0] == 5)) return structure(d);
#endif
  if (!fmt(d[6]) || !d[7] || d[7] >> 5) { bones_fail("texture: format %u with usage %u makes no sense", d[6], d[7]); return 0; } uint32_t e = errcount;
  WGPUTextureDescriptor t = { .usage = d[7], .dimension = d[0] == 1 ? WGPUTextureDimension_1D : d[0] == 3 ? WGPUTextureDimension_3D : WGPUTextureDimension_2D, .size = { d[1], d[2], d[3] }, .mipLevelCount = d[4], .sampleCount = d[5], .format = fmt(d[6]) };
  WGPUTexture x = wgpuDeviceCreateTexture(D, &t); if (errcount != e) { wgpuTextureRelease(x); return 0; } TexRec *r = calloc(1, sizeof *r); r->t = x; r->samples = d[5]; return put(TEX, r); }
void bones_gpu_write_texture(uint32_t t, const uint32_t *r, size_t rn, const uint8_t *p, size_t n) { TexRec *x = get(TEX, t); if (!x) return; if (rn < 9 || !r[7] || !r[8]) { bones_fail("write_texture: %zu words, too few, or rows of no bytes", rn); return; } // mip,x,y,z,w,h,d,bytes_per_row,rows
  WGPUTexelCopyTextureInfo i = { .texture = x->t, .mipLevel = r[0], .origin = { r[1], r[2], r[3] } }; WGPUTexelCopyBufferLayout l = { .bytesPerRow = r[7], .rowsPerImage = r[8] }; WGPUExtent3D e = { r[4], r[5], r[6] }; wgpuQueueWriteTexture(Q, &i, p, n, &l, &e); }
uint32_t bones_gpu_view(const uint32_t *d, size_t n) { if (!D) return 0; SHORT(n, 8, "view"); TexRec *x = get(TEX, d[0]); uint32_t e = errcount; if (!x) return 0; heed(d[0]); // tex,dim,base_mip,mips,base_layer,layers,aspect,format
  WGPUTextureViewDescriptor v = { .dimension = PICK(VD, d[1], "view dimension"), .baseMipLevel = d[2], .mipLevelCount = d[3] ? d[3] : WGPU_MIP_LEVEL_COUNT_UNDEFINED, .baseArrayLayer = d[4], .arrayLayerCount = d[5] ? d[5] : WGPU_ARRAY_LAYER_COUNT_UNDEFINED, .aspect = d[6] == 1 ? WGPUTextureAspect_StencilOnly : d[6] == 2 ? WGPUTextureAspect_DepthOnly : WGPUTextureAspect_All, .format = fmt(d[7]) };
  if (errcount != e) return 0; WGPUTextureView w = wgpuTextureCreateView(x->t, &v); if (errcount != e) { wgpuTextureViewRelease(w); return 0; } ViewRec *k = calloc(1, sizeof *k); k->v = w; k->tex = d[0]; return put(VIEW, k); }
static WGPUTextureView view(uint32_t id) { if (id & 0x80000000u) { TexRec *x = get(TEX, id & 0x7fffffffu); if (!x) return NULL; if (!x->v) x->v = wgpuTextureCreateView(x->t, NULL); return x->v; } ViewRec *w = id ? get(VIEW, id) : NULL; if (!w) return NULL; if (!alive(TEX, w->tex)) { bones_fail("view %u looks at texture %u, which was destroyed", id, w->tex); return NULL; } return w->v; }
// BONES_ANISO=16 raises every sampler that asks for anisotropy: for films.
uint32_t bones_gpu_sampler(const uint32_t *d, size_t n) { if (!D) return 0; SHORT(n, 10, "sampler"); uint32_t e = errcount; const char *a = getenv("BONES_ANISO"); uint32_t least = a ? (uint32_t)atoi(a) : 1; if (least > 16) least = 16; static const WGPUAddressMode am[] = { WGPUAddressMode_ClampToEdge, WGPUAddressMode_Repeat, WGPUAddressMode_MirrorRepeat };
  WGPUSamplerDescriptor s = { .addressModeU = PICK(am, d[0], "wrap"), .addressModeV = PICK(am, d[1], "wrap"), .addressModeW = PICK(am, d[2], "wrap"), .magFilter = d[3] ? WGPUFilterMode_Linear : WGPUFilterMode_Nearest, .minFilter = d[4] ? WGPUFilterMode_Linear : WGPUFilterMode_Nearest, .mipmapFilter = d[5] ? WGPUMipmapFilterMode_Linear : WGPUMipmapFilterMode_Nearest, .compare = d[6], .maxAnisotropy = d[7] > 1 && d[7] < least ? least : d[7] ? d[7] : 1, .lodMinClamp = F(d[8]), .lodMaxClamp = F(d[9]) };
  if (d[6] > 8) bones_fail("bad comparison %u", d[6]); if (errcount != e) return 0; WGPUSampler x = wgpuDeviceCreateSampler(D, &s); if (errcount != e) { wgpuSamplerRelease(x); return 0; } return put(SAMP, x); }
// Compiler messages belong to the slot of a shader, and go when it is used again.
static void message(uint32_t id, char *m) { uint32_t i = id & (SLOTS - 1); if (i >= smsgn) { if (!m) return; smsg = realloc(smsg, (i + 64) * sizeof *smsg); memset(smsg + smsgn, 0, (i + 64 - smsgn) * sizeof *smsg); smsgn = i + 64; } free(smsg[i]); smsg[i] = m; }
// BONES_SHADERS=FILE: every shader text as it goes to the driver, each behind its length, for tools that try them by a browser's rules.
static void show_text(const char *p, size_t n) { static FILE *f; static int asked_; if (!asked_) { asked_ = 1; const char *e = getenv("BONES_SHADERS"); if (e && *e) f = fopen(e, "wb"); } if (f) { fprintf(f, "%zu\n", n); fwrite(p, 1, n, f); fflush(f); } }
static WGPUShaderModule module(const char *p, size_t n) { show_text(p, n); WGPUShaderSourceWGSL w = { .chain = { .sType = WGPUSType_ShaderSourceWGSL }, .code = sv(p, n) }; WGPUShaderModuleDescriptor d = { .nextInChain = &w.chain }; return wgpuDeviceCreateShaderModule(D, &d); }
static Whole **wholes; static uint32_t wholen; static uint64_t asked;
// The dress: functions of a drawn look that take the place of those of the same name in every shader with the light of the prelude. `cut` counts its changes, 0 while there is none.
static char *dress; static size_t dressn; static uint32_t cut, cuts;
static void drop_whole(Whole *w) { if (!w || --w->refs) return; if (w->now) wgpuShaderModuleRelease(w->now); free(w); }
static void set_whole(uint32_t id, Whole *w) { uint32_t i = id & (SLOTS - 1); if (i >= wholen) { if (!w) return; wholes = realloc(wholes, (i + 64) * sizeof *wholes); memset(wholes + wholen, 0, (i + 64 - wholen) * sizeof *wholes); wholen = i + 64; } drop_whole(wholes[i]); wholes[i] = w; }
static Whole *whole_of(uint32_t id) { uint32_t i = id & (SLOTS - 1); return id && i < wholen ? wholes[i] : NULL; }
static const char *find(const char *p, const char *end, const char *what) { size_t n = strlen(what); for (; (size_t)(end - p) >= n; p++) if (!memcmp(p, what, n)) return p; return NULL; }
static void *copy(const void *p, size_t n) { void *q = malloc(n ? n : 1); memcpy(q, p, n); return q; }
static uint64_t part_bit(const char *p, const char *end) { static char names[64][16]; static uint32_t n; size_t k = 0; while (p + k < end && p[k] >= 'a' && p[k] <= 'z') k++; if (!k) return 0; if (k > 15) { bones_fail("the name of a shader's part has more than 15 letters"); return 0; }
  for (uint32_t i = 0; i < n; i++) if (strlen(names[i]) == k && !memcmp(names[i], p, k)) return 1ull << i; if (n == 64) { bones_fail("shaders name more than 64 parts"); return 0; } memcpy(names[n], p, k); return 1ull << n++; }
// What is asked for now: the part `ink` belongs to the dress and goes with it.
static uint64_t asks(void) { static const char ink[] = "ink"; return cut ? asked | part_bit(ink, ink + 3) : asked; }
void bones_gpu_dress(const uint8_t *p, size_t n) { if (n == dressn && (!n || !memcmp(p, dress, n))) return; free(dress); dress = n ? copy(p, n) : NULL; dressn = n; cut = n ? ++cuts : 0; }
static int wears(const char *t, size_t n) { return find(t, t + n, "fn bones_light(surface") != NULL; }
// A text in its dress: what the dress names anew is called NAME_true from then on, and the dress stands behind it all, so that messages name the right line.
static char *dressed(const char *t, size_t n, size_t *out) { char *c = malloc(n + dressn + 1 + 5 * 64); memcpy(c, t, n); int k = 0; const char *end = dress + dressn;
  for (const char *p = dress; k < 64 && (p = find(p, end, "\nfn bones_")); p += 10) { const char *a = p + 1, *z = a; while (z < end && *z != '(') z++; if (z == end) break; size_t m = (size_t)(z - a) + 1; char name[80]; if (m >= sizeof name) continue; memcpy(name, a, m); name[m] = 0;
    char *at = (char *)find(c, c + n, name); if (!at) continue; at += m - 1; memmove(at + 5, at, (size_t)(c + n - at)); memcpy(at, "_true", 5); n += 5; k++; }
  c[n] = '\n'; memcpy(c + n + 1, dress, dressn); *out = n + 1 + dressn; return c; }
void bones_gpu_part(const uint8_t *p, size_t n) { asked |= part_bit((const char *)p, (const char *)p + n); }
// Natively nothing is compiled beside the pictures, so what joins gently in a browser joins like any other part here.
void bones_gpu_part_gently(const uint8_t *p, size_t n) { bones_gpu_part(p, n); }
// And here pipelines are made as soon as a game asks for them, so what a first picture could do without is known too late.
void bones_gpu_part_likely(const uint8_t *p, size_t n, uint32_t yes) { if (yes) bones_gpu_part(p, n); }
uint32_t bones_gpu_part_there(const uint8_t *p, size_t n) { (void)p; (void)n; return 1; }
uint32_t bones_gpu_ready(uint32_t p) { (void)p; return 1; } // pipelines are made at once here
void bones_gpu_more(void) { bones_gpu_part((const uint8_t *)"more", 4); }
// The next mark in a text, alone on its line: `*k` letters behind //#. Any other comment that begins so is none.
static const char *next_mark(const char *t, const char *p, const char *end, size_t *k) {
  for (; (p = find(p, end, "//#")); p += 3) { const char *a = p, *z = p + 3; while (a > t && (a[-1] == ' ' || a[-1] == '\t')) a--; if (a > t && a[-1] != '\n') continue;
    while (z < end && *z >= 'a' && *z <= 'z') z++; *k = (size_t)(z - p) - 3; while (z < end && (*z == ' ' || *z == '\t')) z++; if (z < end && *z == '\r') z++; if (*k && (z == end || *z == '\n')) return p; }
  return NULL; }
// Compiles a text without the parts nobody asked for, and tells which it names. Spaces take their place, so that messages name the right line. A name without
// an //#end before the next name begins no part, nor does `//#later`: it is a word to browsers, which draw without such a shader until it is made (engine/rhi/README.md).
static WGPUShaderModule module_of(const char *t, size_t n, uint64_t also, uint64_t *parts) { const char *end = t + n, *open = NULL, *a; size_t k; *parts = 0; if (!find(t, end, "//#")) return module(t, n); char *c = copy(t, n);
  for (a = t; (a = next_mark(t, a, end, &k)); a += 3) { if (k == 5 && !memcmp(a + 3, "later", 5)) continue; if (k != 3 || memcmp(a + 3, "end", 3)) { open = a; continue; } if (!open) continue;
    uint64_t bit = part_bit(open + 3, end); *parts |= bit; if (!(bit & (asks() | also))) for (const char *q = open; q < a; q++) if (*q != '\n') c[q - t] = ' '; open = NULL; }
  WGPUShaderModule m = module(c, n); free(c); return m; }
static WGPUShaderModule module_in(const char *t, size_t n, int worn, uint64_t also, uint64_t *parts) { if (!worn || !cut) return module_of(t, n, also, parts); size_t k; char *c = dressed(t, n, &k); WGPUShaderModule m = module_of(c, k, also, parts); free(c); return m; }
// The module to build with now; it belongs to the shader.
static WGPUShaderModule built(Whole *w, WGPUShaderModule m, uint64_t also) { if (!w) return m; uint64_t want = w->parts & (asks() | also), all; uint32_t c = w->wears ? cut : 0; if (want == w->first && c == w->cut) return m;
  if (!w->now || w->with != want || w->cut_now != c) { if (w->now) wgpuShaderModuleRelease(w->now); w->now = module_in(w->text, w->n, w->wears, also, &all); w->with = want; w->cut_now = c; } return w->now; }
static uint64_t parts_of(const PipeRec *r) { return (r->mv ? r->mv->parts : 0) | (r->mf ? r->mf->parts : 0); }
static int may_dress(const PipeRec *r) { return (r->mv && r->mv->wears) || (r->mf && r->mf->wears); }
static uint32_t shader_of(const uint8_t *p, size_t n) { uint64_t parts; int worn = wears((const char *)p, n); uint32_t id = put(SHAD, module_in((const char *)p, n, worn, 0, &parts)); message(id, NULL); if (!id) return 0; if (!worn && !(parts & ~asked)) { set_whole(id, NULL); return id; }
  Whole *w = malloc(sizeof *w + n); *w = (Whole){ .refs = 1, .cut = worn ? cut : 0, .wears = worn, .parts = parts, .first = parts & asks(), .n = n }; memcpy(w->text, p, n); set_whole(id, w); return id; }
uint32_t bones_gpu_shader(const uint8_t *p, size_t n) { if (!D) return 0; if (!without_compute() && !software()) return shader_of(p, n); char *c = copy(p, n), *a = without_compute() ? (char *)find(c, c + n, "const WEBGL2 = false;") : NULL; if (a) memcpy(a + 15, "true ", 5); if (software() && (a = (char *)find(c, c + n, "const SOFTWARE = false;"))) memcpy(a + 17, "true ", 5); uint32_t id = shader_of((const uint8_t *)c, n); free(c); return id; }
uint32_t bones_gpu_try_shader(const uint8_t *p, size_t n) { trying = NULL; in_try = 1; uint32_t id = bones_gpu_shader(p, n); in_try = 0; if (!id) { free(trying); return 0; } message(id, trying); return id; }
int32_t bones_gpu_shader_state(uint32_t id, uint8_t *o, size_t n) { static const char *none = "there is no such shader"; const char *m = get(SHAD, id) ? (id & (SLOTS - 1)) < smsgn ? smsg[id & (SLOTS - 1)] : NULL : none; if (!m) return 0; size_t k = strlen(m); if (k > n) k = n; memcpy(o, m, k); return (int32_t)k; }
uint32_t bones_gpu_layout(const uint32_t *e, size_t n) { if (!D) return 0; if (n % 6) { bones_fail("layout: %zu words are no whole entries", n); return 0; } uint32_t e0 = errcount; WGPUBindGroupLayoutEntry b[32] = { 0 }; size_t k = n / 6; if (k > 32) { bones_fail("layout: more than 32 entries"); return 0; }
  for (size_t i = 0; i < k; i++, e += 6) { b[i].binding = e[0]; b[i].visibility = e[1]; switch (e[2]) {
      case 0: b[i].buffer.type = WGPUBufferBindingType_Uniform; b[i].buffer.hasDynamicOffset = e[3]; break;
      case 1: b[i].buffer.type = WGPUBufferBindingType_Storage; b[i].buffer.hasDynamicOffset = e[3]; break;
      case 2: b[i].buffer.type = WGPUBufferBindingType_ReadOnlyStorage; b[i].buffer.hasDynamicOffset = e[3]; break;
      case 3: { static const WGPUTextureSampleType st[] = { WGPUTextureSampleType_Float, WGPUTextureSampleType_UnfilterableFloat, WGPUTextureSampleType_Depth, WGPUTextureSampleType_Uint, WGPUTextureSampleType_Sint }; b[i].texture.sampleType = PICK(st, e[3], "sample type"); b[i].texture.viewDimension = PICK(VD, e[4], "view dimension"); b[i].texture.multisampled = e[5]; break; }
      case 4: b[i].sampler.type = e[3] == 2 ? WGPUSamplerBindingType_Comparison : e[3] ? WGPUSamplerBindingType_NonFiltering : WGPUSamplerBindingType_Filtering; break;
      case 5: b[i].storageTexture.access = e[3] == 1 ? WGPUStorageTextureAccess_ReadOnly : e[3] == 2 ? WGPUStorageTextureAccess_ReadWrite : WGPUStorageTextureAccess_WriteOnly; b[i].storageTexture.viewDimension = PICK(VD, e[4], "view dimension"); b[i].storageTexture.format = fmt(e[5]); break;
#ifdef RAYS
      case 6: if (has_rays) { static const WGPUBindGroupLayoutEntryTlas scene = { { .sType = WGPUSType_BindGroupLayoutEntryTlas } }; b[i].nextInChain = (WGPUChainedStruct *)&scene.chain; break; } // fall through
#endif
      default: bones_fail("layout: bad binding kind %u", e[2]); return 0; } }
  WGPUBindGroupLayoutDescriptor d = { .entryCount = k, .entries = b }; if (errcount != e0) return 0; WGPUBindGroupLayout x = wgpuDeviceCreateBindGroupLayout(D, &d); if (errcount != e0) { wgpuBindGroupLayoutRelease(x); return 0; } return put(LAY, x); }
uint32_t bones_gpu_pipeline_layout(uint32_t p, uint32_t i) { PipeRec *r = pipe_of(p); if (!r) return 0; if (i >= lim.maxBindGroups) { bones_fail("pipeline_layout: no group %u", i); return 0; } return put(LAY, r->r ? wgpuRenderPipelineGetBindGroupLayout(r->r, i) : wgpuComputePipelineGetBindGroupLayout(r->c, i)); }
uint32_t bones_gpu_group(uint32_t l, const uint32_t *e, size_t n) { WGPUBindGroupEntry b[32] = { 0 }; size_t k = n / 5; WGPUBindGroupLayout L = get(LAY, l); if (!L) return 0; if (n % 5 || k > 32) { bones_fail("group: %zu words are no whole entries, or more than 32", n); return 0; } uint32_t e0 = errcount; GrpRec rec = { 0 };
#ifdef RAYS
  WGPUBindGroupEntryTlas scene = { { .sType = WGPUSType_BindGroupEntryTlas }, NULL };
#endif
  for (size_t i = 0; i < k; i++, e += 5) { b[i].binding = e[0];
#ifdef RAYS
    if (e[1] == 3 && has_rays) { if (scene.tlas || !(scene.tlas = get(TLAS, e[2]))) { bones_fail("group: one traced scene, and it must live"); return 0; } b[i].nextInChain = &scene.chain; rec.kind[rec.n] = TLAS; rec.id[rec.n++] = e[2]; continue; }
#endif
    if (e[1] == 0) { rec.kind[rec.n] = BUF; rec.id[rec.n++] = e[2]; } else if (e[1] == 2 && (e[2] >> 31 || alive(VIEW, e[2]))) { if (e[2] >> 31) heed(e[2] & 0x7fffffffu); rec.kind[rec.n] = TEX; rec.id[rec.n++] = e[2] >> 31 ? e[2] & 0x7fffffffu : ((ViewRec *)T[VIEW].p[e[2] & (SLOTS - 1)])->tex; } if (e[1] == 0) { b[i].buffer = get(BUF, e[2]); b[i].offset = e[3]; b[i].size = e[4] ? e[4] : WGPU_WHOLE_SIZE; if (!b[i].buffer) return 0; } else if (e[1] == 1) { if (!(b[i].sampler = get(SAMP, e[2]))) return 0; } else if (e[1] != 2) { bones_fail("group: bad kind %u", e[1]); return 0; } else if (!(b[i].textureView = view(e[2]))) { if (errcount == e0) bones_fail("group: no view for binding %u", e[0]); return 0; } }
  WGPUBindGroupDescriptor d = { .layout = L, .entryCount = k, .entries = b }; WGPUBindGroup x = wgpuDeviceCreateBindGroup(D, &d); if (errcount != e0) { wgpuBindGroupRelease(x); return 0; } GrpRec *q = malloc(sizeof *q); *q = rec; q->g = x; return put(GRP, q); }
static WGPUPipelineLayout players(const uint32_t *l, uint32_t n) { if (!n) return NULL; WGPUBindGroupLayout b[4]; if (n > 4) { bones_fail("pipeline: %u layouts, at most 4", n); return NULL; } for (uint32_t i = 0; i < n; i++) if (!(b[i] = get(LAY, l[i]))) return NULL; WGPUPipelineLayoutDescriptor d = { .bindGroupLayoutCount = n, .bindGroupLayouts = b }; return wgpuDeviceCreatePipelineLayout(D, &d); }
static const WGPUBlendState BL[] = { { { 0 } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_SrcAlpha, WGPUBlendFactor_OneMinusSrcAlpha }, { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_OneMinusSrcAlpha } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_OneMinusSrcAlpha }, { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_OneMinusSrcAlpha } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_One }, { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_One } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_Dst, WGPUBlendFactor_Zero }, { WGPUBlendOperation_Add, WGPUBlendFactor_DstAlpha, WGPUBlendFactor_Zero } },
  { { WGPUBlendOperation_Min, WGPUBlendFactor_One, WGPUBlendFactor_One }, { WGPUBlendOperation_Min, WGPUBlendFactor_One, WGPUBlendFactor_One } },
  { { WGPUBlendOperation_Max, WGPUBlendFactor_One, WGPUBlendFactor_One }, { WGPUBlendOperation_Max, WGPUBlendFactor_One, WGPUBlendFactor_One } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_Zero, WGPUBlendFactor_OneMinusSrc }, { WGPUBlendOperation_Add, WGPUBlendFactor_Zero, WGPUBlendFactor_OneMinusSrcAlpha } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_DstAlpha, WGPUBlendFactor_OneMinusSrcAlpha }, { WGPUBlendOperation_Add, WGPUBlendFactor_Zero, WGPUBlendFactor_One } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_DstAlpha, WGPUBlendFactor_One }, { WGPUBlendOperation_Add, WGPUBlendFactor_Zero, WGPUBlendFactor_One } },
  { { WGPUBlendOperation_Add, WGPUBlendFactor_One, WGPUBlendFactor_OneMinusSrcAlpha }, { WGPUBlendOperation_Add, WGPUBlendFactor_Zero, WGPUBlendFactor_OneMinusSrcAlpha } } };
// Tells tools how far a start has come.
static void count_pipe(void) { if (!drawn) bones_link_start(++compiled, 0); }
static WGPURenderPipeline render_pipe(const uint32_t *d, size_t dn, const uint8_t *names, size_t nn, WGPUShaderModule v, WGPUShaderModule f, WGPUPipelineLayout L, uint32_t cut) { const uint32_t *p = d, *end = d + dn; uint32_t e0 = faults();
#define LEFT(n) SHORT((size_t)(end - p), (size_t)(n), "render_pipeline")
  LEFT(3); p++; uint32_t fs = *p++, nl = *p++; LEFT((size_t)nl + 11); p += nl;
  uint32_t topo = *p++, cull = *p++, front = *p++, df = *p++, dw = *p++, dc = *p++; int32_t bias = (int32_t)*p++; float slope = F(*p++); uint32_t samples = *p++, a2c = *p++, nc = *p++;
  WGPUColorTargetState ct[8] = { 0 }; if (nc > 8) { bones_fail("render_pipeline: %u targets, at most 8", nc); return 0; } LEFT(nc * 3 + 1); for (uint32_t i = 0; i < nc; i++) { ct[i].format = fmt(*p++); uint32_t b = *p++; if (b == 10 && !cut) b = 8; if (b) ct[i].blend = b < sizeof BL / sizeof *BL ? &BL[b] : (bones_fail("bad blend %u", b), NULL); ct[i].writeMask = *p++ & 15; }
  uint32_t nv = *p++; WGPUVertexBufferLayout vb[8] = { 0 }; WGPUVertexAttribute at[32] = { 0 }; uint32_t ai = 0; if (nv > 8) { bones_fail("render_pipeline: %u vertex buffers, at most 8", nv); return 0; }
  for (uint32_t i = 0; i < nv; i++) { LEFT(3); vb[i].arrayStride = *p++; vb[i].stepMode = *p++ ? WGPUVertexStepMode_Instance : WGPUVertexStepMode_Vertex; uint32_t na = *p++; if (na > 32 - ai) { bones_fail("render_pipeline: more than 32 vertex attributes"); return 0; } LEFT(na * 3); vb[i].attributeCount = na; vb[i].attributes = at + ai; for (uint32_t j = 0; j < na; j++, ai++) { at[ai].format = PICK(VF, *p, "vertex format"); p++; at[ai].offset = *p++; at[ai].shaderLocation = *p++; } }
#undef LEFT
  if (dc > 8) bones_fail("bad comparison %u", dc);
  const uint8_t *sp = memchr(names, ' ', nn); size_t vn = sp ? (size_t)(sp - names) : nn;
  WGPUFragmentState fr = { .module = f, .entryPoint = sp ? sv((const char *)sp + 1, nn - vn - 1) : sv(NULL, 0), .targetCount = nc, .targets = ct };
  WGPUStencilFaceState sf = { .compare = WGPUCompareFunction_Always, .failOp = WGPUStencilOperation_Keep, .depthFailOp = WGPUStencilOperation_Keep, .passOp = WGPUStencilOperation_Keep };
  WGPUDepthStencilState ds = { .format = fmt(df), .depthWriteEnabled = dw ? WGPUOptionalBool_True : WGPUOptionalBool_False, .depthCompare = dc ? dc : WGPUCompareFunction_Always, .stencilFront = sf, .stencilBack = sf, .depthBias = bias, .depthBiasSlopeScale = slope };
  static const WGPUPrimitiveTopology TP[] = { WGPUPrimitiveTopology_TriangleList, WGPUPrimitiveTopology_TriangleStrip, WGPUPrimitiveTopology_LineList, WGPUPrimitiveTopology_LineStrip, WGPUPrimitiveTopology_PointList };
  WGPURenderPipelineDescriptor r = { .layout = L, .vertex = { .module = v, .entryPoint = sv((const char *)names, vn), .bufferCount = nv, .buffers = vb }, .primitive = { .topology = PICK(TP, topo, "topology"), .cullMode = cull == 1 ? WGPUCullMode_Back : cull == 2 ? WGPUCullMode_Front : WGPUCullMode_None, .frontFace = front ? WGPUFrontFace_CW : WGPUFrontFace_CCW }, .depthStencil = df ? &ds : NULL, .multisample = { .count = samples, .mask = ~0u, .alphaToCoverageEnabled = a2c & 1 }, .fragment = fs ? &fr : NULL };
  if (faults() != e0) return NULL; WGPURenderPipeline x = wgpuDeviceCreateRenderPipeline(D, &r); if (x && faults() != e0) { wgpuRenderPipelineRelease(x); x = NULL; } if (x && !aside) count_pipe(); return x; }
static WGPUComputePipeline compute_pipe(WGPUShaderModule m, WGPUPipelineLayout L, const uint8_t *e, size_t n) {
  WGPUComputePipelineDescriptor d = { .layout = L, .compute = { .module = m, .entryPoint = sv((const char *)e, n) } }; uint32_t e0 = faults(); WGPUComputePipeline x = wgpuDeviceCreateComputePipeline(D, &d); if (x && faults() != e0) { wgpuComputePipelineRelease(x); x = NULL; } if (x && !aside) count_pipe(); return x; }
// A few threads make pipelines while the game loads, and whoever needs one waits for it. On Android all of them: a phone's driver takes four seconds for those of a game, one after the other, and one and a half for four at a
// time. Elsewhere only compute pipelines, where the processor draws: two of the sky alone take four seconds there. What is wrong with one is told by the game's own thread: when it is used, or with the next picture (`take_done`).
#ifdef __linux__
#include <pthread.h>
typedef struct Job { WGPUShaderModule m, f; WGPUPipelineLayout l; uint32_t *d; size_t dn; uint32_t cut; uint8_t *name; size_t n; WGPURenderPipeline drawn; WGPUComputePipeline got; int done; char *said; struct Job *next; } Job;
static pthread_mutex_t shop = PTHREAD_MUTEX_INITIALIZER; static pthread_cond_t asked_for = PTHREAD_COND_INITIALIZER, finished = PTHREAD_COND_INITIALIZER; static Job *first_job, **last_job = &first_job; static uint32_t jobs; // handed out and not taken in
static void *maker(void *u) { (void)u; for (;;) { pthread_mutex_lock(&shop); while (!first_job) pthread_cond_wait(&asked_for, &shop); Job *j = first_job; if (!(first_job = j->next)) last_job = &first_job; pthread_mutex_unlock(&shop);
    aside = &j->said; WGPURenderPipeline r = j->d ? render_pipe(j->d, j->dn, j->name, j->n, j->m, j->f, j->l, j->cut) : NULL; WGPUComputePipeline c = j->d ? NULL : compute_pipe(j->m, j->l, j->name, j->n); aside = NULL;
    pthread_mutex_lock(&shop); j->drawn = r; j->got = c; j->done = 1; pthread_cond_broadcast(&finished); pthread_mutex_unlock(&shop); } return NULL; }
// How many threads make them: none where only what is used may be made, or where there is no processor to spare. A phone gives half of its cores, for the other half is slow, and four at most: more was not measured.
#ifdef BONES_HOST_TEST
int bones_gpu_makers; // what a test says instead
#endif
static int makers(void) { static int n = -1; if (n >= 0) return n; const char *e = getenv("BONES_LAZY"); long cores = sysconf(_SC_NPROCESSORS_ONLN); int want = !by_hand || (e && *e == '1') || cores < 2 ? 0 : cores > 8 ? 8 : (int)cores - 1; n = 0;
#if defined(__ANDROID__)
  if (!by_hand && !(e && *e == '1')) want = cores > 8 ? 4 : (int)cores / 2;
#elif defined(BONES_HOST_TEST)
  if (bones_gpu_makers) want = bones_gpu_makers;
#endif
  for (int i = 0; i < want; i++) { pthread_t t; if (pthread_create(&t, NULL, maker, NULL)) break; pthread_detach(t); n++; } return n; }
static int hand_out(PipeRec *r) { if (!makers() || (r->d && by_hand)) return 0; WGPUShaderModule m = built(r->mv, r->v, r->also), f = r->f ? built(r->mf, r->f, r->also) : NULL; if (!m || (r->f && !f)) return 0; Job *j = calloc(1, sizeof *j); *j = (Job){ .m = m, .f = f, .l = r->l, .d = r->d ? copy(r->d, r->dn * 4) : NULL, .dn = r->dn, .cut = cut, .name = copy(r->names, r->nn), .n = r->nn }; wgpuShaderModuleAddRef(m); if (f) wgpuShaderModuleAddRef(f); if (j->l) wgpuPipelineLayoutAddRef(j->l);
  r->with = parts_of(r) & asks(); r->cut = may_dress(r) ? cut : 0; r->job = j; jobs++; pthread_mutex_lock(&shop); *last_job = j; last_job = &j->next; pthread_cond_signal(&asked_for); pthread_mutex_unlock(&shop); return 1; }
static void forget_pipe(PipeRec *r); static uint32_t *many_of(const PipeRec *r);
static void take(PipeRec *r) { Job *j = r->job; r->job = NULL; jobs--; r->r = j->drawn; r->c = j->got; if (j->said) { bones_fail("%s", j->said); if (r->r) wgpuRenderPipelineRelease(r->r); if (r->c) wgpuComputePipelineRelease(r->c); r->r = NULL; r->c = NULL; } else if (r->r || r->c) count_pipe();
  if ((parts_of(r) & ~asked || may_dress(r) || many_of(r)) && (r->r || r->c)) r->kept = 1; else forget_pipe(r); wgpuShaderModuleRelease(j->m); if (j->f) wgpuShaderModuleRelease(j->f); if (j->l) wgpuPipelineLayoutRelease(j->l); free(j->said); free(j->d); free(j->name); free(j); }
static void take_in(PipeRec *r) { Job *j = r->job; if (!j) return; bones_plat_making(); pthread_mutex_lock(&shop); while (!j->done) pthread_cond_wait(&finished, &shop); pthread_mutex_unlock(&shop); take(r); }
// Takes in what is ready, with every picture until none is left: a pipeline that nothing draws with yet tells its faults, too.
static void take_done(void) { for (uint32_t i = 1; jobs && i < T[PIPE].n; i++) { PipeRec *r = T[PIPE].p[i]; for (int k = 0; r && k < 2; k++, r = r->one) if (r->job) { pthread_mutex_lock(&shop); const int done = r->job->done; pthread_mutex_unlock(&shop); if (done) take(r); } } }
#else
static int hand_out(PipeRec *r) { (void)r; return 0; }
static void take_in(PipeRec *r) { (void)r; }
static void take_done(void) {}
#endif
static int lazy(void) { static int on = -1; if (on < 0) { const char *e = getenv("BONES_LAZY"); on = e && *e == '1'; } return on || by_hand; }
// Gives up what a waiting pipeline holds.
static void forget_pipe(PipeRec *r) { if (!r->names) return; drop_whole(r->mv); drop_whole(r->mf); r->mv = r->mf = NULL; r->kept = 0; wgpuShaderModuleRelease(r->v); if (r->f) wgpuShaderModuleRelease(r->f); if (r->l) wgpuPipelineLayoutRelease(r->l); free(r->d); free(r->names); r->d = NULL; r->names = NULL; }
// Where the number of samples stands in a description, with the cover and whether it draws into the scene of a frame behind it. Only for pictures of several.
static uint32_t *many_of(const PipeRec *r) { return r->d && r->dn > 13 + (size_t)r->d[2] && r->d[11 + r->d[2]] > 1 ? r->d + 11 + r->d[2] : NULL; }
static void make_pipe(PipeRec *r) { bones_plat_making(); if (r->r) wgpuRenderPipelineRelease(r->r); if (r->c) wgpuComputePipelineRelease(r->c); r->r = NULL; r->c = NULL; WGPUShaderModule v = built(r->mv, r->v, r->also), f = built(r->mf, r->f, r->also);
  if (r->d) r->r = render_pipe(r->d, r->dn, r->names, r->nn, v, f, r->l, cut); else r->c = compute_pipe(v, r->l, r->names, r->nn); r->with = parts_of(r) & asks(); r->cut = may_dress(r) ? cut : 0; if ((parts_of(r) & ~asked || may_dress(r) || many_of(r)) && (r->r || r->c)) r->kept = 1; else forget_pipe(r); }
static uint32_t ones; 
static PipeRec *single_of(PipeRec *r) { if (r->one) return r->one; static const char part[] = "single"; PipeRec *q = malloc(sizeof *q); *q = *r; q->r = NULL; q->c = NULL; q->job = NULL; q->kept = 0; q->with = 0; q->until = 0; q->also = part_bit(part, part + 6); q->d = copy(r->d, r->dn * 4); q->names = copy(r->names, r->nn); uint32_t *m = many_of(q); m[0] = 1; m[1] = 0;
  wgpuShaderModuleAddRef(q->v); if (q->f) wgpuShaderModuleAddRef(q->f); if (q->l) wgpuPipelineLayoutAddRef(q->l); if (q->mv) q->mv->refs++; if (q->mf) q->mf->refs++; return r->one = q; }
// Keeps what a pipeline is made of, and makes it unless that can wait. While pictures have one sample those that draw into the scene are made for these, and the usual ones when somebody wants them.
static uint32_t hold_pipe(PipeRec q, Whole *mv, Whole *mf) { wgpuShaderModuleAddRef(q.v); if (q.f) wgpuShaderModuleAddRef(q.f); if (mv) mv->refs++; if (mf) mf->refs++; q.mv = mv; q.mf = mf; PipeRec *r = malloc(sizeof *r); *r = q; const uint32_t *m = ones && !lazy() ? many_of(r) : NULL; PipeRec *first = m && m[1] & 2 ? single_of(r) : r; if (!hand_out(first) && !lazy()) { make_pipe(first); if (!first->r && !first->c) { if (first != r) { free(first); forget_pipe(r); } free(r); return 0; } } return put(PIPE, r); }
// A processor takes a tenth of a second to two for a pipeline. The first picture waits only for those it draws with; the others come after it, one with each picture, so that no effect stops the game when it first plays.
static void make_rest(void) { take_done(); static uint32_t at = 1; const char *e = getenv("BONES_LAZY"); if (!by_hand || presents < 2 || (e && *e == '1')) return; for (; at < T[PIPE].n; at++) { PipeRec *r = T[PIPE].p[at]; if (r && r->names && !r->r && !r->c && !r->job) { make_pipe(r); return; } } }
static void refresh(PipeRec *r) { if (r->names && (!r->kept || (parts_of(r) & asks()) != r->with || (may_dress(r) && r->cut != cut))) make_pipe(r); }
static PipeRec *pipe_of(uint32_t p) { PipeRec *r = get(PIPE, p); if (!r) return NULL; take_in(r);
  refresh(r);
  if (!r->r && !r->c) { bones_fail("pipeline %u could not be compiled", p); return NULL; } return r; }
// What to draw with now: where the processor draws, what stands in for a pipeline does so until `make_rest` comes to it.
static PipeRec *pipe_now(uint32_t p) { PipeRec *r = by_hand ? get(PIPE, p) : NULL; return r && r->names && !r->r && !r->c && r->until && alive(PIPE, r->until) ? pipe_now(r->until) : pipe_of(p); }
// The same in a picture of one sample.
static PipeRec *pipe_single(uint32_t p) { PipeRec *r = get(PIPE, p); if (!r || !many_of(r)) return pipe_now(p); r = single_of(r); take_in(r); refresh(r); if (!r->r) { bones_fail("pipeline %u could not be compiled for one sample a pixel", p); return NULL; } return r; }
// Pictures of one sample come from now on, or no more. Whether all that was drawn with is there for them: natively it is made when it is first used.
uint32_t bones_gpu_single(uint32_t on) { ones = on; return 1; }
uint32_t bones_gpu_aside(const uint32_t *w, size_t n) { (void)w; (void)n; return 0; } // only browsers have a second program
static int lone(uint32_t id) { ViewRec *w = id & 0x80000000u ? NULL : get(VIEW, id); TexRec *t = get(TEX, w ? w->tex : id & 0x7fffffffu); return t && t->samples < 2; }
#ifdef BONES_HOST_TEST
int bones_gpu_made(uint32_t p) { PipeRec *r = get(PIPE, p); return r && (r->r || r->c); }
#endif
uint32_t bones_gpu_render_pipeline(const uint32_t *d, size_t dn, const uint8_t *names, size_t nn) { if (!D) return 0; SHORT(dn, 3, "render_pipeline"); SHORT(dn - 3, d[2], "render_pipeline");
  WGPUShaderModule v = get(SHAD, d[0]), f = d[1] ? get(SHAD, d[1]) : NULL; if (!v || (d[1] && !f)) return 0; WGPUPipelineLayout L = players(d + 3, d[2]); if (d[2] && !L) return 0;
  size_t m = 3 + (size_t)d[2] + 13; if (m < dn && d[m - 3]) { if (d[m] & 256) plain = 1; if (d[m] & 512) covers = 1; }
  // The last word, if there is one, names what draws the same as this one until it is made.
  size_t z = m - 3 < dn ? m - 2 + 3 * (size_t)d[m - 3] : dn; uint32_t until = 0; if (z < dn) { uint32_t nv = d[z++]; for (; nv && z + 2 < dn; nv--) z += 3 + 3 * (size_t)d[z + 2]; if (!nv && z < dn) until = d[z]; }
  return hold_pipe((PipeRec){ .until = until, .d = copy(d, dn * 4), .names = copy(names, nn), .dn = dn, .nn = nn, .v = v, .f = f, .l = L }, whole_of(d[0]), whole_of(d[1])); }
uint32_t bones_gpu_compute_pipeline(uint32_t sh, const uint32_t *l, size_t nl, const uint8_t *e, size_t n) { WGPUShaderModule m = get(SHAD, sh); if (!m) return 0; WGPUPipelineLayout L = players(l, (uint32_t)nl); if (nl && !L) return 0;
  return hold_pipe((PipeRec){ .names = copy(e, n), .nn = n, .v = m, .l = L }, whole_of(sh), NULL); }
void bones_gpu_destroy(uint32_t k, uint32_t id) { if (!D || k < 1 || k > 10 || (k == TEX && id == 1)) return; void *p = get(k, id); if (!p) return; switch (k) {
    case BUF: free(told[id & (SLOTS - 1)].w); told[id & (SLOTS - 1)].w = NULL; wgpuBufferDestroy(p); wgpuBufferRelease(p); break; case TEX: { TexRec *r = p; if (r->v) wgpuTextureViewRelease(r->v); wgpuTextureDestroy(r->t); wgpuTextureRelease(r->t); free(r); break; }
    case VIEW: wgpuTextureViewRelease(((ViewRec *)p)->v); free(p); break; case SAMP: wgpuSamplerRelease(p); break; case SHAD: set_whole(id, NULL); wgpuShaderModuleRelease(p); break; case LAY: wgpuBindGroupLayoutRelease(p); break; case GRP: wgpuBindGroupRelease(((GrpRec *)p)->g); free(p); break;
    case PIPE: { PipeRec *r = p; take_in(r); if (r->one) { take_in(r->one); forget_pipe(r->one); if (r->one->r) wgpuRenderPipelineRelease(r->one->r); free(r->one); } forget_pipe(r); if (r->r) wgpuRenderPipelineRelease(r->r); if (r->c) wgpuComputePipelineRelease(r->c); free(r); break; }
#ifdef RAYS
    case BLAS: wgpuBlasRelease(p); break; case TLAS: wgpuTlasRelease(p); break;
#endif
  }
  if (k == SHAD) message(id, NULL); Tab *t = &T[k]; id &= SLOTS - 1; t->p[id] = NULL; t->g[id] = (t->g[id] + 1) & 0x7ff; if (t->nf >= t->cf) { t->cf = t->cf ? t->cf * 2 : 64; t->fr = realloc(t->fr, t->cf * 4); } t->fr[t->nf++] = id; }

// Call after submitting a copy into a buffer that is about to be mapped. Vulkan wants a barrier before the CPU reads and wgpu leaves it
// out (v29, "we are ignoring the transition" in `map_async`): on NVIDIA GB10 the bytes landed some microseconds after the fence, and 2 % of
// reads saw what the memory held before. A second submission starts when the first has landed; it copies one word again, so that mapping waits for it.
static void settle(WGPUBuffer from, uint64_t off, WGPUBuffer to) {
#ifndef __APPLE__
  WGPUCommandEncoder e = wgpuDeviceCreateCommandEncoder(D, NULL); wgpuCommandEncoderCopyBufferToBuffer(e, from, off, to, 0, 4); WGPUCommandBuffer c = wgpuCommandEncoderFinish(e, NULL); wgpuQueueSubmit(Q, 1, &c); wgpuCommandBufferRelease(c); wgpuCommandEncoderRelease(e);
#endif
}
static int by_size(const void *a, const void *b) { float x = *(const float *)a, y = *(const float *)b; return (x > y) - (x < y); }
static void keep_time(int k, float x) { if (seenn[k] % 1024 == 0) seen[k] = realloc(seen[k], (seenn[k] + 1024) * 4); seen[k][seenn[k]++] = x; }
// Nanoseconds in which any pass of the latest frame ran: passes may overlap, so their sum would count some of it twice.
static uint64_t busy(const uint64_t *t) { uint64_t lo[ALL], hi[ALL], all = 0, end = 0; int n = 0;
  for (int i = 0; i < ALL; i++) { if (!(i < 64 ? nowp >> i & 1 : (uint32_t)(i - 64) < extrap)) continue; uint64_t a = t[i * 32], b = t[i * 32 + 1]; if (b <= a) continue; int k = n++; for (; k && lo[k - 1] > a; k--) { lo[k] = lo[k - 1]; hi[k] = hi[k - 1]; } lo[k] = a; hi[k] = b; }
  for (int k = 0; k < n; k++) if (hi[k] > end) { all += hi[k] - (lo[k] > end ? lo[k] : end); end = hi[k]; }
  return all; }
#ifdef BONES_HOST_TEST
uint64_t bones_gpu_busy(const uint64_t *t, uint64_t in) { nowp = in; return busy(t); }
#endif
// How much later the frame ended because of each pass: from the end of whatever ended before it, or its own start, to its end. These times do not overlap, so they add up
// to "any pass". On Apple's GPUs a slot alone misleads: its vertices are worked out while the pixels of the passes before are still being drawn, so a small pass seems to take as long as those.
static float *own[ALL];
static void keep_own(const uint64_t *t, double ns) { int o[ALL], n = 0; uint64_t end = 0;
  for (int i = 0; i < ALL; i++) if ((i < 64 ? nowp >> i & 1 : (uint32_t)(i - 64) < extrap) && t[i * 32 + 1] > t[i * 32]) { int k = n++; for (; k && t[o[k - 1] * 32 + 1] > t[i * 32 + 1]; k--) o[k] = o[k - 1]; o[k] = i; }
  for (int k = 0; k < n; k++) { int i = o[k]; uint64_t a = t[i * 32], b = t[i * 32 + 1], from = a > end ? a : end; if (seenn[i] % 1024 == 0) own[i] = realloc(own[i], (seenn[i] + 1024) * 4); own[i][seenn[i]] = (float)((double)(b - from) * ns / 1e6); end = b; } }
static void keep_times(const uint64_t *t, double ns) { keep_own(t, ns); int n = 0; for (int i = 0; i < ALL; i++) if ((i < 64 ? nowp >> i & 1 : (uint32_t)(i - 64) < extrap) && t[i * 32 + 1] > t[i * 32]) { keep_time(i, (float)((double)(t[i * 32 + 1] - t[i * 32]) * ns / 1e6)); n = 1; } if (n) { keep_time(ALL, ms[64]); framesn++; } }
static void print_times(void) { double sum = 0; int rare = 0; fprintf(stderr, "gpu ms   least  middle   share of frames, own\n"); for (int k = 0; k <= ALL; k++) { uint32_t n = seenn[k]; if (!n) continue; qsort(seen[k], n, 4, by_size); double least = seen[k][n / 50], part = (double)n / framesn; if (k < ALL && part < 0.1) { rare++; continue; } if (k < ALL) sum += least * part;
    if (k < 64) fprintf(stderr, "slot %2d ", k + 1); else if (k < ALL) fprintf(stderr, "other %d ", k - 63); else fprintf(stderr, "any pass "); fprintf(stderr, "%6.2f  %6.2f  %.2f", least, seen[k][n / 2], part); if (k < ALL) { qsort(own[k], n, 4, by_size); fprintf(stderr, "  %6.2f\n", own[k][n / 2]); } else fprintf(stderr, "\n"); } fprintf(stderr, "sum of least times share %.2f; %d passes ran in fewer than a tenth of the frames\n", sum, rare); }
static void on_q(WGPUMapAsyncStatus s, WGPUStringView m, void *u, void *v) { if (s == WGPUMapAsyncStatus_Success && !lost) { const uint64_t *t = wgpuBufferGetConstMappedRange(qmap, 0, slots * 256); double ns = wgpuQueueGetTimestampPeriod(Q);
  for (int i = 0; i < 64; i++) if (qpend >> i & 1 && t[i * 32 + 1] >= t[i * 32]) ms[i] = (float)((double)(t[i * 32 + 1] - t[i * 32]) * ns / 1e6);
  ms[64] = (float)((double)busy(t) * ns / 1e6); if (watch) keep_times(t, ns); wgpuBufferUnmap(qmap); } qstate = 0; }
// Timers of every submit since the last present are read together. Only slots that were written are resolved: Vulkan waits for
// the others for ever. Resolve offsets must be 256-aligned, so each slot has 256 bytes.
static void read_timers(void) { uint64_t was = now_; uint32_t more = extra; if (presents) now_ = extra = 0; if (!(qused || more) || qstate) return; nowp = was; extrap = more; WGPUCommandEncoder e = wgpuDeviceCreateCommandEncoder(D, NULL);
  for (uint32_t i = 0; i < slots; i++) if (i < 64 ? qused >> i & 1 : i - 64 < more) wgpuCommandEncoderResolveQuerySet(e, qs, i * 2, 2, qres, i * 256);
  wgpuCommandEncoderCopyBufferToBuffer(e, qres, 0, qmap, 0, slots * 256);
  WGPUCommandBuffer b = wgpuCommandEncoderFinish(e, NULL); wgpuCommandEncoderRelease(e); wgpuQueueSubmit(Q, 1, &b); wgpuCommandBufferRelease(b); qstate = 1; qpend = qused; qused = 0;
  settle(qres, 0, qmap); wgpuBufferMapAsync(qmap, WGPUMapMode_Read, 0, slots * 256, (WGPUBufferMapCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_q }); }
// How many words follow each opcode; 1 and 3 say themselves how long they are.
static const uint8_t WORDS[] = { 0, 1, 1, 3, 4, 3, 6, 4, 4, 5, 2, 2, 0, 1, 3, 2, 5, 12, 12, 13, 3, 2 };
static uint32_t slot_for(uint32_t ts) { if (!has_ts || ts > 64) return 0; if (ts) { qused |= 1ull << (ts - 1); now_ |= 1ull << (ts - 1); return ts; } return watch && extra < ALL - 64 ? 65 + extra++ : 0; }
int32_t bones_gpu_submit(const uint32_t *c, size_t n) { if (!D || lost) return -1; const uint32_t *c0 = c, *end = c + n; uint32_t e0 = errcount, op = 0; uint64_t used = qused, now0 = now_; uint32_t extra0 = extra; size_t at = 0; WGPUCommandEncoder E = wgpuDeviceCreateCommandEncoder(D, NULL); WGPURenderPassEncoder R = NULL; WGPUComputePassEncoder C = NULL; int single = 0;
#define NEED(x) if (!(x)) goto bad
// The timers of a submit that is not sent are never written, so nobody may wait for them.
#define UNDO (qused = used, now_ = now0, extra = extra0)
#define HAVE(n) NEED((size_t)(end - c) >= (size_t)(n))
  while (c < end) { at = (size_t)(c - c0); op = *c++; if (op < sizeof WORDS) HAVE(WORDS[op]); switch (op) {
      case 1: { NEED(!R && !C); uint32_t nc = *c++; WGPURenderPassColorAttachment a[8] = { 0 }; NEED(nc <= 8); HAVE(nc * 8 + 6); for (uint32_t i = 0; i < nc; i++, c += 8) { a[i] = (WGPURenderPassColorAttachment){ .view = view(c[0]), .resolveTarget = view(c[1]), .depthSlice = WGPU_DEPTH_SLICE_UNDEFINED, .loadOp = c[2] ? WGPULoadOp_Clear : WGPULoadOp_Load, .storeOp = c[3] ? WGPUStoreOp_Store : WGPUStoreOp_Discard, .clearValue = { F(c[4]), F(c[5]), F(c[6]), F(c[7]) } }; NEED(a[i].view && (!c[1] || a[i].resolveTarget)); }
        WGPURenderPassDepthStencilAttachment d = { .view = view(c[0]), .depthLoadOp = c[1] ? WGPULoadOp_Clear : WGPULoadOp_Load, .depthStoreOp = c[2] ? WGPUStoreOp_Store : WGPUStoreOp_Discard, .depthClearValue = F(c[3]), .depthReadOnly = c[4] }; if (c[4]) { d.depthLoadOp = 0; d.depthStoreOp = 0; } NEED(!c[0] || d.view);
        uint32_t ts = slot_for(c[5]); WGPUPassTimestampWrites tw = { .querySet = qs, .beginningOfPassWriteIndex = (ts - 1) * 2, .endOfPassWriteIndex = (ts - 1) * 2 + 1 }; int t = ts != 0;
        WGPURenderPassDescriptor r = { .colorAttachmentCount = nc, .colorAttachments = a, .depthStencilAttachment = c[0] ? &d : NULL, .timestampWrites = t ? &tw : NULL }; c += 6; R = wgpuCommandEncoderBeginRenderPass(E, &r); uint32_t to = nc ? c0[at + 2] : c0[at + 2 + nc * 8]; single = to && lone(to); break; }
      case 2: { PipeRec *p = R && single ? pipe_single(*c++) : pipe_now(*c++); NEED(p); if (R) { NEED(p->r); wgpuRenderPassEncoderSetPipeline(R, p->r); } else { NEED(C && p->c); wgpuComputePassEncoderSetPipeline(C, p->c); } break; }
      case 3: { uint32_t i = *c++, gid = *c++; GrpRec *q = get(GRP, gid); NEED(q); WGPUBindGroup g = q->g; for (uint32_t j = 0; j < q->n; j++) if (!alive(q->kind[j], q->id[j])) { bones_fail("group %u holds %s %u, which was destroyed", gid, q->kind[j] == BUF ? "buffer" : q->kind[j] == TEX ? "texture" : "traced scene", q->id[j]); goto bad; } uint32_t k = *c++; HAVE(k); NEED((R || C) && i < lim.maxBindGroups); if (R) wgpuRenderPassEncoderSetBindGroup(R, i, g, k, c); else wgpuComputePassEncoderSetBindGroup(C, i, g, k, c); c += k; break; }
      case 4: { WGPUBuffer b = get(BUF, c[1]); NEED(b && R); wgpuRenderPassEncoderSetVertexBuffer(R, c[0], b, c[2], c[3] ? c[3] : WGPU_WHOLE_SIZE); c += 4; break; }
      case 5: { WGPUBuffer b = get(BUF, c[0]); NEED(b && R); wgpuRenderPassEncoderSetIndexBuffer(R, b, c[1] ? WGPUIndexFormat_Uint32 : WGPUIndexFormat_Uint16, c[2], WGPU_WHOLE_SIZE); c += 3; break; }
      case 6: NEED(R); wgpuRenderPassEncoderSetViewport(R, F(c[0]), F(c[1]), F(c[2]), F(c[3]), F(c[4]), F(c[5])); c += 6; break;
      case 7: NEED(R); wgpuRenderPassEncoderSetScissorRect(R, c[0], c[1], c[2], c[3]); c += 4; break;
      case 8: NEED(R); wgpuRenderPassEncoderDraw(R, c[0], c[1], c[2], c[3]); c += 4; break;
      case 9: NEED(R); wgpuRenderPassEncoderDrawIndexed(R, c[0], c[1], c[2], (int32_t)c[3], c[4]); c += 5; break;
      case 10: case 11: { WGPUBuffer b = get(BUF, c[0]); NEED(R && b); if (outright) { const uint32_t *k = count(c[0], c[1], op == 10 ? 4 : 5); NEED(k); if (op == 10) wgpuRenderPassEncoderDraw(R, k[0], k[1], k[2], k[3]); else wgpuRenderPassEncoderDrawIndexed(R, k[0], k[1], k[2], (int32_t)k[3], k[4]); } else if (op == 10) wgpuRenderPassEncoderDrawIndirect(R, b, c[1]); else wgpuRenderPassEncoderDrawIndexedIndirect(R, b, c[1]); c += 2; break; }
      case 12: NEED(R || C); if (R) { wgpuRenderPassEncoderEnd(R); wgpuRenderPassEncoderRelease(R); R = NULL; } else { wgpuComputePassEncoderEnd(C); wgpuComputePassEncoderRelease(C); C = NULL; } break;
      case 13: { NEED(!R && !C); uint32_t ts = slot_for(*c++); WGPUPassTimestampWrites tw = { .querySet = qs, .beginningOfPassWriteIndex = (ts - 1) * 2, .endOfPassWriteIndex = (ts - 1) * 2 + 1 }; int t = ts != 0; WGPUComputePassDescriptor d = { .timestampWrites = t ? &tw : NULL }; C = wgpuCommandEncoderBeginComputePass(E, &d); break; }
      case 14: NEED(C); wgpuComputePassEncoderDispatchWorkgroups(C, c[0], c[1], c[2]); c += 3; break;
      case 15: { WGPUBuffer b = get(BUF, c[0]); NEED(C && b); if (outright) { const uint32_t *k = count(c[0], c[1], 3); NEED(k); wgpuComputePassEncoderDispatchWorkgroups(C, k[0], k[1], k[2]); } else wgpuComputePassEncoderDispatchWorkgroupsIndirect(C, b, c[1]); c += 2; break; }
      case 16: { WGPUBuffer a = get(BUF, c[0]), b = get(BUF, c[2]); NEED(a && b); if (told[c[2] & (SLOTS - 1)].w) { bones_fail("copy: this card draws only what the program counts: write the count of buffer %u with rhi.write_u32", c[2]); goto bad; } wgpuCommandEncoderCopyBufferToBuffer(E, a, c[1], b, c[3], c[4]); c += 5; break; }
      case 17: { WGPUBuffer b = get(BUF, c[0]); TexRec *t = get(TEX, c[4]); NEED(b && t && c[2] && c[3]); WGPUTexelCopyBufferInfo s = { { c[1], c[2], c[3] }, b }; WGPUTexelCopyTextureInfo d = { t->t, c[5], { c[6], c[7], c[8] }, 0 }; WGPUExtent3D x = { c[9], c[10], c[11] }; wgpuCommandEncoderCopyBufferToTexture(E, &s, &d, &x); c += 12; break; }
      case 18: { TexRec *t = get(TEX, c[0]); WGPUBuffer b = get(BUF, c[5]); NEED(b && t && c[7] && c[8]); heed(c[0]); WGPUTexelCopyTextureInfo s = { t->t, c[1], { c[2], c[3], c[4] }, 0 }; WGPUTexelCopyBufferInfo d = { { c[6], c[7], c[8] }, b }; WGPUExtent3D x = { c[9], c[10], c[11] }; wgpuCommandEncoderCopyTextureToBuffer(E, &s, &d, &x); c += 12; break; }
      case 19: { TexRec *a = get(TEX, c[0]), *b = get(TEX, c[5]); NEED(a && b); heed(c[0]); WGPUTexelCopyTextureInfo s = { a->t, c[1], { c[2], c[3], c[4] }, 0 }, d = { b->t, c[6], { c[7], c[8], c[9] }, 0 }; WGPUExtent3D x = { c[10], c[11], c[12] }; wgpuCommandEncoderCopyTextureToTexture(E, &s, &d, &x); c += 13; break; }
      case 20: { WGPUBuffer b = get(BUF, c[0]); NEED(b); if (told[c[0] & (SLOTS - 1)].w) { bones_fail("clear: write the count of buffer %u with rhi.write_u32 on this card", c[0]); goto bad; } wgpuCommandEncoderClearBuffer(E, b, c[1], c[2] ? c[2] : WGPU_WHOLE_SIZE); c += 3; break; }
#ifdef RAYS
      case 21: { NEED(has_rays && !R && !C); uint32_t ts = has_marks ? slot_for(*c) : 0, nb = c[1]; c += 2; NEED(nb <= 1u << 20); HAVE((size_t)nb * 6 + 2); WGPUBlasBuild *b = calloc(nb + 1, sizeof *b); int ok = b != NULL;
        for (uint32_t i = 0; ok && i < nb; i++, c += 6) { b[i] = (WGPUBlasBuild){ get(BLAS, c[0]), get(BUF, c[1]), c[2], c[3], get(BUF, c[4]), c[5] }; ok = b[i].blas && b[i].vertices && b[i].indices; }
        uint32_t top = ok ? *c++ : 0, ni = ok ? *c++ : 0; WGPUTlas t = top ? get(TLAS, top) : NULL; ok = ok && (!top || t) && ni <= 1u << 24 && (size_t)(end - c) >= (size_t)ni * 15; WGPUTlasInstance *in = ok ? malloc(((size_t)ni + 1) * sizeof *in) : NULL; ok = ok && in;
        for (uint32_t i = 0; ok && i < ni; i++, c += 15) { in[i].blas = get(BLAS, c[0]); in[i].customData = c[1] & 0xffffffu; in[i].mask = c[2] & 255; memcpy(in[i].transform, c + 3, 48); ok = in[i].blas != NULL; }
        int mark = ok && ts; if (mark) wgpuCommandEncoderWriteTimestamp(E, qs, (ts - 1) * 2);
        if (ok) wgpuCommandEncoderBuildAccelerationStructures(E, nb, b, t, ni, in); if (mark) wgpuCommandEncoderWriteTimestamp(E, qs, (ts - 1) * 2 + 1); free(b); free(in); NEED(ok); break; }
#endif
      default: goto bad; } }
  NEED(!R && !C);
  WGPUCommandBuffer b = wgpuCommandEncoderFinish(E, NULL); wgpuCommandEncoderRelease(E); if (!b) { UNDO; return -1; }
  if (errcount != e0) { wgpuCommandBufferRelease(b); UNDO; return -1; } // sending it would end the program
  wgpuQueueSubmit(Q, 1, &b); wgpuCommandBufferRelease(b); return errcount == e0 ? 0 : -1;
bad: UNDO; bones_fail("submit: command %u at word %zu of %zu is cut short, out of place or names something that is gone", op, at, n); if (R) { wgpuRenderPassEncoderEnd(R); wgpuRenderPassEncoderRelease(R); } if (C) { wgpuComputePassEncoderEnd(C); wgpuComputePassEncoderRelease(C); } wgpuCommandEncoderRelease(E); return -1; }
uint32_t bones_gpu_timings(float *o, size_t n) { if (D && !lost && !presents) { read_timers(); wgpuDevicePoll(D, 0, NULL); } for (size_t i = 0; i < n && i < 65; i++) o[i] = ms[i]; return has_ts; }

static void on_read(WGPUMapAsyncStatus s, WGPUStringView m, void *u, void *v) { ((Read *)u)->done = s == WGPUMapAsyncStatus_Success ? 1 : -1; }
uint32_t bones_gpu_read(uint32_t buf, uint32_t off, uint32_t size) { WGPUBuffer s = get(BUF, buf); if (!s) return 0; int i = 1; while (i < 256 && reads[i].b) i++; if (i == 256) { bones_fail("read: 255 reads in flight"); return 0; }
  if (!size || off % 4 || ((uint64_t)off + size + 3) / 4 * 4 > wgpuBufferGetSize(s)) { bones_fail("read: %u bytes from %u do not fit a buffer of %llu", size, off, (unsigned long long)wgpuBufferGetSize(s)); return 0; }
  uint32_t e0 = errcount; size = (size + 3u) & ~3u; WGPUBufferDescriptor d = { .usage = WGPUBufferUsage_MapRead | WGPUBufferUsage_CopyDst, .size = size }; Read *r = &reads[i]; r->b = wgpuDeviceCreateBuffer(D, &d); r->size = size; r->done = 0;
  WGPUCommandEncoder e = wgpuDeviceCreateCommandEncoder(D, NULL); wgpuCommandEncoderCopyBufferToBuffer(e, s, off, r->b, 0, size); WGPUCommandBuffer c = wgpuCommandEncoderFinish(e, NULL); if (errcount == e0) wgpuQueueSubmit(Q, 1, &c); wgpuCommandBufferRelease(c); wgpuCommandEncoderRelease(e); if (errcount != e0) { wgpuBufferRelease(r->b); r->b = NULL; return 0; }
  settle(s, off, r->b); wgpuBufferMapAsync(r->b, WGPUMapMode_Read, 0, size, (WGPUBufferMapCallbackInfo){ .mode = WGPUCallbackMode_AllowSpontaneous, .callback = on_read, .userdata1 = r }); mark(); return i; }
int32_t bones_gpu_read_poll(uint32_t t, uint32_t wait, uint8_t *o, size_t n) { if (!t || t > 255 || !reads[t].b) return -1; Read *r = &reads[t]; if (!lost) poll_gpu((int)wait); if (!r->done && !lost) return 0; int k = lost ? -1 : r->done; if (k == 1) { size_t m = n < r->size ? n : r->size; memcpy(o, wgpuBufferGetConstMappedRange(r->b, 0, r->size), m); wgpuBufferUnmap(r->b); } wgpuBufferRelease(r->b); r->b = NULL; return k; }
void bones_gpu_write_buffer_f32(uint32_t b, uint32_t off, const float *p, size_t n) { bones_gpu_write_buffer(b, off, (const uint8_t *)p, n * 4); }
void bones_gpu_write_buffer_u32(uint32_t b, uint32_t off, const uint32_t *p, size_t n) { bones_gpu_write_buffer(b, off, (const uint8_t *)p, n * 4); }
void bones_gpu_write_texture_f32(uint32_t t, const uint32_t *r, size_t rn, const float *p, size_t n) { bones_gpu_write_texture(t, r, rn, (const uint8_t *)p, n * 4); }
// Before anything opens a window, so that the platform has a card to open it for.
static void idle(void) { if (D && !lost) { mark(); poll_gpu(1); pipes_keep(); } }
__attribute__((constructor)) static void hand_over(void) { bones_plat_card(open_card, bones_gpu_resize, bones_gpu_size, bones_gpu_lost, bones_gpu_present); bones_plat_card_move(bones_gpu_move); bones_plat_card_idle(idle); bones_plat_card_wait(await); }
// The calls whose names begin with `bones_gpu_video_` are in film.c.
