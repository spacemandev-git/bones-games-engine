// Drives the host ABI the way no caller should: wrong lengths, wrong ids, wrong sizes. Run it with tools/test-host.sh,
// which builds it with the address and undefined-behaviour sanitizers. Each case runs in a process of its own.
#include <SDL3/SDL.h>
#include <math.h>
#include <spawn.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/un.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>
extern char **environ;
typedef const uint8_t *B;
int32_t bones_plat_open(B, size_t, uint32_t, uint32_t, uint32_t); void bones_plat_present(void); void bones_plat_size(uint32_t *, size_t); uint32_t bones_plat_poll(uint32_t *, size_t);
uint32_t bones_plat_file_open(B, size_t), bones_plat_file_start(B, size_t); int32_t bones_plat_file_size(uint32_t); uint32_t bones_plat_file_read(uint32_t, uint8_t *, size_t); double bones_plat_file_time(B, size_t); int32_t bones_plat_file_write(B, size_t, B, size_t); void bones_plat_file_put(B, size_t, B, size_t), bones_plat_file_fence(B, size_t, uint32_t); int32_t bones_plat_dir_list(B, size_t, uint8_t *, size_t), bones_plat_dropped(uint8_t *, size_t);
int32_t bones_plat_store_set(B, size_t, B, size_t), bones_plat_store_get(B, size_t, uint8_t *, size_t); int32_t bones_plat_link_recv(uint32_t, uint8_t *, size_t); void bones_plat_link_send(B, size_t); void bones_plat_rumble(uint32_t, float, float, uint32_t);
uint32_t bones_plat_audio_open(void), bones_plat_audio_queued(void); void bones_plat_audio_push(const float *, size_t); double bones_plat_now_ms(void), bones_plat_frame_ms(void);
uint32_t bones_gpu_caps(uint32_t *, size_t), bones_gpu_error(uint8_t *, size_t), bones_gpu_error_count(void), bones_gpu_buffer(uint32_t, uint32_t), bones_gpu_texture(const uint32_t *, size_t), bones_gpu_view(const uint32_t *, size_t), bones_gpu_sampler(const uint32_t *, size_t);
void bones_gpu_write_buffer(uint32_t, uint32_t, B, size_t), bones_gpu_write_texture(uint32_t, const uint32_t *, size_t, B, size_t), bones_gpu_destroy(uint32_t, uint32_t);
void bones_gpu_more(void); uint32_t bones_gpu_shader(B, size_t), bones_gpu_try_shader(B, size_t); int32_t bones_gpu_shader_state(uint32_t, uint8_t *, size_t); uint32_t bones_gpu_layout(const uint32_t *, size_t), bones_gpu_pipeline_layout(uint32_t, uint32_t), bones_gpu_group(uint32_t, const uint32_t *, size_t);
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
  CHECK(!bones_gpu_compute_pipeline(s, WORDS(l, l, l, l, l, l, l, l), S("main")) && errors()); uint32_t p = bones_gpu_compute_pipeline(s, NULL, 0, S("main")); CHECK(p && !errors());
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
static void later_parts(void) { open_gpu(); static const char *T = "@group(0) @binding(0) var<storage, read_write> b: array<u32>;\n//#more\nfn g() -> u32 { return 9u; }\n//#end\n@compute @workgroup_size(1) fn main() { b[0] = 7u;\n//#more\n b[0] = g();\n//#end\n }";
  uint32_t b = bones_gpu_buffer(16, 4 | 8 | 128), l = bones_gpu_layout(WORDS(0, 4, 1, 0, 0, 0)), g = bones_gpu_group(l, WORDS(0, 0, b, 0, 0)), s = bones_gpu_shader(S(T)), k = bones_gpu_shader(S(T)), p = bones_gpu_compute_pipeline(s, &l, 1, S("main")), gone = bones_gpu_compute_pipeline(s, &l, 1, S("main")); CHECK(p && k && gone && !errors());
  // A line a compiler complains about keeps its number.
  uint8_t m[256] = { 0 }; uint32_t bad = bones_gpu_try_shader(S("//#more\nfn a() {}\n//#end\nfn broken( {")); CHECK(bones_gpu_shader_state(bad, m, 255) > 0 && strstr((char *)m, "wgsl:4:"));
  uint32_t w[] = { 13, 0, 2, p, 3, 0, g, 0, 14, 1, 1, 1, 12 }; CHECK(!bones_gpu_submit(w, N(w)) && first_word(b) == 7); bones_gpu_destroy(5, s); bones_gpu_destroy(8, gone); bones_gpu_more(); CHECK(!bones_gpu_submit(w, N(w)) && first_word(b) == 9); CHECK(!bones_gpu_submit(w, N(w)));
  w[3] = bones_gpu_compute_pipeline(k, &l, 1, S("main")); bones_gpu_write_buffer(b, 0, S("abcd")); CHECK(w[3] && !bones_gpu_submit(w, N(w)) && first_word(b) == 9);
  w[3] = bones_gpu_compute_pipeline(bones_gpu_shader(S(T)), &l, 1, S("main")); bones_gpu_write_buffer(b, 0, S("abcd")); CHECK(w[3] && !bones_gpu_submit(w, N(w)) && first_word(b) == 9); bones_gpu_destroy(8, p); bones_gpu_destroy(5, k); CHECK(!errors()); }
