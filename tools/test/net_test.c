// Drives engine/plat/native/net.c against a rude WebSocket server and UDP peers, all on this machine. Run with tools/test/net.sh.
#include "../../engine/plat/native/net.c"
#include <assert.h>
#include <signal.h>
#include <time.h>

static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return (double)t.tv_sec + (double)t.tv_nsec * 1e-9; }
static int bad; static const char *title;
#define CHECK(x) do { if (!(x)) { bad++; fprintf(stderr, "FAIL %s: %s (line %d)\n", title, #x, __LINE__); } } while (0)

static int door; static char url[64];
static void listen_here(void) { door = socket(AF_INET, SOCK_STREAM, 0); struct sockaddr_in a = { .sin_family = AF_INET }; a.sin_addr.s_addr = htonl(INADDR_LOOPBACK); socklen_t l = sizeof a; assert(!bind(door, (struct sockaddr *)&a, sizeof a) && !listen(door, 8) && !getsockname(door, (struct sockaddr *)&a, &l)); snprintf(url, sizeof url, "ws://127.0.0.1:%d/x", ntohs(a.sin_port)); }
static int32_t call(int *peer) { int32_t h = bones_plat_net_ws((uint8_t *)url, strlen(url)); assert(h > 0); *peer = accept(door, NULL, NULL); return h; }
static void say(int fd, const void *p, size_t n) { const char *c = p; while (n) { ssize_t k = send(fd, c, n, 0); if (k <= 0) return; c += k; n -= (size_t)k; } }
#define STATUS "HTTP/1.1 101 Switching Protocols\r\n"
#define HEADERS "Upgrade: WebSocket\r\nConnection: keep-alive, UpGrade\r\n"
#define ACCEPT "Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=\r\n"
static void handshake(void) {
  title = "the upgrade must answer this client's key";
  char answer[29]; ws_accept("dGhlIHNhbXBsZSBub25jZQ==", answer);
  CHECK(!strcmp(answer, "s3pPLMBiTxaQ9kYGzzhZRbK+xOo="));
  const char *cases[] = { STATUS HEADERS ACCEPT "\r\n", STATUS HEADERS "\r\n", STATUS ACCEPT "\r\n",
    STATUS HEADERS ACCEPT ACCEPT "\r\n", STATUS HEADERS ACCEPT "Sec-WebSocket-Extensions: zip\r\n\r\n",
    STATUS HEADERS ACCEPT "Sec-WebSocket-Protocol: chat\r\n\r\n", "HTTP/1.1 1010 ok\r\n" HEADERS ACCEPT "\r\n",
    STATUS "Upgrade: websocket\r\nConnection: notupgrade\r\n" ACCEPT "\r\n", STATUS HEADERS "Sec-WebSocket-Accept: wrong\r\n\r\n" };
  for (size_t i = 0; i < sizeof cases / sizeof *cases; i++) CHECK(ws_upgrade((const uint8_t *)cases[i], strlen(cases[i]), answer) == (i == 0));
}
static int32_t state_soon(int32_t h, int32_t want) { int32_t s = -1; for (int i = 0; i < 3000 && (s = bones_plat_net_state(h)) != want; i++) bones_plat_net_wait(2); return s; }
static int32_t open_one(int *peer) {
  int32_t h = call(peer);
  assert(bones_plat_net_state(h) == 0);
  char request[2048] = {0}, answer[29], response[256]; size_t n = 0;
  while (!strstr(request, "\r\n\r\n")) { ssize_t k = recv(*peer, request + n, sizeof request - n - 1, 0); assert(k > 0); n += (size_t)k; }
  const char *key = strstr(request, "Sec-WebSocket-Key: "); assert(key); key += strlen("Sec-WebSocket-Key: ");
  assert(strcspn(key, "\r\n") == 24); ws_accept(key, answer);
  snprintf(response, sizeof response, STATUS HEADERS "Sec-WebSocket-Accept:\t%s \r\n\r\n", answer);
  say(*peer, response, 23); CHECK(bones_plat_net_state(h) == 0); say(*peer, response + 23, strlen(response) - 23);
  assert(state_soon(h, 1) == 1); return h;
}
static int s_open(int32_t h) { return !get(h)->ws || bones_plat_net_state(h) != 2; }
static uint8_t box[70000]; static uint32_t from[2];
static int32_t take_one(int32_t h, size_t cap) { int32_t n = -1; for (int i = 0; i < 3000 && (n = bones_plat_net_recv(h, from, 2, box, cap)) < 0 && (s_open(h) || !i); i++) bones_plat_net_wait(1); return n; }

