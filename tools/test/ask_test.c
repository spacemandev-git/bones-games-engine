// Drives engine/plat/native/ask.c against a site of our own on this machine: what a program still says when it ends, and `Retry-After`. Run with tools/test/net.sh.
#include <SDL3/SDL.h>
#include <errno.h>
#include <stdlib.h>
// ask.c makes room for an answer in the thread that asks. While `tear` is on, that thread writes to a line which nobody holds any more, as OpenSSL does when a site has hung up.
static int tear; static void *room_for(void *p, size_t n);
#define realloc room_for
#include "../../engine/plat/native/ask.c"
#undef realloc
#include <arpa/inet.h>
#include <poll.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

static void *room_for(void *p, size_t n) { int l[2]; if (tear && !pipe(l)) { close(l[0]); if (write(l[1], "x", 1) != -1 || errno != EPIPE) _exit(4); close(l[1]); } return realloc(p, n); }
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return (double)t.tv_sec + (double)t.tv_nsec * 1e-9; }
static int bad; static const char *title;
#define CHECK(x) do { if (!(x)) { bad++; fprintf(stderr, "FAIL %s: %s (line %d)\n", title, #x, __LINE__); } } while (0)

static int door; static char url[64]; static uint8_t body[KEPT_MOST + 1], got[KEPT_MOST + 4096];
static void listen_here(void) {
  struct sockaddr_in a = { .sin_family = AF_INET, .sin_addr.s_addr = htonl(INADDR_LOOPBACK) }; socklen_t n = sizeof a; door = socket(AF_INET, SOCK_STREAM | SOCK_CLOEXEC, 0);
  if (bind(door, (struct sockaddr *)&a, sizeof a) || listen(door, 32) || getsockname(door, (struct sockaddr *)&a, &n)) { perror("listen"); exit(2); }
  snprintf(url, sizeof url, "http://127.0.0.1:%d/", ntohs(a.sin_port)); }
static uint32_t ask(size_t n, int keep) { return bones_plat_net_ask((uint8_t *)url, strlen(url), (uint8_t *)(n ? "POST" : "GET"), n ? 4 : 3, NULL, 0, body, n, 1000, 5000, (uint32_t)keep); }
static int ready(int s, int ms) { struct pollfd p = { .fd = s, .events = POLLIN }; return poll(&p, 1, ms) > 0; }
// Takes one question and says how many bytes of a body it had, or -1. `answer` NULL: the site stays silent, and the line stays open in `*line`.
static int serve(const char *answer, int *line) {
  if (!ready(door, 3000)) return -1;
  int s = accept(door, NULL, NULL); size_t n = 0; char *end = NULL, *w; long want = 0;
  while (n < sizeof got - 1 && ready(s, 3000)) { ssize_t k = recv(s, got + n, sizeof got - 1 - n, 0); if (k <= 0) break; n += (size_t)k; got[n] = 0;
    if ((end = strstr((char *)got, "\r\n\r\n"))) { w = strstr((char *)got, "Content-Length: "); want = w && w < end ? atol(w + 16) : 0; if (n >= (size_t)(end + 4 - (char *)got) + (size_t)want) break; } }
  if (answer) { if (send(s, answer, strlen(answer), MSG_NOSIGNAL) < 0) perror("send"); close(s); } else *line = s;
  return end ? (int)(n - (size_t)(end + 4 - (char *)got)) : -1; }
#define OK "HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n"

// A program asks and ends at once. How many seconds its end took; `heard` is what reached the site.
static double ends(size_t n, int keep, int answered, const char *answer, int *heard) {
  int p[2], s = -1, state = 0; double t = 0; if (pipe(p)) exit(2);
  pid_t c = fork(); if (!c) { uint32_t q = ask(n, keep); if (answered) while (!bones_plat_net_ask_state(q)) SDL_Delay(1); else if (!keep) SDL_Delay(300); t = now(); if (write(p[1], &t, sizeof t) < 0) _exit(3); exit(0); }
  *heard = serve(answer, &s); waitpid(c, &state, 0); const double over = now(); if (read(p[0], &t, sizeof t) != sizeof t) t = 0;
  CHECK(WIFEXITED(state) && !WEXITSTATUS(state)); if (s >= 0) close(s);
  close(p[0]); close(p[1]); return over - t; }
static void last_letters(void) {
  int n; double t; title = "a program that ends still sends what may outlive it"; for (int i = 0; i < 10; i++) { t = ends(i & 1 ? KEPT_MOST : 5, 1, 0, OK, &n); CHECK(n == (i & 1 ? KEPT_MOST : 5)); CHECK(t < 0.5); }
  title = "a silent site holds up the end for half a second at most"; t = ends(5, 1, 0, NULL, &n); fprintf(stderr, "the end with a silent site: %.0f ms\n", t * 1000); CHECK(n == 5); CHECK(t > 0.3 && t < 0.55);
  title = "a letter that has its answer, or that is none of these, holds up nothing"; t = ends(5, 1, 1, OK, &n); CHECK(n == 5 && t < 0.2); t = ends(5, 0, 0, NULL, &n); CHECK(n == 5 && t < 0.2); }
