// Films on macOS, iPhone and iPad, with AVFoundation: H.264 and HEVC with AAC, in .mp4, .m4v and .mov. It minds edit lists itself. See film.h.
// Compiled with ARC, in macOS by ../package.blood and for phones by tools/agent/ios.mjs.
#if defined(__APPLE__)
#import <AVFoundation/AVFoundation.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include "film.h"
#pragma clang attribute push(__attribute__((minsize)), apply_to = function)
#pragma clang diagnostic ignored "-Wdeprecated-declarations" // the ways that wait for an answer: this thread has nothing else to do

// A reader goes forward only, so each jump makes new ones; and one for pictures and one for sound, for a reader with two outputs waits until both are emptied.
@interface BonesFilm : NSObject { @public AVURLAsset *asset; AVAssetTrack *track[2]; AVAssetReader *reader[2]; AVAssetReaderTrackOutput *out[2]; float *room; size_t cap; Film *f; int clear, colours; } @end
@implementation BonesFilm
- (void)dealloc { free(room); }
@end

static int begin_at(BonesFilm *m, int i, double at) {
  [m->reader[i] cancelReading]; m->reader[i] = nil; m->out[i] = nil; NSError *e = nil; AVAssetReader *r = [AVAssetReader assetReaderWithAsset:m->asset error:&e]; if (!r) { film_why(m->f, "%s", e ? e.localizedDescription.UTF8String : "it cannot be read"); return 0; }
  NSDictionary *want = i ? @{ AVFormatIDKey: @(kAudioFormatLinearPCM), AVLinearPCMBitDepthKey: @32, AVLinearPCMIsFloatKey: @YES, AVLinearPCMIsBigEndianKey: @NO, AVLinearPCMIsNonInterleaved: @NO, AVSampleRateKey: @48000, AVNumberOfChannelsKey: @2 }
    : @{ (id)kCVPixelBufferPixelFormatTypeKey: @(m->clear ? kCVPixelFormatType_420YpCbCr8VideoRange_8A_TriPlanar : kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange) };
  AVAssetReaderTrackOutput *o = [AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:m->track[i] outputSettings:want]; o.alwaysCopiesSampleData = NO; if (![r canAddOutput:o]) return 0; [r addOutput:o];
  if (at > 0) r.timeRange = CMTimeRangeMake(CMTimeMakeWithSeconds(at, 90000), kCMTimePositiveInfinity); if (![r startReading]) { film_why(m->f, "this system cannot decode it (%s)", r.error ? r.error.localizedDescription.UTF8String : "no reason given"); return 0; }
  m->reader[i] = r; m->out[i] = o; return 1; }
static void film_close(void *d) { @autoreleasepool { BonesFilm *m = CFBridgingRelease(d); [m->reader[0] cancelReading]; [m->reader[1] cancelReading]; } }
static void *film_open(Film *f, const char *file, int mute, FilmFacts *is) { @autoreleasepool {
  NSString *path = [NSFileManager.defaultManager stringWithFileSystemRepresentation:file length:strlen(file)]; if (![NSFileManager.defaultManager fileExistsAtPath:path]) { film_why(f, "it is not there"); return NULL; }
  BonesFilm *m = [BonesFilm new]; m->f = f; m->asset = [AVURLAsset URLAssetWithURL:[NSURL fileURLWithPath:path] options:@{ AVURLAssetPreferPreciseDurationAndTimingKey: @YES }];
  AVAssetTrack *t = [m->asset tracksWithMediaType:AVMediaTypeVideo].firstObject; if (!t) { film_why(f, m->asset.readable ? "there is no film in it" : "this system does not know this kind of file, or it is damaged"); return NULL; }
  if (m->asset.hasProtectedContent) { film_why(f, "it is protected against copies"); return NULL; }
  m->track[0] = t; CMFormatDescriptionRef k = (__bridge CMFormatDescriptionRef)t.formatDescriptions.firstObject; if (!k) { film_why(f, "it is damaged"); return NULL; }
  const CMVideoDimensions s = CMVideoFormatDescriptionGetDimensions(k); const CGSize seen = CMVideoFormatDescriptionGetPresentationDimensions(k, true, false); is->w = s.width; is->h = s.height; is->shape = s.width > 0 && s.height > 0 && seen.width > 0 && seen.height > 0 ? seen.width / s.width * s.height / seen.height : 1;
  const CGAffineTransform a = t.preferredTransform; is->turn = (int)lround(atan2(a.b, a.a) / M_PI_2) & 3; const double long_ = CMTimeGetSeconds(m->asset.duration); is->length = isfinite(long_) && long_ > 0 ? long_ : 0;
  id clear = (__bridge id)CMFormatDescriptionGetExtension(k, CFSTR("ContainsAlphaChannel")); m->clear = [clear respondsToSelector:@selector(boolValue)] && [clear boolValue];
  // Which colours: what the file or the stream says. A decoded picture always names some, but where the film does not, that is the system's own guess, 709 for 720 x 576 too, and film.c guesses as everybody else does.
  CFStringRef c = CMFormatDescriptionGetExtension(k, kCMFormatDescriptionExtension_YCbCrMatrix); const int n = c && CFGetTypeID(c) == CFStringGetTypeID() ? CVYCbCrMatrixGetIntegerCodePointForString(c) : 2; m->colours = n == 1 ? FILM_709 : n == 5 || n == 6 ? FILM_601 : n == 9 || n == 10 ? FILM_2020 : FILM_GUESS;
  if (!begin_at(m, 0, 0)) return NULL;
  if (!mute && (m->track[1] = [m->asset tracksWithMediaType:AVMediaTypeAudio].firstObject)) { is->sound = begin_at(m, 1, 0); if (!is->sound) m->track[1] = nil; }
  return (void *)CFBridgingRetain(m); } }

