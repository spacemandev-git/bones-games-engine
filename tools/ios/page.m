// "Bones Page": shows a game's page on a real iPhone or iPad while it is made. tools/agent/ios.mjs builds it once, for `bones phone start GAME --web --system ios`; it is for trying only, and no part of what goes to a store.
// WebKit gives a page the graphics card and shared memory only from a safe place, and that is the phone itself. So this app listens at the phone's own 127.0.0.1, which no network reaches, and hands each connection of the
// browser on through the cable: this Mac keeps some waiting at the next port (`wait` in tools/agent/phone-web.mjs), for a phone cannot call through its cable. Safari on the same phone can open the page, too.
//   BONES_PAGE: the address to show, nothing for Safari   BONES_PAGE_PORT   BONES_PAGE_SECRET: 48 signs with which a connection of the Mac begins, for other apps could knock there   BONES_PAGE_TURN: landscape, portrait, any
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#import <AVFoundation/AVFoundation.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <arpa/inet.h>
#include <poll.h>
static NSString *env(const char *k) { const char *v = getenv(k); return v ? @(v) : @""; }

// ---- from the browser to the Mac
static NSCondition *turn; static NSMutableArray<NSNumber *> *waiting; // connections of the Mac that nobody uses yet
static BOOL all(int s, const char *p, ssize_t n) { while (n > 0) { ssize_t k = send(s, p, (size_t)n, 0); if (k <= 0) return NO; p += k; n -= k; } return YES; }
static BOOL dead(int s) { struct pollfd f = { s, POLLIN, 0 }; char c; return poll(&f, 1, 0) > 0 && recv(s, &c, 1, MSG_PEEK | MSG_DONTWAIT) <= 0; } // the Mac speaks only when it is asked
static void join(int page) {
  int mac = -1; NSDate *end = [NSDate dateWithTimeIntervalSinceNow:30]; [turn lock];
  while (mac < 0) { while (waiting.count && mac < 0) { mac = waiting.firstObject.intValue; [waiting removeObjectAtIndex:0]; if (dead(mac)) { close(mac); mac = -1; } } if (mac < 0 && ![turn waitUntilDate:end]) break; }
  [turn unlock]; char *b = malloc(1 << 18); struct pollfd f[2] = { { page, POLLIN, 0 }, { mac, POLLIN, 0 } };
  while (b && mac >= 0 && poll(f, 2, -1) > 0) { int i = f[0].revents ? 0 : 1; ssize_t k = recv(f[i].fd, b, 1 << 18, 0); if (k <= 0 || !all(f[1 - i].fd, b, k)) break; }
  free(b); close(page); if (mac >= 0) close(mac); }
static void greet(int s) { // a connection of the Mac: it shows that it is one
  NSString *secret = [env("BONES_PAGE_SECRET") stringByAppendingString:@"\n"]; char b[128]; size_t n = secret.length, got = 0; if (n < 2 || n > sizeof b) { close(s); return; }
  while (got < n) { ssize_t k = recv(s, b + got, n - got, 0); if (k <= 0) { close(s); return; } got += (size_t)k; } if (memcmp(b, secret.UTF8String, n)) { close(s); return; }
  [turn lock]; [waiting addObject:@(s)]; [turn signal]; [turn unlock]; }
static void listenAt(int port, int family, void (*f)(int)) {
  int s = socket(family, SOCK_STREAM, 0), on = 1; setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &on, sizeof on);
  struct sockaddr_in a = { .sin_len = sizeof a, .sin_family = AF_INET, .sin_port = htons(port), .sin_addr.s_addr = htonl(INADDR_LOOPBACK) }; struct sockaddr_in6 b = { .sin6_len = sizeof b, .sin6_family = AF_INET6, .sin6_port = htons(port), .sin6_addr = in6addr_loopback };
  if (bind(s, family == AF_INET ? (void *)&a : (void *)&b, family == AF_INET ? sizeof a : sizeof b) || listen(s, 32)) { NSLog(@"port %d is taken", port); close(s); return; }
  [NSThread detachNewThreadWithBlock:^{ for (;;) { int c = accept(s, NULL, NULL), one = 1; if (c < 0) { [NSThread sleepForTimeInterval:0.1]; continue; }
    setsockopt(c, IPPROTO_TCP, TCP_NODELAY, &one, sizeof one); setsockopt(c, SOL_SOCKET, SO_NOSIGPIPE, &one, sizeof one); NSThread *t = [[NSThread alloc] initWithBlock:^{ f(c); }]; t.qualityOfService = NSQualityOfServiceUserInitiated; [t start]; } }]; }

