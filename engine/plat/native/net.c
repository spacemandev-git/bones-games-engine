// Sockets for `plat.Net`: UDP, and a WebSocket client (RFC 6455, ws:// only). Nothing here ever blocks except the
// name lookup of a WebSocket host. Packets are opaque; engine/net checks who made them.
#include <stddef.h>
#include <stdint.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#if defined(_WIN32)
#include <winsock2.h>
#include <ws2tcpip.h>
#include <iphlpapi.h>
#include <bcrypt.h>
typedef SSIZE_T ssize_t;
#define close closesocket
#ifndef SIO_UDP_CONNRESET // not in every set of headers
#define SIO_UDP_CONNRESET _WSAIOW(IOC_VENDOR, 12)
#endif
// A socket is a small number here too, and INVALID_SOCKET becomes -1.
static int again(void) { return WSAGetLastError() == WSAEWOULDBLOCK; }
static int underway(void) { return again(); }
static int unconnected(void) { return WSAGetLastError() == WSAENOTCONN; }
static void quick(int fd) { u_long on = 1; ioctlsocket(fd, FIONBIO, &on); SetHandleInformation((HANDLE)(uintptr_t)fd, HANDLE_FLAG_INHERIT, 0); }
static void sockets_on(void) { static int on; WSADATA d; if (!on) on = !WSAStartup(MAKEWORD(2, 2), &d); }
#else
#include <arpa/inet.h>
#include <errno.h>
#include <fcntl.h>
#include <ifaddrs.h>
#include <net/if.h>
#include <netdb.h>
#include <netinet/tcp.h>
#include <poll.h>
#include <sys/socket.h>
#include <unistd.h>
#if defined(__linux__)
#include <sys/random.h>
#endif
static int again(void) { return errno == EAGAIN || errno == EWOULDBLOCK || errno == EINTR; }
static int underway(void) { return errno == EINPROGRESS; }
static int unconnected(void) { return errno == ENOTCONN; }
static void quick(int fd) { fcntl(fd, F_SETFL, fcntl(fd, F_GETFL, 0) | O_NONBLOCK); fcntl(fd, F_SETFD, FD_CLOEXEC); }
static void sockets_on(void) { }
#endif

enum { CONNECTING, OPEN_, CLOSED, MAX_FRAME = 65536, IN_CAP = 1 << 20, OUT_CAP = 1 << 20 };
// What came in and was not read yet is in[in_at..in_n]. `over`: the other side sends nothing more.
typedef struct { int fd, used, ws, state, greeted, connected, over; char host[256], path[512], accept[29]; uint8_t *in, *out; size_t in_at, in_n, out_n; } Sock;
static Sock S[64];

static Sock *get(int32_t h) { return h > 0 && h <= 64 && S[h - 1].used ? &S[h - 1] : NULL; }
static int32_t take(int fd, int ws) { for (int i = 0; i < 64; i++) if (!S[i].used) { S[i] = (Sock){ .fd = fd, .used = 1, .ws = ws, .state = ws ? CONNECTING : OPEN_ }; return i + 1; } close(fd); return -1; }

void bones_plat_net_random(uint8_t *o, size_t n) {
#if defined(_WIN32)
  while (n) { ULONG k = n < 1 << 20 ? (ULONG)n : 1 << 20; if (BCryptGenRandom(NULL, o, k, BCRYPT_USE_SYSTEM_PREFERRED_RNG)) abort(); o += k; n -= k; }
#elif defined(__linux__)
  while (n) { ssize_t k = getrandom(o, n, 0); if (k > 0) { o += k; n -= (size_t)k; } }
#else
  arc4random_buf(o, n);
#endif
}
// `lan` 0 listens on this machine only.
int32_t bones_plat_net_udp(uint32_t port, uint32_t lan) {
  sockets_on(); int fd = (int)socket(AF_INET, SOCK_DGRAM, 0), on = 1, big = 1 << 20; if (fd < 0) return -1;
  struct sockaddr_in a = { .sin_family = AF_INET, .sin_port = htons((uint16_t)port) }; a.sin_addr.s_addr = htonl(lan ? INADDR_ANY : INADDR_LOOPBACK);
  if (bind(fd, (struct sockaddr *)&a, sizeof a)) { close(fd); return -1; }
  setsockopt(fd, SOL_SOCKET, SO_BROADCAST, (void *)&on, sizeof on); setsockopt(fd, SOL_SOCKET, SO_RCVBUF, (void *)&big, sizeof big); quick(fd);
#if defined(_WIN32)
  BOOL no = 0; DWORD got; WSAIoctl(fd, SIO_UDP_CONNRESET, &no, sizeof no, NULL, 0, &got, NULL, NULL); // or a player who left makes the next read fail
#endif
  return take(fd, 0); }