static void small_outputs(void) { open_gpu(); uint32_t *c = malloc(8); CHECK(bones_gpu_caps(c, 2)); float *f = malloc(4); bones_gpu_timings(f, 1); bones_gpu_write_buffer(99, 0, S("x")); uint8_t *e = malloc(5); CHECK(bones_gpu_error(e, 5) == 5); uint32_t *q = malloc(4); bones_plat_poll(q, 1); bones_plat_size(q, 1); free(c); free(f); free(e); free(q); }
static void odd_sizes(void) { const char *s = getenv("BONES_SIZE"); CHECK(s); CHECK(bones_plat_open(S("test"), 64, 64, 1) == 0); uint32_t z[2], c[12] = { 0 }; bones_plat_size(z, 2); bones_gpu_caps(c, 12); CHECK(z[0] >= 1 && z[1] >= 1 && z[0] <= c[2] && z[1] <= c[2]); CHECK(!errors()); CHECK(bones_gpu_submit(WORDS(1, 1, 0x80000001u, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12)) == 0); bones_plat_present(); CHECK(!errors()); }
// Everything a game does while it starts, on a machine without a GPU: nothing may crash.
static void no_gpu(void) { uint8_t o[64]; uint32_t c[12]; float f[32]; uint32_t s = bones_gpu_shader(S(VF)); CHECK(!s); CHECK(!bones_gpu_try_shader(S(VF))); uint32_t b = bones_gpu_buffer(16, 8); CHECK(!b); bones_gpu_write_buffer(b, 0, S("abcd")); CHECK(!bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 3, 6))); bones_gpu_write_texture(0, WORDS(0, 0, 0, 0, 4, 4, 1, 16, 4), S("abcd")); CHECK(!bones_gpu_view(WORDS(0x80000001u, 2, 0, 0, 0, 0, 0, 0))); CHECK(!bones_gpu_sampler(WORDS(0, 0, 0, 1, 1, 1, 0, 1, 0, 0))); CHECK(!bones_gpu_layout(WORDS(0, 4, 1, 0, 0, 0))); CHECK(!bones_gpu_group(0, WORDS(0, 0, b, 0, 0))); CHECK(!bones_gpu_pipeline_layout(0, 0)); CHECK(!bones_gpu_compute_pipeline(0, NULL, 0, S("main")));
  CHECK(!bones_gpu_render_pipeline(WORDS(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 5, 0, 15, 0), S("vs fs"))); CHECK(bones_gpu_submit(WORDS(13, 0, 12)) != 0); CHECK(!bones_gpu_read(0, 0, 4)); CHECK(bones_gpu_read_poll(0, 1, o, 4) == -1); bones_gpu_timings(f, 32); bones_gpu_caps(c, 12); bones_gpu_destroy(1, 0); bones_plat_present(); }