// ---- the page
@interface Room : UIViewController <WKNavigationDelegate> @property (strong) WKWebView *web; @end
@implementation Room
- (UIInterfaceOrientationMask)supportedInterfaceOrientations { NSString *t = env("BONES_PAGE_TURN"); return [t isEqual:@"portrait"] ? UIInterfaceOrientationMaskPortrait : [t isEqual:@"any"] ? UIInterfaceOrientationMaskAllButUpsideDown : UIInterfaceOrientationMaskLandscape; }
- (BOOL)prefersStatusBarHidden { return YES; }
- (BOOL)prefersHomeIndicatorAutoHidden { return YES; }
- (void)go { NSURL *u = [NSURL URLWithString:env("BONES_PAGE")]; if (u.host) [self.web loadRequest:[NSURLRequest requestWithURL:u]]; }
- (void)viewDidLoad {
  [super viewDidLoad]; self.view.backgroundColor = UIColor.blackColor; WKWebViewConfiguration *c = [WKWebViewConfiguration new]; c.allowsInlineMediaPlayback = YES;
  self.web = [[WKWebView alloc] initWithFrame:self.view.bounds configuration:c]; self.web.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight; self.web.navigationDelegate = self; self.web.inspectable = YES;
  self.web.scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever; [self.view addSubview:self.web]; [self go]; }
// What the page cannot say itself goes into the same log.
- (void)say:(NSString *)t { NSMutableURLRequest *r = [NSMutableURLRequest requestWithURL:[NSURL URLWithString:@"/bones/said" relativeToURL:[NSURL URLWithString:env("BONES_PAGE")]]]; r.HTTPMethod = @"POST"; r.HTTPBody = [NSJSONSerialization dataWithJSONObject:@{ @"load": @0, @"said": @[@[@"fault", @0, t]] } options:0 error:NULL]; [[NSURLSession.sharedSession dataTaskWithRequest:r] resume]; }
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)w { [self say:@"the system ended the page, as a rule because it took too much memory"]; }
- (void)webView:(WKWebView *)w didFailProvisionalNavigation:(WKNavigation *)n withError:(NSError *)e { NSLog(@"%@", e); dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC), dispatch_get_main_queue(), ^{ [self go]; }); }
@end
@interface Scene : UIResponder <UIWindowSceneDelegate> @property (strong) UIWindow *window; @end
@implementation Scene
- (void)scene:(UIScene *)s willConnectToSession:(UISceneSession *)i options:(UISceneConnectionOptions *)o { self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)s]; self.window.rootViewController = [Room new]; [self.window makeKeyAndVisible]; }
@end
@interface App : UIResponder <UIApplicationDelegate> @property (strong) AVAudioPlayer *hush; @end
@implementation App
- (BOOL)application:(UIApplication *)a didFinishLaunchingWithOptions:(NSDictionary *)o {
  a.idleTimerDisabled = YES; turn = [NSCondition new]; waiting = [NSMutableArray new]; int port = env("BONES_PAGE_PORT").intValue; if (port) { listenAt(port, AF_INET, join); listenAt(port, AF_INET6, join); listenAt(port + 1, AF_INET, greet); }
  if (env("BONES_PAGE").length) return YES;
  // One second of nothing, over and over, beside all other sound: an app that plays may go on behind Safari.
  uint32_t n = 16000, whole = n + 36; uint8_t h[44] = "RIFF\0\0\0\0WAVEfmt \x10\0\0\0\1\0\1\0\x40\x1f\0\0\x80\x3e\0\0\2\0\x10\0data"; memcpy(h + 4, &whole, 4); memcpy(h + 40, &n, 4); NSMutableData *w = [NSMutableData dataWithBytes:h length:44]; [w increaseLengthBy:n];
  [AVAudioSession.sharedInstance setCategory:AVAudioSessionCategoryPlayback withOptions:AVAudioSessionCategoryOptionMixWithOthers error:NULL]; [AVAudioSession.sharedInstance setActive:YES error:NULL]; self.hush = [[AVAudioPlayer alloc] initWithData:w error:NULL]; self.hush.numberOfLoops = -1; [self.hush play];
  [NSTimer scheduledTimerWithTimeInterval:1 repeats:YES block:^(NSTimer *t) { if (!self.hush.playing) { [AVAudioSession.sharedInstance setActive:YES error:NULL]; [self.hush play]; } }]; return YES; } // a call or Safari's own sound may have ended it
@end
int main(int c, char **v) { @autoreleasepool { return UIApplicationMain(c, v, nil, @"App"); } }