void bones_plat_net_close(int32_t h);
int32_t bones_plat_net_ws(const uint8_t *u, size_t n) {
  char url[1024]; if (n >= sizeof url || n < 6 || memcmp(u, "ws://", 5)) return -1; memcpy(url, u, n); url[n] = 0; for (size_t i = 0; i < n; i++) if (url[i] <= ' ') return -1;
  char *h = url + 5, *slash = strchr(h, '/'), path[512] = "/", port[8] = "80"; if (slash && strlen(slash) >= sizeof path) return -1; if (slash) { snprintf(path, sizeof path, "%s", slash); *slash = 0; }
  char name[256]; if (strlen(h) >= sizeof name) return -1; snprintf(name, sizeof name, "%s", h); char *c = strrchr(h, ':'); if (c) { snprintf(port, sizeof port, "%s", c + 1); *c = 0; }
  struct addrinfo hint = { .ai_socktype = SOCK_STREAM, .ai_family = AF_UNSPEC }, *r = NULL; sockets_on(); if (getaddrinfo(h, port, &hint, &r) || !r) return -1;
  int32_t k = -1; for (struct addrinfo *p = r; p && k < 0; p = p->ai_next) { if (p->ai_family != AF_INET && p->ai_next) continue; int fd = (int)socket(p->ai_family, SOCK_STREAM, 0), on = 1; if (fd < 0) continue; quick(fd); setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, (void *)&on, sizeof on);
#if defined(SO_NOSIGPIPE)
    setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &on, sizeof on);
#endif
    if (connect(fd, p->ai_addr, (socklen_t)p->ai_addrlen) && !underway()) { close(fd); continue; } k = take(fd, 1); }
  freeaddrinfo(r); if (k < 0) return -1; Sock *s = get(k); s->in = malloc(IN_CAP); s->out = malloc(OUT_CAP); if (!s->in || !s->out) { bones_plat_net_close(k); return -1; } snprintf(s->host, sizeof s->host, "%s", name); snprintf(s->path, sizeof s->path, "%s", path); return k; }

static void fail(Sock *s) { s->state = CLOSED; }
static int put(Sock *s, const void *p, size_t n) { if (s->out_n + n > OUT_CAP) return 0; memcpy(s->out + s->out_n, p, n); s->out_n += n; return 1; }
static void drain(Sock *s) { size_t k = 0; int flags = 0;
#if defined(MSG_NOSIGNAL)
  flags = MSG_NOSIGNAL;
#endif
  while (k < s->out_n) { ssize_t w = send(s->fd, (void *)(s->out + k), s->out_n - k, flags); if (w > 0) k += (size_t)w; else { if (!again() && !unconnected()) fail(s); break; } }
  memmove(s->out, s->out + k, s->out_n - k); s->out_n -= k; }
static int frame(Sock *s, uint8_t op, const uint8_t *p, size_t n) { uint8_t h[8]; size_t k = 2; h[0] = 0x80 | op; if (n < 126) h[1] = 0x80 | (uint8_t)n; else { h[1] = 0x80 | 126; h[2] = (uint8_t)(n >> 8); h[3] = (uint8_t)n; k = 4; }
  if (n >= MAX_FRAME || s->out_n + k + 4 + n > OUT_CAP) return 0; uint8_t m[4]; bones_plat_net_random(m, 4); put(s, h, k); put(s, m, 4); for (size_t i = 0; i < n; i++) s->out[s->out_n++] = p[i] ^ m[i & 3]; return 1; }