static void torn(void) {
  title = "a line that the site tears down ends no program, and the game's own thread hears SIGPIPE as before"; int state = 0; tear = 1;
  pid_t c = fork(); if (!c) { uint32_t q = ask(5, 0); while (!bones_plat_net_ask_state(q)) SDL_Delay(1); sigset_t m; pthread_sigmask(SIG_BLOCK, NULL, &m); _exit(bones_plat_net_ask_state(q) != 200 ? 5 : sigismember(&m, SIGPIPE) ? 6 : 0); }
  tear = 0; CHECK(serve("HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok", NULL) == 5); waitpid(c, &state, 0); CHECK(WIFEXITED(state) && !WEXITSTATUS(state)); }
static void room(void) {
  title = "64 KB together"; int s[3], n = 0; uint32_t a = ask(KEPT_MOST + 1, 1), b = ask(KEPT_MOST - 5, 1), c = ask(6, 1), d = ask(5, 1), e = ask(6, 0);
  CHECK(bones_plat_net_ask_state(a) == TOO_LONG_KEPT); CHECK(!bones_plat_net_ask_state(b)); CHECK(bones_plat_net_ask_state(c) == TOO_LONG_KEPT); CHECK(!bones_plat_net_ask_state(d)); CHECK(!bones_plat_net_ask_state(e));
  for (int i = 0; i < 3; i++) n += serve(NULL, &s[i]);
  CHECK(n == KEPT_MOST + 6); bones_plat_net_ask_end(b, NULL, 0); uint32_t f = ask(KEPT_MOST - 5, 1); CHECK(!bones_plat_net_ask_state(f)); CHECK(serve(NULL, &n) == KEPT_MOST - 5); close(n);
  for (int i = 0; i < 3; i++) close(s[i]);
  uint32_t all[] = { a, c, d, e, f }; for (int i = 0; i < 5; i++) bones_plat_net_ask_end(all[i], NULL, 0); }

static uint32_t says(const char *t) { Ask a = { 0 }; ask_later(&a, t, strlen(t)); return a.retry; }
static uint32_t site_says(int status, const char *head) {
  char t[256]; snprintf(t, sizeof t, "HTTP/1.1 %d X\r\n%sContent-Length: 0\r\nConnection: close\r\n\r\n", status, head); uint32_t q = ask(0, 0), r; CHECK(!bones_plat_net_ask_retry(q)); serve(t, NULL);
  while (!bones_plat_net_ask_state(q)) SDL_Delay(1);
  CHECK(bones_plat_net_ask_state(q) == status); r = bones_plat_net_ask_retry(q); bones_plat_net_ask_end(q, NULL, 0); CHECK(!bones_plat_net_ask_retry(q)); return r; }
static void later(void) {
  title = "Retry-After"; char t[64], h[96]; time_t at = time(NULL) + 90; strftime(t, sizeof t, "%a, %d %b %Y %H:%M:%S GMT", gmtime(&at)); snprintf(h, sizeof h, "retry-after:%s\r\n", t);
  CHECK(says("120") == 120); CHECK(says(" 7 \r\n") == 7); CHECK(says("0") == 0); CHECK(says("99999999999999999999") == 999999999); CHECK(says(t) >= 88 && says(t) <= 90); CHECK(says("Fri, 31 Dec 9999 23:59:59 GMT") == 0 || says("Fri, 31 Dec 9999 23:59:59 GMT") == 999999999);
  const char *none[] = { "", " ", "-5", "5.5", "5 s", "soon", "Sun, 06 Nov 1994 08:49:37 GMT", "Sun, 06 Nov 2094 08:49:37", "Sun, 06 Nov 2094 08:49:37 GMT+1", "Sun, 06 anF 2094 08:49:37 GMT", "Sun, 99 Nov 2094 08:49:37 GMT", "2094-11-06T08:49:37Z", "Sunday, 06 November 2094 08:49:37 GMT and so on and on" };
  for (size_t i = 0; i < sizeof none / sizeof *none; i++) if (says(none[i])) { bad++; fprintf(stderr, "FAIL %s: \"%s\" gives %u\n", title, none[i], says(none[i])); }
  CHECK(site_says(429, "Retry-After: 30\r\n") == 30); uint32_t s = site_says(503, h); CHECK(s >= 87 && s <= 90); CHECK(site_says(503, "") == 0); }

int main(void) {
  void *l = dlopen("libcurl.so.4", RTLD_LAZY); if (!l) l = dlopen("libcurl-gnutls.so.4", RTLD_LAZY);
  if (!l) { fprintf(stderr, "ask.c: not tried, this machine has no libcurl\n"); return 0; }
  dlclose(l); for (size_t i = 0; i < sizeof body; i++) body[i] = (uint8_t)('a' + i % 26);
  listen_here(); last_letters(); torn(); /* first, for they fork, and later there are threads */ later(); room();
  if (!bad) fprintf(stderr, "ask.c: all fine\n"); return bad ? 1 : 0; }
