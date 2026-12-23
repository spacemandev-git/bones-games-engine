#include "bones_host.h"
#include <SDL3/SDL.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#if defined(__APPLE__)
#include <SDL3/SDL_metal.h>
#endif

static SDL_Window *win; static int headless, opened; int bones_quit; static uint32_t W, H; static SDL_AudioStream *au; static SDL_Gamepad *pad[4]; static char title_[256];
static struct { uint8_t *p; int64_t n; int used; char path[2048]; } files[256];

int32_t bones_plat_open(const uint8_t *t, size_t tn, uint32_t w, uint32_t h, uint32_t flags) {
  if (opened) return 0; opened = 1; // a hot-reloaded game that starts over keeps its window and GPU
  W = w; H = h; const char *hl = getenv("BONES_HEADLESS"); headless = (flags & 1) || (hl && *hl == '1');
  const char *sz = getenv("BONES_SIZE"); if (sz) { unsigned a, b; if (sscanf(sz, "%ux%u", &a, &b) == 2) { W = a; H = b; } }
  if (headless) { SDL_Init(SDL_INIT_EVENTS); return bones_gpu_start(bones_gpu_instance(), NULL, W, H); }
  if (!SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO | SDL_INIT_GAMEPAD)) { fprintf(stderr, "[bones] SDL: %s\n", SDL_GetError()); return -10; }
  size_t k = tn < 255 ? tn : 255; memcpy(title_, t, k); title_[k] = 0;
  win = SDL_CreateWindow(title_, (int)W, (int)H, SDL_WINDOW_RESIZABLE | SDL_WINDOW_HIGH_PIXEL_DENSITY); if (!win) { fprintf(stderr, "[bones] window: %s\n", SDL_GetError()); return -11; }
  int pw, ph; SDL_GetWindowSizeInPixels(win, &pw, &ph); W = pw; H = ph; WGPUInstance I = bones_gpu_instance(); WGPUSurfaceDescriptor d = { 0 }; WGPUSurface s = NULL;
#if defined(__APPLE__)
  WGPUSurfaceSourceMetalLayer m = { .chain = { .sType = WGPUSType_SurfaceSourceMetalLayer }, .layer = SDL_Metal_GetLayer(SDL_Metal_CreateView(win)) }; d.nextInChain = &m.chain; s = wgpuInstanceCreateSurface(I, &d);
#elif defined(_WIN32)
  WGPUSurfaceSourceWindowsHWND m = { .chain = { .sType = WGPUSType_SurfaceSourceWindowsHWND }, .hinstance = SDL_GetPointerProperty(SDL_GetWindowProperties(win), SDL_PROP_WINDOW_WIN32_INSTANCE_POINTER, NULL), .hwnd = SDL_GetPointerProperty(SDL_GetWindowProperties(win), SDL_PROP_WINDOW_WIN32_HWND_POINTER, NULL) }; d.nextInChain = &m.chain; s = wgpuInstanceCreateSurface(I, &d);
#else
  SDL_PropertiesID P = SDL_GetWindowProperties(win); WGPUSurfaceSourceWaylandSurface wl = { .chain = { .sType = WGPUSType_SurfaceSourceWaylandSurface }, .display = SDL_GetPointerProperty(P, SDL_PROP_WINDOW_WAYLAND_DISPLAY_POINTER, NULL), .surface = SDL_GetPointerProperty(P, SDL_PROP_WINDOW_WAYLAND_SURFACE_POINTER, NULL) };
  WGPUSurfaceSourceXlibWindow xl = { .chain = { .sType = WGPUSType_SurfaceSourceXlibWindow }, .display = SDL_GetPointerProperty(P, SDL_PROP_WINDOW_X11_DISPLAY_POINTER, NULL), .window = (uint64_t)SDL_GetNumberProperty(P, SDL_PROP_WINDOW_X11_WINDOW_NUMBER, 0) }; d.nextInChain = wl.surface ? &wl.chain : &xl.chain; s = wgpuInstanceCreateSurface(I, &d);
