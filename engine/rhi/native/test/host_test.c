// Drives the host ABI the way no caller should: wrong lengths, wrong ids, wrong sizes. Run it with tools/test-host.sh,
// which builds it with the address and undefined-behaviour sanitizers. Each case runs in a process of its own.
#include <SDL3/SDL.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <time.h>
#ifdef _WIN32
#include "host_windows.h"
#else
#include <spawn.h>
#include <sys/socket.h>
#include <sys/un.h>
#include <sys/wait.h>
#include <unistd.h>
extern char **environ;
#endif
#include "../film.h"
typedef const uint8_t *B;
uint32_t bones_gpu_video_open(B, size_t, uint32_t), bones_gpu_video_facts(uint32_t, float *, size_t), bones_gpu_video_show(uint32_t, uint32_t, float); void bones_gpu_video_do(uint32_t, uint32_t, float, float, float);
int32_t bones_plat_open(B, size_t, uint32_t, uint32_t, uint32_t); void bones_plat_present(void); void bones_plat_size(uint32_t *, size_t); uint32_t bones_plat_poll(uint32_t *, size_t);
double bones_plat_asset_time(B, size_t); uint32_t bones_plat_asset_start(B, size_t);
uint32_t bones_plat_file_open(B, size_t), bones_plat_file_start(B, size_t); int32_t bones_plat_file_size(uint32_t); uint32_t bones_plat_file_read(uint32_t, uint8_t *, size_t); double bones_plat_file_time(B, size_t); int32_t bones_plat_file_write(B, size_t, B, size_t); void bones_plat_file_put(B, size_t, B, size_t), bones_plat_file_fence(B, size_t, uint32_t); int32_t bones_plat_dir_list(B, size_t, uint8_t *, size_t), bones_plat_dropped(uint8_t *, size_t);
int32_t bones_plat_store_set(B, size_t, B, size_t), bones_plat_store_get(B, size_t, uint8_t *, size_t); int32_t bones_plat_link_recv(uint32_t, uint8_t *, size_t); void bones_plat_link_send(B, size_t); void bones_plat_rumble(uint32_t, float, float, uint32_t);
uint32_t bones_plat_audio_open(void), bones_plat_audio_queued(void); void bones_plat_audio_push(const float *, size_t); double bones_plat_now_ms(void), bones_plat_frame_ms(void); uint32_t bones_plat_built(void);
uint32_t bones_gpu_caps(uint32_t *, size_t), bones_gpu_error(uint8_t *, size_t), bones_gpu_error_count(void), bones_gpu_card(uint8_t *, size_t), bones_plat_memory(uint32_t), bones_gpu_buffer(uint32_t, uint32_t), bones_gpu_texture(const uint32_t *, size_t), bones_gpu_view(const uint32_t *, size_t), bones_gpu_sampler(const uint32_t *, size_t);
void bones_gpu_write_buffer(uint32_t, uint32_t, B, size_t), bones_gpu_write_texture(uint32_t, const uint32_t *, size_t, B, size_t), bones_gpu_destroy(uint32_t, uint32_t);
void bones_gpu_more(void), bones_gpu_part(B, size_t), bones_gpu_part_likely(B, size_t, uint32_t); uint32_t bones_gpu_shader(B, size_t), bones_gpu_try_shader(B, size_t); int32_t bones_gpu_shader_state(uint32_t, uint8_t *, size_t); uint32_t bones_gpu_layout(const uint32_t *, size_t), bones_gpu_pipeline_layout(uint32_t, uint32_t), bones_gpu_group(uint32_t, const uint32_t *, size_t);
uint32_t bones_gpu_render_pipeline(const uint32_t *, size_t, B, size_t), bones_gpu_compute_pipeline(uint32_t, const uint32_t *, size_t, B, size_t); int32_t bones_gpu_submit(const uint32_t *, size_t); uint32_t bones_gpu_timings(float *, size_t), bones_gpu_read(uint32_t, uint32_t, uint32_t); int32_t bones_gpu_read_poll(uint32_t, uint32_t, uint8_t *, size_t);

#define CHECK(x) do { if (!(x)) { fprintf(stderr, "%s:%d: %s\n", __func__, __LINE__, #x); exit(1); } } while (0)
#define S(s) (B)(s), strlen(s)
#define N(a) (sizeof(a) / sizeof *(a))
// A copy on the heap that is exactly as long as it says, so that reading past the end is seen.
static uint32_t *tight(const uint32_t *w, size_t n) { uint32_t *p = malloc(n * 4 + (n == 0)); memcpy(p, w, n * 4); return p; }
#define WORDS(...) tight((uint32_t[]){ __VA_ARGS__ }, N(((uint32_t[]){ __VA_ARGS__ }))), N(((uint32_t[]){ __VA_ARGS__ }))
static uint32_t errors(void) { uint8_t e[4096]; bones_gpu_error(e, sizeof e); static uint32_t was; uint32_t n = bones_gpu_error_count() - was; was += n; return n; }
static void open_gpu(void) { CHECK(bones_plat_open(S("test"), 64, 64, 1) == 0); CHECK(errors() == 0); }
static const char *CS = "@group(0) @binding(0) var<storage, read_write> b: array<u32>; @compute @workgroup_size(1) fn main() { b[0] = 7u; }";
static const char *VF = "@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i), 0.0, 0.0, 1.0); } @fragment fn fs() -> @location(0) vec4f { return vec4f(1.0); }";
static uint32_t F(float f) { uint32_t u; memcpy(&u, &f, 4); return u; }

static void bad_descriptors(void) { open_gpu();
  CHECK(!bones_gpu_texture(WORDS(2, 4, 4)) && errors()); CHECK(!bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 99, 4)) && errors()); CHECK(!bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 30, 4)) && errors()); CHECK(!bones_gpu_texture(WORDS(2, 0, 4, 1, 1, 1, 3, 4)) && errors()); CHECK(!bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 3, 0xffffffffu)) && errors());
  uint32_t t = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 3, 6)); CHECK(t && !errors());
  CHECK(!bones_gpu_view(WORDS(t, 9, 0, 0, 0, 0, 0, 0)) && errors()); CHECK(!bones_gpu_view(WORDS(t, 2)) && errors()); CHECK(!bones_gpu_view(WORDS(t, 2, 5, 9, 0, 0, 0, 0)) && errors());
  CHECK(!bones_gpu_sampler(WORDS(7, 0, 0, 1, 1, 1, 0, 1, 0, 0)) && errors()); CHECK(!bones_gpu_sampler(WORDS(0, 0, 0, 1, 1, 1, 77, 1, 0, 0)) && errors()); CHECK(!bones_gpu_sampler(WORDS(0)) && errors());
  bones_gpu_write_texture(t, WORDS(0, 0, 0), S("abcd")); CHECK(errors()); bones_gpu_write_texture(t, WORDS(0, 0, 0, 0, 4, 4, 1, 16, 4), S("abcd")); CHECK(errors()); bones_gpu_write_texture(t, WORDS(0, 3, 3, 0, 4, 4, 1, 16, 4), S("abcd")); CHECK(errors());
  CHECK(!bones_gpu_buffer(0xffffffffu, 8) && errors()); uint32_t b = bones_gpu_buffer(16, 8 | 128); CHECK(b && !errors()); bones_gpu_write_buffer(b, 12, S("12345678")); CHECK(errors()); bones_gpu_write_buffer(b, 1, S("1234")); CHECK(errors()); bones_gpu_write_buffer(b, 0xfffffffcu, S("12345")); CHECK(errors()); }
static void resizing(void) { setenv("BONES_RESIZE", "2:32x16,3:0x9,4:1x1", 1); open_gpu(); uint32_t q[24], z[2]; const uint32_t want[] = { 0, 64, 64, 1, 32, 16, 1, 32, 16, 1, 1, 1, 0, 1, 1 }; for (int i = 0; i < 5; i++) { CHECK(bones_plat_poll(q, 24) == want[i * 3]); bones_plat_size(z, 2); CHECK(z[0] == want[i * 3 + 1] && z[1] == want[i * 3 + 2]); bones_plat_present(); } CHECK(!errors()); }
static void bad_layouts(void) { open_gpu();
  CHECK(!bones_gpu_layout(WORDS(0, 4, 3, 9, 2, 0)) && errors()); CHECK(!bones_gpu_layout(WORDS(0, 4, 3, 0, 9, 0)) && errors()); CHECK(!bones_gpu_layout(WORDS(0, 4, 5, 0, 9, 3)) && errors()); CHECK(!bones_gpu_layout(WORDS(0, 4, 5, 0, 2, 99)) && errors()); CHECK(!bones_gpu_layout(WORDS(0, 4, 1)) && errors());
  uint32_t l = bones_gpu_layout(WORDS(0, 4, 1, 0, 0, 0)), b = bones_gpu_buffer(16, 128), s = bones_gpu_shader(S(CS)); CHECK(l && b && s && !errors());
  CHECK(!bones_gpu_group(l, WORDS(0, 0)) && errors()); CHECK(!bones_gpu_group(l, WORDS(0, 0, b, 512, 64)) && errors()); CHECK(!bones_gpu_group(l, WORDS(0, 9, b, 0, 0)) && errors()); uint32_t *many = calloc(33 * 5, 4); for (int i = 0; i < 33; i++) many[i * 5 + 2] = b; CHECK(!bones_gpu_group(l, many, 33 * 5) && errors());
  CHECK(!bones_gpu_compute_pipeline(s, WORDS(l, l, l, l, l, l, l, l), S("main")) && errors()); uint32_t p = bones_gpu_compute_pipeline(s, NULL, 0, S("main")); CHECK(p && !errors()); CHECK(bones_plat_built() && !bones_plat_built());
  CHECK(!bones_gpu_pipeline_layout(p, 50) && errors()); CHECK(bones_gpu_pipeline_layout(p, 0) && !errors()); CHECK(!bones_gpu_compute_pipeline(s, NULL, 0, S("nothing")) && errors()); }
static void bad_pipelines(void) { open_gpu(); uint32_t s = bones_gpu_shader(S(VF)); CHECK(s && !errors());
  uint32_t good[] = { s, s, 0, 0, 0, 0, 0, 0, 0, 0, F(0), 1, 0, 1, 5, 0, 15, 0 }; size_t n = N(good); CHECK(bones_gpu_render_pipeline(good, n, S("vs fs")) && !errors());
  for (size_t k = 0; k < n; k++) { uint32_t *cut = tight(good, k); CHECK(!bones_gpu_render_pipeline(cut, k, S("vs fs")) && errors()); free(cut); }
  for (size_t k = 0; k < n; k++) { uint32_t *odd = tight(good, n); odd[k] = 0x7fffffffu; bones_gpu_render_pipeline(odd, n, S("vs fs")); free(odd); } errors();
  uint32_t many[13 + 1 + 9 * 3 + 1] = { s, s, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 9 }; for (int i = 0; i < 9; i++) { many[14 + i * 3] = 5; many[16 + i * 3] = 15; } CHECK(!bones_gpu_render_pipeline(tight(many, N(many)), N(many), S("vs fs")) && errors());
  uint32_t at[18 + 3 + 40 * 3]; memcpy(at, good, sizeof good); at[17] = 1; at[18] = 400; at[19] = 0; at[20] = 40; for (int i = 0; i < 40; i++) { at[21 + i * 3] = 1; at[22 + i * 3] = (uint32_t)i * 4; at[23 + i * 3] = (uint32_t)i; } CHECK(!bones_gpu_render_pipeline(tight(at, N(at)), N(at), S("vs fs")) && errors()); }
