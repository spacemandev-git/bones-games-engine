// What only an iPhone or iPad does: letters that no font file gives us are drawn by the system, as a browser draws them. Its emoji lie in a form of Apple's own, and its Chinese font where no app may look.
// tools/agent/ios.mjs compiles this beside platform.c; other systems do without.
#include <CoreGraphics/CoreGraphics.h>
#include <CoreText/CoreText.h>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

// One cluster in black, or in its own colours, `em` pixels high: 4 bytes a pixel, rows from the top. `f`: width, height, place of the left and the upper edge from where the letter stands on its line, how far
// it moves on, and whether it has colours of its own. -2: this one cannot be drawn. The same as font_ink in web/host.js.
int32_t bones_plat_font_ink(const uint8_t *p, size_t n, float em, uint32_t thick, float *f, size_t fn, uint8_t *o, size_t cap) {
  if (fn < 6 || !(em > 0 && em < 400)) return -2;
  CFStringRef s = CFStringCreateWithBytes(NULL, p, (CFIndex)n, kCFStringEncodingUTF8, false); CTFontRef font = CTFontCreateUIFontForLanguage(thick ? kCTFontUIFontEmphasizedSystem : kCTFontUIFontSystem, em, NULL);
  const void *k[] = { kCTFontAttributeName }, *v[] = { font }; CFDictionaryRef a = font ? CFDictionaryCreate(NULL, k, v, 1, &kCFTypeDictionaryKeyCallBacks, &kCFTypeDictionaryValueCallBacks) : NULL;
  CFAttributedStringRef t = s && a ? CFAttributedStringCreate(NULL, s, a) : NULL; CTLineRef line = t ? CTLineCreateWithAttributedString(t) : NULL; int32_t made = -2;
  if (line) { CGFloat up = 0, down = 0; double on = CTLineGetTypographicBounds(line, &up, &down, NULL); size_t m = (size_t)ceil(em * 0.4) + 2, top = (size_t)ceil(up) + m, w = (size_t)ceil(on) + 2 * m, h = top + (size_t)ceil(down) + m; // room for what leans out of its box
    uint8_t *b = w <= 2000 && h <= 1000 ? calloc(w * h, 4) : NULL; CGColorSpaceRef c = CGColorSpaceCreateDeviceRGB(); CGContextRef g = b ? CGBitmapContextCreate(b, w, h, 8, w * 4, c, kCGImageAlphaPremultipliedLast | kCGBitmapByteOrder32Big) : NULL;
    if (g) { CGContextSetTextPosition(g, (CGFloat)m, (CGFloat)(h - top)); CTLineDraw(line, g); CGContextFlush(g); size_t x0 = w, y0 = h, x1 = 0, y1 = 0; int hue = 0;
      for (size_t y = 0; y < h; y++) for (size_t x = 0; x < w; x++) { const uint8_t *q = b + (y * w + x) * 4; if (!q[3]) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; hue |= q[3] > 40 && q[0] + q[1] + q[2] > 24; }
      if (x0 > x1) { x0 = m; x1 = m; y0 = top; y1 = top; } // nothing to see, as a space
      if (x0) x0--; if (y0) y0--; if (x1 + 1 < w) x1++; if (y1 + 1 < h) y1++; const size_t W = x1 - x0 + 1, H = y1 - y0 + 1;
      if (W <= 1000 && H <= 400 && W * H * 4 <= cap) { // the colours come multiplied by how much they cover, and the engine takes them plain
        for (size_t y = 0; y < H; y++) for (size_t x = 0; x < W; x++) { const uint8_t *q = b + ((y + y0) * w + x + x0) * 4; uint8_t *r = o + (y * W + x) * 4; for (int i = 0; i < 3; i++) r[i] = q[3] ? (uint8_t)fmin(255, q[i] * 255.0 / q[3]) : 0; r[3] = q[3]; }
        const float say[] = { (float)W, (float)H, (float)x0 - (float)m, (float)y0 - (float)top, (float)on, (float)hue }; memcpy(f, say, sizeof say); made = (int32_t)(W * H * 4); } }
    if (g) CGContextRelease(g); CGColorSpaceRelease(c); free(b); }
  if (line) CFRelease(line); if (t) CFRelease(t); if (a) CFRelease(a); if (font) CFRelease(font); if (s) CFRelease(s); return made; }