#endif
  SDL_StartTextInput(win); return bones_gpu_start(I, s, W, H); }
static uint32_t U(float f) { uint32_t u; memcpy(&u, &f, 4); return u; }
// Each event is 6 words: kind, code, x bits, y bits, extra, milliseconds.
// Pads played by a script or a tool. They last until the next poll.
static float script_pad[4][21]; static int scripted[4];
void bones_plat_gamepad_set(uint32_t i, const float *v, size_t n) { if (i < 4 && n >= 21) { memcpy(script_pad[i], v, sizeof script_pad[i]); scripted[i] = 1; } }
uint32_t bones_plat_poll(uint32_t *o, size_t n) { memset(scripted, 0, sizeof scripted); uint32_t k = 0; SDL_Event e; float dpi = win ? SDL_GetWindowPixelDensity(win) : 1;
#define EV(a, b, x, y, z) do { uint32_t *q = o + k * 6; q[0] = a; q[1] = b; q[2] = x; q[3] = y; q[4] = z; q[5] = (uint32_t)(e.common.timestamp / 1000000u); k++; } while (0)
  while ((size_t)(k + 2) * 6 <= n && SDL_PollEvent(&e)) switch (e.type) {
      case SDL_EVENT_KEY_DOWN: if (!e.key.repeat) EV(1, e.key.scancode, 0, 0, e.key.mod); break; case SDL_EVENT_KEY_UP: EV(2, e.key.scancode, 0, 0, e.key.mod); break;
      case SDL_EVENT_MOUSE_MOTION: EV(3, 0, U(e.motion.x * dpi), U(e.motion.y * dpi), 0); EV(4, 0, U(e.motion.xrel), U(e.motion.yrel), 0); break;
      case SDL_EVENT_MOUSE_BUTTON_DOWN: EV(5, e.button.button, U(e.button.x * dpi), U(e.button.y * dpi), 0); break; case SDL_EVENT_MOUSE_BUTTON_UP: EV(6, e.button.button, U(e.button.x * dpi), U(e.button.y * dpi), 0); break;
      case SDL_EVENT_MOUSE_WHEEL: EV(7, 0, U(e.wheel.x), U(e.wheel.y), 0); break; case SDL_EVENT_WINDOW_PIXEL_SIZE_CHANGED: W = e.window.data1; H = e.window.data2; bones_gpu_resize(W, H); EV(8, 0, W, H, 0); break;
      case SDL_EVENT_QUIT: bones_quit = 1; EV(9, 0, 0, 0, 0); break; case SDL_EVENT_WINDOW_FOCUS_LOST: EV(10, 0, 0, 0, 0); break;
      case SDL_EVENT_FINGER_DOWN: EV(11, (uint32_t)e.tfinger.fingerID, U(e.tfinger.x * W), U(e.tfinger.y * H), 0); break; case SDL_EVENT_FINGER_MOTION: EV(12, (uint32_t)e.tfinger.fingerID, U(e.tfinger.x * W), U(e.tfinger.y * H), 0); break; case SDL_EVENT_FINGER_UP: EV(13, (uint32_t)e.tfinger.fingerID, U(e.tfinger.x * W), U(e.tfinger.y * H), 0); break;
      case SDL_EVENT_TEXT_INPUT: { const char *s = e.text.text; size_t l = strlen(s); while (l && (size_t)(k + 2) * 6 <= n) { uint32_t cp = SDL_StepUTF8(&s, &l); if (cp) EV(14, cp, 0, 0, 0); else break; } break; }
      case SDL_EVENT_GAMEPAD_ADDED: for (int i = 0; i < 4; i++) if (!pad[i]) { pad[i] = SDL_OpenGamepad(e.gdevice.which); break; } break;
      case SDL_EVENT_GAMEPAD_REMOVED: for (int i = 0; i < 4; i++) if (pad[i] && SDL_GetGamepadID(pad[i]) == e.gdevice.which) { SDL_CloseGamepad(pad[i]); pad[i] = NULL; } break; }
  return k; }