static void files(void) { char dir[] = "/tmp/bones-host-XXXXXX"; CHECK(mkdtemp(dir)); char f[256], none[256]; setenv("BONES_ASSETS", dir, 1); setenv("BONES_SAVE", dir, 1); snprintf(f, sizeof f, "%s/a", dir); snprintf(none, sizeof none, "%s/none", dir); uint8_t o[8] = { 0 };
  CHECK(!bones_plat_file_write(S(f), S("hello"))); uint32_t t = bones_plat_file_open(S("a")); CHECK(t && bones_plat_file_size(t) == 5 && bones_plat_file_read(t, o, 3) == 3 && !memcmp(o, "hel", 3) && bones_plat_file_size(t) == -2); CHECK(bones_plat_file_time(S("a")) > 0 && bones_plat_file_time(S("none")) == -1);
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
static void odd_numbers(void) { bones_plat_rumble(0, 9.0f, NAN, 10); bones_plat_rumble(9, -1.0f, 1.0f, 10); }
static int dial(const char *p) { struct sockaddr_un a = { .sun_family = AF_UNIX }; snprintf(a.sun_path, sizeof a.sun_path, "%s", p); int s = socket(AF_UNIX, SOCK_STREAM, 0); CHECK(!connect(s, (struct sockaddr *)&a, sizeof a)); return s; }
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec / 1e9; }
static void link_lines(void) { char p[64]; snprintf(p, sizeof p, "/tmp/bones-link-%d", getpid()); setenv("BONES_LINK", p, 1); setenv("BONES_LINK_TOKEN", "0123456789abcdef", 1); uint8_t o[64]; CHECK(bones_plat_link_recv(0, o, 64) == 0);
  int s = dial(p); write(s, "wrong\n", 6); CHECK(bones_plat_link_recv(20, o, 64) == 0); CHECK(read(s, o, 1) == 0); close(s);
  s = dial(p); write(s, "0123456789abcdef\n\nhello\nmore", 28); CHECK(bones_plat_link_recv(200, o, 64) == 5 && !memcmp(o, "hello", 5)); write(s, " here\n", 6); CHECK(bones_plat_link_recv(200, o, 64) == 9 && !memcmp(o, "more here", 9)); bones_plat_link_send(S("yes")); CHECK(read(s, o, 64) >= 3);
  // Somebody who dribbles bytes must not hold the game for longer than it agreed to wait.
  if (!fork()) { for (int i = 0; i < 200; i++) { if (write(s, "x", 1) != 1) break; usleep(10000); } _exit(0); } double t = now(); CHECK(bones_plat_link_recv(100, o, 64) == 0); CHECK(now() - t < 0.5); close(s); wait(NULL); while (bones_plat_link_recv(0, o, 64) > 0) {}
  // Nor somebody who asks and never reads.
  s = dial(p); write(s, "0123456789abcdef\ngo\n", 20); int32_t n; while ((n = bones_plat_link_recv(100, o, 64)) != 2) CHECK(n >= 0); t = now(); static uint8_t big[1 << 20]; memset(big, 'z', sizeof big); for (int i = 0; i < 8; i++) bones_plat_link_send(big, sizeof big); CHECK(now() - t < 8); close(s); unlink(p); }

static void no_adapter(void) { setenv("BONES_GPU", "none", 1); CHECK(bones_plat_open(S("test"), 64, 64, 1) != 0); no_gpu(); }
// Where nothing is drawn, that same machine runs the game.
static void not_drawn(void) { setenv("BONES_GPU", "none", 1); setenv("BONES_DRAW", "0", 1); CHECK(bones_plat_open(S("test"), 64, 64, 1) == 0); no_gpu(); }
// Whoever starts a game learns from its status that it could not open: without a graphics card, and without a screen.
static void unopened(void) { for (int screen = 0; screen < 2; screen++) { pid_t p = fork(); int st = 0; if (!p) { setenv("BONES_GPU", "none", 1); setenv("BONES_HEADLESS", screen ? "1" : "0", 1); setenv("SDL_VIDEO_DRIVER", "nothing", 1); if (!bones_plat_open(S("test"), 64, 64, 0)) _exit(0); exit(0); }
  waitpid(p, &st, 0); CHECK(WIFEXITED(st) && WEXITSTATUS(st) == 69); } }
