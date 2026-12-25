// The little of Unix that host_test.c uses, on Windows. What has no counterpart there, `fork`, links between files without administrator rights and the socket of
// an agent, keeps four cases from running: see CASES.
#pragma once
#define _CRT_RAND_S
#include <direct.h>
#include <io.h>
#include <process.h>
#include <windows.h>
#undef near
#undef far
typedef HANDLE pid_t_; // a process that was started, and is waited for
#define pid_t pid_t_
static HANDLE kids[64]; static DWORD nkids;
static inline int setenv(const char *k, const char *v, int over) { (void)over; return _putenv_s(k, v); }
static inline int unsetenv(const char *k) { return _putenv_s(k, ""); }
static inline void usleep(unsigned us) { Sleep((us + 999) / 1000); }
static DWORD WINAPI late(void *s) { Sleep((DWORD)(uintptr_t)s * 1000); fprintf(stderr, "still not done after %d s\n", (int)(uintptr_t)s); fflush(NULL); TerminateProcess(GetCurrentProcess(), 14); return 0; }
static inline void alarm(unsigned s) { CloseHandle(CreateThread(NULL, 0, late, (void *)(uintptr_t)s, 0, NULL)); }
static inline int posix_spawn(pid_t *p, const char *exe, void *a, void *b, char **argv, char **env) { (void)exe; (void)a; (void)b; (void)env;
  intptr_t h = _spawnv(_P_NOWAIT, _pgmptr, (const char *const *)argv); if (h == -1 || nkids == 64) return 1; *p = kids[nkids++] = (HANDLE)h; return 0; }
static inline pid_t wait(int *st) { if (!nkids) return 0; DWORD k = WaitForMultipleObjects(nkids, kids, FALSE, INFINITE), code = 1; if (k >= nkids) return 0; HANDLE h = kids[k]; GetExitCodeProcess(h, &code); kids[k] = kids[--nkids]; *st = (int)code; return h; }
#define WIFEXITED(st) 1
#define WEXITSTATUS(st) (st)
#define putenv _putenv
#define environ _environ