static void ws_base64(const uint8_t *src, size_t n, char *out) {
  static const char letters[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  for (size_t i = 0; i < n; i += 3) {
    uint32_t v = (uint32_t)src[i] << 16;
    if (i + 1 < n) v |= (uint32_t)src[i + 1] << 8;
    if (i + 2 < n) v |= src[i + 2];
    *out++ = letters[v >> 18]; *out++ = letters[v >> 12 & 63];
    *out++ = i + 1 < n ? letters[v >> 6 & 63] : '='; *out++ = i + 2 < n ? letters[v & 63] : '=';
  }
  *out = 0;
}

// RFC 6455, section 4.1. SHA-1 is required here for protocol identification only.
// A 24-byte client key and the 36-byte GUID always occupy two padded blocks.
static uint32_t ws_rol(uint32_t x, unsigned n) { return (x << n) | (x >> (32 - n)); }
static void ws_accept(const char key[24], char out[29]) {
  uint8_t msg[128] = {0}, digest[20];
  memcpy(msg, key, 24); memcpy(msg + 24, "258EAFA5-E914-47DA-95CA-C5AB0DC85B11", 36);
  msg[60] = 0x80; msg[126] = 1; msg[127] = 0xe0; // 480 bits
  uint32_t h[] = { 0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0 };
  for (int off = 0; off < 128; off += 64) {
    uint32_t w[80] = {0}, a = h[0], b = h[1], c = h[2], d = h[3], e = h[4];
    for (int i = 0; i < 64; i++) w[i/4] = w[i/4] << 8 | msg[off + i];
    for (int i = 16; i < 80; i++) w[i] = ws_rol(w[i-3] ^ w[i-8] ^ w[i-14] ^ w[i-16], 1);
    for (int i = 0; i < 80; i++) {
      uint32_t f;
      if (i < 20) f = 0x5a827999u + ((b & c) | (~b & d));
      else if (i < 40) f = 0x6ed9eba1u + (b ^ c ^ d);
      else if (i < 60) f = 0x8f1bbcdcu + ((b & c) | (b & d) | (c & d));
      else f = 0xca62c1d6u + (b ^ c ^ d);
      uint32_t t = ws_rol(a, 5) + f + e + w[i]; e = d; d = c; c = ws_rol(b, 30); b = a; a = t;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e;
  }
  for (int i = 0; i < 20; i++) digest[i] = (uint8_t)(h[i/4] >> (24 - 8*(i%4)));
  ws_base64(digest, sizeof digest, out);
}

static int ws_word(const uint8_t *a, const uint8_t *end, const char *lower) {
  if ((size_t)(end - a) != strlen(lower)) return 0;
  for (; a < end; a++) if ((*a >= 'A' && *a <= 'Z' ? *a + 32 : *a) != *lower++) return 0;
  return 1;
}
static int ws_has(const uint8_t *a, const uint8_t *end, const char *word) {
  while (a < end) {
    const uint8_t *comma = memchr(a, ',', (size_t)(end - a)), *b = comma ? comma : end;
    while (a < b && (*a == ' ' || *a == '\t')) a++;
    while (b > a && (b[-1] == ' ' || b[-1] == '\t')) b--;
    if (ws_word(a, b, word)) return 1;
    if (!comma) break;
    a = comma + 1;
  }
  return 0;
}
static int ws_upgrade(const uint8_t *p, size_t n, const char *accept) {
  if (n < 17 || memcmp(p, "HTTP/1.1 101 ", 13)) return 0;
  const uint8_t *end = p + n;
  int first = 1, upgrade = 0, connection = 0, answer = 0;
  while (p < end) {
    const uint8_t *line = p;
    while (p < end && *p != '\r') {
      if ((*p < 32 && *p != '\t') || *p == 127) return 0;
      p++;
    }
    const uint8_t *b = p;
    if (end - p < 2 || p[1] != '\n') return 0;
    p += 2;
    if (first) { first = 0; continue; }
    if (line == b) return p == end && upgrade && connection && answer;
    const uint8_t *colon = memchr(line, ':', (size_t)(b - line));
    if (!colon || colon == line) return 0;
    for (const uint8_t *k = line; k < colon; k++) if (*k == ' ' || *k == '\t') return 0;
    const uint8_t *a = colon + 1;
    while (a < b && (*a == ' ' || *a == '\t')) a++;
    while (b > a && (b[-1] == ' ' || b[-1] == '\t')) b--;
    if (ws_word(line, colon, "upgrade")) upgrade |= ws_has(a, b, "websocket");
    else if (ws_word(line, colon, "connection")) connection |= ws_has(a, b, "upgrade");
    else if (ws_word(line, colon, "sec-websocket-accept")) {
      if (answer || b - a != 28 || memcmp(a, accept, 28)) return 0;
      answer = 1;
    } else if (ws_word(line, colon, "sec-websocket-protocol") || ws_word(line, colon, "sec-websocket-extensions")) return 0;
  }
  return 0;
}

static void turn(Sock *s) { // connect, greet, read, write
  if (s->state == CLOSED) return;
  if (!s->connected) { int e = 0; socklen_t l = sizeof e; if (getsockopt(s->fd, SOL_SOCKET, SO_ERROR, (void *)&e, &l) || e) { fail(s); return; } struct sockaddr_storage a; l = sizeof a; if (getpeername(s->fd, (struct sockaddr *)&a, &l)) return; s->connected = 1;
    uint8_t r[16]; char key[25], req[1400]; bones_plat_net_random(r, sizeof r); ws_base64(r, sizeof r, key); ws_accept(key, s->accept);
    int n = snprintf(req, sizeof req, "GET %s HTTP/1.1\r\nHost: %s\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n", s->path, s->host, key); put(s, req, (size_t)n); }
  drain(s);
  // Moving the rest down only now and then keeps a flood of tiny frames cheap.
  if (s->in_at == s->in_n) s->in_at = s->in_n = 0; else if (s->in_at > IN_CAP / 2) { s->in_n -= s->in_at; memmove(s->in, s->in + s->in_at, s->in_n); s->in_at = 0; }
  size_t before = s->in_n;
  while (s->in_n < IN_CAP && !s->over) { ssize_t k = recv(s->fd, (void *)(s->in + s->in_n), IN_CAP - s->in_n, 0); if (k > 0) s->in_n += (size_t)k; else { if (k == 0 || !again()) s->over = 1; break; } }
  if (s->over && s->in_at == s->in_n) fail(s);
  if (!s->greeted) {
    for (size_t i = before > 3 ? before : 3; i < s->in_n && i < 16384; i++) if (!memcmp(s->in + i - 3, "\r\n\r\n", 4)) {
      if (!ws_upgrade(s->in, i + 1, s->accept)) { fail(s); return; }
      s->greeted = 1; if (s->state != CLOSED) s->state = OPEN_; s->in_at = i + 1; return;
    }
    if (s->in_n >= 16384 || s->over) fail(s);
  }
}

// 0 connecting, 1 open, 2 closed.
int32_t bones_plat_net_state(int32_t h) { Sock *s = get(h); if (!s) return 2; if (s->ws) turn(s); return s->state; }
uint32_t bones_plat_net_port(int32_t h) { Sock *s = get(h); struct sockaddr_in a; socklen_t l = sizeof a; return s && !getsockname(s->fd, (struct sockaddr *)&a, &l) ? ntohs(a.sin_port) : 0; }
int32_t bones_plat_net_send(int32_t h, uint32_t ip, uint32_t port, const uint8_t *p, size_t n) { Sock *s = get(h); if (!s) return -1;
  if (s->ws) { if (s->state != OPEN_ || !frame(s, 2, p, n)) return -1; drain(s); return 0; }
  struct sockaddr_in a = { .sin_family = AF_INET, .sin_port = htons((uint16_t)port) }; a.sin_addr.s_addr = htonl(ip); return sendto(s->fd, (const void *)p, n, 0, (struct sockaddr *)&a, sizeof a) < 0 ? -1 : 0; }
// Size of the next packet, copied to `o`, or -1 when there is none. `from` gets address and port (UDP).
int32_t bones_plat_net_recv(int32_t h, uint32_t *from, size_t fn, uint8_t *o, size_t cap) { Sock *s = get(h); if (!s || fn < 2) return -1; from[0] = from[1] = 0;
  if (!s->ws) { struct sockaddr_in a; socklen_t l = sizeof a; ssize_t k = recvfrom(s->fd, (void *)o, cap, 0, (struct sockaddr *)&a, &l);
#if defined(_WIN32)
    if (k < 0 && WSAGetLastError() == WSAEMSGSIZE) k = (ssize_t)cap; // the others cut a long packet off and say nothing
#endif
    if (k < 0) return -1; from[0] = ntohl(a.sin_addr.s_addr); from[1] = ntohs(a.sin_port); return (int32_t)k; }
  turn(s); if (!s->greeted) return -1;
  for (;;) { const uint8_t *p = s->in + s->in_at; size_t have = s->in_n - s->in_at, n = have > 1 ? p[1] & 127 : 0, k = n == 126 ? 4 : 2; if (have >= k && k == 4) n = (size_t)p[2] << 8 | p[3];
    // Servers do not mask. Messages in pieces or over 64 KB are not ours: the relay sends every packet whole.
    uint8_t op = have ? p[0] & 15 : 0; if (have > 1 && ((p[0] & 0xf0) != 0x80 || p[1] >= 127 || !op)) { fail(s); s->over = 1; s->in_at = s->in_n; return -1; }
    if (have < k || have < k + n) { if (s->over) fail(s); return -1; }
    s->in_at += k + n; if (op == 2 && n <= cap) { if (n) memcpy(o, p + k, n); return (int32_t)n; } if (op == 9 && n < 126) frame(s, 10, p + k, n); else if (op == 8) { fail(s); s->over = 1; s->in_at = s->in_n; return -1; } } }
void bones_plat_net_wait(uint32_t ms) {
#if defined(_WIN32)
  Sleep(ms > INT_MAX ? INT_MAX : ms);
#else
  poll(NULL, 0, ms > INT_MAX ? INT_MAX : (int)ms);
#endif
}
void bones_plat_net_close(int32_t h) { Sock *s = get(h); if (!s) return; if (s->ws && s->state == OPEN_) { frame(s, 8, NULL, 0); drain(s); } close(s->fd); free(s->in); free(s->out); *s = (Sock){ 0 }; }
// Broadcast addresses of the networks this machine is on, or its own addresses there.
#if defined(_WIN32)
static uint32_t networks(uint32_t *o, size_t n, int own) { ULONG size = 1 << 16; IP_ADAPTER_ADDRESSES *l = malloc(size), *p; uint32_t k = 0; ULONG flags = GAA_FLAG_SKIP_ANYCAST | GAA_FLAG_SKIP_MULTICAST | GAA_FLAG_SKIP_DNS_SERVER;
  if (l && GetAdaptersAddresses(AF_INET, flags, NULL, l, &size) == ERROR_BUFFER_OVERFLOW) { free(l); l = malloc(size); } if (!l || GetAdaptersAddresses(AF_INET, flags, NULL, l, &size)) { free(l); return 0; }
  for (p = l; p; p = p->Next) if (p->OperStatus == IfOperStatusUp && p->IfType != IF_TYPE_SOFTWARE_LOOPBACK) for (IP_ADAPTER_UNICAST_ADDRESS *a = p->FirstUnicastAddress; a && k < n; a = a->Next) if (a->OnLinkPrefixLength && a->OnLinkPrefixLength < 31) o[k++] = ntohl(((struct sockaddr_in *)a->Address.lpSockaddr)->sin_addr.s_addr) | (own ? 0 : 0xffffffffu >> a->OnLinkPrefixLength);
  free(l); return k; }
#else
static uint32_t networks(uint32_t *o, size_t n, int own) { struct ifaddrs *l, *p; uint32_t k = 0; if (getifaddrs(&l)) return 0; for (p = l; p && k < n; p = p->ifa_next) if (p->ifa_addr && p->ifa_addr->sa_family == AF_INET && (p->ifa_flags & IFF_BROADCAST) && (p->ifa_flags & IFF_UP) && p->ifa_broadaddr) o[k++] = ntohl(((struct sockaddr_in *)(own ? p->ifa_addr : p->ifa_broadaddr))->sin_addr.s_addr); freeifaddrs(l); return k; }
#endif
uint32_t bones_plat_net_nearby(uint32_t *o, size_t n) { return networks(o, n, 0); }
uint32_t bones_plat_net_addresses(uint32_t *o, size_t n) { return networks(o, n, 1); }
uint32_t bones_plat_net_lookup(const uint8_t *s, size_t n) {
  char name[256]; if (n < 1 || n >= sizeof name || memchr(s, 0, n)) return 0; memcpy(name, s, n); name[n] = 0; struct addrinfo hint = { .ai_socktype = SOCK_DGRAM, .ai_family = AF_INET }, *r = NULL; sockets_on(); if (getaddrinfo(name, NULL, &hint, &r) || !r) return 0;
  uint32_t ip = ntohl(((struct sockaddr_in *)r->ai_addr)->sin_addr.s_addr); freeaddrinfo(r); return ip; }
// The browser's WebRTC. Here `engine/net` makes such lines itself, over UDP.
int32_t bones_plat_net_peer(uint32_t calls, const uint8_t *s, size_t n) { (void)calls; (void)s; (void)n; return -1; }
int32_t bones_plat_net_card(int32_t h, uint8_t *o, size_t n) { (void)h; (void)o; (void)n; return 0; }
int32_t bones_plat_net_meet(int32_t h, const uint8_t *s, size_t n) { (void)h; (void)s; (void)n; return -1; }