static void bad_streams(void) { open_gpu(); uint32_t b = bones_gpu_buffer(256, 4 | 8 | 128 | 256), t = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 1 | 2 | 16)), tv = t | 0x80000000u; CHECK(b && t && !errors()); uint32_t p = bones_gpu_compute_pipeline(bones_gpu_shader(S(CS)), NULL, 0, S("main")), g = bones_gpu_group(bones_gpu_pipeline_layout(p, 0), WORDS(0, 0, b, 0, 0)); CHECK(p && g && !errors());
  uint32_t ok[] = { 13, 0, 2, p, 3, 0, g, 0, 14, 1, 1, 1, 12, 1, 1, tv, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12, 20, b, 0, 0 }; CHECK(bones_gpu_submit(ok, N(ok)) == 0 && !errors());
  for (size_t k = 1; k < N(ok); k++) { uint32_t *cut = tight(ok, k); if (bones_gpu_submit(cut, k)) CHECK(errors()); free(cut); }
  srand(1); for (int r = 0; r < 4000; r++) { uint32_t w[64]; size_t n = 0; while (n < 40) { w[n++] = 1 + (uint32_t)rand() % 21; for (int k = rand() % 6; k > 0; k--) w[n++] = rand() % 3 ? (uint32_t)rand() % 5 : rand() % 2 ? tv : (uint32_t)rand() * 2u; } uint32_t *c = tight(w, n); bones_gpu_submit(c, n); free(c); } errors();
  for (int r = 0; r < 4000; r++) { uint32_t *c = tight(ok, N(ok)); for (int k = 1 + rand() % 2; k > 0; k--) c[(size_t)rand() % N(ok)] = rand() % 2 ? (uint32_t)rand() % 9 : (uint32_t)rand() * 2u; bones_gpu_submit(c, N(ok)); free(c); } errors();
  CHECK(bones_gpu_submit(ok, N(ok)) == 0 && !errors()); }
static void handles(void) { open_gpu(); bones_gpu_destroy(1, 0); bones_gpu_destroy(1, 1000); bones_gpu_destroy(0, 1); bones_gpu_destroy(77, 1); errors(); uint32_t a = bones_gpu_buffer(16, 4 | 8), c; CHECK(!errors()); bones_gpu_destroy(1, a); CHECK(!errors()); bones_gpu_destroy(1, a); CHECK(errors());
  // An id that was freed must not reach what is made after it.
  c = bones_gpu_buffer(16, 4 | 8); CHECK(c && c != a); bones_gpu_destroy(1, a); CHECK(errors()); bones_gpu_write_buffer(c, 0, S("abcd")); CHECK(!errors());
  uint32_t t = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 17)); CHECK(!(t & 0x80000000u)); bones_gpu_destroy(2, t); CHECK(!errors()); uint32_t u = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 17)); CHECK(!errors()); CHECK(bones_gpu_submit(WORDS(1, 1, t | 0x80000000u, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12)) != 0 && errors()); bones_gpu_destroy(2, 1); CHECK(bones_gpu_submit(WORDS(1, 1, 0x80000001u, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12)) == 0); bones_gpu_destroy(2, u); CHECK(!errors()); }
static void many_handles(void) { open_gpu(); for (int i = 0; i < 100000; i++) { uint32_t s = bones_gpu_sampler(WORDS(0, 0, 0, 1, 1, 1, 0, 1, 0, 0)); CHECK(s && !(s & 0x80000000u)); bones_gpu_destroy(4, s); } CHECK(!errors()); }
static void shader_messages(void) { open_gpu(); uint8_t m[256]; uint32_t a = bones_gpu_try_shader(S("fn broken( {")); CHECK(a && bones_gpu_shader_state(a, m, sizeof m) > 0); CHECK(bones_gpu_shader_state(a, m, 3) == 3); bones_gpu_destroy(5, a); uint32_t b = bones_gpu_shader(S(CS)); CHECK(b && bones_gpu_shader_state(b, m, sizeof m) == 0); CHECK(!errors());
  CHECK(bones_gpu_shader_state(0, m, sizeof m) != 0); CHECK(bones_gpu_shader_state(123456, m, sizeof m) != 0); }
static void reads(void) { open_gpu(); uint32_t b = bones_gpu_buffer(64, 4 | 8); uint8_t d[64], o[64]; for (int i = 0; i < 64; i++) d[i] = (uint8_t)i; bones_gpu_write_buffer(b, 0, d, 64);
  uint32_t t = bones_gpu_read(b, 0, 64); CHECK(t); int r; while (!(r = bones_gpu_read_poll(t, 1, o, 64))) {} CHECK(r == 1 && !memcmp(o, d, 64)); CHECK(bones_gpu_read_poll(t, 1, o, 64) == -1); CHECK(!errors());
  CHECK(!bones_gpu_read(b, 0, 128) && errors()); CHECK(!bones_gpu_read(b, 0, 0xffffffffu) && errors()); CHECK(!bones_gpu_read(b, 2, 4) && errors()); CHECK(!bones_gpu_read(b, 0, 0) && errors()); CHECK(bones_gpu_read_poll(0, 1, o, 64) == -1 && bones_gpu_read_poll(999, 1, o, 64) == -1);
  uint32_t n = 0; while (n < 400 && bones_gpu_read(b, 0, 16)) n++; CHECK(n == 255 && errors()); for (uint32_t i = 1; i < 256; i++) { while (!(r = bones_gpu_read_poll(i, 1, o, 7))) {} CHECK(r == 1); } CHECK(bones_gpu_read(b, 0, 16)); }
static uint32_t first_word(uint32_t b) { uint8_t o[4]; uint32_t t = bones_gpu_read(b, 0, 4); CHECK(bones_gpu_read_poll(t, 1, o, 4) == 1); return o[0]; }
// The mark //#later in front is for browsers, and the comments after it are only that: none takes the rest of the shader for a part.
static void later_parts(void) { open_gpu(); static const char *T = "//#later main\nconst GOLD = 7u; //#ffcc00\n//#region\n  //#colours of the sky\n//#later\n@group(0) @binding(0) var<storage, read_write> b: array<u32>;\n//#more\nfn g() -> u32 { return 9u; }\n//#end\n@compute @workgroup_size(1) fn main() { b[0] = GOLD;\n\t//#more \r\n b[0] = g();\n//#end\n//#other\n b[0] += 2u;\n//#end\n }";
  uint32_t b = bones_gpu_buffer(16, 4 | 8 | 128), l = bones_gpu_layout(WORDS(0, 4, 1, 0, 0, 0)), g = bones_gpu_group(l, WORDS(0, 0, b, 0, 0)), s = bones_gpu_shader(S(T)), k = bones_gpu_shader(S(T)), p = bones_gpu_compute_pipeline(s, &l, 1, S("main")), gone = bones_gpu_compute_pipeline(s, &l, 1, S("main")); CHECK(p && k && gone && !errors());
  // A line a compiler complains about keeps its number.
  uint8_t m[256] = { 0 }; uint32_t bad = bones_gpu_try_shader(S("//#more\nfn a() {}\n//#end\nfn broken( {")); CHECK(bones_gpu_shader_state(bad, m, 255) > 0 && strstr((char *)m, "wgsl:4:"));
  uint32_t w[] = { 13, 0, 2, p, 3, 0, g, 0, 14, 1, 1, 1, 12 }; CHECK(!bones_gpu_submit(w, N(w)) && first_word(b) == 7); bones_gpu_destroy(5, s); bones_gpu_destroy(8, gone); bones_gpu_more(); CHECK(!bones_gpu_submit(w, N(w)) && first_word(b) == 9); CHECK(!bones_gpu_submit(w, N(w)));
  w[3] = bones_gpu_compute_pipeline(k, &l, 1, S("main")); bones_gpu_write_buffer(b, 0, S("abcd")); CHECK(w[3] && !bones_gpu_submit(w, N(w)) && first_word(b) == 9);
  w[3] = bones_gpu_compute_pipeline(bones_gpu_shader(S(T)), &l, 1, S("main")); bones_gpu_write_buffer(b, 0, S("abcd")); CHECK(w[3] && !bones_gpu_submit(w, N(w)) && first_word(b) == 9);
  bones_gpu_part(S("other")); w[3] = p; CHECK(!bones_gpu_submit(w, N(w)) && first_word(b) == 11); CHECK(!bones_gpu_submit(w, N(w)) && first_word(b) == 11); bones_gpu_destroy(8, p); bones_gpu_destroy(5, k); CHECK(!errors()); }
// For tools/agent/shaders.mjs: every text as the driver gets it, behind its length, also one that it refuses.
static void shown_shaders(void) { const char *f = getenv("BONES_SHADERS"); CHECK(f); remove(f); open_gpu(); CHECK(bones_gpu_shader(S("fn a() {} // \xc3\xa9\n"))); uint32_t bad = bones_gpu_try_shader(S("fn b( {")); uint8_t m[256]; CHECK(bones_gpu_shader_state(bad, m, 255) > 0);
  char o[99] = { 0 }; FILE *h = fopen(f, "rb"); CHECK(h); size_t n = fread(o, 1, 98, h); fclose(h); remove(f); CHECK(n == 28 && !strcmp(o, "16\nfn a() {} // \xc3\xa9\n7\nfn b( {")); }
static void small_outputs(void) { open_gpu(); uint32_t *c = malloc(8); CHECK(bones_gpu_caps(c, 2)); float *f = malloc(4); bones_gpu_timings(f, 1); bones_gpu_write_buffer(99, 0, S("x")); uint8_t *e = malloc(5); CHECK(bones_gpu_error(e, 5) == 5); uint32_t *q = malloc(4); bones_plat_poll(q, 1); bones_plat_size(q, 1); free(c); free(f); free(e); free(q); }
static void odd_sizes(void) { const char *s = getenv("BONES_SIZE"); CHECK(s); CHECK(bones_plat_open(S("test"), 64, 64, 1) == 0); uint32_t z[2], c[12] = { 0 }; bones_plat_size(z, 2); bones_gpu_caps(c, 12); CHECK(z[0] >= 1 && z[1] >= 1 && z[0] <= c[2] && z[1] <= c[2]); CHECK(!errors()); CHECK(bones_gpu_submit(WORDS(1, 1, 0x80000001u, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12)) == 0); bones_plat_present(); CHECK(!errors()); }
// Everything a game does while it starts, on a machine without a GPU: nothing may crash.
static void no_gpu(void) { uint8_t o[64]; uint32_t c[12]; float f[32]; uint32_t s = bones_gpu_shader(S(VF)); CHECK(!s); CHECK(!bones_gpu_try_shader(S(VF))); uint32_t b = bones_gpu_buffer(16, 8); CHECK(!b); bones_gpu_write_buffer(b, 0, S("abcd")); CHECK(!bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 3, 6))); bones_gpu_write_texture(0, WORDS(0, 0, 0, 0, 4, 4, 1, 16, 4), S("abcd")); CHECK(!bones_gpu_view(WORDS(0x80000001u, 2, 0, 0, 0, 0, 0, 0))); CHECK(!bones_gpu_sampler(WORDS(0, 0, 0, 1, 1, 1, 0, 1, 0, 0))); CHECK(!bones_gpu_layout(WORDS(0, 4, 1, 0, 0, 0))); CHECK(!bones_gpu_group(0, WORDS(0, 0, b, 0, 0))); CHECK(!bones_gpu_pipeline_layout(0, 0)); CHECK(!bones_gpu_compute_pipeline(0, NULL, 0, S("main")));
  CHECK(!bones_gpu_render_pipeline(WORDS(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 5, 0, 15, 0), S("vs fs"))); CHECK(bones_gpu_submit(WORDS(13, 0, 12)) != 0); CHECK(!bones_gpu_read(0, 0, 4)); CHECK(bones_gpu_read_poll(0, 1, o, 4) == -1); bones_gpu_timings(f, 32); bones_gpu_caps(c, 12); bones_gpu_destroy(1, 0); bones_plat_present(); }
