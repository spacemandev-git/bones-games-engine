// Questions to a site over HTTPS, `plat.Ask`. First the rules, the same for every system, then the part of each: libcurl on Linux when the machine has it, WinHTTP on Windows,
// HttpURLConnection on Android; ask.m has Apple's. No TLS of our own, and none that a game would have to bring along.
#include "ask.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#if defined(__linux__)
#include <pthread.h>
#include <signal.h>
#endif

enum { PLACES = 16, URL_MOST = 4096, LINES_MOST = 16384, BYTES_MOST = 64 << 20, KEPT_MOST = 65536, LAST_MS = 400 };
static Ask *asks[PLACES]; static uint32_t ticket_of[PLACES], serial;

static void drop(Ask *a) { if (SDL_AddAtomicInt(&a->hands, -1) != 1) return; free(a->url); free(a->lines); free(a->body); free(a->got); free(a); }
void ask_say(const Ask *a, const char *why) { if (!SDL_GetAtomicInt((SDL_AtomicInt *)&a->stop)) fprintf(stderr, "[bones] no answer from %s: %s\n", a->host, why); }
int ask_take(Ask *a, const void *p, size_t n) {
  if (SDL_GetAtomicInt(&a->stop)) return 0;
  if (n > a->most - a->got_n) { a->much = 1; return 0; }
  if (a->got_n + n > a->got_cap) { size_t c = a->got_cap ? a->got_cap * 2 : 16384; while (c < a->got_n + n) c *= 2; uint8_t *b = realloc(a->got, c); if (!b) return 0; a->got = b; a->got_cap = c; }
  if (n) memcpy(a->got + a->got_n, p, n);
  a->got_n += n; return 1; }

// Anything else than a number or a date as HTTP writes it says nothing.
void ask_later(Ask *a, const char *s, size_t n) {
  char t[48], m[4]; int y = 0, d = 0, h = 0, i = 0, c = 0, k = 0; while (n && (*s == ' ' || *s == '\t')) s++, n--;
  while (n && (unsigned char)s[n - 1] <= ' ') n--;
  if (!n || n >= sizeof t) return;
  memcpy(t, s, n); t[n] = 0; if (strspn(t, "0123456789") == n) { a->retry = n > 9 ? 999999999 : (uint32_t)strtoul(t, NULL, 10); return; }
  if (sscanf(t, "%*3s, %2d %3s %4d %2d:%2d:%2d GMT%n", &d, m, &y, &h, &i, &c, &k) != 6 || (size_t)k != n) return;
  const char *months = "JanFebMarAprMayJunJulAugSepOctNovDec", *at = strstr(months, m); if (!at || strlen(m) != 3 || (at - months) % 3) return;
  const SDL_DateTime then = { .year = y, .month = (int)(at - months) / 3 + 1, .day = d, .hour = h, .minute = i, .second = c }; SDL_Time t0, t1; if (!SDL_GetCurrentTime(&t0) || !SDL_DateTimeToTime(&then, &t1) || t1 <= t0) return;
  t1 = (t1 - t0 + SDL_NS_PER_SECOND - 1) / SDL_NS_PER_SECOND; a->retry = t1 > 999999999 ? 999999999 : (uint32_t)t1; }

