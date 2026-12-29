// A question to a site over HTTPS, `plat.Ask`: what ask.c, which keeps the rules, and the part of each system tell each other.
#pragma once
#include <SDL3/SDL.h>
#include <stddef.h>
#include <stdint.h>
// Why there is no answer; `Answer.why` in ask.blood has the words, and web/host.js the same numbers.
enum { NO_SENSE = -1, NO_WAY = -2, NO_SITE = -3, NO_TRUST = -4, NO_TIME = -5, TOO_MUCH = -6, MOVED = -7, TOO_MANY = -8, TOO_LONG_KEPT = -9 };
enum { ASK_HEADERS = 32 };
// `url` is `http://` only for this machine itself (`secure` 0), and `path` begins with a slash. All text is plain ASCII without control characters.
typedef struct {
  SDL_AtomicInt hands, stop, done; // two hold it: the game, and the thread that asks
  int32_t state, over; uint64_t end; uint32_t ms, retry; int secure, port, much, keep; // `keep`: it may outlive the program for a moment
  char method[8], *url, *lines, host[256], *path; const char *name[ASK_HEADERS], *value[ASK_HEADERS]; int headers;
  uint8_t *body, *got; size_t body_n, got_n, got_cap, most;
} Ask;
// The system's part: asks, waits, hands what comes to `ask_take`, and answers with the site's number or one of those above. It runs on a thread of its own. It checks the
// certificate by the system's rules, follows no redirect, and keeps and sends no cookies.
int32_t ask_go(Ask *a);
// The next bytes of the answer. 0: enough, nobody waits for it any more or it is too large.
int ask_take(Ask *a, const void *p, size_t n);
// What the site says in `Retry-After`, `n` letters of it: seconds, or a date.
void ask_later(Ask *a, const char *s, size_t n);
// Tells the log in the system's own words why there is no answer. The path stays out of it, for it may hold what is private.
void ask_say(const Ask *a, const char *why);