#ifndef _WIN32 // needs links between files
// A release: the assets lie beside the program, and the game asks for them as it does in the repository.
static void released(void) { unsetenv("BONES_ASSETS"); const char *base = SDL_GetBasePath(); CHECK(base); uint8_t o[4096]; char f[1200], in[1200]; snprintf(f, sizeof f, "%sreleased.txt", base); snprintf(in, sizeof in, "%sreleased", base); mkdir(in, 0700); snprintf(in, sizeof in, "%sreleased/b", base);
  CHECK(!bones_plat_file_write(S(f), S("hello")) && !bones_plat_file_write(S(in), S("box"))); static const char *there[] = { "released.txt", "games/any/assets/released.txt" }, *not[] = { "games/any/released.txt", "games//assets/released.txt", "games/a/b/assets/released.txt", "game/any/assets/released.txt", "games/any/assetsreleased.txt", "games/any/assets/none", "games/any/assets", "games/any/assets/" }; uint32_t t;
  for (int local = 0; local < 2; local++) { for (int i = 0; i < 2; i++) { t = local ? bones_plat_asset_start(S(there[i])) : bones_plat_file_open(S(there[i])); while (bones_plat_file_size(t) == -1) SDL_Delay(1); CHECK(bones_plat_file_size(t) == 5 && bones_plat_file_read(t, o, 5) == 5 && !memcmp(o, "hello", 5)); CHECK((local ? bones_plat_asset_time : bones_plat_file_time)(S(there[i])) > 0); }
    for (size_t i = 0; i < N(not); i++) { t = local ? bones_plat_asset_start(S(not[i])) : bones_plat_file_open(S(not[i])); while (bones_plat_file_size(t) == -1) SDL_Delay(1); CHECK(bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); } }
  CHECK(bones_plat_dir_list(S("games/any/assets/released"), o, sizeof o) == 2 && !memcmp(o, "b\n", 2) && bones_plat_dir_list(S("games/any/assets"), o, sizeof o) > 0);
  // The fence holds there too, and a link that leads out of the folder is refused.
  char out[1200]; snprintf(out, sizeof out, "%sreleased/out", base); unlink(out); CHECK(!symlink(f, out)); bones_plat_file_fence(S("games/any/assets/released/"), 1);
  t = bones_plat_file_open(S("games/any/assets/released/b")); CHECK(bones_plat_file_size(t) == 3); bones_plat_file_read(t, o, 0); static const char *bad[] = { "games/any/assets/released.txt", "games/any/assets/released/out", "released/b" }; for (size_t i = 0; i < N(bad); i++) { t = bones_plat_file_open(S(bad[i])); CHECK(bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); }
  CHECK(bones_plat_dir_list(S("games/any/assets/released/"), o, sizeof o) > 0); bones_plat_file_fence(S(""), 1); t = bones_plat_file_open(S("games/any/assets/released.txt")); CHECK(bones_plat_file_size(t) == 5); bones_plat_file_read(t, o, 0); bones_plat_file_fence(S(""), 0);
  unlink(out); unlink(in); unlink(f); snprintf(in, sizeof in, "%sreleased", base); rmdir(in); }
static void files(void) { char dir[] = "/tmp/bones-host-XXXXXX"; CHECK(mkdtemp(dir)); char f[256], none[256]; setenv("BONES_ASSETS", dir, 1); setenv("BONES_SAVE", dir, 1); snprintf(f, sizeof f, "%s/a", dir); snprintf(none, sizeof none, "%s/none", dir); uint8_t o[8] = { 0 };
  CHECK(!bones_plat_file_write(S(f), S("hello"))); uint32_t t = bones_plat_file_open(S("a")); (void)bones_plat_built(); CHECK(t && bones_plat_file_size(t) == 5 && !bones_plat_built() && bones_plat_file_read(t, o, 3) == 3 && bones_plat_built() && !bones_plat_built() && !memcmp(o, "hel", 3) && bones_plat_file_size(t) == -2); CHECK(bones_plat_file_time(S("a")) > 0 && bones_plat_file_time(S("none")) == -1);
  t = bones_plat_file_open(S("none")); CHECK(bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); t = bones_plat_file_open(S("")); CHECK(bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); // the folder itself is no file
  // A file put in the place of another one is read instead, until it is taken away; the disk keeps its own.
  bones_plat_file_put(S("a"), S("other!")); t = bones_plat_file_open(S("a")); CHECK(bones_plat_file_size(t) == 6 && bones_plat_file_read(t, o, 6) == 6 && !memcmp(o, "other!", 6)); double put = bones_plat_file_time(S("a")); bones_plat_file_put(S("a"), S("more")); CHECK(bones_plat_file_time(S("a")) > put); t = bones_plat_file_start(S("a")); CHECK(bones_plat_file_size(t) == 4); bones_plat_file_read(t, o, 0);
  bones_plat_file_put(S("a"), NULL, 0); t = bones_plat_file_open(S("a")); CHECK(bones_plat_file_size(t) == 5); bones_plat_file_read(t, o, 0); bones_plat_file_put(S("new"), S("x")); t = bones_plat_file_open(S("new")); CHECK(bones_plat_file_size(t) == 1); bones_plat_file_read(t, o, 0); bones_plat_file_put(S("new"), NULL, 0); bones_plat_file_put(S("new"), NULL, 0); CHECK(bones_plat_file_time(S("new")) == -1);
  char sub[300]; snprintf(sub, sizeof sub, "%s/box", dir); CHECK(!mkdir(sub, 0700)); uint8_t l[64] = { 0 }; CHECK(bones_plat_dir_list(S(""), l, 64) == 7 && (!memcmp(l, "a\nbox/\n", 7) || !memcmp(l, "box/\na\n", 7))); CHECK(bones_plat_dir_list(S(""), l, 2) == 7 && bones_plat_dir_list(S("box"), l, 64) == 0 && bones_plat_dir_list(S("none"), l, 64) == -1 && bones_plat_dropped(l, 64) == -1);
  // Behind the fence only names below the root are opened, and what was put there; everything else is missing.
  CHECK(!bones_plat_file_write(S(none), S("in"))); char in[300]; snprintf(in, sizeof in, "%s/box/in", dir); CHECK(!rename(none, in)); static const char *bad[] = { "a", "box", "box/", "box//in", "box/../a", "box/x/../../a", "box/..", "/etc/hosts", "box//etc/hosts", "box/\\\\server\\share", "box/c:in", "box/%2e%2e/a", "box/in?x", "box/\nin", "bo", "", "box/ in", "box/\t/in", "box/.\t./a", "box/con", "box/Aux.txt", "box/x/NUL .a.b", "box/com1/in", "box/LPT9.txt", "box/conout$" };
  bones_plat_file_put(S("box/new"), S("put")); bones_plat_file_fence(S("box/"), 1); for (size_t i = 0; i < sizeof bad / sizeof *bad; i++) { t = bones_plat_file_open(S(bad[i])); CHECK(t && bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); t = bones_plat_file_start(S(bad[i])); CHECK(t && bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); CHECK(bones_plat_file_time(S(bad[i])) == -1); }
  t = bones_plat_file_open(S(f)); CHECK(bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); t = bones_plat_file_open(S("box/in")); CHECK(bones_plat_file_size(t) == 2); bones_plat_file_read(t, o, 0); t = bones_plat_file_open(S("box/new")); CHECK(bones_plat_file_size(t) == 3); bones_plat_file_read(t, o, 0); CHECK(bones_plat_file_time(S("box/in")) > 0);
  bones_plat_file_put(S("box/console"), S("1")); t = bones_plat_file_open(S("box/console")); CHECK(bones_plat_file_size(t) == 1); bones_plat_file_read(t, o, 0); bones_plat_file_put(S("box/console"), NULL, 0); CHECK(bones_plat_dir_list(S("box/"), l, 64) == 3 && bones_plat_dir_list(S(""), l, 64) == -1 && bones_plat_dir_list(S("box/.."), l, 64) == -1);
  // Links: inside the folder they may point where they like within it, and nowhere else.
  char to[300], up[300]; snprintf(to, sizeof to, "%s/box/out", dir); snprintf(up, sizeof up, "%s/box/up", dir); char same[300]; snprintf(same, sizeof same, "%s/box/same", dir); CHECK(!symlink(f, to) && !symlink("..", up) && !symlink("in", same)); static const char *led[] = { "box/out", "box/up/a" };
  for (int i = 0; i < 2; i++) { t = bones_plat_file_open(S(led[i])); CHECK(bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); CHECK(bones_plat_file_time(S(led[i])) == -1); } CHECK(bones_plat_dir_list(S("box/up/"), l, 64) == -1); t = bones_plat_file_open(S("box/same")); CHECK(bones_plat_file_size(t) == 2); bones_plat_file_read(t, o, 0); unlink(to); unlink(up); unlink(same);
  bones_plat_file_fence(S(""), 1); t = bones_plat_file_open(S("a")); CHECK(bones_plat_file_size(t) == 5); bones_plat_file_read(t, o, 0); t = bones_plat_file_open(S(f)); CHECK(bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); bones_plat_file_fence(S(""), 0); t = bones_plat_file_open(S(f)); CHECK(bones_plat_file_size(t) == 5); bones_plat_file_read(t, o, 0); bones_plat_file_put(S("box/new"), NULL, 0); unlink(in);
  // Local store calls do not change the global fence or the tools' unrestricted reads.
  CHECK(bones_plat_asset_time(S("a")) > 0 && bones_plat_asset_time(S(f)) == -1);
  setenv("BONES_ASSETS", sub, 1); CHECK(!symlink(f, to));
  t = bones_plat_asset_start(S("out")); CHECK(t && bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0);
  CHECK(bones_plat_asset_time(S("out")) == -1 && bones_plat_file_time(S("out")) > 0);
  unlink(to); setenv("BONES_ASSETS", dir, 1);
  // Dropping tickets before the file has come must neither crash nor use them up.
  for (int i = 0; i < 20000; i++) { while (!(t = bones_plat_file_start(S("a")))) usleep(200); bones_plat_file_read(t, o, sizeof o); } for (int i = 0; i < 500; i++) { while (!(t = bones_plat_file_start(S("a")))) usleep(200); int32_t n; while ((n = bones_plat_file_size(t)) == -1) usleep(10); CHECK(n == 5); CHECK(bones_plat_file_read(t, o, 5) == 5 && !memcmp(o, "hello", 5)); }
  char big[256]; snprintf(big, sizeof big, "%s/big", dir); FILE *h = fopen(big, "wb"); CHECK(h && !ftruncate(fileno(h), 0xffffffffll)); fclose(h); t = bones_plat_file_open(S("big")); CHECK(bones_plat_file_size(t) == -2); bones_plat_file_read(t, o, 0); unlink(big);
  CHECK(!bones_plat_store_set(S("lv.1"), S("one")) && !bones_plat_store_set(S("lv_1"), S("two"))); CHECK(bones_plat_store_get(S("lv.1"), o, 8) == 3 && !memcmp(o, "one", 3)); CHECK(bones_plat_store_get(S("lv_1"), o, 2) == 3); CHECK(bones_plat_store_get(S("nothing"), o, 8) == -1); CHECK(!bones_plat_store_set(S("../../x"), S("v")) && bones_plat_store_get(S("../../x"), o, 8) == 1); CHECK(!bones_plat_store_set(S(""), NULL, 0) && bones_plat_store_get(S(""), o, 8) == 0);
  char longer[600]; memset(longer, 'k', 600); CHECK(!bones_plat_store_set((B)longer, 600, S("a")) && !bones_plat_store_set((B)longer, 599, S("bb"))); CHECK(bones_plat_store_get((B)longer, 600, o, 8) == 1);
  // A save that cannot be finished leaves the old one alone.
  CHECK(!chmod(dir, 0500)); CHECK(bones_plat_store_set(S("lv.1"), S("new"))); CHECK(!chmod(dir, 0700)); CHECK(bones_plat_store_get(S("lv.1"), o, 8) == 3 && !memcmp(o, "one", 3)); char rm[300]; snprintf(rm, sizeof rm, "rm -rf %s", dir); system(rm); }