static int digit(char c) { return c >= '0' && c <= '9'; }
static int letter(char c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'); }
// Takes the address apart and puts it together again, so that every system reads the same host in it. Nothing but https, and http to this machine itself.
static int address(Ask *a, const uint8_t *u, size_t n) {
  if (n >= URL_MOST) return 0;
  for (size_t i = 0; i < n; i++) if (u[i] <= ' ' || u[i] > '~' || strchr("\"#<>\\^`{|}", u[i])) return 0;
  char *t = malloc(n + 3); if (!t) return 0;
  memcpy(t, u, n); t[n] = 0; a->url = t; a->secure = !strncmp(t, "https://", 8); if (!a->secure && strncmp(t, "http://", 7)) return 0;
  char *h = t + (a->secure ? 8 : 7), *e = h; if (*e == '[') { e++; while (SDL_isxdigit(*e) || *e == ':' || *e == '.') e++; if (*e++ != ']') return 0; } else while (letter(*e) || digit(*e) || *e == '.' || *e == '-') e++;
  size_t k = (size_t)(e - h); if (!k || k >= sizeof a->host) return 0;
  memcpy(a->host, h, k); a->port = a->secure ? 443 : 80;
  if (*e == ':') { int p = 0, m = 0; for (e++; digit(*e) && m < 6; m++) p = p * 10 + *e++ - '0'; if (!m || p < 1 || p > 65535) return 0; a->port = p; }
  if (*e && *e != '/' && *e != '?') return 0;
  if (*e != '/') { memmove(e + 1, e, strlen(e) + 1); *e = '/'; }
  a->path = e; return a->secure || !SDL_strcasecmp(a->host, "localhost") || !strcmp(a->host, "127.0.0.1") || !strcmp(a->host, "[::1]"); }
// `Name: value`, one a line. Those that say where a message ends or how it is packed are the system's.
static int header(Ask *a, char *l) {
  static const char *const ours[] = { "host", "content-length", "transfer-encoding", "connection", "expect", "upgrade", "te", "trailer", "accept-encoding" };
  char *c = l; while (letter(*c) || digit(*c) || (*c && strchr("!#$%&'*+-.^_`|~", *c))) c++;
  if (c == l || *c != ':' || a->headers == ASK_HEADERS - 2) return 0;
  *c++ = 0; while (*c == ' ') c++;
  size_t n = strlen(c); while (n && c[n - 1] == ' ') c[--n] = 0;
  if (!n) return 0;
  for (size_t i = 0; i < n; i++) if (c[i] < ' ' || c[i] > '~') return 0;
  for (size_t i = 0; i < sizeof ours / sizeof *ours; i++) if (!SDL_strcasecmp(l, ours[i])) return 0;
  a->name[a->headers] = l; a->value[a->headers++] = c; return 1; }
static void unless(Ask *a, const char *name, const char *value) { for (int i = 0; i < a->headers; i++) if (!SDL_strcasecmp(a->name[i], name)) return; a->name[a->headers] = name; a->value[a->headers++] = value; }
static int sense(Ask *a, const uint8_t *u, size_t un, const uint8_t *m, size_t mn, const uint8_t *h, size_t hn, const uint8_t *b, size_t bn) {
  static const char *const methods[] = { "GET", "POST", "PUT", "DELETE" }; int known = 0;
  for (int i = 0; i < 4; i++) if (mn == strlen(methods[i]) && !memcmp(m, methods[i], mn)) { strcpy(a->method, methods[i]); known = 1; }
  if (!known || !address(a, u, un) || hn > LINES_MOST || (hn && memchr(h, 0, hn)) || bn > BYTES_MOST || (bn && !strcmp(a->method, "GET"))) return 0;
  if (!(a->lines = malloc(hn + 1))) return 0;
  if (hn) memcpy(a->lines, h, hn);
  a->lines[hn] = 0;
  for (char *l = a->lines, *e; *l; l = e) { e = strchr(l, '\n'); if (e) *e++ = 0; else e = l + strlen(l); if (*l && !header(a, l)) return 0; }
  unless(a, "User-Agent", "Bones"); if (bn) { if (!(a->body = malloc(bn))) return 0; memcpy(a->body, b, bn); a->body_n = bn; unless(a, "Content-Type", "application/octet-stream"); }
  return 1; }

static int SDLCALL ask_run(void *p) {
#if defined(__linux__) // Android too
  // Whoever writes to a line that the site has torn down gets SIGPIPE, which ends a program; libcurl with OpenSSL does not always keep it away. Here alone it is held back, and it goes with this thread.
  sigset_t torn; sigemptyset(&torn); sigaddset(&torn, SIGPIPE); pthread_sigmask(SIG_BLOCK, &torn, NULL);
#endif
  Ask *a = p; int32_t s = ask_go(a);
  a->state = a->much ? TOO_MUCH : s == 301 || s == 302 || s == 303 || s == 307 || s == 308 ? MOVED : s ? s : NO_SITE;
  SDL_SetAtomicInt(&a->done, 1); drop(a); return 0; }
int32_t bones_plat_net_ask_state(uint32_t t);
static Ask *asked(uint32_t t) { return t && ticket_of[t % PLACES] == t ? asks[t % PLACES] : NULL; }
// The end of a program that has asked with `keep` waits for these questions, but not for long: they have 0.4 s together, and what is left is broken off.
static void ask_last(void) {
  static int once; if (once) return;
  once = 1; const uint64_t end = SDL_GetTicks() + LAST_MS;
  for (int i = 0; i < PLACES; i++) while (asks[i] && asks[i]->keep && !asks[i]->over && !SDL_GetAtomicInt(&asks[i]->done) && SDL_GetTicks() < end) SDL_Delay(2); }
uint32_t bones_plat_net_ask(const uint8_t *u, size_t un, const uint8_t *m, size_t mn, const uint8_t *h, size_t hn, const uint8_t *b, size_t bn, uint32_t most, uint32_t ms, uint32_t keep) {
  uint32_t i = 0; while (i < PLACES && asks[i]) i++;
  Ask *a = i < PLACES ? calloc(1, sizeof *a) : NULL; if (!a) return 0;
  a->most = most < BYTES_MOST ? most : BYTES_MOST; a->ms = ms < 100 ? 100 : ms > 600000 ? 600000 : ms; a->end = SDL_GetTicks() + a->ms; SDL_SetAtomicInt(&a->hands, 1);
  if (++serial > UINT32_MAX / PLACES - 1) serial = 1;
  asks[i] = a; ticket_of[i] = serial * PLACES + i;
  if (!sense(a, u, un, m, mn, h, hn, b, bn)) { a->over = NO_SENSE; return ticket_of[i]; }
  if (keep & 1) { // as many bytes as browsers allow, so that a game is refused here, too
    static int ends; size_t n = bn; for (int k = 0; k < PLACES; k++) if (asks[k] && asks[k]->keep && !bones_plat_net_ask_state(ticket_of[k])) n += asks[k]->body_n;
    if (n > KEPT_MOST) { a->over = TOO_LONG_KEPT; return ticket_of[i]; }
    a->keep = 1; if (!ends) ends = !atexit(ask_last); }
  SDL_SetAtomicInt(&a->hands, 2); SDL_Thread *t = SDL_CreateThread(ask_run, "bones ask", a);
  if (t) SDL_DetachThread(t); else { SDL_SetAtomicInt(&a->hands, 1); a->over = TOO_MANY; }
  return ticket_of[i]; }
int32_t bones_plat_net_ask_state(uint32_t t) {
  Ask *a = asked(t); if (!a) return TOO_MANY;
  if (!a->over) { if (SDL_GetAtomicInt(&a->done)) a->over = a->state; else if (SDL_GetTicks() > a->end) { a->over = NO_TIME; SDL_SetAtomicInt(&a->stop, 1); } }
  return a->over; }
uint32_t bones_plat_net_ask_retry(uint32_t t) { return bones_plat_net_ask_state(t) > 0 ? asked(t)->retry : 0; }
uint32_t bones_plat_net_ask_size(uint32_t t) { return bones_plat_net_ask_state(t) > 0 ? (uint32_t)asked(t)->got_n : 0; }
uint32_t bones_plat_net_ask_end(uint32_t t, uint8_t *o, size_t n) {
  size_t k = bones_plat_net_ask_size(t); Ask *a = asked(t); if (!a) return 0;
  if (k > n) k = n;
  if (k) memcpy(o, a->got, k);
  SDL_SetAtomicInt(&a->stop, 1); asks[t % PLACES] = NULL; drop(a); return (uint32_t)k; }

#if defined(__APPLE__)
// ask.m
#elif defined(_WIN32)
#include <windows.h>
#include <winhttp.h>
static wchar_t *wide(const char *s) { size_t n = strlen(s) + 1; wchar_t *w = malloc(n * sizeof *w); for (size_t i = 0; w && i < n; i++) w[i] = (unsigned char)s[i]; return w; }
static int32_t unheard(Ask *a) {
  DWORD e = GetLastError(); if (SDL_GetAtomicInt(&a->stop)) return NO_SITE;
  char s[48]; snprintf(s, sizeof s, "WinHTTP says %lu", (unsigned long)e); ask_say(a, s);
  return e == ERROR_WINHTTP_TIMEOUT ? NO_TIME : e == ERROR_WINHTTP_SECURE_FAILURE || e == ERROR_WINHTTP_CLIENT_AUTH_CERT_NEEDED ? NO_TRUST : NO_SITE; }
static int32_t heard(Ask *a, HINTERNET q) {
  DWORD never = WINHTTP_DISABLE_REDIRECTS | WINHTTP_DISABLE_COOKIES | WINHTTP_DISABLE_AUTHENTICATION; if (!WinHttpSetOption(q, WINHTTP_OPTION_DISABLE_FEATURE, &never, sizeof never)) return unheard(a);
  for (int i = 0; i < a->headers; i++) { size_t n = strlen(a->name[i]) + strlen(a->value[i]) + 5; char *l = malloc(n); if (!l) return NO_SITE; snprintf(l, n, "%s: %s\r\n", a->name[i], a->value[i]); wchar_t *w = wide(l); free(l);
    BOOL ok = w && WinHttpAddRequestHeaders(q, w, (DWORD)-1, WINHTTP_ADDREQ_FLAG_ADD | WINHTTP_ADDREQ_FLAG_REPLACE); free(w); if (!ok) return unheard(a); }
  if (!WinHttpSendRequest(q, WINHTTP_NO_ADDITIONAL_HEADERS, 0, a->body_n ? a->body : WINHTTP_NO_REQUEST_DATA, (DWORD)a->body_n, (DWORD)a->body_n, 0) || !WinHttpReceiveResponse(q, NULL)) return unheard(a);
  DWORD state = 0, size = sizeof state; if (!WinHttpQueryHeaders(q, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER, WINHTTP_HEADER_NAME_BY_INDEX, &state, &size, WINHTTP_NO_HEADER_INDEX)) return unheard(a);
  wchar_t w[48]; char t[48]; size = sizeof w; if (WinHttpQueryHeaders(q, WINHTTP_QUERY_RETRY_AFTER, WINHTTP_HEADER_NAME_BY_INDEX, w, &size, WINHTTP_NO_HEADER_INDEX)) { size_t n = 0; for (; n < size / sizeof *w; n++) t[n] = w[n] < 128 ? (char)w[n] : '?'; ask_later(a, t, n); }
  // A site that hangs up in the middle looks like one that is done, so what came is counted against what it promised. These answers name a length and never have a body.
  DWORD whole = 0; size = sizeof whole; if (state == 204 || state == 304 || !strcmp(a->method, "HEAD") || !WinHttpQueryHeaders(q, WINHTTP_QUERY_CONTENT_LENGTH | WINHTTP_QUERY_FLAG_NUMBER, WINHTTP_HEADER_NAME_BY_INDEX, &whole, &size, WINHTTP_NO_HEADER_INDEX)) whole = 0;
  for (;;) { uint8_t b[16384]; DWORD n = 0; if (!WinHttpReadData(q, b, sizeof b, &n)) return unheard(a);
    if (!n && a->got_n < whole) { ask_say(a, "it hung up before the end"); return NO_SITE; }
    if (!n) return (int32_t)state;
    if (!ask_take(a, b, n)) return NO_SITE; } }
int32_t ask_go(Ask *a) {
  HINTERNET all = WinHttpOpen(NULL, a->secure ? WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY : WINHTTP_ACCESS_TYPE_NO_PROXY, WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0), site = NULL, q = NULL; if (!all) return unheard(a);
  // Windows 10 before 1903 knows no TLS 1.3 and refuses the whole wish.
  DWORD kinds = WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2 | WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_3; if (!WinHttpSetOption(all, WINHTTP_OPTION_SECURE_PROTOCOLS, &kinds, sizeof kinds)) { kinds = WINHTTP_FLAG_SECURE_PROTOCOL_TLS1_2; WinHttpSetOption(all, WINHTTP_OPTION_SECURE_PROTOCOLS, &kinds, sizeof kinds); }
  int ms = (int)a->ms; WinHttpSetTimeouts(all, ms, ms, ms, ms);
  wchar_t *h = wide(a->host), *m = wide(a->method), *p = wide(a->path); int32_t s;
  if (h && m && p && (site = WinHttpConnect(all, h, (INTERNET_PORT)a->port, 0)) && (q = WinHttpOpenRequest(site, m, p, NULL, WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES, WINHTTP_FLAG_ESCAPE_DISABLE | (a->secure ? WINHTTP_FLAG_SECURE : 0)))) s = heard(a, q); else s = unheard(a);
  if (q) WinHttpCloseHandle(q);
  if (site) WinHttpCloseHandle(site);
  WinHttpCloseHandle(all); free(h); free(m); free(p); return s; }
#elif defined(__ANDROID__)
// Java's own class, called from here: it needs no Java of ours. A phone lets no app speak plain http, not even with itself, unless its manifest says so.
#include <jni.h>
// What was thrown, as one of our numbers, or 0.
static int32_t thrown(Ask *a, JNIEnv *e) {
  jthrowable x = (*e)->ExceptionOccurred(e); if (!x) return 0;
  (*e)->ExceptionClear(e); jclass trust = (*e)->FindClass(e, "javax/net/ssl/SSLException"), late = (*e)->FindClass(e, "java/net/SocketTimeoutException"), c = (*e)->GetObjectClass(e, x);
  int32_t s = trust && (*e)->IsInstanceOf(e, x, trust) ? NO_TRUST : late && (*e)->IsInstanceOf(e, x, late) ? NO_TIME : NO_SITE;
  jmethodID say = (*e)->GetMethodID(e, c, "toString", "()Ljava/lang/String;"); jstring w = say ? (*e)->CallObjectMethod(e, x, say) : NULL; const char *t = w && !(*e)->ExceptionCheck(e) ? (*e)->GetStringUTFChars(e, w, NULL) : NULL;
  if (t) { ask_say(a, t); (*e)->ReleaseStringUTFChars(e, w, t); }
  if ((*e)->ExceptionCheck(e)) (*e)->ExceptionClear(e);
  return s; }
#define ID(c, name, sig) (*e)->GetMethodID(e, c, name, sig)
#define TEXT(s) (*e)->NewStringUTF(e, s)
#define OR_OUT do { if ((s = thrown(a, e))) goto out; } while (0)
#define DO(...) do { (*e)->CallVoidMethod(e, __VA_ARGS__); OR_OUT; } while (0)
int32_t ask_go(Ask *a) {
  JNIEnv *e = SDL_GetAndroidJNIEnv(); if (!e) return NO_WAY;
  if ((*e)->PushLocalFrame(e, 128)) { thrown(a, e); return NO_WAY; }
  int32_t s = 0, state = 0; jobject c = NULL; jclass U = (*e)->FindClass(e, "java/net/URL"), H = (*e)->FindClass(e, "java/net/HttpURLConnection"), I = (*e)->FindClass(e, "java/io/InputStream"), O = (*e)->FindClass(e, "java/io/OutputStream"); OR_OUT;
  jobject u = (*e)->NewObject(e, U, ID(U, "<init>", "(Ljava/lang/String;)V"), TEXT(a->url)); OR_OUT;
  c = (*e)->CallObjectMethod(e, u, ID(U, "openConnection", "()Ljava/net/URLConnection;")); OR_OUT;
  DO(c, ID(H, "setRequestMethod", "(Ljava/lang/String;)V"), TEXT(a->method)); DO(c, ID(H, "setInstanceFollowRedirects", "(Z)V"), JNI_FALSE); DO(c, ID(H, "setUseCaches", "(Z)V"), JNI_FALSE);
  DO(c, ID(H, "setConnectTimeout", "(I)V"), (jint)a->ms); DO(c, ID(H, "setReadTimeout", "(I)V"), (jint)a->ms);
  for (int i = 0; i < a->headers; i++) DO(c, ID(H, "setRequestProperty", "(Ljava/lang/String;Ljava/lang/String;)V"), TEXT(a->name[i]), TEXT(a->value[i]));
  if (a->body_n) { DO(c, ID(H, "setDoOutput", "(Z)V"), JNI_TRUE); jobject o = (*e)->CallObjectMethod(e, c, ID(H, "getOutputStream", "()Ljava/io/OutputStream;")); OR_OUT;
    jbyteArray b = (*e)->NewByteArray(e, (jsize)a->body_n); OR_OUT; (*e)->SetByteArrayRegion(e, b, 0, (jsize)a->body_n, (const jbyte *)a->body); DO(o, ID(O, "write", "([B)V"), b); DO(o, ID(O, "close", "()V")); }
  state = (*e)->CallIntMethod(e, c, ID(H, "getResponseCode", "()I")); OR_OUT; if (state < 100) { s = NO_SITE; goto out; }
  jstring w = (*e)->CallObjectMethod(e, c, ID(H, "getHeaderField", "(Ljava/lang/String;)Ljava/lang/String;"), TEXT("Retry-After")); OR_OUT;
  if (w) { const char *t = (*e)->GetStringUTFChars(e, w, NULL); if (t) { ask_later(a, t, strlen(t)); (*e)->ReleaseStringUTFChars(e, w, t); } }
  // It hands out the body of a failure somewhere else, and nothing at all when there is none.
  jobject in = (*e)->CallObjectMethod(e, c, state >= 400 ? ID(H, "getErrorStream", "()Ljava/io/InputStream;") : ID(H, "getInputStream", "()Ljava/io/InputStream;")); OR_OUT;
  if (in) { jbyte part[16384]; jbyteArray b = (*e)->NewByteArray(e, sizeof part); jmethodID read = ID(I, "read", "([B)I"); OR_OUT;
    for (;;) { jint n = (*e)->CallIntMethod(e, in, read, b); OR_OUT; if (n < 0) break; (*e)->GetByteArrayRegion(e, b, 0, n, part); if (!ask_take(a, part, (size_t)n)) { s = NO_SITE; break; } } }
out:
  if (c) { (*e)->CallVoidMethod(e, c, ID(H, "disconnect", "()V")); if ((*e)->ExceptionCheck(e)) (*e)->ExceptionClear(e); }
  (*e)->PopLocalFrame(e, NULL); return s ? s : state; }
#else
// libcurl, if the player's machine has it; nobody needs its headers to build a game. What stands here it has kept since 7.32, and its major version, 4, since 2006.
#include <dlfcn.h>
#include <pthread.h>
typedef struct Line { char *text; struct Line *next; } Line;
enum { URL = 10002, WRITE_TO = 10001, WRITE = 20011, HEADERS = 10023, CUSTOM = 10036, POST = 47, FIELDS = 10015, FIELDS_N = 30120, MILLIS = 155, NO_SIGNAL = 99, CHECK_PEER = 64, CHECK_HOST = 81, FOLLOW = 52, TLS = 32, PROXY = 10004, NO_PROGRESS = 43, PROGRESS = 20219, PROGRESS_TO = 10057, WORDS = 10010, HEARD = 20079, HEARD_TO = 10029, STATUS = 0x200002 };
typedef struct { int what; void *one; union { void *any; int result; } is; } News;
static int (*curl_global_init)(long); static void *(*curl_easy_init)(void); static int (*curl_easy_setopt)(void *, int, ...); static int (*curl_easy_getinfo)(void *, int, ...);
static void (*curl_easy_cleanup)(void *); static const char *(*curl_easy_strerror)(int); static Line *(*curl_slist_append)(Line *, const char *); static void (*curl_slist_free_all)(Line *);
static void *(*curl_multi_init)(void); static int (*curl_multi_add_handle)(void *, void *), (*curl_multi_perform)(void *, int *), (*curl_multi_wait)(void *, void *, unsigned, int, int *), (*curl_multi_remove_handle)(void *, void *), (*curl_multi_cleanup)(void *); static News *(*curl_multi_info_read)(void *, int *);
static pthread_once_t once = PTHREAD_ONCE_INIT; static int there; static SDL_AtomicInt leaving, busy;
// A program that ends takes OpenSSL's memory away, from under whoever still asks. So the end waits for them, after what `ask_last` waits for: a tenth of a second at most,
// for they look up fifty times a second. One that is still asking for a name by then holds nothing of OpenSSL.
static void leave(void) { ask_last(); SDL_SetAtomicInt(&leaving, 1); const uint64_t end = SDL_GetTicks() + 90; while (SDL_GetAtomicInt(&busy) && SDL_GetTicks() < end) SDL_Delay(2); }
static void look(void) {
  // Debian and what comes from it has a second one, and some machines only that.
  void *l = dlopen("libcurl.so.4", RTLD_NOW | RTLD_LOCAL); if (!l) l = dlopen("libcurl-gnutls.so.4", RTLD_NOW | RTLD_LOCAL);
  if (!l) return;
#define TAKE(f) if (!(*(void **)&f = dlsym(l, #f))) return;
  TAKE(curl_global_init) TAKE(curl_easy_init) TAKE(curl_easy_setopt) TAKE(curl_easy_getinfo) TAKE(curl_easy_cleanup) TAKE(curl_easy_strerror) TAKE(curl_slist_append) TAKE(curl_slist_free_all)
  TAKE(curl_multi_init) TAKE(curl_multi_add_handle) TAKE(curl_multi_perform) TAKE(curl_multi_wait) TAKE(curl_multi_info_read) TAKE(curl_multi_remove_handle) TAKE(curl_multi_cleanup)
  there = !curl_global_init(3) && !atexit(leave); }
static size_t came(const void *p, size_t one, size_t n, void *a) { return ask_take(a, p, one * n) ? one * n : one * n + 1; }
static size_t line(const char *p, size_t one, size_t n, void *a) { if (n > 12 && !SDL_strncasecmp(p, "retry-after:", 12)) ask_later(a, p + 12, n - 12); return one * n; }
static int going(void *a, int64_t x, int64_t y, int64_t z, int64_t w) { (void)x; (void)y; (void)z; (void)w; return SDL_GetAtomicInt(&((Ask *)a)->stop) || SDL_GetAtomicInt(&leaving); }
// Asks until it is over, and breaks off soon after nobody wants it any more: libcurl's own loop looks up only once a second.
static int perform(void *c, Ask *a) {
  void *m = curl_multi_init(); if (!m) return 2;
  int r = curl_multi_add_handle(m, c) ? 2 : -1;
  while (r < 0) { int more = 0, n = 0; News *x; if (curl_multi_perform(m, &more)) r = 2; while (r < 0 && (x = curl_multi_info_read(m, &n))) if (x->what == 1) r = x->is.result;
    if (r < 0 && going(a, 0, 0, 0, 0)) r = 42;
    if (r < 0) { n = 0; const uint64_t t = SDL_GetTicks(); if (curl_multi_wait(m, NULL, 0, 20, &n)) r = 2; else if (!n && SDL_GetTicks() - t < 2) SDL_Delay(2); /* with nothing to wait for it does not wait */ } }
  curl_multi_remove_handle(m, c); curl_multi_cleanup(m); return r; }
int32_t ask_go(Ask *a) {
  pthread_once(&once, look); if (!there) { ask_say(a, "this machine has no libcurl.so.4"); return NO_WAY; }
  void *c = curl_easy_init(); if (!c) return NO_SITE;
  Line *l = curl_slist_append(NULL, "Expect:"); char words[256] = "";
  for (int i = 0; i < a->headers; i++) { size_t n = strlen(a->name[i]) + strlen(a->value[i]) + 3; char *t = malloc(n); if (t) { snprintf(t, n, "%s: %s", a->name[i], a->value[i]); l = curl_slist_append(l, t); free(t); } }
  // The four that decide whom we talk to; without any one of them nothing is asked.
  int bad = curl_easy_setopt(c, CHECK_PEER, 1L) | curl_easy_setopt(c, CHECK_HOST, 2L) | curl_easy_setopt(c, FOLLOW, 0L) | curl_easy_setopt(c, TLS, 6L /* 1.2 or newer */) | curl_easy_setopt(c, URL, a->url) | curl_easy_setopt(c, HEADERS, l) | curl_easy_setopt(c, WRITE, came) | curl_easy_setopt(c, WRITE_TO, a);
  curl_easy_setopt(c, NO_SIGNAL, 1L); curl_easy_setopt(c, MILLIS, (long)a->ms); curl_easy_setopt(c, WORDS, words); curl_easy_setopt(c, HEARD, line); curl_easy_setopt(c, HEARD_TO, a); curl_easy_setopt(c, PROGRESS, going); curl_easy_setopt(c, PROGRESS_TO, a); curl_easy_setopt(c, NO_PROGRESS, 0L);
  if (!a->secure) bad |= curl_easy_setopt(c, PROXY, ""); // what is for this machine goes to nobody else
  if (a->body_n || !strcmp(a->method, "POST")) bad |= curl_easy_setopt(c, POST, 1L) | curl_easy_setopt(c, FIELDS_N, (int64_t)a->body_n) | curl_easy_setopt(c, FIELDS, a->body_n ? (const char *)a->body : "");
  bad |= curl_easy_setopt(c, CUSTOM, a->method);
  SDL_AddAtomicInt(&busy, 1); long state = 0; int r = bad ? 2 : perform(c, a); if (!r) curl_easy_getinfo(c, STATUS, &state);
  if (r && r != 42 && !a->much) ask_say(a, *words ? words : curl_easy_strerror(r));
  curl_easy_cleanup(c); SDL_AddAtomicInt(&busy, -1); curl_slist_free_all(l);
  return !r ? (int32_t)state : r == 28 ? NO_TIME : r == 35 || r == 51 || r == 60 || r == 77 || r == 91 ? NO_TRUST : NO_SITE; }
#endif
