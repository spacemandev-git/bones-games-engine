// What only an iPhone or iPad does: letters that no font file gives us are drawn by the system, as a browser draws them. Its emoji lie in a form of Apple's own, and its Chinese font where no app may look.
// tools/agent/ios.mjs compiles this beside platform.c; other systems do without.
#include <CoreGraphics/CoreGraphics.h>
#include <CoreText/CoreText.h>
#include <SDL3/SDL.h>
#import <UIKit/UIKit.h>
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
// ---- the start picture
// The system's launch screen goes as soon as the window is there, and the first picture of a game comes seconds later. In between lies the same picture as a view over the window: `on` once, before
// the card opens, and off with the first whole picture. What moves is handed to Core Animation at once, which goes on by itself while the game keeps the main thread busy.
static UIView *cover;
static CGFloat bright(UIColor *c) { CGFloat r = 0, g = 0, b = 0, a = 0; [c getRed:&r green:&g blue:&b alpha:&a]; return 0.3 * r + 0.59 * g + 0.11 * b; }
static CAShapeLayer *ring(UIColor *on) { CAShapeLayer *l = [CAShapeLayer layer]; const CGFloat d = 36; l.bounds = CGRectMake(0, 0, d, d); l.path = [UIBezierPath bezierPathWithArcCenter:CGPointMake(d / 2, d / 2) radius:d / 2 - 2 startAngle:0 endAngle:1.5 * M_PI clockwise:YES].CGPath;
  l.fillColor = nil; l.strokeColor = [on colorWithAlphaComponent:0.7].CGColor; l.lineWidth = 3; l.lineCap = kCALineCapRound;
  CABasicAnimation *turn = [CABasicAnimation animationWithKeyPath:@"transform.rotation.z"]; turn.fromValue = @0; turn.toValue = @(2 * M_PI); turn.duration = 1; turn.repeatCount = HUGE_VALF; turn.removedOnCompletion = NO; [l addAnimation:turn forKey:@"turn"];
  // Most starts are over before anybody asks whether something happens.
  CABasicAnimation *come = [CABasicAnimation animationWithKeyPath:@"opacity"]; come.fromValue = @0; come.toValue = @1; come.beginTime = CACurrentMediaTime() + 1.5; come.duration = 0.4; come.fillMode = kCAFillModeBackwards; [l addAnimation:come forKey:@"come"]; return l; }
void bones_cover(int on) {
  if (!on) { UIView *v = cover; cover = nil; [UIView animateWithDuration:0.2 animations:^{ v.alpha = 0; } completion:^(BOOL done) { (void)done; [v removeFromSuperview]; }]; return; }
  int n = 0; SDL_Window **all = SDL_GetWindows(&n); UIWindow *win = n ? (__bridge UIWindow *)SDL_GetPointerProperty(SDL_GetWindowProperties(all[0]), SDL_PROP_WINDOW_UIKIT_WINDOW_POINTER, NULL) : nil; SDL_free(all); if (!win || cover) return;
  UIColor *ground = [UIColor colorNamed:@"Start"] ?: UIColor.blackColor; UIImage *picture = [UIImage imageNamed:@"StartPicture"]; const CGRect box = win.bounds;
  cover = [[UIView alloc] initWithFrame:box]; cover.backgroundColor = ground; cover.userInteractionEnabled = NO; cover.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
  UIImageView *in = [[UIImageView alloc] initWithFrame:cover.bounds]; in.image = picture; in.autoresizingMask = cover.autoresizingMask; in.contentMode = picture.size.width > box.size.width || picture.size.height > box.size.height ? UIViewContentModeScaleAspectFit : UIViewContentModeCenter; [cover addSubview:in];
  UIView *foot = [[UIView alloc] initWithFrame:CGRectMake(box.size.width / 2, box.size.height - 48, 0, 0)]; foot.autoresizingMask = UIViewAutoresizingFlexibleLeftMargin | UIViewAutoresizingFlexibleRightMargin | UIViewAutoresizingFlexibleTopMargin; [foot.layer addSublayer:ring(bright(ground) > 0.6 ? UIColor.blackColor : UIColor.whiteColor)]; [cover addSubview:foot];
  [win addSubview:cover]; [win layoutIfNeeded]; [CATransaction flush]; }
