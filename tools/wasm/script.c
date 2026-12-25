// NAME.exe ARGS… runs `sh NAME.sh ARGS…`, with the script that lies beside it. Blood on Windows starts only real programs as its linker: tools/linker.sh builds this one.
#include <process.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <windows.h>
/* Windows hands over one line of text; this puts an argument with spaces or quotes in quotes, as the C library of the other side takes them apart.
   The shell of Git also puts files in the place of @list, * and ?, which the scripts want to see as they are, unless they stand in quotes. */
static char *quoted(const char *s) {
  if (*s && *s != '@' && !strpbrk(s, " \t\"*?[")) return _strdup(s);
  char *o = malloc(strlen(s) * 2 + 3), *p = o; size_t slashes = 0; if (!o) exit(127);
  *p++ = '"'; for (; *s; s++) { if (*s == '\\') slashes++; else { if (*s == '"') while (slashes--) *p++ = '\\'; slashes = 0; if (*s == '"') *p++ = '\\'; } *p++ = *s; }
  while (slashes--) *p++ = '\\';
  *p++ = '"'; *p = 0; return o; }
int main(int argc, char **argv) {
  char script[1024]; DWORD n = GetModuleFileNameA(NULL, script, sizeof script - 1); if (n < 5 || n >= sizeof script - 1) return 127;
  strcpy(script + n - 4, ".sh"); for (char *p = script; *p; p++) if (*p == '\\') *p = '/';
  const char **a = calloc((size_t)argc + 2, sizeof *a); if (!a) return 127;
  a[0] = "sh"; a[1] = quoted(script); for (int i = 1; i < argc; i++) a[i + 1] = quoted(argv[i]);
  intptr_t r = _spawnvp(_P_WAIT, "sh", (const char *const *)a); if (r < 0) fprintf(stderr, "no sh in PATH: it comes with Git for Windows\n"); return r < 0 ? 127 : (int)r; }