static int ended(BonesFilm *m, int i) { return m->reader[i].status == AVAssetReaderStatusCompleted ? FILM_END : FILM_BAD; }
static int film_next_picture(void *d) { @autoreleasepool {
  BonesFilm *m = (__bridge BonesFilm *)d; if (!m->out[0]) return FILM_BAD;
  for (;;) {
    CMSampleBufferRef s = [m->out[0] copyNextSampleBuffer]; if (!s) return ended(m, 0); CVPixelBufferRef p = CMSampleBufferGetImageBuffer(s); const double at = CMTimeGetSeconds(CMSampleBufferGetOutputPresentationTimeStamp(s)); if (!p || !isfinite(at)) { CFRelease(s); continue; } // a mark without a picture
    int r = FILM_BAD; if (CVPixelBufferLockBaseAddress(p, kCVPixelBufferLock_ReadOnly) == kCVReturnSuccess) {
      FilmPicture q = { .at = at, .w = (int)CVPixelBufferGetWidth(p), .h = (int)CVPixelBufferGetHeight(p), .form = FILM_NV12, .colours = m->colours };
      for (int i = 0; i < 2; i++) { q.plane[i] = CVPixelBufferGetBaseAddressOfPlane(p, (size_t)i); q.pitch[i] = (int)CVPixelBufferGetBytesPerRowOfPlane(p, (size_t)i); }
      if (m->clear && CVPixelBufferGetPlaneCount(p) > 2) { q.clear = CVPixelBufferGetBaseAddressOfPlane(p, 2); q.clear_pitch = (int)CVPixelBufferGetBytesPerRowOfPlane(p, 2); }
      if (q.plane[0] && q.plane[1]) { film_picture(m->f, &q); r = FILM_MORE; } CVPixelBufferUnlockBaseAddress(p, kCVPixelBufferLock_ReadOnly); }
    CFRelease(s); return r; } } }
static int film_next_sound(void *d) { @autoreleasepool {
  BonesFilm *m = (__bridge BonesFilm *)d; if (!m->out[1]) return FILM_BAD;
  for (;;) {
    CMSampleBufferRef s = [m->out[1] copyNextSampleBuffer]; if (!s) return ended(m, 1); CMBlockBufferRef b = CMSampleBufferGetDataBuffer(s); const size_t n = b ? CMBlockBufferGetDataLength(b) : 0; const double at = CMTimeGetSeconds(CMSampleBufferGetOutputPresentationTimeStamp(s)); if (n < 8 || !isfinite(at)) { CFRelease(s); continue; }
    if (m->cap < n) { free(m->room); m->room = malloc(n); m->cap = m->room ? n : 0; } const int ok = m->cap >= n && CMBlockBufferCopyDataBytes(b, 0, n, m->room) == kCMBlockBufferNoErr; if (ok) film_sound(m->f, at, m->room, (int)(n / 8), 48000, 2);
    CFRelease(s); return ok ? FILM_MORE : FILM_BAD; } } }
static int film_jump(void *d, double at) { @autoreleasepool { BonesFilm *m = (__bridge BonesFilm *)d; const int r = begin_at(m, 0, at); if (m->track[1]) begin_at(m, 1, at); return r; } }
const FilmWay film_apple = { "AVFoundation", film_open, film_next_picture, film_next_sound, film_jump, film_close };
#pragma clang attribute pop
#endif