// A finger on a real window: SDL hands it on once, as a finger, and one that the system takes away is lifted. Both functions are SDL's own, for its drivers.
extern int SDL_AddTouch(SDL_TouchID, SDL_TouchDeviceType, const char *); extern void SDL_SendTouch(Uint64, SDL_TouchID, SDL_FingerID, SDL_Window *, SDL_EventType, float, float, float);
static void fingers(void) { setenv("BONES_HEADLESS", "0", 1); setenv("SDL_VIDEO_DRIVER", "dummy", 1); setenv("BONES_GPU", "none", 1); bones_plat_open(S("test"), 64, 64, 0); int n = 0; SDL_Window **w = SDL_GetWindows(&n); CHECK(n == 1); uint32_t q[384]; bones_plat_poll(q, N(q)); SDL_AddTouch(5, SDL_TOUCH_DEVICE_DIRECT, "glass");
  const SDL_EventType say[] = { SDL_EVENT_FINGER_DOWN, SDL_EVENT_FINGER_UP, SDL_EVENT_FINGER_DOWN, SDL_EVENT_FINGER_CANCELED }; for (size_t i = 0; i < N(say); i++) SDL_SendTouch(0, 5, 7, w[0], say[i], 0.5f, 0.5f, 1);
  uint32_t k = bones_plat_poll(q, N(q)); CHECK(k == 4); for (uint32_t i = 0; i < k; i++) CHECK(q[i * 6] == (i % 2 ? 13u : 11u) && q[i * 6 + 1] == 7); }
// On a Mac control and click is a right click, unless the game holds the mouse, and two fingers on the trackpad turn the wheel. Elsewhere SDL's pinch goes by unheard, as ever.
void bones_plat_capture_mouse(uint32_t);
static void trackpad(void) { setenv("BONES_HEADLESS", "0", 1); setenv("SDL_VIDEO_DRIVER", "dummy", 1); setenv("BONES_GPU", "none", 1); bones_plat_open(S("test"), 64, 64, 0); uint32_t q[384]; bones_plat_poll(q, N(q)); const char *hint = SDL_HINT_MAC_CTRL_CLICK_EMULATE_RIGHT_CLICK;
  CHECK(SDL_GetHintBoolean(hint, false)); bones_plat_capture_mouse(1); CHECK(!SDL_GetHintBoolean(hint, true)); bones_plat_capture_mouse(0); CHECK(SDL_GetHintBoolean(hint, false)); bones_plat_poll(q, N(q));
  SDL_Event e = { .pinch = { .type = SDL_EVENT_PINCH_BEGIN } }; SDL_PushEvent(&e); e.type = SDL_EVENT_PINCH_UPDATE; e.pinch.scale = 1.25f; SDL_PushEvent(&e); e.type = SDL_EVENT_PINCH_END; SDL_PushEvent(&e); uint32_t k = bones_plat_poll(q, N(q));
#if defined(SDL_PLATFORM_MACOS)
  float y; memcpy(&y, q + 3, 4); CHECK(k == 1 && q[0] == 7 && q[1] == 1 && y > 2.2f && y < 2.3f);
#else
  CHECK(k == 0);
#endif
}
// A phone, played on this machine: `bones_plat_phone` is there for the tests alone.
extern int bones_plat_phone, bones_quit; void bones_plat_keyboard(uint32_t), bones_plat_card_move(int32_t (*)(uint32_t, void *, void *)); uint32_t bones_plat_edges(uint32_t *, size_t); bool SDL_SendAppEvent(SDL_EventType);
static SDL_Window *phone(int is) { setenv("BONES_HEADLESS", "0", 1); setenv("SDL_VIDEO_DRIVER", "dummy", 1); setenv("BONES_GPU", "none", 1); setenv("SDL_AUDIO_DRIVER", "dummy", 1); bones_plat_phone = is; bones_plat_open(S("test"), 64, 64, 0); int n = 0; SDL_Window **w = SDL_GetWindows(&n); CHECK(n == 1); bones_quit = 0; /* it has no card, and plays on for the test */ return w[0]; }
static uint32_t heard(uint32_t kind, uint32_t *q, size_t n) { uint32_t k = bones_plat_poll(q, n), c = 0; for (uint32_t i = 0; i < k; i++) c += q[i * 6] == kind; return c; }
// Issue 8: text input that starts with the window raises the keyboard of a phone over the title of the game.
static void keyboard_waits(void) { SDL_Window *w = phone(1); uint32_t q[384]; CHECK(!SDL_TextInputActive(w)); CHECK(heard(13, q, N(q)) == 1 && heard(13, q, N(q)) == 0); CHECK(bones_plat_edges(q, 4) == 1 && !(q[0] | q[1] | q[2] | q[3]));
  bones_plat_keyboard(1); CHECK(SDL_TextInputActive(w)); bones_plat_keyboard(1); CHECK(SDL_TextInputActive(w)); bones_plat_keyboard(0); CHECK(!SDL_TextInputActive(w));
  // A keyboard on the screen says so with its Backspace, a real one does not.
  bones_plat_keyboard(1); SDL_Event e = { .key = { .type = SDL_EVENT_KEY_DOWN, .scancode = SDL_SCANCODE_BACKSPACE, .down = true } }; SDL_PushEvent(&e); e.key.which = 3; SDL_PushEvent(&e); CHECK(bones_plat_poll(q, N(q)) == 2 && q[2] == F(1) && q[8] == 0); }
// A sound device that never answers, as that of a remote desktop without its visitor, costs a second and not the game; one that answers late is heard from then on; a healthy one is there at once.
extern int bones_plat_slow_sound; static double opened_in(int ms) { bones_plat_slow_sound = ms; phone(0); double t = bones_plat_now_ms(); CHECK(bones_plat_audio_open() == 48000); return bones_plat_now_ms() - t; }
static void sound_hangs(void) { double t = opened_in(1 << 30); CHECK(t > 900 && t < 3000); float x[960] = { 0 }; for (int i = 0; i < 20; i++) { t = bones_plat_now_ms(); CHECK(bones_plat_audio_queued() > 40000 && bones_plat_audio_open() == 48000); bones_plat_audio_push(x, N(x)); CHECK(bones_plat_now_ms() - t < 100); } }
static void sound_late(void) { opened_in(1800); CHECK(bones_plat_audio_queued() > 40000); int i = 0; while (bones_plat_audio_queued() > 40000) { CHECK(++i < 500); SDL_Delay(10); } float x[9600] = { 0 }; bones_plat_audio_push(x, N(x)); CHECK(bones_plat_audio_queued() > 0); for (i = 0; bones_plat_audio_queued(); i++) { CHECK(i < 300); SDL_Delay(10); } }
static void sound_healthy(void) { double t = opened_in(0); CHECK(t < 900 && bones_plat_audio_queued() == 0); float x[9600] = { 0 }; bones_plat_audio_push(x, N(x)); CHECK(bones_plat_audio_queued() > 0); }
// The start picture stays over a loading screen and over a picture that made pipelines, and goes with the first that is whole, or the eighth. A desktop has none.
uint32_t bones_plat_built(void), bones_plat_loading(uint32_t); void bones_plat_making(void);
static int covered(void) { return bones_plat_built() >> 1; }
static void start_picture(void) { phone(1); CHECK(covered()); for (int i = 0; i < 20; i++) { bones_plat_making(); bones_plat_loading(2); bones_plat_present(); CHECK(covered()); } bones_plat_making(); bones_plat_present(); CHECK(covered()); bones_plat_loading(0); bones_plat_present(); CHECK(!covered()); bones_plat_loading(2); bones_plat_present(); CHECK(!covered()); }
static void start_picture_ends(void) { phone(1); for (int i = 0; i < 7; i++) { bones_plat_making(); bones_plat_present(); CHECK(covered()); } bones_plat_making(); bones_plat_present(); CHECK(!covered()); }
static void start_picture_none(void) { phone(0); CHECK(!covered()); }
static void keyboard_at_once(void) { SDL_Window *w = phone(0); uint32_t q[4]; CHECK(SDL_TextInputActive(w)); CHECK(!bones_plat_edges(q, 4)); }
static int SDLCALL comes_back(void *at) { SDL_Delay(150); *(double *)at = bones_plat_now_ms(); SDL_SendAppEvent(SDL_EVENT_WILL_ENTER_FOREGROUND); SDL_SendAppEvent(SDL_EVENT_DID_ENTER_FOREGROUND); return 0; }
// Another app comes in front: the game hears of it and has one frame to save in, then it stands still, without sound, until it is back.
static void sent_away(void) { SDL_Window *w = phone(1); uint32_t q[384]; bones_plat_poll(q, N(q)); CHECK(bones_plat_audio_open() == 48000 && bones_plat_audio_open() == 48000); for (int i = 0; bones_plat_audio_queued() == 48000; i++) { CHECK(i < 200); SDL_Delay(10); } /* it opens beside the game */ SDL_Event lost = { .window = { .type = SDL_EVENT_WINDOW_FOCUS_LOST, .windowID = SDL_GetWindowID(w) } }; float quiet[4800] = { 0 };
  for (int round = 0; round < 2; round++) { SDL_PushEvent(&lost); SDL_SendAppEvent(SDL_EVENT_WILL_ENTER_BACKGROUND); SDL_SendAppEvent(SDL_EVENT_DID_ENTER_BACKGROUND);
    double t0 = bones_plat_now_ms(), back = 0; CHECK(heard(10, q, N(q)) == 1 && bones_plat_now_ms() - t0 < 100); bones_plat_present();
    bones_plat_audio_push(quiet, N(quiet)); uint32_t left = bones_plat_audio_queued(); SDL_Delay(60); CHECK(left && bones_plat_audio_queued() == left);
    SDL_Thread *t = SDL_CreateThread(comes_back, "back", &back); bones_plat_poll(q, N(q)); CHECK(back > 0 && bones_plat_now_ms() >= back); SDL_WaitThread(t, NULL); SDL_Delay(120); CHECK(bones_plat_audio_queued() < left); }
  // The player may end the game from there.
  SDL_PushEvent(&lost); SDL_SendAppEvent(SDL_EVENT_DID_ENTER_BACKGROUND); bones_plat_poll(q, N(q)); SDL_Event e = { .type = SDL_EVENT_QUIT }; SDL_PushEvent(&e); CHECK(heard(9, q, N(q)) == 1); }
#endif
static void odd_numbers(void) { bones_plat_rumble(0, 9.0f, NAN, 10); bones_plat_rumble(9, -1.0f, 1.0f, 10); }
#ifndef _WIN32
static int dial(const char *p) { struct sockaddr_un a = { .sun_family = AF_UNIX }; snprintf(a.sun_path, sizeof a.sun_path, "%s", p); int s = socket(AF_UNIX, SOCK_STREAM, 0); CHECK(!connect(s, (struct sockaddr *)&a, sizeof a)); return s; }
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec / 1e9; }
static void link_lines(void) { char p[64]; snprintf(p, sizeof p, "/tmp/bones-link-%d", getpid()); setenv("BONES_LINK", p, 1); setenv("BONES_LINK_TOKEN", "0123456789abcdef", 1); uint8_t o[64]; CHECK(bones_plat_link_recv(0, o, 64) == 0);
  int s = dial(p); write(s, "wrong\n", 6); CHECK(bones_plat_link_recv(20, o, 64) == 0); CHECK(read(s, o, 1) == 0); close(s);
  s = dial(p); write(s, "0123456789abcdef\n\nhello\nmore", 28); CHECK(bones_plat_link_recv(200, o, 64) == 5 && !memcmp(o, "hello", 5)); write(s, " here\n", 6); CHECK(bones_plat_link_recv(200, o, 64) == 9 && !memcmp(o, "more here", 9)); bones_plat_link_send(S("yes")); CHECK(read(s, o, 64) >= 3);
  // Somebody who dribbles bytes must not hold the game for longer than it agreed to wait.
  if (!fork()) { for (int i = 0; i < 200; i++) { if (write(s, "x", 1) != 1) break; usleep(10000); } _exit(0); } double t = now(); CHECK(bones_plat_link_recv(100, o, 64) == 0); CHECK(now() - t < 0.5); close(s); wait(NULL); while (bones_plat_link_recv(0, o, 64) > 0) {}
  // Nor somebody who asks and never reads.
  s = dial(p); write(s, "0123456789abcdef\ngo\n", 20); int32_t n; while ((n = bones_plat_link_recv(100, o, 64)) != 2) CHECK(n >= 0); t = now(); static uint8_t big[1 << 20]; memset(big, 'z', sizeof big); for (int i = 0; i < 8; i++) bones_plat_link_send(big, sizeof big); CHECK(now() - t < 8); close(s); unlink(p); }
