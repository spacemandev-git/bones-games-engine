// The part of ask.c for macOS and iOS: NSURLSession. What the system trusts is what we trust: no answer of ours to a certificate stands here.
#include "ask.h"
#import <Foundation/Foundation.h>
#include <TargetConditionals.h>

@interface BonesAsk : NSObject <NSURLSessionDataDelegate> {
@public
  Ask *ask;
  int32_t state;
  dispatch_semaphore_t end;
}
@end
@implementation BonesAsk
- (void)URLSession:(NSURLSession *)s task:(NSURLSessionTask *)t willPerformHTTPRedirection:(NSHTTPURLResponse *)r newRequest:(NSURLRequest *)q completionHandler:(void (^)(NSURLRequest *))go { go(nil); }
- (void)URLSession:(NSURLSession *)s dataTask:(NSURLSessionDataTask *)t didReceiveResponse:(NSURLResponse *)r completionHandler:(void (^)(NSURLSessionResponseDisposition))go { state = (int32_t)((NSHTTPURLResponse *)r).statusCode; const char *w = [((NSHTTPURLResponse *)r).allHeaderFields[@"Retry-After"] UTF8String]; if (w) ask_later(ask, w, strlen(w)); go(NSURLSessionResponseAllow); }
- (void)URLSession:(NSURLSession *)s dataTask:(NSURLSessionDataTask *)t didReceiveData:(NSData *)d {
  __block BOOL on = YES; [d enumerateByteRangesUsingBlock:^(const void *p, NSRange r, BOOL *enough) { if (on && !ask_take(self->ask, p, r.length)) { on = NO; *enough = YES; } }]; if (!on) [t cancel]; }
- (void)URLSession:(NSURLSession *)s task:(NSURLSessionTask *)t didCompleteWithError:(NSError *)e {
  if (e) { const NSInteger c = e.code; if (!ask->much) ask_say(ask, e.localizedDescription.UTF8String ?: "it failed"); state = c == NSURLErrorTimedOut ? NO_TIME : c <= NSURLErrorSecureConnectionFailed && c >= NSURLErrorClientCertificateRequired ? NO_TRUST : NO_SITE; }
  dispatch_semaphore_signal(end); }
@end

int32_t ask_go(Ask *a) {
  @autoreleasepool {
    NSURL *u = [NSURL URLWithString:@(a->url)]; if (!u) return NO_SENSE;
    NSMutableURLRequest *q = [NSMutableURLRequest requestWithURL:u cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:a->ms / 1000.0]; q.HTTPMethod = @(a->method); q.HTTPShouldHandleCookies = NO;
    for (int i = 0; i < a->headers; i++) [q setValue:@(a->value[i]) forHTTPHeaderField:@(a->name[i])];
    if (a->body_n) q.HTTPBody = [NSData dataWithBytes:a->body length:a->body_n];
    NSURLSessionConfiguration *c = NSURLSessionConfiguration.ephemeralSessionConfiguration; c.HTTPCookieStorage = nil; c.HTTPShouldSetCookies = NO; c.URLCredentialStorage = nil; c.URLCache = nil;
    c.TLSMinimumSupportedProtocolVersion = tls_protocol_version_TLSv12; c.timeoutIntervalForResource = a->ms / 1000.0; if (!a->secure) c.connectionProxyDictionary = @{}; // what is for this machine goes to nobody else
#if TARGET_OS_IOS
    // iOS stops an app moments after it left the screen. What may outlive it asks for the time it needs, and gives it back when the system wants it.
    dispatch_semaphore_t held = NULL; if (a->keep) held = dispatch_semaphore_create(0);
    if (held) [NSProcessInfo.processInfo performExpiringActivityWithReason:@"a last letter" usingBlock:^(BOOL enough) { if (enough) dispatch_semaphore_signal(held); else dispatch_semaphore_wait(held, DISPATCH_TIME_FOREVER); }];
#endif
    BonesAsk *b = [BonesAsk new]; b->ask = a; b->end = dispatch_semaphore_create(0);
    NSURLSession *s = [NSURLSession sessionWithConfiguration:c delegate:b delegateQueue:nil]; NSURLSessionDataTask *t = [s dataTaskWithRequest:q]; [t resume];
    while (dispatch_semaphore_wait(b->end, dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC / 10))) if (SDL_GetAtomicInt(&a->stop)) [t cancel];
    [s finishTasksAndInvalidate];
#if TARGET_OS_IOS
    if (held) dispatch_semaphore_signal(held);
#endif
    return b->state;
  }
}