static void half_answers(void) {
  title = "an incomplete upgrade never opens"; int peer; int32_t socket = call(&peer);
  const char *partial = STATUS HEADERS "\r\n"; say(peer, partial, strlen(partial));
  CHECK(state_soon(socket, 2) == 2); close(peer); bones_plat_net_close(socket);
  title = "a server that stops half way is closed"; int p; int32_t h = call(&p); say(p, "HTTP/1.1 1", 10); close(p); CHECK(state_soon(h, 2) == 2); bones_plat_net_close(h);
  h = open_one(&p); say(p, "\x82\x05""ab", 4); close(p); CHECK(take_one(h, sizeof box) == -1); CHECK(bones_plat_net_state(h) == 2); bones_plat_net_close(h);
  h = open_one(&p); say(p, "\x82\x02hi\x82\x05""ab", 8); close(p); CHECK(take_one(h, sizeof box) == 2 && box[1] == 'i'); CHECK(take_one(h, sizeof box) == -1 && bones_plat_net_state(h) == 2); bones_plat_net_close(h); }
static void many_small(void) {
  title = "a megabyte of empty frames does not stop the game"; int p; int32_t h = open_one(&p); static uint8_t junk[1 << 20]; for (size_t i = 0; i < sizeof junk; i += 2) junk[i] = 0x8a, junk[i + 1] = 0;
  if (!fork()) { say(p, junk, sizeof junk); say(p, "\x82\x01!", 3); _exit(0); } double worst = 0, t0 = now(); int32_t n = -1; while (n < 0 && now() - t0 < 30) { clock_t c = clock(); n = bones_plat_net_recv(h, from, 2, box, sizeof box); double t = (double)(clock() - c) / CLOCKS_PER_SEC; if (t > worst) worst = t; }
  CHECK(n == 1); fprintf(stderr, "most work in one call with empty frames: %.1f ms\n", worst * 1000); CHECK(worst < 0.25); close(p); bones_plat_net_close(h); }
static void pieces(void) {
  title = "a message in pieces is never passed on as a whole one"; int p; int32_t h = open_one(&p); say(p, "\x02\x02he\x80\x03llo\x82\x02ok", 13); int32_t n = take_one(h, sizeof box); CHECK(n == -1 || (n == 2 && !memcmp(box, "ok", 2)) || (n == 5 && !memcmp(box, "hello", 5))); close(p); bones_plat_net_close(h); }
static void sizes(void) {
  title = "sizes at the edges"; int p; int32_t h = open_one(&p); static uint8_t f[70000]; size_t big[] = { 0, 1, 125, 126, 127, 1200, 65535 };
  for (int i = 0; i < 7; i++) { size_t n = big[i], k = 2; f[0] = 0x82; if (n < 126) f[1] = (uint8_t)n; else { f[1] = 126; f[2] = (uint8_t)(n >> 8); f[3] = (uint8_t)n; k = 4; } memset(f + k, i + 1, n); if (!fork()) { say(p, f, k + n); _exit(0); } CHECK(take_one(h, sizeof box) == (int32_t)n); if (n) CHECK(box[n - 1] == i + 1); }
  uint8_t tight[8]; say(p, "\x82\x09""123456789\x82\x02ok", 15); int32_t n = -1; for (int i = 0; i < 100 && n < 0; i++) { n = bones_plat_net_recv(h, from, 2, tight, sizeof tight); bones_plat_net_wait(1); } CHECK(n == 2 && tight[0] == 'o');
  static uint8_t out[65536]; CHECK(bones_plat_net_send(h, 0, 0, out, 65536) == -1); CHECK(bones_plat_net_send(h, 0, 0, out, 65535) == 0); CHECK(bones_plat_net_send(h, 0, 0, NULL, 0) == 0);
  for (int i = 0; i < 100; i++) bones_plat_net_send(h, 0, 0, out, 65535); CHECK(bones_plat_net_send(h, 0, 0, out, 65535) == -1); close(p); state_soon(h, 2); CHECK(bones_plat_net_send(h, 0, 0, out, 5) == -1); bones_plat_net_close(h);
  uint8_t masked[] = { 0x82, 0x81, 1, 2, 3, 4, 5 }, huge[] = { 0x82, 127, 255, 255, 255, 255, 255, 255, 255, 255 }; h = open_one(&p); say(p, masked, 7); CHECK(take_one(h, sizeof box) == -1 && bones_plat_net_state(h) == 2); close(p); bones_plat_net_close(h); h = open_one(&p); say(p, huge, 10); CHECK(take_one(h, sizeof box) == -1 && bones_plat_net_state(h) == 2); close(p); bones_plat_net_close(h); }
