// The development link: one local client at a time, over a Unix socket only this user can open, speaking lines of text.
// Off unless BONES_LINK (socket path) and BONES_LINK_TOKEN are set. The first line a client sends must be the token.
#include "bones_plat.h"
#ifndef _WIN32
#include <arpa/inet.h>
#include <errno.h>
#include <fcntl.h>
#include <poll.h>
#include <signal.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/un.h>
#include <time.h>
#include <unistd.h>
static int lfd = -2, cfd = -1, authed; static char tok[128], in[65536]; static size_t inn;

// $BONES_LINK.start holds the pipelines compiled so far and whether a frame was drawn.
void bones_link_start(uint32_t pipelines, int drawn) { const char *p = getenv("BONES_LINK"); char f[256]; if (!p || !*p || *p == '@' || (size_t)snprintf(f, sizeof f, "%s.start", p) >= sizeof f) return; FILE *h = fopen(f, "w"); if (h) { fprintf(h, "%u %d\n", pipelines, drawn); fclose(h); } }
// With BONES_LINK_ONCE=1 the first client is the only one: when it is gone, by a crash too, so is the link, and the game ends.
static void hang_up(void) { const char *o = getenv("BONES_LINK_ONCE"); if (authed && o && *o == '1') { close(lfd); lfd = -1; } if (cfd >= 0) close(cfd); cfd = -1; authed = 0; inn = 0; }
static void start(void) {
  lfd = -1; const char *p = getenv("BONES_LINK"), *t = getenv("BONES_LINK_TOKEN"); struct sockaddr_un a = { .sun_family = AF_UNIX };
  if (!p || !*p) return;
  struct sockaddr *at = (struct sockaddr *)&a; socklen_t len = sizeof a;
#ifdef BONES_CABLE // An app to try on a real iPhone (tools/agent/ios.mjs), never one for the store. It shares no file with the Mac, so it listens on the phone's own 127.0.0.1, which only the service behind the cable and other apps reach.
  struct sockaddr_in i = { .sin_family = AF_INET, .sin_addr.s_addr = htonl(INADDR_LOOPBACK) }; if (!strncmp(p, "cable:", 6)) { i.sin_port = htons((uint16_t)atoi(p + 6)); at = (struct sockaddr *)&i; len = sizeof i; }
#endif
  if (!t || strlen(t) < 16 || strlen(t) >= sizeof tok || strlen(p) >= sizeof a.sun_path) { fprintf(stderr, "[bones] link off: BONES_LINK needs a path under %zu bytes and BONES_LINK_TOKEN 16 to 127 characters\n", sizeof a.sun_path); return; }
  strcpy(tok, t); strcpy(a.sun_path, p); signal(SIGPIPE, SIG_IGN); int s = socket(at->sa_family, SOCK_STREAM, 0); if (s < 0) return;
#ifdef BONES_CABLE
  setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &(int){ 1 }, sizeof(int)); // it may listen again at the same place
#endif
#if defined(__ANDROID__)
  if (*p == '@') { len = (socklen_t)(offsetof(struct sockaddr_un, sun_path) + strlen(p)); *a.sun_path = 0; } // a name without a file: a computer reaches it through adb forward, and no file of an app
#endif
  mode_t m = umask(0177); int r = bind(s, at, len); umask(m);
  if (r || listen(s, 8)) { fprintf(stderr, "[bones] link off: %s: %s\n", p, strerror(errno)); close(s); return; }
  fcntl(s, F_SETFD, FD_CLOEXEC); lfd = s; }
#ifdef BONES_CABLE
// iOS takes the socket from a game that lay behind others while the phone slept, and does not say so: whenever the game comes back it listens anew.
void bones_link_again(void) { if (lfd < 0) return; hang_up(); if (lfd >= 0) close(lfd); lfd = -2; }
#endif
// Compares every byte, so timing says nothing about the token.
static int same(const char *a, size_t n) { size_t k = strlen(tok); unsigned d = (unsigned)(n ^ k); for (size_t i = 0; i < k; i++) d |= (unsigned char)tok[i] ^ (unsigned char)(i < n ? a[i] : 0); return d == 0; }
static int64_t now_ms(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1000 + t.tv_nsec / 1000000; }
// Copies the next line out. -1: no link, 0: nothing within wait_ms, else its length. With no room (n = 0) it only tells whether there is a link.
int32_t bones_plat_link_recv(uint32_t wait_ms, uint8_t *o, size_t n) {
  if (lfd == -2) start(); if (lfd < 0) return -1; if (!n) return 0; int64_t until = now_ms() + wait_ms, left;
  for (;;) {
    if (lfd < 0) return -1;
    char *e = inn ? memchr(in, '\n', inn) : NULL;
    if (e) { size_t k = (size_t)(e - in), all = k + 1; if (!authed) { if (!same(in, k)) { hang_up(); continue; } authed = 1; k = 0; } if (k > n) k = n; memcpy(o, in, k); inn -= all; memmove(in, in + all, inn); if (k) return (int32_t)k; continue; }
    if (inn == sizeof in) { hang_up(); continue; }
    struct pollfd f = { .fd = cfd >= 0 ? cfd : lfd, .events = POLLIN }; left = until - now_ms(); if (left < 0 && wait_ms) return 0; int r = poll(&f, 1, left > 0 ? (int)left : 0); if (r <= 0) return 0;
    if (cfd < 0) { if ((cfd = accept(lfd, NULL, NULL)) < 0) return 0; fcntl(cfd, F_SETFD, FD_CLOEXEC); fcntl(cfd, F_SETFL, fcntl(cfd, F_GETFL, 0) | O_NONBLOCK); continue; }
    ssize_t g = read(cfd, in + inn, sizeof in - inn); if (g > 0) inn += (size_t)g; else if (g == 0 || (errno != EINTR && errno != EAGAIN)) hang_up(); } }
// A tool that takes nothing for three seconds is hung up on, so that it cannot hold the game.
static void push(const uint8_t *p, size_t n) { while (cfd >= 0 && n) { ssize_t k = write(cfd, p, n); if (k > 0) { p += k; n -= (size_t)k; } else if (errno == EAGAIN || errno == EWOULDBLOCK) { struct pollfd f = { .fd = cfd, .events = POLLOUT }; if (poll(&f, 1, 3000) <= 0) hang_up(); } else if (errno != EINTR) hang_up(); } }
void bones_plat_link_send(const uint8_t *p, size_t n) { if (!authed) return; push(p, n); push((const uint8_t *)"\n", 1); }
#else
int32_t bones_plat_link_recv(uint32_t wait_ms, uint8_t *o, size_t n) { return -1; }
void bones_plat_link_send(const uint8_t *p, size_t n) { }
void bones_link_start(uint32_t pipelines, int drawn) { }
#endif