#endif
static void no_adapter(void) { setenv("BONES_GPU", "none", 1); CHECK(bones_plat_open(S("test"), 64, 64, 1) != 0); no_gpu(); }
// Where nothing is drawn, that same machine runs the game.
static void not_drawn(void) { setenv("BONES_GPU", "none", 1); setenv("BONES_DRAW", "0", 1); CHECK(bones_plat_open(S("test"), 64, 64, 1) == 0); no_gpu(); }
#ifndef _WIN32
// Whoever starts a game learns from its status that it could not open: without a graphics card, and without a screen.
static void unopened(void) { for (int screen = 0; screen < 2; screen++) { pid_t p = fork(); int st = 0; if (!p) { setenv("BONES_GPU", "none", 1); setenv("BONES_HEADLESS", screen ? "1" : "0", 1); setenv("SDL_VIDEO_DRIVER", "nothing", 1); if (!bones_plat_open(S("test"), 64, 64, 0)) _exit(0); exit(0); }
  waitpid(p, &st, 0); CHECK(WIFEXITED(st) && WEXITSTATUS(st) == 69); } }
// Who closes the window while the game still loads ends it at once; other events wait for the game, and after its first picture it hears of the wish to leave itself.
static int left(int shown) { pid_t p = fork(); int st = 0; if (!p) { phone(0); if (shown) bones_plat_present(); SDL_Event k = { .key = { .type = SDL_EVENT_KEY_DOWN, .scancode = SDL_SCANCODE_A, .down = true } }, q = { .type = SDL_EVENT_QUIT }; uint32_t o[384];
    SDL_PushEvent(&k); SDL_Delay(60); bones_plat_making(); int heard = 0; for (uint32_t i = 0, n = bones_plat_poll(o, N(o)); i < n; i++) heard |= o[i * 6] == 1 && o[i * 6 + 1] == SDL_SCANCODE_A; if (!heard) _exit(3);
    SDL_PushEvent(&q); SDL_Delay(60); bones_plat_making(); for (uint32_t i = 0, n = bones_plat_poll(o, N(o)); i < n; i++) if (o[i * 6] == 9) _exit(4); _exit(5); }
  waitpid(p, &st, 0); return WIFEXITED(st) ? WEXITSTATUS(st) : -1; }
static void left_while_loading(void) { CHECK(left(0) == 0); CHECK(left(1) == 4); }
#endif
#ifdef _WIN32
// Whoever asks for Direct3D 12 gets a card that makes what the engine's shaders need, be it through Vulkan.
static void direct3d(void) { open_gpu(); static const char *ask[] = { "@group(0) @binding(0) var<storage, read_write> o: array<vec4f>; @compute @workgroup_size(1) fn main() { var d = vec4f(9.0); for (var i = 0u; i < arrayLength(&o); i++) { let c = u32(o[i].y); d[c] = min(d[c], o[i].w); } o[0] = d; }",
  "@group(0) @binding(0) var t: texture_storage_2d_array<rgba8unorm, write>; @compute @workgroup_size(1) fn main() { textureStore(t, vec2u(0u), textureNumLayers(t) - 1u, vec4f(1.0)); }" };
  for (size_t i = 0; i < N(ask); i++) CHECK(bones_gpu_compute_pipeline(bones_gpu_shader(S(ask[i])), NULL, 0, S("main")) && !errors()); bones_plat_present(); CHECK(!errors()); }
#endif
#ifdef __linux__
int bones_gpu_made(uint32_t);
// A driver that draws with the processor, as every machine with Mesa has one. Without it nothing is tried here.
static int by_processor(void) { static const char *at[] = { "/usr/share/vulkan/icd.d/lvp_icd.json", "/usr/share/vulkan/icd.d/lvp_icd.x86_64.json", "/usr/share/vulkan/icd.d/lvp_icd.aarch64.json" }; struct stat st;
  for (size_t i = 0; i < N(at); i++) if (!stat(at[i], &st)) { setenv("VK_DRIVER_FILES", at[i], 1); return 1; } fprintf(stderr, "skip: no lavapipe on this machine\n"); return 0; }
// Faults of pipelines that nothing uses are told with one of the next pictures, each once.
static void told_unused(uint32_t p, uint32_t n) { CHECK(p); uint32_t k = 0; for (int i = 0; i < 1000 && (k += errors()) < n; i++) { bones_plat_present(); SDL_Delay(10); } CHECK(k == n); bones_plat_present(); CHECK(!errors() && !bones_gpu_made(p)); }
// Where the processor draws the picture is plainer, compute shaders stay, and the first picture waits only for the pipelines it draws with: what another one can stand in for comes after it, one with each picture.
static void without_a_card(void) { if (!by_processor()) return; open_gpu(); uint32_t c[20]; CHECK(bones_gpu_caps(c, 20) == 20 && c[19] == 1 && c[15] == 0);
  uint32_t s = bones_gpu_shader(S(VF)), all = bones_gpu_render_pipeline(WORDS(s, s, 0, 0, 0, 0, 0, 0, 0, 0, F(0), 1, 0, 1, 5, 0, 15, 0), S("vs fs")), front = bones_gpu_render_pipeline(WORDS(s, s, 0, 0, 1, 0, 0, 0, 0, 0, F(0), 1, 0, 1, 5, 0, 15, 0, all), S("vs fs")), idle = bones_gpu_compute_pipeline(bones_gpu_shader(S(CS)), NULL, 0, S("main"));
  CHECK(all && front && idle && !errors() && !bones_gpu_made(all) && !bones_gpu_made(front) && !bones_gpu_made(idle)); uint32_t v = bones_gpu_view(WORDS(bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 17)), 2, 0, 1, 0, 1, 0, 0));
#define PAINT CHECK(bones_gpu_submit(WORDS(1, 1, v, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, front, 8, 3, 1, 0, 0, 12)) == 0 && !errors())
  PAINT; CHECK(bones_gpu_made(all) && !bones_gpu_made(front)); bones_plat_present(); CHECK(!bones_gpu_made(front)); for (int i = 0; i < 4; i++) { PAINT; bones_plat_present(); } CHECK(bones_gpu_made(front) && !errors()); CHECK(bones_gpu_pipeline_layout(idle, 0) && bones_gpu_made(idle) && !errors());
  // A thread of its own made that one. What is wrong with one is told where it is asked for, and one that nobody asked for may go at any time.
  uint32_t sh = bones_gpu_shader(S(CS)), none = bones_gpu_compute_pipeline(sh, NULL, 0, S("nobody")); CHECK(!errors() && !bones_gpu_pipeline_layout(none, 0) && errors()); for (int i = 0; i < 40; i++) { uint32_t p = bones_gpu_compute_pipeline(sh, NULL, 0, S("main")); CHECK(p); if (i % 2) bones_gpu_destroy(8, p); } bones_gpu_destroy(5, sh); CHECK(!errors());
  told_unused(bones_gpu_compute_pipeline(bones_gpu_shader(S(CS)), NULL, 0, S("nobody")), 1);
  // What stands in may be gone by then.
  uint32_t late = bones_gpu_render_pipeline(WORDS(s, s, 0, 0, 2, 0, 0, 0, 0, 0, F(0), 1, 0, 1, 5, 0, 15, 0, all), S("vs fs")); bones_gpu_destroy(8, all); front = late; PAINT; CHECK(bones_gpu_made(late)); }
static void in_full(void) { if (!by_processor()) return; open_gpu(); uint32_t c[20]; bones_gpu_caps(c, 20); CHECK(!c[19]); CHECK(bones_gpu_made(bones_gpu_compute_pipeline(bones_gpu_shader(S(CS)), NULL, 0, S("main")))); }
extern int bones_gpu_makers;
// As on a phone: threads make the drawing pipelines, too. Every third is wrong, and only what is drawn with waits.
static void on_threads(void) { if (!by_processor()) return; bones_gpu_makers = 4; open_gpu(); uint32_t s = bones_gpu_shader(S(VF)), p[60], v = bones_gpu_view(WORDS(bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 17)), 2, 0, 1, 0, 1, 0, 0));
  for (int i = 0; i < 60; i++) CHECK(p[i] = i % 3 == 2 ? bones_gpu_render_pipeline(WORDS(s, s, 0, 0, 0, 0, 0, 0, 0, 0, F(0), 1, 0, 1, 5, 0, 15, 0), S("vs nobody")) : bones_gpu_render_pipeline(WORDS(s, s, 0, 0, (uint32_t)i % 3, 0, 0, 0, 0, 0, F(0), 1, 0, 1, 5, 0, 15, 0), S("vs fs")));
  uint32_t front = p[58]; CHECK(!errors()); PAINT; CHECK(bones_gpu_made(front)); bones_gpu_destroy(8, p[57]); told_unused(p[59], 20); for (int i = 0; i < 57; i++) CHECK(bones_gpu_made(p[i]) == (i % 3 != 2)); }
#endif
static uint32_t red_of(uint32_t t, uint32_t b) { CHECK(!bones_gpu_submit(WORDS(18, t, 0, 0, 0, 0, b, 0, 256, 1, 4, 1, 1))); uint8_t o[256]; CHECK(bones_gpu_read_poll(bones_gpu_read(b, 0, 256), 1, o, 256) > 0); return o[0]; }
// What the simulator of iOS has: the engine hears that there is no `compute`, and what the card cannot do is refused.
static void small_card(void) { setenv("BONES_GPU", "small", 1); open_gpu(); uint32_t c[20]; bones_gpu_caps(c, 20); CHECK(c[3] == 4 && c[15]); /* 1: without compute */ CHECK(bones_gpu_buffer(32, 128) && !errors() && !bones_gpu_buffer(32, 128 | 256) && errors());
  // What the program counts itself is drawn all the same: no copy, then one, then none again; then with indices, the second of two draws.
  uint32_t b = bones_gpu_buffer(256, 4 | 8), t = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 3, 1 | 16)), v = t | 0x80000000u, n = bones_gpu_buffer(40, 8 | 256), ix = bones_gpu_buffer(12, 8 | 16), s = bones_gpu_shader(S("@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0); }\n@fragment fn fs() -> @location(0) vec4f { return vec4f(0.6, 0, 0, 1); }")), p = bones_gpu_render_pipeline(WORDS(s, s, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 3, 0, 15, 0), S("vs fs")); CHECK(b && t && n && ix && p && !errors());
#define COUNTED(...) CHECK(!bones_gpu_submit(WORDS(1, 1, v, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, p, __VA_ARGS__, 12)) && !errors())
  for (uint32_t k = 0; k < 3; k++) { bones_gpu_write_buffer(n, 0, (B)(uint32_t[]){ 3, k % 2, 0, 0 }, 16); COUNTED(10, n, 0); CHECK(red_of(t, b) == (k % 2 ? 153 : 0)); }
  bones_gpu_write_buffer(ix, 0, (B)(uint32_t[]){ 0, 1, 2 }, 12); bones_gpu_write_buffer(n, 20, (B)(uint32_t[]){ 3, 1, 0, 0, 0 }, 20); COUNTED(5, ix, 1, 0, 11, n, 20); CHECK(red_of(t, b) == 153);
  // A count past the end, in a buffer that has none, or one that the card would have to copy, is refused.
#define REFUSED(...) CHECK(bones_gpu_submit(WORDS(1, 1, v, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, p, __VA_ARGS__, 12)) && errors())
  REFUSED(10, n, 28); REFUSED(10, n, 2); REFUSED(10, n, 0xfffffffcu); REFUSED(10, b, 0); CHECK(bones_gpu_submit(WORDS(16, b, 0, n, 0, 16)) && errors());
  bones_gpu_destroy(1, n); CHECK(!errors()); uint32_t m = bones_gpu_buffer(16, 8 | 128); CHECK(m && !errors()); REFUSED(10, m, 0); bones_plat_present(); CHECK(!errors()); }