static void only_defaults(void) { setenv("BONES_GPU", "low", 1); open_gpu(); uint32_t c[12]; bones_gpu_caps(c, 12); CHECK(!c[1] && c[3] == 8 && !c[7] && !c[8] && c[10] == 16); bones_plat_present(); CHECK(!errors()); }
void bones_gpu_lose(void), bones_gpu_resize(uint32_t, uint32_t);
static void lost_device(void) { open_gpu(); uint32_t b = bones_gpu_buffer(16, 4 | 8), q[60], n; uint32_t t = bones_gpu_read(b, 0, 16); uint8_t o[16]; bones_plat_present(); bones_gpu_lose(); bones_gpu_write_buffer(b, 0, S("abcd")); bones_gpu_buffer(16, 8); CHECK(bones_gpu_submit(WORDS(20, b, 0, 0)) != 0); bones_plat_present(); { uint8_t e[4097]; e[bones_gpu_error(e, 4096)] = 0; CHECK(strstr((char *)e, "went away") && !strstr((char *)e, "Validation")); } bones_gpu_read_poll(t, 1, o, 16); bones_gpu_read(b, 0, 16); bones_gpu_resize(32, 32); bones_gpu_destroy(1, b); float f[65]; bones_gpu_timings(f, 65); CHECK(errors()); n = bones_plat_poll(q, 60); CHECK(n == 1 && q[0] == 9); }
static void used_after_destroy(void) { open_gpu(); uint32_t b = bones_gpu_buffer(16, 4 | 8 | 128), p = bones_gpu_compute_pipeline(bones_gpu_shader(S(CS)), NULL, 0, S("main")), g = bones_gpu_group(bones_gpu_pipeline_layout(p, 0), WORDS(0, 0, b, 0, 0)); uint32_t w[] = { 13, 0, 2, p, 3, 0, g, 0, 14, 1, 1, 1, 12 }; CHECK(!bones_gpu_submit(w, N(w))); bones_gpu_destroy(1, b); CHECK(!errors()); CHECK(bones_gpu_submit(w, N(w)) != 0 && errors());
  uint32_t t = bones_gpu_texture(WORDS(2, 4, 4, 1, 1, 1, 5, 17)), v = bones_gpu_view(WORDS(t, 2, 0, 1, 0, 1, 0, 0)); CHECK(v); bones_gpu_destroy(2, t); CHECK(!errors()); CHECK(bones_gpu_submit(WORDS(1, 1, v, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12)) != 0 && errors()); }
#ifdef __GLIBC__
// Handlers as old as the driver's must not run: see `leave` in gpu.c.
static void too_late(void) { _exit(1); }
static void leaving(void) { atexit(too_late); open_gpu(); exit(0); }
#endif
uint64_t bones_gpu_busy(const uint64_t *, uint64_t);
// Passes that overlap, lie inside another or leave a gap; slot 5 is from an older frame.
// Without BONES_TIMES=1 the buffer holds 64 slots, and not a word after them may be read.
static void frame_time(void) { double was = bones_plat_now_ms(), began = bones_plat_frame_ms(); CHECK(began >= was && began <= bones_plat_now_ms()); uint64_t *t = calloc(64 * 32, sizeof *t); static const uint64_t at[][2] = { { 300, 500 }, { 100, 200 }, { 150, 250 }, { 320, 400 }, { 10, 90 }, { 600, 600 } };
  for (size_t i = 0; i < N(at); i++) { t[i * 32] = at[i][0]; t[i * 32 + 1] = at[i][1]; } CHECK(bones_gpu_busy(t, 0x2f) == 350); CHECK(bones_gpu_busy(t, 0) == 0); CHECK(bones_gpu_busy(t, 1ull << 63) == 0); free(t); }
static void timers(void) { open_gpu(); uint32_t b = bones_gpu_buffer(1 << 20, 4 | 8 | 128), p = bones_gpu_compute_pipeline(bones_gpu_shader(S("@group(0) @binding(0) var<storage, read_write> b: array<u32>; @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) i: vec3u) { var x = b[i.x]; for (var k = 0u; k < 900u; k++) { x = x * 31u + k; } b[i.x] = x; }")), NULL, 0, S("main")), g = bones_gpu_group(bones_gpu_pipeline_layout(p, 0), WORDS(0, 0, b, 0, 0)); float f[65] = { 0 };
  for (int i = 0; i < 40; i++) { CHECK(!bones_gpu_submit(WORDS(13, 32, 2, p, 3, 0, g, 0, 14, 4000, 1, 1, 12))); bones_plat_present(); } if (bones_gpu_timings(f, 65)) CHECK(f[31] > 0 && f[31] < 1000 && f[0] == 0 && f[64] > f[31] * 0.999f && f[64] < f[31] * 1.001f); CHECK(!errors()); }