static void noise(void) {
  title = "noise"; unsigned seed = 7; for (int round = 0; round < 150; round++) { int p; int32_t h = round & 1 ? open_one(&p) : call(&p); uint8_t f[3000]; for (size_t i = 0; i < sizeof f; i++) { seed = seed * 1103515245 + 12345; f[i] = (uint8_t)(seed >> 16); if (round % 3 == 0 && i % 7 == 0) f[i] = 0x82; if (round % 3 == 0 && i % 7 == 1) f[i] &= 127; } say(p, f, sizeof f); close(p); for (int i = 0; i < 20; i++) bones_plat_net_recv(h, from, 2, box, 200); bones_plat_net_close(h); } }
static void urls(void) {
  title = "addresses"; char long_[1100]; memset(long_, 'a', sizeof long_); memcpy(long_, "ws://", 5); const char *none[] = { "", "ws://", "http://x", "wss://x", "ws://a b/", "ws://a\r\nX: y/", "ws://127.0.0.1:99999999999/", "ws://:0/", "ws:///", "ws://127.0.0.1:x/" }; for (int i = 0; i < 10; i++) { int32_t h = bones_plat_net_ws((uint8_t *)none[i], strlen(none[i])); if (h > 0) bones_plat_net_close(h); if (i < 6) CHECK(h == -1); }
  CHECK(bones_plat_net_lookup((uint8_t *)"127.0.0.1", 9) == 0x7f000001); CHECK(bones_plat_net_lookup((uint8_t *)"localhost", 9) == 0x7f000001); CHECK(!bones_plat_net_lookup((uint8_t *)"", 0)); CHECK(!bones_plat_net_lookup((uint8_t *)"127.0.0.1\0x", 11)); CHECK(!bones_plat_net_lookup((uint8_t *)long_, 1000)); CHECK(!bones_plat_net_lookup((uint8_t *)"no such name", 12));
  CHECK(bones_plat_net_ws((uint8_t *)long_, 1023) == -1); CHECK(bones_plat_net_ws((uint8_t *)long_, 1024) == -1);
  for (int k = -3; k < 70; k++) { CHECK(bones_plat_net_state(k) == 2); CHECK(bones_plat_net_send(k, 1, 1, box, 1) == -1); CHECK(bones_plat_net_recv(k, from, 2, box, 1) == -1); bones_plat_net_close(k); } bones_plat_net_close(INT32_MIN); }
static void udp(void) {
  title = "UDP"; int32_t a = bones_plat_net_udp(0, 0), b = bones_plat_net_udp(0, 0); CHECK(a > 0 && b > 0); uint32_t pb = bones_plat_net_port(b); CHECK(bones_plat_net_udp(pb, 0) == -1); CHECK(bones_plat_net_send(a, 0x7f000001, pb, (uint8_t *)"hey", 3) == 0); CHECK(take_one(b, 2) == 2); CHECK(from[0] == 0x7f000001 && from[1] == bones_plat_net_port(a));
  CHECK(bones_plat_net_send(a, 0x7f000001, pb, NULL, 0) == 0); CHECK(take_one(b, 9) == 0); CHECK(bones_plat_net_send(a, 0x7f000001, pb, box, 70000) == -1); CHECK(bones_plat_net_recv(b, from, 1, box, 9) == -1); uint32_t near[1]; CHECK(bones_plat_net_nearby(near, 0) == 0); CHECK(bones_plat_net_nearby(near, 1) <= 1);
  int32_t all[70]; int n = 0; while (n < 70 && (all[n] = bones_plat_net_udp(0, 0)) > 0) n++; CHECK(n == 62); while (n) bones_plat_net_close(all[--n]); bones_plat_net_close(a); bones_plat_net_close(b); }

int main(void) {
  signal(SIGCHLD, SIG_IGN); signal(SIGPIPE, SIG_IGN); listen_here(); handshake(); half_answers(); pieces(); sizes(); noise(); urls(); udp(); many_small();
  if (!bad) fprintf(stderr, "net.c: all fine\n"); return bad ? 1 : 0; }