static void only_defaults(void) { setenv("BONES_GPU", "low", 1); open_gpu(); uint32_t c[12]; bones_gpu_caps(c, 12); CHECK(!c[1] && c[3] == 8 && !c[7] && !c[8] && c[10] == 16); bones_plat_present(); CHECK(!errors()); }
void bones_gpu_lose(void), bones_gpu_resize(uint32_t, uint32_t);
static void lost_device(void) { open_gpu(); uint32_t b = bones_gpu_buffer(16, 4 | 8), q[60], n; uint32_t t = bones_gpu_read(b, 0, 16); uint8_t o[16]; bones_plat_present(); bones_gpu_lose(); bones_gpu_write_buffer(b, 0, S("abcd")); bones_gpu_buffer(16, 8); CHECK(bones_gpu_submit(WORDS(20, b, 0, 0)) != 0); bones_plat_present(); { uint8_t e[4097]; e[bones_gpu_error(e, 4096)] = 0; CHECK(strstr((char *)e, "went away") && !strstr((char *)e, "Validation")); } bones_gpu_read_poll(t, 1, o, 16); bones_gpu_read(b, 0, 16); bones_gpu_resize(32, 32); bones_gpu_destroy(1, b); float f[65]; bones_gpu_timings(f, 65); CHECK(errors()); n = bones_plat_poll(q, 60); CHECK(n == 1 && q[0] == 9); }
static void used_after_destroy(void) { open_gpu(); uint32_t b = bones_gpu_buffer(16, 4 | 8 | 128), p = bones_gpu_compute_pipeline(bones_gpu_shader(S(CS)), NULL, 0, S("main")), g = bones_gpu_group(bones_gpu_pipeline_layout(p, 0), WORDS(0, 0, b, 0, 0)); uint32_t w[] = { 13, 0, 2, p, 3, 0, g, 0, 14, 1, 1, 1, 12 }; CHECK(!bones_gpu_submit(w, N(w))); bones_gpu_destroy(1, b); CHECK(!errors()); CHECK(bones_gpu_submit(w, N(w)) != 0 && errors());
  uint32_t t = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 17)), v = bones_gpu_view(WORDS(t, 2, 0, 1, 0, 1, 0, 0)); CHECK(v); bones_gpu_destroy(2, t); CHECK(!errors()); CHECK(bones_gpu_submit(WORDS(1, 1, v, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12)) != 0 && errors()); }
// A pipeline for four samples draws into a picture of four and into one of one: there its second version, with what stands in the part `single`, made at once or before the first.
uint32_t bones_gpu_single(uint32_t);
static void memory(void) { const uint32_t was = bones_plat_memory(0), all = bones_plat_memory(1); CHECK(was > 0 && all > was); CHECK(!bones_plat_memory(2) && !bones_plat_memory(UINT32_MAX));
  const size_t n = 64 << 20; uint8_t *p = malloc(n); CHECK(p != NULL); memset(p, 1, n); const uint32_t more = bones_plat_memory(0); CHECK(p[n - 1] == 1 && more >= was + 56 && more < was + 200); free(p); }
static void card(void) { uint8_t o[256]; CHECK(!bones_gpu_card(o, sizeof o)); open_gpu(); const uint32_t n = bones_gpu_card(o, sizeof o); CHECK(n && n < sizeof o); uint8_t s[4] = { 0, 0, 0, 7 }; CHECK(bones_gpu_card(s, 3) == 3 && !memcmp(s, o, 3) && s[3] == 7); CHECK(!bones_gpu_card(NULL, 0)); CHECK(!errors()); }
static void one_sample(void) { open_gpu(); uint32_t b = bones_gpu_buffer(256, 4 | 8), many = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 4, 3, 16)), one = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 3, 1 | 4 | 16)), up = 0x80000000u; CHECK(b && many && one && !errors());
  for (int early = 0; early < 2; early++) { CHECK(bones_gpu_single(early)); uint32_t s = bones_gpu_shader(S("@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0); }\n@fragment fn fs() -> @location(0) vec4f { var r = 0.2;\n//#single\n  r = 0.6;\n//#end\n  return vec4f(r, 0, 0, 1); }")), p = bones_gpu_render_pipeline(WORDS(s, s, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 1 | 2, 1, 3, 0, 15, 0), S("vs fs")); CHECK(p && !errors());
    for (int round = 0; round < 2; round++) { CHECK(!bones_gpu_submit(WORDS(1, 1, many | up, one | up, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, p, 8, 3, 1, 0, 0, 12))); CHECK(red_of(one, b) == 51); CHECK(!bones_gpu_submit(WORDS(1, 1, one | up, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, p, 8, 3, 1, 0, 0, 12))); CHECK(red_of(one, b) == 153); }
    CHECK(!errors()); bones_gpu_destroy(8, p); bones_gpu_destroy(5, s); CHECK(!errors()); } CHECK(bones_gpu_single(0)); }
#ifdef __GLIBC__
// Handlers as old as the driver's must not run: see `leave` in gpu.c.
static void too_late(void) { _exit(1); }
static void leaving(void) { atexit(too_late); open_gpu(); exit(0); }
#endif
uint64_t bones_gpu_busy(const uint64_t *, uint64_t);
// Passes that overlap, lie inside another or leave a gap; slot 5 is from an older frame.
// Without BONES_TIMES=1 the buffer holds 64 slots, and not a word after them may be read.
// How many beats a picture stands: none is held at 60 to 100 Hz, nor when nobody asks or no screen is known; and what a caller may get wrong.
uint32_t bones_plat_stands(float ms, float beat); float bones_plat_pace(float ms); uint32_t bones_plat_guard(uint32_t n, double now, float beat);
static void pace(void) { static const struct { float hz; uint32_t n; } at[] = { { 60, 1 }, { 59.94f, 1 }, { 75, 1 }, { 90, 1 }, { 100, 1 }, { 119.88f, 2 }, { 120, 2 }, { 144, 2 }, { 165, 2 }, { 240, 4 } };
  for (size_t i = 0; i < N(at); i++) { CHECK(bones_plat_stands(17.4f, 1000 / at[i].hz) == at[i].n); CHECK(bones_plat_stands(0, 1000 / at[i].hz) == 1); }
  static const float odd[] = { NAN, INFINITY, -INFINITY, -1, 0, 1e30f, 1e-30f }; for (size_t i = 0; i < N(odd); i++) { CHECK(bones_plat_stands(odd[i], 8.333f) == 1); CHECK(bones_plat_stands(17.4f, odd[i]) == 1); }
  // On a screen of 120 Hz two beats take 16.7 ms and stay. One that only gets 60 would show each for 33: soon every picture is shown once, tried again ever more rarely.
  double t = 1000; for (int i = 0; i < 600; i++) { CHECK(bones_plat_guard(2, t, 8.333f) == 2); t += 16.667; }
  int twice = 0; double from = t; while (t < from + 200000) { uint32_t n = bones_plat_guard(2, t, 8.333f); twice += n > 1; t += 16.667 * n; } CHECK(twice > 20 && twice < 100);
  open_gpu(); CHECK(bones_plat_pace(17.4f) == 0); bones_plat_present(); CHECK(!errors()); }
static void frame_time(void) { double was = bones_plat_now_ms(), began = bones_plat_frame_ms(); CHECK(began >= was && began <= bones_plat_now_ms()); uint64_t *t = calloc(64 * 32, sizeof *t); static const uint64_t at[][2] = { { 300, 500 }, { 100, 200 }, { 150, 250 }, { 320, 400 }, { 10, 90 }, { 600, 600 } };
  for (size_t i = 0; i < N(at); i++) { t[i * 32] = at[i][0]; t[i * 32 + 1] = at[i][1]; } CHECK(bones_gpu_busy(t, 0x2f) == 350); CHECK(bones_gpu_busy(t, 0) == 0); CHECK(bones_gpu_busy(t, 1ull << 63) == 0); free(t); }
static void timers(void) { open_gpu(); uint32_t b = bones_gpu_buffer(1 << 20, 4 | 8 | 128), p = bones_gpu_compute_pipeline(bones_gpu_shader(S("@group(0) @binding(0) var<storage, read_write> b: array<u32>; @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) i: vec3u) { var x = b[i.x]; for (var k = 0u; k < 900u; k++) { x = x * 31u + k; } b[i.x] = x; }")), NULL, 0, S("main")), g = bones_gpu_group(bones_gpu_pipeline_layout(p, 0), WORDS(0, 0, b, 0, 0)); float f[65] = { 0 };
  for (int i = 0; i < 40; i++) { CHECK(!bones_gpu_submit(WORDS(13, 32, 2, p, 3, 0, g, 0, 14, 4000, 1, 1, 12))); bones_plat_present(); } if (bones_gpu_timings(f, 65)) CHECK(f[31] > 0 && f[31] < 1000 && f[0] == 0 && f[64] > f[31] * 0.999f && f[64] < f[31] * 1.001f); CHECK(!errors()); }

// Rays: with a library or a GPU that has none, everything about them is refused and nothing else is.
// A marked picture is noticed when it is read as a texture, by a view, a group or a copy, and not while it is only drawn into or no longer marked.
void bones_gpu_heed(uint32_t, uint32_t); static uint32_t seen_read(void) { uint32_t c[19] = { 0 }; bones_gpu_caps(c, 19); CHECK(!errors()); return c[18]; }
static void heeded(void) { const char *how = getenv("BONES_HEED"); CHECK(how); open_gpu(); uint32_t t = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 0x17)), o = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 0x17)), b = bones_gpu_buffer(4096, 4 | 8), l = bones_gpu_layout(WORDS(0, 2, 3, 0, 2, 0)), top = 0x80000000u;
  bones_gpu_heed(t, 1); CHECK(bones_gpu_group(l, WORDS(0, 2, o | top, 0, 0)) && bones_gpu_view(WORDS(o, 2, 0, 1, 0, 1, 0, 0))); CHECK(bones_gpu_submit(WORDS(1, 1, t | top, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12)) == 0); CHECK(!seen_read()); bones_gpu_heed(t, 0); CHECK(bones_gpu_group(l, WORDS(0, 2, t | top, 0, 0))); CHECK(!seen_read()); bones_gpu_heed(t, 1);
  if (*how == 'g') CHECK(bones_gpu_group(l, WORDS(0, 2, t | top, 0, 0))); if (*how == 'v') CHECK(bones_gpu_view(WORDS(t, 2, 0, 1, 0, 1, 0, 0))); if (*how == 'c') CHECK(bones_gpu_submit(WORDS(19, t, 0, 0, 0, 0, o, 0, 0, 0, 0, 4, 4, 1)) == 0); if (*how == 'b') CHECK(bones_gpu_submit(WORDS(18, t, 0, 0, 0, 0, b, 0, 256, 4, 4, 4, 1)) == 0); if (*how == 's') bones_gpu_heed(0, 1);
  CHECK(seen_read()); bones_gpu_heed(77777, 1); bones_gpu_destroy(2, t); bones_gpu_heed(t, 1); errors(); }