// Rays: with a library or a GPU that has none, everything about them is refused and nothing else is.
static void ray_calls(void) { open_gpu(); uint32_t c[13] = { 0 }; bones_gpu_caps(c, 13); uint32_t v = bones_gpu_buffer(96, 8 | 16), x = bones_gpu_buffer(12, 8 | 32); CHECK(v && x && !errors());
  uint32_t mesh = bones_gpu_texture(WORDS(4, 3, 3, 0, 0, 0, 0, 0)), top = bones_gpu_texture(WORDS(5, 2, 0, 0, 0, 0, 0, 0)); if (!c[12]) { CHECK(!mesh && !top && errors()); CHECK(bones_gpu_submit(WORDS(21, 0, 0, 0, 0)) != 0 && errors()); return; } CHECK(mesh && top && !errors());
  const float tri[24] = { -1, -1, 0, 0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 0, 0, 0, 1 }; bones_gpu_write_buffer(v, 0, (const uint8_t *)tri, sizeof tri); const uint32_t ix[3] = { 0, 1, 2 }; bones_gpu_write_buffer(x, 0, (const uint8_t *)ix, 12);
  uint32_t ok[] = { 21, 1, 1, mesh, v, 32, 0, x, 0, top, 1, mesh, 7, 255, F(1), 0, 0, 0, 0, F(1), 0, 0, 0, 0, F(1), 0 }; CHECK(bones_gpu_submit(ok, N(ok)) == 0 && !errors());
  for (size_t k = 1; k < N(ok); k++) { uint32_t *cut = tight(ok, k); CHECK(bones_gpu_submit(cut, k) != 0 && errors()); free(cut); }
  const size_t at[] = { 3, 4, 5, 6, 7, 8, 9, 10, 11 }; for (size_t k = 0; k < N(at); k++) { uint32_t *c2 = tight(ok, N(ok)); c2[at[k]] = 0x7ffffffcu; CHECK(bones_gpu_submit(c2, N(ok)) != 0 && errors()); free(c2); }
  CHECK(!bones_gpu_texture(WORDS(4, 0xffffffff, 0xffffffff, 0, 0, 0, 0, 0)) && errors()); CHECK(!bones_gpu_texture(WORDS(5, 0xffffffff, 0, 0, 0, 0, 0, 0)) && errors());
  bones_gpu_destroy(9, mesh); bones_gpu_destroy(9, mesh); errors(); CHECK(bones_gpu_submit(ok, N(ok)) != 0 && errors()); bones_gpu_destroy(10, top); bones_gpu_destroy(1, v); bones_gpu_destroy(1, x); errors(); }
static const struct { const char *name; void (*run)(void); const char *env; } CASES[] = {
#ifdef __GLIBC__
  { "leaving", leaving },
#endif
  { "fingers", fingers }, { "frame_time", frame_time }, { "bad_descriptors", bad_descriptors }, { "ray_calls", ray_calls }, { "bad_layouts", bad_layouts }, { "bad_pipelines", bad_pipelines }, { "bad_streams", bad_streams }, { "handles", handles }, { "many_handles", many_handles }, { "shader_messages", shader_messages }, { "reads", reads }, { "later_parts", later_parts }, { "later_parts_lazy", later_parts, "BONES_LAZY=1" }, { "small_outputs", small_outputs }, { "size_zero", odd_sizes, "BONES_SIZE=0x0" }, { "size_one", odd_sizes, "BONES_SIZE=1x1" }, { "size_huge", odd_sizes, "BONES_SIZE=99999x3" }, { "size_overflow", odd_sizes, "BONES_SIZE=4294967297x7" }, { "size_words", odd_sizes, "BONES_SIZE=big" }, { "no_gpu", no_gpu }, { "resizing", resizing }, { "no_adapter", no_adapter }, { "not_drawn", not_drawn }, { "only_defaults", only_defaults }, { "lost_device", lost_device }, { "used_after_destroy", used_after_destroy }, { "timers", timers }, { "timers_lazy", timers, "BONES_LAZY=1" }, { "files", files }, { "odd_numbers", odd_numbers }, { "unopened", unopened }, { "link_lines", link_lines } };
int main(int argc, char **argv) { if (argc > 2 && !strcmp(argv[1], "--run")) { for (size_t i = 0; i < N(CASES); i++) if (!strcmp(argv[2], CASES[i].name)) { alarm(60); if (CASES[i].env) putenv((char *)CASES[i].env); CASES[i].run(); fflush(NULL); _exit(0); } return 2; }
  int bad = 0, st; pid_t p[N(CASES)] = { 0 }, q; size_t next = 0, busy = 0; // eight at a time
  while (next < N(CASES) || busy) { while (next < N(CASES) && busy < 8) { size_t i = next++; if (argc > 1 && strcmp(argv[1], CASES[i].name)) continue; char *a[] = { argv[0], "--run", (char *)CASES[i].name, NULL }; if (posix_spawn(&p[i], argv[0], NULL, NULL, a, environ)) return 2; busy++; }
    if (busy && (q = wait(&st)) > 0) { busy--; int ok = WIFEXITED(st) && !WEXITSTATUS(st); bad += !ok; for (size_t i = 0; i < N(CASES); i++) if (p[i] == q) printf("%s %s\n", ok ? "ok  " : "FAIL", CASES[i].name); fflush(stdout); } }
  return bad != 0; }