void bones_plat_size(uint32_t *o, size_t n) { if (n >= 2) { o[0] = W; o[1] = H; } }
double bones_plat_now_ms(void) { return (double)SDL_GetTicksNS() / 1e6; }
void bones_plat_present(void) { bones_gpu_present(); }
void bones_plat_capture_mouse(uint32_t on) { if (win) SDL_SetWindowRelativeMouseMode(win, on); }
// 6 axes (lx, ly, rx, ry, lt, rt) then 15 buttons as 0/1. Returns 0 when absent.
int32_t bones_plat_gamepad(uint32_t i, float *o, size_t n) { if (i < 4 && scripted[i] && n >= 21) { memcpy(o, script_pad[i], sizeof script_pad[i]); return 1; } if (i > 3 || !pad[i] || n < 21) return 0; for (int a = 0; a < 6; a++) o[a] = SDL_GetGamepadAxis(pad[i], a) / 32767.0f; for (int b = 0; b < 15; b++) o[6 + b] = SDL_GetGamepadButton(pad[i], b); return 1; }
void bones_plat_rumble(uint32_t i, float lo, float hi, uint32_t ms) { if (i < 4 && pad[i]) SDL_RumbleGamepad(pad[i], (Uint16)(lo * 65535), (Uint16)(hi * 65535), ms); }
uint32_t bones_plat_audio_open(void) { if (headless) return 48000; SDL_AudioSpec s = { SDL_AUDIO_F32, 2, 48000 }; au = SDL_OpenAudioDeviceStream(SDL_AUDIO_DEVICE_DEFAULT_PLAYBACK, &s, NULL, NULL); if (!au) return 0; SDL_ResumeAudioStreamDevice(au); return 48000; }
uint32_t bones_plat_audio_queued(void) { return au ? (uint32_t)(SDL_GetAudioStreamQueued(au) / 8) : 0; }
void bones_plat_audio_push(const float *p, size_t n) { if (au) SDL_PutAudioStreamData(au, p, (int)(n * 4)); }
void bones_plat_log(const uint8_t *p, size_t n) { fprintf(stderr, "%.*s\n", (int)n, p); }
static void path_of(char *o, size_t cap, const char *root, const uint8_t *p, size_t n) { snprintf(o, cap, "%s%.*s", n && p[0] == '/' ? "" : root, (int)n, p); }
// Assets come from $BONES_ASSETS, or the working folder, or beside the program (Contents/Resources in an app folder).
static void asset_path(char *o, size_t cap, const uint8_t *p, size_t n) {
  const char *r = getenv("BONES_ASSETS"), *base; char root[1024]; struct stat st; snprintf(root, sizeof root, "%s/", r ? r : "."); path_of(o, cap, root, p, n);
  if (!r && n && p[0] != '/' && stat(o, &st) && (base = SDL_GetBasePath())) path_of(o, cap, base, p, n); }
static int SDLCALL file_fill(void *arg) { int i = (int)(intptr_t)arg; int64_t got = -2; FILE *h = fopen(files[i].path, "rb");
  if (h) { fseek(h, 0, SEEK_END); long m = ftell(h); fseek(h, 0, SEEK_SET); if (m >= 0 && (files[i].p = malloc(m > 0 ? m : 1))) got = (int64_t)fread(files[i].p, 1, m, h); fclose(h); } __atomic_store_n(&files[i].n, got, __ATOMIC_RELEASE); return 0; }