static void ray_calls(void) { open_gpu(); uint32_t c[13] = { 0 }; bones_gpu_caps(c, 13); uint32_t v = bones_gpu_buffer(96, 8 | 16), x = bones_gpu_buffer(12, 8 | 32); CHECK(v && x && !errors());
  uint32_t mesh = bones_gpu_texture(WORDS(4, 3, 3, 0, 0, 0, 0, 0)), top = bones_gpu_texture(WORDS(5, 2, 0, 0, 0, 0, 0, 0)); if (!c[12]) { CHECK(!mesh && !top && errors()); CHECK(bones_gpu_submit(WORDS(21, 0, 0, 0, 0)) != 0 && errors()); return; } CHECK(mesh && top && !errors());
  const float tri[24] = { -1, -1, 0, 0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 0, 0, 0, 1 }; bones_gpu_write_buffer(v, 0, (const uint8_t *)tri, sizeof tri); const uint32_t ix[3] = { 0, 1, 2 }; bones_gpu_write_buffer(x, 0, (const uint8_t *)ix, 12);
  uint32_t ok[] = { 21, 1, 1, mesh, v, 32, 0, x, 0, top, 1, mesh, 7, 255, F(1), 0, 0, 0, 0, F(1), 0, 0, 0, 0, F(1), 0 }; CHECK(bones_gpu_submit(ok, N(ok)) == 0 && !errors());
  for (size_t k = 1; k < N(ok); k++) { uint32_t *cut = tight(ok, k); CHECK(bones_gpu_submit(cut, k) != 0 && errors()); free(cut); }
  const size_t at[] = { 3, 4, 5, 6, 7, 8, 9, 10, 11 }; for (size_t k = 0; k < N(at); k++) { uint32_t *c2 = tight(ok, N(ok)); c2[at[k]] = 0x7ffffffcu; CHECK(bones_gpu_submit(c2, N(ok)) != 0 && errors()); free(c2); }
  CHECK(!bones_gpu_texture(WORDS(4, 0xffffffff, 0xffffffff, 0, 0, 0, 0, 0)) && errors()); CHECK(!bones_gpu_texture(WORDS(5, 0xffffffff, 0, 0, 0, 0, 0, 0)) && errors());
  bones_gpu_destroy(9, mesh); bones_gpu_destroy(9, mesh); errors(); CHECK(bones_gpu_submit(ok, N(ok)) != 0 && errors()); bones_gpu_destroy(10, top); bones_gpu_destroy(1, v); bones_gpu_destroy(1, x); errors(); }
// Pads without a pad: SDL's virtual devices, with the numbers of real ones. They come, are pressed, felt and lit, go, and find their places again.
int32_t bones_plat_gamepad(uint32_t, float *, size_t), bones_plat_pad_info(uint32_t, uint32_t *, size_t, uint8_t *, size_t); uint32_t bones_plat_pad_raw(uint32_t, float *, size_t), bones_plat_pad_motion(uint32_t, float *, size_t); void bones_plat_pad_map(uint32_t, const float *, size_t), bones_plat_pad_rumble(uint32_t, const float *, size_t, uint32_t), bones_plat_pad_light(uint32_t, uint32_t, uint32_t), bones_plat_gamepad_set(uint32_t, const float *, size_t);
static struct { int lo, hi, lt, rt, rgb, player; } felt;
static bool SDLCALL feel(void *u, Uint16 a, Uint16 b) { (void)u; felt.lo = a; felt.hi = b; return true; } static bool SDLCALL feel_triggers(void *u, Uint16 a, Uint16 b) { (void)u; felt.lt = a; felt.rt = b; return true; }
static bool SDLCALL lit(void *u, Uint8 r, Uint8 g, Uint8 b) { (void)u; felt.rgb = r << 16 | g << 8 | b; return true; } static void SDLCALL player(void *u, int i) { (void)u; felt.player = i; } static bool SDLCALL sense(void *u, bool on) { (void)u; (void)on; return true; }
static SDL_JoystickID plug(Uint16 vendor, Uint16 product, const char *name, int pad) { SDL_VirtualJoystickTouchpadDesc t = { .nfingers = 1 }; SDL_VirtualJoystickSensorDesc s[] = { { SDL_SENSOR_GYRO, 250 }, { SDL_SENSOR_ACCEL, 250 } }; SDL_VirtualJoystickDesc d; SDL_INIT_INTERFACE(&d); d.vendor_id = vendor; d.product_id = product; d.name = name;
  d.type = pad ? SDL_JOYSTICK_TYPE_GAMEPAD : SDL_JOYSTICK_TYPE_WHEEL; d.naxes = pad ? 6 : 4; d.nbuttons = pad ? 15 : 12; d.nhats = !pad; if (pad) { d.ntouchpads = 1; d.touchpads = &t; d.nsensors = 2; d.sensors = s; } d.Rumble = feel; d.RumbleTriggers = feel_triggers; d.SetLED = lit; d.SetPlayerIndex = player; d.SetSensorsEnabled = sense; return SDL_AttachVirtualJoystick(&d); }
static uint32_t words_[1536]; static void turn(void) { SDL_UpdateJoysticks(); bones_plat_poll(words_, N(words_)); }
static void who(char *o) { float v[21]; for (uint32_t i = 0; i < 8; i++) o[i] = bones_plat_gamepad(i, v, 21) ? '1' : '0'; o[8] = 0; }
static void pads(void) { setenv("BONES_PADS", "1", 1); setenv("SDL_VIDEO_DRIVER", "dummy", 1); setenv("BONES_GPU", "none", 1); SDL_SetHint(SDL_HINT_JOYSTICK_ALLOW_BACKGROUND_EVENTS, "1"); SDL_SetHint(SDL_HINT_JOYSTICK_HIDAPI, "0"); setenv("SDL_JOYSTICK_DISABLE_UDEV", "1", 1); bones_plat_open(S("test"), 64, 64, 0); turn(); char w[9]; who(w); if (strcmp(w, "00000000")) { printf("     (a real pad is plugged in: not run)\n"); return; }
  static const struct { Uint16 vendor, product; const char *name; uint32_t type; } kinds[] = { { 0x045e, 0x0b13, "Pad X", SDL_GAMEPAD_TYPE_XBOXONE }, { 0x054c, 0x0ce6, "Pad P", SDL_GAMEPAD_TYPE_PS5 }, { 0x054c, 0x09cc, "Pad P4", SDL_GAMEPAD_TYPE_PS4 }, { 0x057e, 0x2009, "Pad N", SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_PRO }, { 0x28de, 0x1205, "Pad D", SDL_GAMEPAD_TYPE_STANDARD } };
  float v[21], r[96]; uint32_t o[9]; uint8_t name[64]; SDL_JoystickID id[8] = { 0 };
  for (size_t i = 0; i < N(kinds); i++) { id[i] = plug(kinds[i].vendor, kinds[i].product, kinds[i].name, 1); CHECK(id[i]); turn(); int n = bones_plat_pad_info((uint32_t)i, o, 9, name, sizeof name); CHECK(n > 0); if (o[0] != kinds[i].type && i < 4) fprintf(stderr, "%s: type %u\n", kinds[i].name, o[0]); CHECK(o[0] == kinds[i].type || i == 4); CHECK(o[1] == kinds[i].vendor && o[2] == kinds[i].product && (o[3] & 247) == 247 && o[6] == 6 && o[7] == 15 && o[8] == i + 1); }
  // Press and tilt each: the button stands at its place, whatever is written on it.
  for (uint32_t i = 0; i < N(kinds); i++) { SDL_Joystick *j = SDL_GetJoystickFromID(id[i]); CHECK(j); SDL_SetJoystickVirtualButton(j, (int)i, true); SDL_SetJoystickVirtualAxis(j, 0, 32767); SDL_SetJoystickVirtualAxis(j, 1, -32768); SDL_SetJoystickVirtualAxis(j, 5, 32767); turn(); CHECK(bones_plat_gamepad(i, v, 21) == 1 && v[0] == 1 && v[1] == -1 && v[5] == 1 && v[4] == 0); for (uint32_t b = 0; b < 15; b++) CHECK(v[6 + b] == (b == i)); CHECK(bones_plat_pad_raw(i, r, N(r)) == (21 | 6 << 8) && r[6 + i] == 1); }
  // Felt and lit; still when the window loses the focus.
  bones_plat_pad_rumble(1, (const float[]){ 1, 0.5f, 0.25f, 7 }, 4, 1000); CHECK(felt.lo == 65535 && felt.hi == 32767 && felt.lt == 16383 && felt.rt == 65535); bones_plat_rumble(1, 0.5f, 0, 500); CHECK(felt.lo == 32767 && !felt.hi); SDL_Event e = { .type = SDL_EVENT_WINDOW_FOCUS_LOST }; SDL_PushEvent(&e); turn(); CHECK(!felt.lo && !felt.lt && !felt.rt); bones_plat_pad_light(1, 0x102030, 6); CHECK(felt.rgb == 0x102030 && felt.player == 6);
  // Motion: nothing before somebody asks, then the mean of what came since the last frame.
  float m[9]; SDL_Joystick *j = SDL_GetJoystickFromID(id[1]); CHECK(bones_plat_pad_motion(1, m, 9) == 112 && m[0] == 0); for (int k = 0; k < 3; k++) SDL_SendJoystickVirtualSensorData(j, SDL_SENSOR_GYRO, 0, (const float[]){ (float)k, 1, 0 }, 3); SDL_SendJoystickVirtualSensorData(j, SDL_SENSOR_ACCEL, 0, (const float[]){ 0, 9.8f, 0 }, 3); SDL_SetJoystickVirtualTouchpad(j, 0, 0, true, 0.25f, 0.75f, 1); turn(); bones_plat_pad_motion(1, m, 9); CHECK(fabsf(m[0] - 1) < 1e-5f && m[1] == 1 && m[4] == 9.8f && m[6] == 1 && m[7] == 0.25f && m[8] == 0.75f); for (int k = 0; k < 20; k++) turn(); bones_plat_pad_motion(1, m, 9); CHECK(m[0] == 0 && m[1] == 0);
  // Gone, and back in the same place, under a new number; a stranger takes a place nobody had.
  uint32_t was; bones_plat_pad_info(1, o, 9, name, 64); was = o[8]; SDL_DetachVirtualJoystick(id[1]); turn(); who(w); CHECK(!strcmp(w, "10111000") && bones_plat_pad_info(1, o, 9, name, 64) == -1 && !bones_plat_pad_raw(1, r, 96) && !bones_plat_pad_motion(1, m, 9)); bones_plat_pad_rumble(1, m, 4, 9); bones_plat_pad_light(1, 0, 0);
  id[5] = plug(0x1234, 0x0001, "Wheel", 0); turn(); who(w); CHECK(!strcmp(w, "10111100")); id[1] = plug(0x054c, 0x0ce6, "Pad P", 1); turn(); who(w); CHECK(!strcmp(w, "11111100") && bones_plat_pad_info(1, o, 9, name, 64) == 5 && o[8] > was);
  // The wheel is nobody's gamepad: a pedal that rests at -1 pushes nothing, and a map makes one of it, hat and all.
  j = SDL_GetJoystickFromID(id[5]); CHECK(bones_plat_pad_info(5, o, 9, name, 3) == 3 && !(o[3] & 128) && o[6] == 4 && o[7] == 16); SDL_SetJoystickVirtualAxis(j, 1, -32768); SDL_SetJoystickVirtualButton(j, 2, true); SDL_SetJoystickVirtualHat(j, 0, SDL_HAT_LEFTUP); turn(); CHECK(bones_plat_gamepad(5, v, 21) == 1 && v[1] == -1 && v[8] == 1);
  float map[63]; for (int k = 0; k < 21; k++) { map[k * 3] = -1; map[k * 3 + 1] = 0; map[k * 3 + 2] = 1; } map[15] = 1; map[16] = 1; map[17] = -1; map[18] = 6; map[51] = 16; map[57] = 18; map[60] = NAN; map[0] = 1999; bones_plat_pad_map(5, map, 63); bones_plat_gamepad(5, v, 21); CHECK(v[5] == 1 && v[6] == 1 && v[17] == 1 && v[19] == 1 && !v[18] && !v[20] && !v[0] && !v[8]); bones_plat_pad_map(5, map, 0); bones_plat_gamepad(5, v, 21); CHECK(v[8] == 1);
  // Whatever a file calls a map: every number stays in its range.
  static const float odd[] = { NAN, INFINITY, -INFINITY, 1e30f, -1e30f, 0, 1, -1, 1000, 1999, 2000, 0.0001f, 3.2857f }; uint32_t luck = 7; for (int t = 0; t < 20000; t++) { for (int k = 0; k < 63; k++) { luck = luck * 1664525u + 1013904223u; uint32_t c = luck >> 8; map[k] = c & 1 ? odd[(c >> 1) % N(odd)] : (float)((c >> 1) % 400) / 10 - 5; } bones_plat_pad_map(5, map, 63); CHECK(bones_plat_gamepad(5, v, 21) == 1); for (int k = 0; k < 21; k++) CHECK(v[k] <= 1 && v[k] >= (k < 4 ? -1 : 0)); } bones_plat_pad_map(5, map, 0);
  // Eight at most, and nothing beyond; all gone, the next one is the first. A script plays a place that is empty.
  for (int k = 6; k < 8; k++) id[k] = plug(0x1234, (Uint16)k, "More", 1); SDL_JoystickID ninth = plug(0x1234, 99, "Ninth", 1); turn(); who(w); CHECK(!strcmp(w, "11111111") && !bones_plat_gamepad(8, v, 21) && !bones_plat_gamepad(~0u, v, 21) && !bones_plat_gamepad(0, v, 20) && bones_plat_pad_info(8, o, 9, name, 64) == -1 && bones_plat_pad_info(0, o, 8, name, 64) == -1); SDL_DetachVirtualJoystick(ninth); for (int k = 0; k < 8; k++) SDL_DetachVirtualJoystick(id[k]); turn(); who(w); CHECK(!strcmp(w, "00000000"));
  plug(0x4321, 1, "Late", 1); turn(); who(w); CHECK(!strcmp(w, "10000000")); v[0] = 0.5f; bones_plat_gamepad_set(7, v, 21); bones_plat_gamepad_set(8, v, 21); who(w); CHECK(!strcmp(w, "10000001")); turn(); who(w); CHECK(!strcmp(w, "10000000")); }
