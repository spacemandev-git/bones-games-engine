// waiting_test WIDE [T P V IDLE]…: paints the loading picture of a window (waiting.h) once for each four numbers, 60 seconds of it at odd sizes first, and writes them behind each other as BGRA, after a line with
// width and height. tools/test/loading.mjs builds it with the sanitizers and lays the browser's drawing beside it.
#include "../waiting.h"
#include <stdio.h>
int main(int n, char **a) {
  for (int k = 0; k < 4; k++) { Waiting s; WaitClock c = { 0 }; if (!waiting_open(&s, (float[]){ 3, 117.3f, 240, 61 }[k])) return 1; float before = 0; for (int i = 1; i < 600; i++) { waiting_step(&s, &c, 1 + i * (k & 1 ? .1 : .3), i < 200 ? (float)i / 400 : i < 400 ? .3f : 1); if (c.shown < before || c.shown > 1) return 2; before = c.shown; } if (before < .99f) return 3; waiting_close(&s); }
  { Waiting s; if (waiting_open(&s, 0) || waiting_open(&s, NAN)) return 4; const uint8_t in[16] = { 255, 0, 0, 255, 0, 255, 0, 0, 0, 0, 255, 255, 9, 9, 9, 255 }; uint8_t out[36]; waiting_own(out, 1, 1, in, 2, 2); waiting_own(out, 3, 3, in, 2, 2); if (out[2] != 255 || out[8] != 16 || out[10] != 11) return 5; }
  if (n < 2) return 0; Waiting s; if (!waiting_open(&s, (float)atof(a[1]))) return 6; printf("%d %d\n", s.w, s.h);
  for (int i = 2; i + 3 < n; i += 4) { waiting_paint(&s, (float)atof(a[i]), (float)atof(a[i + 1]), (float)atof(a[i + 2]), (float)atof(a[i + 3])); fwrite(s.out, 4, (size_t)s.w * (size_t)s.h, stdout); } waiting_close(&s); return 0; }