static int file_slot(const uint8_t *p, size_t n) { int i = 1; while (i < 256 && files[i].used) i++; if (i == 256) return 0; files[i].used = 1; files[i].n = -1; files[i].p = NULL; asset_path(files[i].path, sizeof files[i].path, p, n); return i; }
uint32_t bones_plat_file_open(const uint8_t *p, size_t n) { int i = file_slot(p, n); if (i) file_fill((void *)(intptr_t)i); return i; }
uint32_t bones_plat_file_start(const uint8_t *p, size_t n) { int i = file_slot(p, n); if (i) { SDL_Thread *t = SDL_CreateThread(file_fill, "bones file", (void *)(intptr_t)i); if (t) SDL_DetachThread(t); else file_fill((void *)(intptr_t)i); } return i; }
double bones_plat_file_time(const uint8_t *p, size_t n) { char f[2048]; struct stat st; asset_path(f, sizeof f, p, n); if (stat(f, &st)) return -1;
#if defined(__APPLE__)
  return st.st_mtimespec.tv_sec * 1e3 + st.st_mtimespec.tv_nsec / 1e6; }
#else
  return st.st_mtim.tv_sec * 1e3 + st.st_mtim.tv_nsec / 1e6; }
#endif
int32_t bones_plat_file_size(uint32_t t) { return t && t < 256 && files[t].used ? (int32_t)__atomic_load_n(&files[t].n, __ATOMIC_ACQUIRE) : -2; } // -1 pending, -2 failed
uint32_t bones_plat_file_read(uint32_t t, uint8_t *o, size_t n) { if (!t || t > 255 || !files[t].used) return 0; int64_t k = files[t].n < 0 ? 0 : files[t].n; if ((size_t)k > n) k = n; if (k) memcpy(o, files[t].p, k); free(files[t].p); files[t].p = NULL; files[t].used = 0; return (uint32_t)k; }
static void save_path(char *o, size_t cap, const uint8_t *p, size_t n) { const char *d = getenv("BONES_SAVE"); char *own = NULL; if (!d) d = own = SDL_GetPrefPath("bones", title_[0] ? title_ : "game"); char k[256]; size_t m = n < 255 ? n : 255; for (size_t i = 0; i < m; i++) k[i] = (p[i] == '/' || p[i] == '\\' || p[i] == '.') ? '_' : (char)p[i]; k[m] = 0; snprintf(o, cap, "%s/%s.sav", d ? d : ".", k); SDL_free(own); }
int32_t bones_plat_store_set(const uint8_t *k, size_t kn, const uint8_t *v, size_t vn) { char f[2048]; save_path(f, sizeof f, k, kn); FILE *h = fopen(f, "wb"); if (!h) return -1; size_t w = fwrite(v, 1, vn, h); return fclose(h) || w != vn ? -1 : 0; }
int32_t bones_plat_store_get(const uint8_t *k, size_t kn, uint8_t *o, size_t n) { char f[2048]; save_path(f, sizeof f, k, kn); FILE *h = fopen(f, "rb"); if (!h) return -1; fseek(h, 0, SEEK_END); long m = ftell(h); fseek(h, 0, SEEK_SET); if (n >= (size_t)m && fread(o, 1, m, h) != (size_t)m) m = -1; fclose(h); return (int32_t)m; }
uint32_t bones_plat_is_web(void) { return 0; }
uint32_t bones_plat_headless(void) { return headless; }
int32_t bones_plat_file_write(const uint8_t *p, size_t n, const uint8_t *v, size_t vn) { char f[2048]; path_of(f, sizeof f, "", p, n); FILE *h = fopen(f, "wb"); if (!h) return -1; size_t w = fwrite(v, 1, vn, h); return fclose(h) || w != vn ? -1 : 0; }
int32_t bones_plat_env(const uint8_t *k, size_t kn, uint8_t *o, size_t n) { char b[256]; if (kn > 255) return -1; memcpy(b, k, kn); b[kn] = 0; const char *v = getenv(b); if (!v) return -1; size_t m = strlen(v); if (m > n) m = n; memcpy(o, v, m); return (int32_t)m; }