// A film of one picture, made here, so that every system draws the same: red, green, blue and grey in its four corners. It goes onto the card as film.c puts it there, and is read back.
typedef struct { int form, colours, full, turn, w, h; } Look; static const Look LOOKS[] = { { FILM_NV12, FILM_709, 0, 0, 64, 32 }, { FILM_NV12, FILM_601, 1, 1, 64, 32 }, { FILM_I420, FILM_2020, 0, 2, 63, 31 }, { FILM_P010, FILM_709, 0, 3, 62, 30 }, { FILM_BGRA, 0, 0, 0, 64, 32 }, { FILM_RGBA, 0, 0, 1, 64, 32 } };
static const uint8_t RGB[4][3] = { { 200, 30, 40 }, { 20, 180, 60 }, { 30, 50, 210 }, { 128, 128, 128 } }; // above left and right, below left and right
static struct { Film *f; const Look *is; int given; } made;
static void *made_open(Film *f, const char *file, int mute, FilmFacts *o) { const char *n = strstr(file, "look"); CHECK(n); made.f = f; made.is = &LOOKS[n[4] - '0']; made.given = 0; o->w = made.is->w; o->h = made.is->h; o->turn = made.is->turn; o->length = 1; return &made; }
static int made_picture(void *d) {
  static uint8_t p[4][512 * 40]; const Look *l = made.is; if (made.given++) return FILM_END; const int rgb = l->form >= FILM_BGRA, deep = l->form == FILM_P010, w = l->w, h = l->h; memset(p, 90, sizeof p); // the rim right of each line must not show
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { const uint8_t *c = RGB[(y >= h / 2 / 2 * 2) * 2 + (x >= w / 2 / 2 * 2)]; if (rgb) { uint8_t *o = p[0] + y * 512 + x * 4; for (int i = 0; i < 3; i++) o[l->form == FILM_BGRA ? 2 - i : i] = c[i]; o[3] = 255; continue; }
    const double r = l->colours == FILM_601 ? .299 : l->colours == FILM_709 ? .2126 : .2627, b = l->colours == FILM_601 ? .114 : l->colours == FILM_709 ? .0722 : .0593, Y = c[0] * r + c[1] * (1 - r - b) + c[2] * b, U = (c[2] - Y) / (2 - 2 * b), V = (c[0] - Y) / (2 - 2 * r);
    const int v[3] = { (int)lround(l->full ? Y : 16 + Y * 219 / 255), (int)lround(128 + (l->full ? U : U * 224 / 255)), (int)lround(128 + (l->full ? V : V * 224 / 255)) };
    if (deep) { p[0][y * 512 + x * 2] = 0; p[0][y * 512 + x * 2 + 1] = (uint8_t)v[0]; } else p[0][y * 512 + x] = (uint8_t)v[0]; if (x & 1 || y & 1) continue;
    for (int i = 1; i < 3; i++) if (l->form == FILM_I420) p[i][y / 2 * 256 + x / 2] = (uint8_t)v[i]; else if (deep) { p[1][y / 2 * 512 + (x + i - 1) * 2] = 0; p[1][y / 2 * 512 + (x + i - 1) * 2 + 1] = (uint8_t)v[i]; } else p[1][y / 2 * 512 + x + i - 1] = (uint8_t)v[i]; }
  const int half = l->form == FILM_I420 ? 256 : 512; film_picture(made.f, &(FilmPicture){ .w = w, .h = h, .form = l->form, .colours = l->colours, .full = l->full, .plane = { p[0], p[1], p[2] }, .pitch = { 512, half, half } }); return FILM_MORE; }
static int made_sound(void *d) { return FILM_END; } static int made_jump(void *d, double at) { made.given = 0; return 1; } static void made_close(void *d) { }
static const FilmWay made_way = { "made", made_open, made_picture, made_sound, made_jump, made_close }; const FilmWay *const ways[] = { &made_way, NULL };
static void film_drawn(void) { open_gpu();
  for (size_t i = 0; i < N(LOOKS); i++) {
    char name[] = "look0"; name[4] += (char)i; const uint32_t id = bones_gpu_video_open(S(name), 8); float f[6]; CHECK(id && bones_gpu_video_facts(id, f, 6) == 1); const uint32_t w = (uint32_t)f[0], h = (uint32_t)f[1]; const Look *l = &LOOKS[i]; CHECK(w == (uint32_t)(l->turn & 1 ? l->h : l->w) && h == (uint32_t)(l->turn & 1 ? l->w : l->h));
    const uint32_t t = bones_gpu_texture(WORDS(2, w, h, 1, 1, 1, 3, 1 | 4 | 16)), b = bones_gpu_buffer(256 * 64, 4 | 8); CHECK(bones_gpu_video_show(id, t, 0) == 1); CHECK(!errors());
    static uint8_t o[256 * 64]; CHECK(!bones_gpu_submit(WORDS(18, t, 0, 0, 0, 0, b, 0, 256, h, w, h, 1))); CHECK(bones_gpu_read_poll(bones_gpu_read(b, 0, 256 * h), 1, o, 256 * h) == 1);
    // Which corner of the stored picture stands in each corner of the upright one, after so many quarters clockwise.
    static const int TURNED[4][4] = { { 0, 1, 2, 3 }, { 2, 0, 3, 1 }, { 3, 2, 1, 0 }, { 1, 3, 0, 2 } };
    for (uint32_t q = 0; q < 4; q++) for (int far = 0; far < 2; far++) { // in the middle of each corner, and at its outermost pixel
      const uint32_t x = far ? (q & 1 ? w - 1 : 0) : w / 4 + (q & 1) * (w / 2), y = far ? (q & 2 ? h - 1 : 0) : h / 4 + (q >> 1) * (h / 2); const uint8_t *is = o + y * 256 + x * 4, *want = RGB[TURNED[l->turn][q]];
      for (int c = 0; c < 3; c++) if (abs(is[c] - want[c]) > 3) { fprintf(stderr, "film %zu, corner %u: %d %d %d, not %d %d %d\n", i, q, is[0], is[1], is[2], want[0], want[1], want[2]); exit(1); } CHECK(is[3] == 255); }
    bones_gpu_video_do(id, 0, 0, 0, 0); bones_gpu_destroy(2, t); bones_gpu_destroy(1, b); CHECK(!errors()); } }
static const struct { const char *name; void (*run)(void); const char *env; } CASES[] = {
#ifdef __GLIBC__
  { "leaving", leaving },
#endif
#ifndef _WIN32 // These need fork, links between files, a Unix socket, or functions of SDL that its DLL keeps to itself.
  { "fingers", fingers }, { "trackpad", trackpad }, { "keyboard_waits", keyboard_waits }, { "keyboard_at_once", keyboard_at_once }, { "start_picture", start_picture }, { "start_picture_ends", start_picture_ends }, { "start_picture_none", start_picture_none }, { "sent_away", sent_away }, { "sound_hangs", sound_hangs }, { "sound_late", sound_late }, { "sound_healthy", sound_healthy }, { "files", files }, { "released", released }, { "unopened", unopened }, { "link_lines", link_lines }, { "left_while_loading", left_while_loading },
#endif
#ifdef _WIN32
  { "direct3d", direct3d, "BONES_BACKEND=dx12" },
#endif
#ifdef __linux__
  { "without_a_card", without_a_card }, { "in_full", in_full, "BONES_GPU=card" }, { "on_threads", on_threads, "BONES_GPU=card" },
#endif
  { "card", card }, { "memory", memory }, { "film_drawn", film_drawn }, { "pads", pads, "BONES_HEADLESS=0" }, { "pads_no_window", pads, "BONES_HEADLESS=1" }, { "pace", pace }, { "frame_time", frame_time }, { "one_sample", one_sample }, { "bad_descriptors", bad_descriptors }, { "heeded_group", heeded, "BONES_HEED=g" }, { "heeded_view", heeded, "BONES_HEED=v" }, { "heeded_copy", heeded, "BONES_HEED=c" }, { "heeded_read", heeded, "BONES_HEED=b" }, { "heeded_shader", heeded, "BONES_HEED=s" }, { "ray_calls", ray_calls }, { "bad_layouts", bad_layouts }, { "bad_pipelines", bad_pipelines }, { "bad_streams", bad_streams }, { "handles", handles }, { "many_handles", many_handles }, { "shader_messages", shader_messages }, { "reads", reads }, { "later_parts", later_parts }, { "later_parts_lazy", later_parts, "BONES_LAZY=1" }, { "shown_shaders", shown_shaders, "BONES_SHADERS=build/host_shaders.txt" }, { "small_outputs", small_outputs }, { "size_zero", odd_sizes, "BONES_SIZE=0x0" }, { "size_one", odd_sizes, "BONES_SIZE=1x1" }, { "size_huge", odd_sizes, "BONES_SIZE=99999x3" }, { "size_overflow", odd_sizes, "BONES_SIZE=4294967297x7" }, { "size_words", odd_sizes, "BONES_SIZE=big" }, { "no_gpu", no_gpu }, { "resizing", resizing }, { "no_adapter", no_adapter }, { "not_drawn", not_drawn }, { "only_defaults", only_defaults }, { "small_card", small_card }, { "lost_device", lost_device }, { "used_after_destroy", used_after_destroy }, { "timers", timers }, { "timers_lazy", timers, "BONES_LAZY=1" }, { "odd_numbers", odd_numbers } };
int main(int argc, char **argv) { if (argc > 2 && !strcmp(argv[1], "--run")) { for (size_t i = 0; i < N(CASES); i++) if (!strcmp(argv[2], CASES[i].name)) { alarm(60); if (CASES[i].env) putenv((char *)CASES[i].env); CASES[i].run(); fflush(NULL); _exit(0); } return 2; }
  int bad = 0, st; pid_t p[N(CASES)] = { 0 }, q; size_t next = 0, busy = 0; // eight at a time
  while (next < N(CASES) || busy) { while (next < N(CASES) && busy < 8) { size_t i = next++; if (argc > 1 && strcmp(argv[1], CASES[i].name)) continue; char *a[] = { argv[0], "--run", (char *)CASES[i].name, NULL }; if (posix_spawn(&p[i], argv[0], NULL, NULL, a, environ)) return 2; busy++; }
    if (busy && (q = wait(&st)) > 0) { busy--; int ok = WIFEXITED(st) && !WEXITSTATUS(st); bad += !ok; for (size_t i = 0; i < N(CASES); i++) if (p[i] == q) printf("%s %s\n", ok ? "ok  " : "FAIL", CASES[i].name); fflush(stdout); } }
  return bad != 0; }
