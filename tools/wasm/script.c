// NAME.exe ARGS… runs `sh NAME.sh ARGS…`, with the script that lies beside it. Blood on Windows starts only real programs as its linker: tools/linker.sh builds this one.
// It asks for nothing but Clang and LLD: what it calls of Windows is declared here, so Microsoft's headers and libraries are not needed, nor its C library.
typedef unsigned short W; typedef unsigned long D; typedef void *H;
typedef struct { D size; W *r1, *desktop, *title; D x, y, w, h, cw, ch, fill, flags; W show, r2; unsigned char *r3; H in, out, err; } Start;
typedef struct { H process, thread; D pid, tid; } Made;
#define API __declspec(dllimport)
API W *GetCommandLineW(void); API D GetModuleFileNameW(H, W *, D); API H GetStdHandle(D); API int WriteFile(H, const void *, D, D *, H);
API int CreateProcessW(const W *, W *, H, H, int, D, H, const W *, Start *, Made *); API D WaitForSingleObject(H, D); API int GetExitCodeProcess(H, D *); API __declspec(noreturn) void ExitProcess(D);

enum { MOST = 32768 }; // letters of a command line in Windows
static W me[MOST], line[MOST + 8]; static int n;
static void put(W c) { if (n >= MOST - 1) ExitProcess(127); line[n++] = c; }
static void end(const char *why) { D k = 0; while (why[k]) k++; WriteFile(GetStdHandle((D)-12), why, k, &k, 0); ExitProcess(127); }
void start(void) {
  D k = GetModuleFileNameW(0, me, MOST); if (k < 5 || k >= MOST) ExitProcess(127);
  for (const char *p = "sh \""; *p; p++) put((W)*p);
  for (D i = 0; i < k - 4; i++) put(me[i] == '\\' ? '/' : me[i]);
  for (const char *p = ".sh\""; *p; p++) put((W)*p);
  // The arguments go on as they came, one line of text, but for one thing: the shell of Git puts files in the place of @list, * and ?, which the scripts want to see as they are, unless
  // they stand in quotes. So what has none gets some, and a backslash before the closing one is doubled, or it would hide it.
  const W *p = GetCommandLineW(); int in = 0; for (; *p && (in || (*p != ' ' && *p != '\t')); p++) in ^= *p == '"'; // our own name: no backslash counts there
  for (;;) {
    while (*p == ' ' || *p == '\t') p++;
    if (!*p) break;
    const W *q = p; int open = 0, had = 0, back = 0;
    for (; *q && (open || (*q != ' ' && *q != '\t')); q++) if (*q == '\\') back++; else { if (*q == '"' && !(back & 1)) open ^= 1, had = 1; back = 0; }
    put(' '); if (!had) put('"');
    while (p < q) put(*p++);
    if (!had) { while (back--) put('\\'); put('"'); }
  }
  line[n] = 0;
  static Start s; static Made m; D code = 127; s.size = sizeof s; s.flags = 0x100; s.in = GetStdHandle((D)-10); s.out = GetStdHandle((D)-11); s.err = GetStdHandle((D)-12); // STARTF_USESTDHANDLES
  if (!CreateProcessW(0, line, 0, 0, 1, 0, 0, 0, &s, &m)) end("no sh in PATH: it comes with Git for Windows\n");
  WaitForSingleObject(m.process, (D)-1); GetExitCodeProcess(m.process, &code); ExitProcess(code);
}
